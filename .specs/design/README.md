# Design — Moneyly

Levantamento do design da aplicação, feito em 2026-12-09 a partir do código (`moneyly-front`) e das telas rodando
(tema escuro e claro, desktop 1440 px e mobile 375 px, com conta e dados fictícios). Serve de contexto para decisões de
UI e como base para um redesenho: **descreve o que existe hoje, inclusive as inconsistências** (`06-findings.md`).

> Não existe Figma nem design system formal. Os comentários "design system §02 / §08" no `globals.css` referenciam um
> documento que não está no repositório. Este diretório passa a ser a fonte de verdade de design.

## Índice

| Arquivo                                              | Conteúdo                                                                                                                                            |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-principles.md](01-principles.md)                 | Produto, público, tom e princípios de UI que o código já pratica                                                                                    |
| [02-foundations.md](02-foundations.md)               | Cor, tipografia, espaçamento, raio, elevação, movimento, ícones, tema                                                                               |
| [03-components.md](03-components.md)                 | Componentes: variantes, uso e arquivo de origem                                                                                                     |
| [04-layout-patterns.md](04-layout-patterns.md)       | Shell do app, navegação, responsividade, anatomia de página e estados                                                                               |
| [05-screens.md](05-screens.md)                       | Uma seção por tela: objetivo, blocos, estados                                                                                                       |
| [06-findings.md](06-findings.md)                     | Inconsistências medidas no código e direção proposta                                                                                                |
| [07-glossary.md](07-glossary.md)                     | Termos de UI e de domínio em pt-BR                                                                                                                  |
| [08-target-palette.md](08-target-palette.md)         | **Decisão:** paleta alvo lima sobre preto, contraste, regras de uso e mapa de tokens                                                                |
| [11-auditoria.md](11-auditoria.md)                   | **Auditoria:** toda superfície do app (telas, diálogos, menus, PWA, PDF, push, gráficos) com estado no redesign, cores fora de token e bugs achados |
| [10-style-guide.md](10-style-guide.md)               | **Manual de estilo (alvo):** cores, tipografia e componentes com medidas, mapa para `globals.css` e regras; par visual no canvas                    |
| [09-redesign-decisions.md](09-redesign-decisions.md) | **Decisão:** redesign das telas (canvas), paginação fixa com itens por página, propostas novas e pendências                                         |

## Stack visual (resumo)

Next.js 15 (App Router) · React 19 · Tailwind CSS v4 (`@theme` em `src/app/globals.css`) · shadcn/ui (estilo `default`,
base `neutral`, ícones Lucide) · Radix UI · framer-motion · Recharts (+ componentes `evilcharts`) · Sonner (toasts) ·
`next-themes` (claro/escuro) · fonte Outfit.

## Como foi levantado

- Código: `globals.css`, `components/ui`, `components/{cards,stats,layout,forms,tables,...}`, `navigation.ts`.
- Telas: Início, Gastos, Transações, Check-in, Horas Extras, Recorrentes, Contas e cartões, Categorias, Perfil,
  modal "Nova transação", tema claro e mobile.
- Não coberto: tela `/auth` em detalhe, fluxo completo do Check-in com extrato importado, onboarding
  (`initial-config-dialog`), PDF/CSV exportados, estados de erro e vazio de todas as telas.

## Manutenção

Mudou token, componente ou padrão de tela → atualizar o arquivo correspondente. Corrigiu um item de `06-findings.md` →
marcar como resolvido com o commit.
