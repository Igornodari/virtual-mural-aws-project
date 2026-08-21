import { AppointmentDto, AppointmentStatus } from 'src/app/core/services/appointment-api.service';

export const BLOCKING_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  'confirmed',
  'awaiting_payment',
  'paid',
  'completed',
];

export function isBlockingAppointmentStatus(status: AppointmentStatus): boolean {
  return BLOCKING_APPOINTMENT_STATUSES.includes(status);
}

export function canPayAppointment(appointment: AppointmentDto | null | undefined): boolean {
  return appointment?.status === 'confirmed' || appointment?.status === 'awaiting_payment';
}

export function canConfirmAppointment(appointment: AppointmentDto | null | undefined): boolean {
  return appointment?.status === 'pending';
}

export function canCancelAppointment(appointment: AppointmentDto | null | undefined): boolean {
  // awaiting_payment incluído: provider pode cancelar se cliente nunca efetuar o pagamento
  //
  // `paid` NÃO entra aqui de propósito: esta regra é compartilhada com o
  // prestador, e o backend só implementou estorno no caminho do morador
  // (`cancelByCustomer`). Incluir aqui daria ao prestador um botão que a API
  // recusa. A regra do morador é `canCustomerCancelAppointment`.
  return (
    appointment?.status === 'pending' ||
    appointment?.status === 'confirmed' ||
    appointment?.status === 'awaiting_payment'
  );
}

/**
 * O horário do agendamento já passou?
 *
 * Espelha `hasAppointmentDateTimePassed` do backend. Sem horário definido, o
 * dia inteiro conta como disponível — assumir o começo do dia esconderia o
 * botão cedo demais para quem agendou para hoje.
 */
export function hasAppointmentPassed(
  appointment: AppointmentDto | null | undefined,
): boolean {
  if (!appointment?.scheduledDate) return false;

  const hora = appointment.scheduledTime || '23:59';
  const quando = new Date(`${appointment.scheduledDate}T${hora}:00`);

  if (Number.isNaN(quando.getTime())) return false;

  return quando.getTime() <= Date.now();
}

/**
 * O morador pode cancelar este agendamento?
 *
 * Diferente da regra do prestador em um ponto: agendamento **pago** pode ser
 * cancelado, com estorno automático — mas só antes do horário. Depois dele o
 * serviço pode ter sido prestado, e o backend recusa. Mostrar o botão nesse
 * caso produziria um erro previsível, e botão que só dá erro é pior que
 * botão ausente.
 */
export function canCustomerCancelAppointment(
  appointment: AppointmentDto | null | undefined,
): boolean {
  if (!appointment) return false;

  if (appointment.status === 'paid') {
    return !hasAppointmentPassed(appointment);
  }

  return canCancelAppointment(appointment);
}

export function canCompleteAppointment(appointment: AppointmentDto | null | undefined): boolean {
  return appointment?.status === 'paid';
}
