# 07 — Glossário de termos

Termos como aparecem na interface (pt-BR) e o conceito por trás. Invariantes de domínio ficam em
`../../../docs/specs/02-shared-domain.md` (raiz do workspace). Regra de escrita proposta: **sentence case**, um termo por
conceito.

| Termo na UI                          | Conceito                                                                                      | Observação                                                              |
| ------------------------------------ | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Saldo Livre**                      | Quanto pode ser gasto até o próximo pagamento, depois de recorrentes, faturas e comprometidos | Número central. "Livre para gastar hoje, até dd/MM" em Gastos           |
| **Confiança** (baixa/média/alta)     | Quão completo é o dado que alimenta o Saldo Livre                                             | Baixa quando falta salário, saldo inicial ou extrato                    |
| **Frescor** (das contas)             | Há quanto tempo o saldo da conta foi atualizado ("desde 05/11", "sem dados")                  | Mostrado em Início e Check-in                                           |
| **Já comprometido depois**           | Valores previstos após o próximo pagamento que já têm destino                                 |                                                                         |
| **Próximo pagamento**                | Salário + horas extras esperados                                                              |                                                                         |
| **Período** (financeiro)             | Janela de dias configurada no perfil (ex.: dia 5 a dia 4)                                     | Não é mês civil. Rótulo "Dezembro 2026 - Janeiro 2027", badge **Atual** |
| **Check-in**                         | Rotina semanal: enviar extratos e faturas, revisar exceções, confirmar                        | Rota `/check-in`. Escrever "Check-in"                                   |
| **Extrato**                          | Arquivo `.ofx`/`.pdf` do banco                                                                | Aceita vários de uma vez                                                |
| **Exceção**                          | Item do extrato que precisa de revisão manual                                                 |                                                                         |
| **Corrigir saldo / Informar saldo**  | Definir o saldo inicial de uma conta                                                          |                                                                         |
| **Conta** / **Cartão**               | Conta corrente ou cartão de crédito                                                           | Cartão tem fecho, vencimento e limite                                   |
| **Conta principal** (badge "Padrão") | Conta usada quando nenhuma é escolhida                                                        | Hoje aparece como "principal" e "padrão"                                |
| **Fatura**                           | Valor do cartão no período; "vence dia N"                                                     | Estados: Pendente, Paga ("Marcar como paga")                            |
| **Entrada** / **Saída**              | Transação de receita / despesa                                                                | Totais: "Entradas totais", "Gastos totais"                              |
| **Transação**                        | Lançamento único                                                                              | Tabs "Comum" e "Recorrente" no formulário                               |
| **Recorrente**                       | Regra de lançamento que se repete (diário/semanal/mensal/anual)                               | Só previsão, não gera transação                                         |
| **Categoria**                        | Classificação de transação; **global** (fixa) ou própria                                      | Global não edita nem exclui                                             |
| **Transferência**                    | Movimento entre contas próprias                                                               | Não conta como entrada/saída                                            |
| **Horas extras**                     | Renda variável por hora de uma **Empresa**                                                    | Mês civil; não gera transação                                           |
| **Empresa**                          | Quem paga a hora extra, com valor da hora                                                     | Botão "Empresas"                                                        |
| **Assinatura** (detectada)           | Gasto repetido que parece assinatura                                                          | Pode virar Recorrente                                                   |
| **Gastos**                           | Tela de análise (`/insights`)                                                                 | Rótulo ≠ rota                                                           |
| **Média**                            | Média dos períodos anteriores com lançamentos                                                 | Base de "+53% vs média"                                                 |
| **Atual**                            | Badge do período corrente                                                                     |                                                                         |
| **Ativo / Pausado**                  | Estado de um recorrente                                                                       |                                                                         |
