# 01 — Produto e princípios

## Produto

**Moneyly — salário sob controle.** Copiloto financeiro para pessoas assalariadas que também têm renda variável (horas
extras, freelas). Promessa da marca: _"Saiba quanto pode gastar até receber novamente"._

O número central é o **Saldo Livre**: quanto ainda pode ser gasto até o próximo pagamento, depois de descontar contas
recorrentes, faturas de cartão e o que já está comprometido. Todo o resto da interface existe para alimentar, explicar ou
corrigir esse número.

## Público e contexto de uso

- Pessoa assalariada, pt-BR, fuso `America/Sao_Paulo`, moeda BRL.
- Uso curto e frequente (consultar o saldo) mais um ritual semanal (check-in com extratos).
- Mobile e desktop com o mesmo peso: o app é PWA instalável (`manifest.json`, `display: standalone`) e tem navegação
  própria para celular.

## Tom de voz (observado nos textos da interface)

- Direto, em segunda pessoa informal, sem jargão financeiro: "Quanto ainda posso gastar", "Estou gastando mais que o
  normal?", "Para onde foi o dinheiro?", "Deixe o Moneyly completo".
- Títulos de seção de **Gastos** são perguntas que o usuário faria.
- Botões são verbos no infinitivo: "Fazer check-in", "Registrar horas", "Marcar como paga", "Corrigir saldo".
- Estados incertos são ditos com franqueza: "Confiança baixa", "Nenhum dado importado ainda", "sem dados".

## Princípios que o código já pratica

1. **Um número principal por tela.** Saldo Livre no Início e em Gastos; totais no topo das listas.
2. **Transparência do cálculo.** Todo valor derivado tem rota para a explicação ("Ver como é calculado" abre a janela no próprio cartão).
3. **Confiança explícita.** O Saldo Livre mostra nível de confiança (baixa/média/alta) e o frescor das contas.
4. **Cor tem significado fixo.** Verde = entrada/ok; vermelho = saída/crítico; azul = informativo; a cor nunca é o único
   sinal (ícone, texto "Entrada/Saída", sinal do valor acompanham).
5. **Dinheiro é tipografia tabular.** Valores usam `tabular-nums`, formatados só na borda
   (`FN_UTILS_NUMBERS.formatCurrency(cents)`); a conta é feita em centavos inteiros.
6. **Período financeiro ≠ mês civil.** Quase toda tela é filtrada pelo período selecionado
   ("Dezembro 2026 - Janeiro 2027", badge "Atual") por meio do `PeriodNavigator`.
7. **Acessibilidade como requisito.** Teste automático de contraste dos tokens (`src/app/theme-contrast.test.ts`),
   `role="alert"` em erros, `aria-label` em skeletons, anel de foco visível, alvo mínimo de 36–40 px.
8. **Carregando nunca é vazio.** Skeletons com o mesmo formato do conteúdo; valores entram com fade curto.
9. **Ação primária única e verde.** Um botão `default` (verde da marca) por contexto; ações secundárias em outline.

## Não-objetivos visíveis

Orçamentos e metas existem no back, mas o front não os usa (decisão registrada em `03-ui-model.md`). Não há página de
marketing: `/` mostra apenas a tela de carregamento e o guard encaminha; a primeira tela de verdade é o login.
