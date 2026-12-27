# 05 — Telas

Levantadas com a conta fictícia "Marina Souza" e dados de teste (período 05/12–04/01). Para rota → arquivo →
endpoint, ver `../03-ui-model.md`; para catálogo de hooks, `../05-feature-catalog.md`.

## /auth — Entrar

Cartão central estreito sobre fundo escuro com círculos translúcidos flutuantes (ícones $, tendência, escudo, alvo,
usuário) animados com `float`. Logo + "Moneyly" + slogan "Saiba quanto pode gastar até receber novamente".
Só login (cadastro fechado); campos Email e Senha (olho para revelar), botão primário "Entrar", separador e "Continuar
com Google"; rodapé "Protegido por criptografia de ponta a ponta". Toast verde de sucesso.

## /dashboard — Início

Responde quanto sobra até o salário. Vermelho e verde só com significado; links de apoio em tom neutro.

- **Topo:** `Saldo Livre` (dois terços) com prazo, valor por dia e frescor, que só cita conta atrasada. Ao lado, um card
  com Entradas e Saídas e a comparação com a média embaixo de Saídas.
- **Avisos em linha:** possíveis assinaturas e "Deixe o Moneyly completo" (dispensável).
- **Faturas abertas / do período:** uma linha por fatura (data, cartão, valor), por vencimento. No período atual, a linha
  "Salário dd/mm" separa as que já saíram do Saldo Livre das que ficam para depois. Ao abrir a linha: categorias,
  parcelas previstas, limite, "Marcar como paga" e "Desfazer".
- **Suas contas:** saldo, "Guardado, fora do Saldo Livre" e "Limite disponível" ("quase no fim" a partir de 90% usado).
- **Transações recentes** com "Ver todas" e **Gastos por categoria** (cinco maiores e "Outras").

Mobile: pilha única; totais lado a lado; FAB com ações.

## /card-bills — Faturas

Responde quanto devo em cada cartão, como é cada mês, o que há na fatura e até quando vão as parcelas.

- **Topo:** "A pagar" com o total e um botão por cartão: nome, valor da fatura devida, vencimento, situação do
  fechamento e limite usado em barra e percentual. No celular, um cartão por linha.
- **Mês a mês:** uma coluna por fatura (passada em lima apagado, devida em lima cheio, prevista listrada). Rola na
  horizontal, com a escolhida à vista.
- **Detalhe da fatura:** mês, situação, valor, vencimento e variação contra a fechada anterior. Com lançamentos, barra
  e legenda por categoria, e "R$ X são parcelas", que abre a lista (compra, "3/5", valor). Sem lançamentos, as
  parcelas da fatura. "Marcar como paga" ou "Desfazer pagamento".
- **Parcelas em andamento:** uma linha por compra com valor por mês, trilha, "2 de 5 · termina em abr/27" e quanto
  falta. Concluídas recolhidas.
- **Troca de cartão:** o bloco esmaece até o novo chegar; as colunas vão aos valores novos com mola leve; detalhe e
  parcelas antigos saem antes de os novos entrarem (`SwapFade`), sem aceitar clique na saída. Trocar de mês refaz só
  o detalhe. Com `prefers-reduced-motion`, fica só o fade.

## /check-in

Ritual semanal. Área de soltar arquivos com borda tracejada ("Solte os extratos aqui ou clique para escolher —
Arquivos .ofx ou .pdf. Pode enviar vários de uma vez.") e cartão "Contas" listando cada conta com o estado
("sem dados") e o link "Corrigir saldo". Depois do envio: revisão apenas das exceções e confirmação com Saldo Livre antes
e depois (`check-in-review.tsx`; **fluxo pós-upload não capturado**).

## /transactions — Transações

Header com navegador de período, "Exportar CSV", "Fazer check-in" e "Nova transação". Filtros abaixo dos cards: tipo
"Todos", "Escolher datas", conta "Todas as contas" e "Todos os períodos" (no celular, em 3 linhas). Cards `Entradas`/`Saídas`. Tabela: Tipo (badge), Título (com ícone
de info para a descrição), Categoria, Conta (cartões marcados "(cartão)"), Valor, Criado em, Atualizado em, Ações.
Modal "Nova transação": tabs Comum/Recorrente; Tipo (Entrada | Saída, entrada em verde por padrão), Valor "R$",
Título, Categoria, Conta ou cartão ("Conta padrão"), "Mais opções", Cancelar / Criar Transação.

## /insights — Gastos

- **Quanto ainda posso gastar:** valor grande em verde, barra empilhada "Livre para gastar" × "Faturas de cartão",
  avisos com ícone (faturas somam R$ …; confiança baixa e o motivo) e "Ver o cálculo completo" recolhível.
- **Estou gastando mais que o normal?:** previsto do período, variação vs. média em vermelho, gráfico de barras
  (período selecionado em verde, anteriores em cinza, linha de média).
- **Para onde foi o dinheiro?:** barras horizontais por categoria com valor, % dos gastos e variação ("+53% vs média",
  "novo neste período").
- Assinaturas detectadas com ação "converter em recorrente" (F3/F10; não apareceu sem dados suficientes).

## /overtime — Horas Extras

Header com "Exportar", "Empresas" e "Nova hora extra". Cards `Total Horas` (azul, info) e `Total Valor` (verde). Tabela:
Empresa, Data, Horário (18:00 → 22:00), Horas, Valor, Ações, com linha "Total do mês".

## /recurring-transactions — Recorrentes

Tabela: Tipo, Título, Valor, Frequência ("Mensal (dia 6)"), Parcelas ("Recorrente"), Próxima execução, Status (badge
"Ativo"), Ações (editar, pausar/ativar, excluir). Nota de produto: recorrentes são só previsão, não geram transação.

## /accounts — Contas e cartões

Navegador de período e grade de cards por conta: ícone (banco / cartão), nome (badge "Padrão" na conta principal), tipo,
saldo atual e "desde dd/MM", entradas e saídas no período, ações editar/excluir. Cartão mostra "fecho dia 28 · vence dia
5" e a fatura do período em vermelho. Seção "Transferências do período" com "Nova transferência" e lista
(Nubank → Reserva Inter, data, descrição, valor).

## /categories — Categorias

Tabela (Nome, Criado em, Atualizado em, Ações) com paginação "Total de 16 ocorrências · 1–10 de 16". Categorias globais
não são editáveis. Botão "Nova categoria" no header.

## /profile — Perfil

Duas seções: "Informações Pessoais" (nome, e-mail, "Membro desde", somente leitura) e "Configurações Financeiras" (dia de
início e dia de fim do período, selects, botão "Salvar").

## Global

- **Sino de notificações** no header de todas as telas privadas (contador `9+`); tipos: lembrete de fatura, lembrete de
  check-in (orçamento e metas só se já existirem).
- **Instalar PWA**, **indicador offline** e **toasts** na raiz.
- **Diálogo de configuração inicial** no primeiro acesso (`initial-config-dialog`; não capturado).
