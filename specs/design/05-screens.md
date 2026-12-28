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
- **Ver como é calculado:** botão no `Saldo Livre` (também no onboarding) que abre a janela "Como é calculado": valor,
  destino do dinheiro, explicações e o cálculo completo já aberto. Esc fecha e o foco volta ao botão.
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

Responde para onde foi o dinheiro e o que mudou de um período para o outro.

- **Topo:** "Gastou" e "Entrou" do período escolhido e, se fechado, "Sobrou" (verde) ou "Faltou" (vermelho). No aberto,
  "Previsto" no lugar da diferença, só com recorrente a cair.
- **Rio dos gastos:** uma coluna por período (até 6; até 3 abaixo de `sm`), um bloco por categoria (6 maiores e
  "Demais") e faixas que ligam a mesma categoria. "Não detalhado" e "Previsto" são tracejados. Etiquetas embaixo e "Ver
  em tabela". Tocar no nome de um período troca o período do app sem mover as colunas; período fora do seletor não
  responde.
- **Painel** (ao lado a partir de `lg`): "O que mais mudou" (com a média do período) ou "Para onde foi" (fecha a soma
  com "Outras N categorias"); a categoria aberta, com participação nos gastos, média, valor por período, até 5 lugares e o link para os lançamentos; "Demais"; "Não detalhado".
- **Navegação:** a categoria aberta fica em `?category=`. Abrir empilha uma entrada no histórico e trocar de categoria
  substitui; "‹", Esc, tocar na acesa e o voltar do celular fecham. Abaixo de `lg` o toque no gráfico traz o painel
  para a tela.
- **Possíveis assinaturas** (F3/F10), só quando há, com "Converter em recorrente".

## /overtime — Horas Extras

Header com "Exportar", "Empresas" e "Nova hora extra". Cards `Total Horas` (azul, info) e `Total Valor` (verde). Tabela:
Empresa, Data, Horário (18:00 → 22:00), Horas, Valor, Ações, com linha "Total do mês".

## /recurring-transactions — Recorrentes

Tabela: Tipo, Título, Valor, Frequência ("Mensal (dia 6)"), Parcelas ("Recorrente"), Próxima execução, Status (badge
"Ativo"), Ações (editar, pausar/ativar, excluir). Nota de produto: recorrentes são só previsão, não geram transação.

## /accounts — Contas e cartões

Responde quanto há em cada conta, de onde veio o dinheiro do período, por onde passou e onde acabou.

- **Topo:** seletor de período (no celular, no corpo) e "Nova conta". "Em contas" (com "só as contas com saldo
  informado" quando falta alguma), "Guardado" e "Faturas a pagar", sempre de agora; negativo em vermelho.
- **Contas:** um bloco por conta corrente e caixinha ativa: nome, "Padrão", saldo ou "Informar saldo", "dados até
  dd/MM" ou "sem dados" (âmbar se atrasado) ou o percentual do CDI. Tocar abre a conta no gráfico e marca o bloco.
  Editar e remover (a padrão não tem), em "⋯" no celular. Duas colunas no celular.
- **Caminho do dinheiro:** fluxo da esquerda para a direita, faixa na largura do valor, em cinco níveis: Tudo
  (Entrou → contas → Faturas e Gastos), Entrou (categorias → contas), Gastos (contas → 7 maiores categorias e
  "Demais"), Faturas (contas → uma por fatura paga, com o aviso de que as marcadas à mão não aparecem) e uma conta
  (entradas e origens → conta → 5 maiores categorias, "Demais", Faturas e destinos). Uma linha de dica embaixo diz
  origem, destino, valor e percentual da faixa sob o mouse ou o foco.
- **Navegação:** nome com "›" abre o nível; faixa, categoria, fatura ou "Demais" selecionam e apagam o resto. "‹", a
  trilha, o voltar do navegador e Esc sobem (Esc desfaz antes a seleção). Depois de mudar de nível o foco vai para
  "Voltar" ou, em Tudo, para o nome de origem. Trocar de período mantém o nível. A trilha fica numa linha só: os
  nomes encolhem e, abaixo de `sm`, fica "Tudo › … › nível atual". Nome cortado mantém "(removida)", que vai para baixo
  dele na trilha do celular, no gráfico estreito e ao lado da barra. Abaixo de `lg` cada nome do gráfico tem ao menos
  44 px de altura de toque. Tecla presa vale um toque só.
- **Painel** (ao lado a partir de `lg`; abaixo disso, sob o gráfico, rolando até ele): sem seleção, "Entrou" e "Saiu"
  com a diferença (ou o total do nível) e "Maiores caminhos" (6; 5 no celular; "Mais N caminhos"). Em Tudo, "N
  transferências no período" lista todas; "Transferir" em Tudo e na conta. Na conta, "Editar conta", "saldo desde
  dd/MM", "R$ X já estavam na conta" e, na caixinha, o rendimento estimado. Com seleção, valor, percentual e o
  conteúdo: categorias, os 8 maiores lançamentos com "Ver em Transações" (um por conta), transferências com remover,
  ou faturas com "Ver em Faturas".
- **Cartões:** um por cartão ativo: medidor do limite usado (ou "Informar limite"), fatura devida e "fecha dia X ·
  vence dia Y". Tocar abre o cartão em Faturas. Editar e remover à parte.
- **Estados:** contas, faturas e gráfico carregam e falham em separado, com esqueleto e "Tentar de novo"; falha ao
  atualizar mantém o que está na tela. Contas e cartões vêm do mesmo pedido e do mesmo aviso. Sem conta, convite
  para cadastrar. Sem movimento, "Nada por aqui neste período" e, no período atual com extrato atrasado, até quando
  vão os dados e "Fazer check-in". Trocando de período, o gráfico esmaece e não aceita clique.
- **Movimento:** ao mudar de nível as faixas se desenham (0,5 s) e o painel troca com `SwapFade`; com
  `prefers-reduced-motion`, fica só o fade.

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
