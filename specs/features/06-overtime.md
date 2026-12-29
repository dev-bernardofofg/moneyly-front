---
tipo: feature
status: concluida
lado: front
---

# F7 (Front): Horas extras em ritmo e plantões

Espelha `moneyly-back/specs/features/06-overtime.md`. A tela responde quanto o mês rendeu, se é mais ou menos que antes e quando o dinheiro cai, e deixa registrar um plantão a partir do dia.

## Rota

`/overtime` → `src/app/(routes)/(private)/overtime/page.tsx`

## Mês civil

A tela anda por mês civil (`month`/`year` do registro, no fuso de São Paulo), com navegador próprio. Não usa o período financeiro. As horas do mês M são pagas no salário do mês M+1.

## Dados

| Hook                     | Endpoint                 | Uso                                                      |
| ------------------------ | ------------------------ | -------------------------------------------------------- |
| `useOvertimeRecords`     | `GET /overtime/`         | Histórico inteiro, sem mês, `limit=100`, página a página |
| `useCompanies`           | `GET /companies`         | Nomes, taxas e quais foram removidas                     |
| `useGetOverviewForecast` | `GET /overview/forecast` | `freeBalance.nextPayment`                                |
| `getOvertimeExport`      | `GET /overtime/export`   | CSV do mês visto, com a empresa do filtro                |
| `useDeleteOvertimeId`    | `DELETE /overtime/:id`   | Invalida horas extras, resumo e Saldo Livre              |
| `usePost/PutOvertime`    | `POST` e `PUT /overtime` | No formulário, com as mesmas invalidações                |

- `GET /overtime/summary` não é mais usado pela tela.
- Trocar de mês ou de filtro não faz requisição.
- Uma página que falha vira erro com "Tentar de novo": nunca um total parcial.
- Editar ou remover empresa também recarrega o histórico, porque o plantão carrega o nome dela.

## Tela

A barra do topo tem o navegador de mês, "Exportar", "Empresas" e "Nova hora extra" (abaixo de 997 px as ações vão para o FAB; lá "Exportar" abre um diálogo com PDF e CSV). De 997 a 1279 px "Exportar" e "Empresas" mostram só o ícone. Abaixo: as abas **Ritmo** e **Plantões N**, o resumo da lista (só em Plantões) e o chip do filtro. No celular (abaixo de 768 px) o navegador de mês é a primeira linha do corpo.

### Ritmo

| Bloco         | Arquivo                    | Mostra                                                                                       |
| ------------- | -------------------------- | -------------------------------------------------------------------------------------------- |
| Medidor       | `overtime-gauge-panel.tsx` | Valor, horas e dias; fração do maior mês; comparação com o mês anterior (até aqui, no atual) |
| Empresas      | `company-blocks.tsx`       | Só com 2 ou mais no mês; um toque filtra, o segundo limpa                                    |
| Pagamento     | `payment-note.tsx`         | "Cai em", "Entra no salário de" ou "Entrou no salário de"                                    |
| Ritmo do mês  | `rhythm-panel.tsx`         | Horas somadas dia a dia contra o mês anterior e a média; uma barra por dia                   |
| Mês a mês     | `month-columns-panel.tsx`  | 8 colunas; tocar troca o mês                                                                 |
| Calendário    | `shift-calendar-panel.tsx` | Semana começa na segunda; intensidade por horas; ponto com 2 ou mais plantões                |
| Dia escolhido | `day-panel.tsx`            | Plantões do dia, editar, remover, "Ver na lista" e "Registrar neste dia"                     |

Ordem abaixo de 768 px: medidor, calendário, dia, gráfico, mês a mês. Acima: medidor, gráfico, mês a mês, calendário e dia. A ordem é a do DOM, sem `order` do CSS. O medidor fica ao lado do gráfico a partir de 997 px; os três blocos de baixo dividem uma linha a partir de 1280 px.

### Plantões

`overtime.table.tsx` sobre os registros do mês já carregados, com a paginação atual. O rodapé diz "Total do mês" ou "Total do mês · {empresa}". O dia escolhido por toque fica destacado e a lista abre na página dele. Mês vazio oferece registrar.

## Regras

- Dinheiro em centavos. Minutos de um registro: `round(hoursWorked × 60)`. Na tela, "49h30"; a forma "49h 30min" fica em nome acessível, tabela e exportação.
- O maior mês olha todo o histórico; o gráfico, a média e as colunas olham 8 meses. A média só aparece com 2 ou mais meses com plantão.
- O filtro de empresa vale para medidor, gráficos, calendário, dia, tabela, total e exportação. Volta para todas quando o mês visto não tem a empresa ou quando a empresa filtrada é removida, e não volta sozinho. Empresa removida aparece como "(removida)" e continua filtrável; o chip sempre limpa.
- Sem salário cadastrado ou com o forecast em erro, a tela não inventa valor: diz só em qual salário as horas entram.
- A prévia do formulário usa a taxa congelada do registro enquanto a empresa não muda.

## Fora

- Endpoint e migration. O PDF não foi redesenhado.
