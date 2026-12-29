# 01 — Arquitetura

> **Âncora:** sincronizado em commit `153b8aa`. Se HEAD divergiu e mexeu em `src/app/` ou nos configs de geração, releia antes de confiar.

## Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **UI:** TailwindCSS 4 + Shadcn UI (`src/components/ui/`) + lucide-react
- **Estado servidor:** TanStack Query 5 (hooks **gerados** pelo Orval)
- **HTTP:** axios (instância única `src/lib/axios-instance.ts`)
- **Forms:** react-hook-form + zod (`@hookform/resolvers`)
- **Geração de contrato:** Kubb 4.33 (tipos TS + Zod) + Orval 8.5 (hooks React Query) — `pnpm generate-hooks`
- **Gráficos:** SVG próprio · **Datas:** date-fns + date-fns-tz · **URL state:** nuqs
- **Auth Google:** `@react-oauth/google` · **Toaster:** sonner
- **Package manager:** pnpm · **Dev:** `pnpm dev` porta default Next **3000**

## App Router — route groups

`src/app/` só tem rotas (App Router); `(routes)`, `(private)` e `(public)` são route groups e não viram segmento de URL. Código fora de rota vive nas pastas de `src/`.

| Pasta                         | Papel                                                                                                                                                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/(routes)/(private)/` | Telas autenticadas (`dashboard`, `check-in`, `transactions`, `accounts`, `insights`, `overtime`, ...). Cada rota colocaliza `page.tsx`, `<rota>.action.tsx`, tabelas e seções. `layout.tsx` = `PrivateLayout`. |
| `src/app/(routes)/(public)/`  | `auth` (sign-in). `layout.tsx` = `PublicLayout`.                                                                                                                                                               |
| `src/api/generated/`          | ⚠️ **Gerado por Kubb+Orval** — `types/`, `schemas/`, `hooks/<tag>/`. Nunca editar à mão.                                                                                                                       |
| `src/api/`                    | Utilitários sobre a API gerada (ex.: `free-balance-query-keys.ts`).                                                                                                                                            |
| `src/forms/`                  | Forms `upsert-*.form.tsx` (RHF + zod) + `confirm-action.tsx`, `transaction.tabs.tsx`.                                                                                                                          |
| `src/schemas/`                | Zod **de formulário** escrito à mão (`*.schema.tsx`). NÃO é tipo de API.                                                                                                                                       |
| `src/components/ui/`          | Primitivos shadcn (não editar à mão; `pnpm dlx shadcn add`).                                                                                                                                                   |
| `src/components/<categoria>/` | Componentes compostos: `cards`, `charts`, `forms`, `tables`, `stats`, `layout`, `dialogs`, `motions`, `layouts`...                                                                                             |
| `src/contexts/`               | Providers: `auth-provider`, `period-provider`, `theme-provider`, `push-provider` (layout privado), `index.tsx` (raiz).                                                                                         |
| `src/hooks/`                  | Hooks de app (`use-periods`, `use-accounts`, `use-upsert-dialog`, `use-pagination`...).                                                                                                                        |
| `src/lib/`                    | `utils.ts` (`cn()`), `number.ts` (BRL), `date.ts`, `string.ts`, `errors.ts`, `axios-instance.ts`, `routes.ts`, `env.ts`, `cookies.ts`, `firebase.ts`.                                                          |
| `src/types/`                  | Tipos de UI que não vêm da API (`pagination`, `period`, `error`).                                                                                                                                              |

`src/middleware.ts` = guarda de rota (cookie `auth_token`).

## Fluxo de um request (tela → API)

```
Componente/página
  → hook gerado (Orval): useGetX / usePostXCreate  (src/api/generated/hooks/<tag>)
  → customInstance (axios-instance.ts)              # injeta Bearer, refresh 401, formata erro
  → API back (NEXT_PUBLIC_API_URL, default :5000)
  ← envelope { data } | { success:false, error }
  → hook devolve response.data (customInstance já desembrulha .data do axios)
  → onSuccess: invalidateQueries(getGetXQueryKey())  # revalida cache
```

- Mutação sempre invalida as queries afetadas via `queryClient.invalidateQueries({ queryKey: getGetXQueryKey() })`.
- Erro de API → `customInstance` rejeita `{ status, message, data }`; tela usa `getErrorMessage` / `setFormFieldErrors`.

## Geração do contrato

```
moneyly-back (código) → openapi.json → [Kubb] tipos+Zod → [Orval] hooks React Query
```

- Configs: `kubb.config.ts` (input → `src/api/generated/{types,schemas}`), `orval.config.ts` (mode `tags-split`, client react-query, mutator = `customInstance`, `staleTime: 10000`).
- **Os dois configs apontam `../moneyly-back/openapi.json`** (repo irmão, arquivo gitignored no back). Local: gerar com `pnpm openapi:gen` no back antes de regenerar aqui. No CI, o job `contract` baixa o `openapi.json` da `main` do back (raw do GitHub, repo público), roda `pnpm generate-hooks` + prettier e falha se `src/api/generated` mudar.
- Regeneração: `pnpm generate-hooks` e `pnpm exec prettier --write src/api/generated` (kubb + orval nas versões do lockfile; o CI usa o mesmo fluxo, então rodar com outra versão do orval gera diff e quebra o job).
- **Ordem de deploy:** mudança aditiva no contrato sobe o back antes do front (o front novo chama endpoint que precisa existir em produção). O job `contract` só enxerga a `main` do back: com o back ainda não mergeado ele não acusa, e depois do merge do back ele falha até os hooks serem regenerados.
- `@kubb/plugin-zod` foi removido do `kubb.config.ts` (zod gerado não consumido + quebrava em `allOf:[{$ref},{nullable:true}]`) — forms usam `src/schemas` à mão.

## Infraestrutura

- **Providers (raiz):** `src/contexts/index.tsx` → `QueryClientProvider` > `NuqsAdapter` > `GoogleOAuthProvider` > `AuthProvider` > `ThemeProvider` > `PeriodProvider` > `PwaInstallProvider`.
- **Auth:** token em cookie `auth_token` + `refresh_token`; `auth_user` em `localStorage`. Refresh automático no interceptor 401 (com fila anti-corrida).
- **Guarda de rota:** `middleware.ts` (Edge) — sem token + rota privada → `/auth`; com token + `/auth` → `/dashboard`.
- **Período financeiro:** `PeriodProvider` + `use-periods` — seleção de período propagada como `periodId` nos GETs.
- **PWA:** metadata + ícones (`scripts/generate-pwa-icons.js`), `PwaInstallProvider` (ouve o convite de instalação uma vez, na raiz; consumir por `usePwaInstall`).
- **Push:** `PushProvider` no `PrivateLayout` (um estado só de `usePushRegistration`; consumir por `usePushNotifications`, de `@/contexts/push-provider`).
