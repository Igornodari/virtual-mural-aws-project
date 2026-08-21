# Tasks: Cancelar agendamento pago pelo app

> feature: cancelar-agendamento-pago

## T-005 — Regra de cancelamento pelo morador [concluida]
- Refs: US-016, AC-034, AC-035, AC-038
- Arquivos: src/app/shared/utils/appointment-status.util.ts, src/app/shared/utils/appointment-status.util.spec.ts, src/app/features/mural/customer/pipes/can-cancel-as-customer.pipe.ts, src/app/shared/components/appointments/appointment-panel/appointment-panel.component.ts
- Notas: A regra do morador passa a incluir `paid`, **condicionada ao horário
  não ter passado** — espelhando o backend, que recusa depois disso.
  A regra existente (`canCancelAppointment`) é compartilhada com o prestador,
  cujo backend NÃO ganhou estorno. Por isso a regra do morador vira função
  própria em vez de alterar a compartilhada — mudar a de todos daria ao
  prestador um botão que a API recusa.
  O comentário do pipe descreve o comportamento antigo ("sem reembolso") e
  precisa ser corrigido: virou mentira quando o estorno entrou.

## T-006 — Confirmação que menciona a devolução [concluida]
- Refs: US-016, AC-036, AC-037
- Arquivos: src/app/features/mural/appointments/appointments-page/appointments-page.component.ts, src/app/features/mural/appointments/appointments-page/appointments-page.component.spec.ts
- Notas: O diálogo de confirmação já existe; o texto passa a depender de o
  agendamento estar pago. Cancelar algo cobrado sem dizer que o dinheiro
  volta deixa o morador sem a informação que mais importa naquele momento.
