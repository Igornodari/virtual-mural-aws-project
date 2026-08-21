import {
  BLOCKING_APPOINTMENT_STATUSES,
  isBlockingAppointmentStatus,
  canPayAppointment,
  canConfirmAppointment,
  canCancelAppointment,
  canCompleteAppointment,
  canCustomerCancelAppointment,
  hasAppointmentPassed,
} from './appointment-status.util';
import { AppointmentDto, AppointmentStatus } from 'src/app/core/services/appointment-api.service';

function makeAppointment(status: AppointmentStatus): AppointmentDto {
  return {
    id: 'appt1',
    serviceId: 'svc1',
    customerId: 'cust1',
    scheduledDate: '2024-01-15',
    scheduledDay: 'monday',
    status,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };
}

describe('appointment-status.util', () => {
  describe('BLOCKING_APPOINTMENT_STATUSES', () => {
    it('should contain confirmed, awaiting_payment, paid and completed', () => {
      expect(BLOCKING_APPOINTMENT_STATUSES).toContain('confirmed');
      expect(BLOCKING_APPOINTMENT_STATUSES).toContain('awaiting_payment');
      expect(BLOCKING_APPOINTMENT_STATUSES).toContain('paid');
      expect(BLOCKING_APPOINTMENT_STATUSES).toContain('completed');
    });

    it('should not contain pending or cancelled', () => {
      expect(BLOCKING_APPOINTMENT_STATUSES).not.toContain('pending');
      expect(BLOCKING_APPOINTMENT_STATUSES).not.toContain('cancelled');
    });
  });

  describe('isBlockingAppointmentStatus', () => {
    it.each(['confirmed', 'awaiting_payment', 'paid', 'completed'] as AppointmentStatus[])(
      'should return true for %s',
      (status) => {
        expect(isBlockingAppointmentStatus(status)).toBe(true);
      },
    );

    it.each(['pending', 'cancelled'] as AppointmentStatus[])(
      'should return false for %s',
      (status) => {
        expect(isBlockingAppointmentStatus(status)).toBe(false);
      },
    );
  });

  describe('canPayAppointment', () => {
    it('should return true when status is confirmed', () => {
      expect(canPayAppointment(makeAppointment('confirmed'))).toBe(true);
    });

    it('should return true when status is awaiting_payment', () => {
      expect(canPayAppointment(makeAppointment('awaiting_payment'))).toBe(true);
    });

    it.each(['pending', 'paid', 'cancelled', 'completed'] as AppointmentStatus[])(
      'should return false for %s',
      (status) => {
        expect(canPayAppointment(makeAppointment(status))).toBe(false);
      },
    );

    it('should return false for null', () => {
      expect(canPayAppointment(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(canPayAppointment(undefined)).toBe(false);
    });
  });

  describe('canConfirmAppointment', () => {
    it('should return true when status is pending', () => {
      expect(canConfirmAppointment(makeAppointment('pending'))).toBe(true);
    });

    it.each(['confirmed', 'awaiting_payment', 'paid', 'cancelled', 'completed'] as AppointmentStatus[])(
      'should return false for %s',
      (status) => {
        expect(canConfirmAppointment(makeAppointment(status))).toBe(false);
      },
    );

    it('should return false for null', () => {
      expect(canConfirmAppointment(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(canConfirmAppointment(undefined)).toBe(false);
    });
  });

  describe('canCancelAppointment', () => {
    it.each(['pending', 'confirmed', 'awaiting_payment'] as AppointmentStatus[])(
      'should return true for %s',
      (status) => {
        expect(canCancelAppointment(makeAppointment(status))).toBe(true);
      },
    );

    it.each(['paid', 'cancelled', 'completed'] as AppointmentStatus[])(
      'should return false for %s',
      (status) => {
        expect(canCancelAppointment(makeAppointment(status))).toBe(false);
      },
    );

    it('should return false for null', () => {
      expect(canCancelAppointment(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(canCancelAppointment(undefined)).toBe(false);
    });
  });

  describe('canCompleteAppointment', () => {
    it('should return true when status is paid', () => {
      expect(canCompleteAppointment(makeAppointment('paid'))).toBe(true);
    });

    it.each(['pending', 'confirmed', 'awaiting_payment', 'cancelled', 'completed'] as AppointmentStatus[])(
      'should return false for %s',
      (status) => {
        expect(canCompleteAppointment(makeAppointment(status))).toBe(false);
      },
    );

    it('should return false for null', () => {
      expect(canCompleteAppointment(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(canCompleteAppointment(undefined)).toBe(false);
    });
  });
});

// ── Cancelamento pelo morador ────────────────────────────────────────────────
// feature cancelar-agendamento-pago
//
// O backend passou a aceitar cancelamento de agendamento pago com estorno,
// mas a regra do frontend não mostrava o botão — caminho entregue e
// inalcançável.

describe('canCustomerCancelAppointment', () => {
  const FUTURO = '2099-01-15';
  const PASSADO = '2020-01-15';

  function agendamento(
    status: AppointmentStatus,
    scheduledDate: string,
    scheduledTime?: string | null,
  ): AppointmentDto {
    return {
      ...makeAppointment(status),
      scheduledDate,
      scheduledTime,
    } as AppointmentDto;
  }

  it('permite cancelar agendamento pago antes do horário @spec:AC-034', () => {
    expect(
      canCustomerCancelAppointment(agendamento('paid', FUTURO, '09:00')),
    ).toBe(true);
  });

  it('não permite cancelar agendamento pago depois do horário @spec:AC-035', () => {
    expect(
      canCustomerCancelAppointment(agendamento('paid', PASSADO, '09:00')),
    ).toBe(false);
  });

  it('considera o dia inteiro quando não há horário definido @spec:AC-034', () => {
    // assumir o começo do dia esconderia o botão cedo demais para quem
    // agendou para hoje
    expect(
      canCustomerCancelAppointment(agendamento('paid', FUTURO, null)),
    ).toBe(true);
  });

  it('mantém o cancelamento antes do pagamento @spec:AC-034', () => {
    for (const status of ['pending', 'confirmed', 'awaiting_payment'] as const) {
      expect(
        canCustomerCancelAppointment(agendamento(status, FUTURO, '09:00')),
      ).toBe(true);
    }
  });

  it('não permite cancelar agendamento concluído @spec:AC-038', () => {
    expect(
      canCustomerCancelAppointment(agendamento('completed', FUTURO, '09:00')),
    ).toBe(false);
  });

  it('não permite cancelar agendamento já cancelado @spec:AC-038', () => {
    expect(
      canCustomerCancelAppointment(agendamento('cancelled', FUTURO, '09:00')),
    ).toBe(false);
  });

  it('trata agendamento ausente sem quebrar @spec:AC-038', () => {
    expect(canCustomerCancelAppointment(null)).toBe(false);
    expect(canCustomerCancelAppointment(undefined)).toBe(false);
  });

  it('não dá ao prestador o botão que a API recusa @spec:AC-035', () => {
    // canCancelAppointment é a regra compartilhada; o backend só implementou
    // estorno no caminho do morador
    expect(canCancelAppointment(agendamento('paid', FUTURO, '09:00'))).toBe(
      false,
    );
  });
});

describe('hasAppointmentPassed', () => {
  it('reconhece horário passado @spec:AC-035', () => {
    expect(
      hasAppointmentPassed({
        ...makeAppointment('paid'),
        scheduledDate: '2020-01-15',
        scheduledTime: '09:00',
      } as AppointmentDto),
    ).toBe(true);
  });

  it('reconhece horário futuro @spec:AC-034', () => {
    expect(
      hasAppointmentPassed({
        ...makeAppointment('paid'),
        scheduledDate: '2099-01-15',
        scheduledTime: '09:00',
      } as AppointmentDto),
    ).toBe(false);
  });

  it('não considera passado quando a data é inválida @spec:AC-034', () => {
    expect(
      hasAppointmentPassed({
        ...makeAppointment('paid'),
        scheduledDate: 'data-invalida',
        scheduledTime: '09:00',
      } as AppointmentDto),
    ).toBe(false);
  });
});
