import { CanCancelAsCustomerPipe } from './can-cancel-as-customer.pipe';
import { AppointmentDto } from 'src/app/core/services/appointment-api.service';

describe('CanCancelAsCustomerPipe', () => {
  let pipe: CanCancelAsCustomerPipe;

  beforeEach(() => {
    pipe = new CanCancelAsCustomerPipe();
  });

  it('deve retornar false para null', () => {
    expect(pipe.transform(null)).toBe(false);
  });

  it('deve retornar false para undefined', () => {
    expect(pipe.transform(undefined)).toBe(false);
  });

  it.each(['pending', 'confirmed', 'awaiting_payment'] as const)(
    'deve retornar true para status "%s"',
    (status) => {
      const appt = { status } as AppointmentDto;
      expect(pipe.transform(appt)).toBe(true);
    },
  );

  it.each(['completed', 'cancelled'] as const)(
    'deve retornar false para status "%s"',
    (status) => {
      const appt = { status } as AppointmentDto;
      expect(pipe.transform(appt)).toBe(false);
    },
  );

  // ── Cancelamento de agendamento pago ────────────────────────────────────
  // feature cancelar-agendamento-pago
  //
  // Antes `paid` retornava false, o que deixava o estorno do backend
  // inalcançável pela interface. Agora depende do horário.

  it('permite cancelar agendamento pago antes do horário @spec:AC-034', () => {
    const appt = {
      status: 'paid',
      scheduledDate: '2099-01-15',
      scheduledTime: '09:00',
    } as AppointmentDto;

    expect(pipe.transform(appt)).toBe(true);
  });

  it('não permite cancelar agendamento pago depois do horário @spec:AC-035', () => {
    const appt = {
      status: 'paid',
      scheduledDate: '2020-01-15',
      scheduledTime: '09:00',
    } as AppointmentDto;

    expect(pipe.transform(appt)).toBe(false);
  });
});
