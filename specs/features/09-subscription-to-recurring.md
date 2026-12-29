---
tipo: feature
status: concluida
lado: front
---

# F10 (Front) — Converter Assinatura Detectada em Recorrente

**Status:** substituído. O botão "Converter em recorrente" saiu junto com o bloco de Gastos, e o front não chama mais
`POST /recurring-transactions/from-subscription`; a rota continua no back por causa do front antigo em cache.

## No lugar

- `/recurring-transactions` lista as sugestões (`GET /recurring-transactions/suggestions`): a pessoa marca, ajusta o
  valor e cadastra tudo de uma vez (`POST /recurring-transactions/from-suggestions`, tudo ou nada, uma `idempotencyKey`
  por item).
- Invalida `recurringDataQueryKeys()` (`src/api/recurring-data-query-keys.ts`): recorrentes, sugestões, Gastos
  (`insights` e lugares) e Saldo Livre. A mesma lista vale para criar, editar, pausar, reativar e excluir recorrente.
