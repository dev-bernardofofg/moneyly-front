---
tipo: feature
status: concluida
lado: front
---

# F3 (Front) — Detector de Assinaturas

**Status:** Done. Espelha `moneyly-back/specs/features/03-subscription-detector.md`.
Contrato: `GET /transactions/subscriptions` → `SubscriptionCandidate[]`.

## UI

O bloco "Possíveis assinaturas" saiu de `/insights`. O que se repete é sugerido em `/recurring-transactions`
(`GET /recurring-transactions/suggestions`), com entradas e saídas, e cadastrado em lote. O front não chama mais
`GET /transactions/subscriptions`; a rota continua no back por causa do front antigo em cache.
