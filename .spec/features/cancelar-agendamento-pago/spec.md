# Spec: Cancelar agendamento pago pelo app

> feature: cancelar-agendamento-pago
> status: rascunho

## Contexto

O backend passou a aceitar o cancelamento de agendamento pago com estorno
automático — mas **nenhuma tela oferece o botão**. A regra do frontend só
libera cancelar em `pending`, `confirmed` e `awaiting_payment`
(`appointment-status.util.ts:22`), e `paid` não está na lista.

O resultado é um caminho entregue que ninguém alcança: a API responde, e o
morador não tem como chegar até ela. Quem quiser desistir de um serviço já
pago continua sem saída pelo app, que era exatamente o problema a resolver.

A regra do frontend também carrega um comentário que virou mentira: *"Depois
de `paid` o cancelamento deve ser tratado fora do app (sem reembolso)"*. Isso
descreve o comportamento antigo.

**A régua precisa espelhar a do backend.** Lá, o cancelamento de um pagamento
só é aceito antes do horário agendado. Mostrar o botão depois disso produziria
um erro previsível — e botão que só dá erro é pior que botão ausente.

## Histórias

### US-016 — O morador cancela um serviço pago pelo app

Como morador que pagou por um serviço e não vai mais precisar dele, quero
cancelar pela tela de agendamentos, para não precisar negociar por fora nem
abrir contestação no cartão.

#### AC-034 — O botão aparece em agendamento pago cujo horário não chegou

- **Dado** um agendamento com pagamento confirmado e horário ainda no futuro
- **Quando** o morador abre a lista de agendamentos
- **Então** a opção de cancelar está disponível para esse agendamento

#### AC-035 — O botão não aparece depois do horário

- **Dado** um agendamento pago cujo horário já passou
- **Quando** o morador abre a lista de agendamentos
- **Então** a opção de cancelar **não** está disponível, porque o backend
  recusaria — botão que só dá erro é pior que botão ausente

#### AC-036 — O aviso de confirmação menciona a devolução

- **Dado** um agendamento pago
- **Quando** o morador aciona o cancelamento
- **Então** a confirmação informa que o valor será devolvido, e não apenas
  que a ação é irreversível

#### AC-037 — Agendamento não pago mantém o aviso atual

- **Dado** um agendamento ainda não pago
- **Quando** o morador aciona o cancelamento
- **Então** a confirmação **não** promete devolução, porque não houve
  cobrança

#### AC-038 — Concluído continua sem cancelamento

- **Dado** um agendamento já concluído
- **Quando** o morador abre a lista
- **Então** a opção de cancelar não está disponível

## Fora de escopo

- Cancelamento pelo prestador com estorno. O backend só implementou o caminho
  do morador (`cancelByCustomer`); a regra do prestador fica intocada.
- Tela de histórico de estornos.
- Aviso de prazo de compensação da devolução, que depende da política
  comercial ainda não escrita.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-020 | O `AppointmentDto` traz `scheduledDate` e `scheduledTime` com o horário local do agendamento, e comparar com o relógio do navegador é suficiente para decidir se o botão aparece. A decisão real é do backend; aqui é só evitar oferecer o que seria recusado. | aberta | — |
| ASM-021 | `scheduledTime` pode vir nulo. Sem horário, o dia inteiro conta como disponível — assumir o começo do dia esconderia o botão cedo demais. | aberta | — |
| ASM-022 | Divergência de relógio entre navegador e servidor é pequena o bastante para não importar. No limite, o pedido é recusado pelo backend e o morador vê a mensagem. | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-015 | A tela deve avisar em quantos dias o valor volta? Depende da política comercial e do meio de pagamento — prometer prazo errado gera mais atrito que não prometer. | aberta | — |
| Q-016 | Quando o horário já passou, vale mostrar o botão desabilitado com explicação, em vez de escondê-lo? Esconder é mais limpo; explicar reduz a sensação de que o app não tem a função. | aberta | — |
