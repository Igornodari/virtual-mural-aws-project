import { Pipe, PipeTransform } from '@angular/core';

import { AppointmentDto } from 'src/app/core/services/appointment-api.service';
import { canCustomerCancelAppointment } from 'src/app/shared/utils/appointment-status.util';

/**
 * Determina se o morador pode cancelar este agendamento.
 *
 * Delega para a regra única em `appointment-status.util`, que também é usada
 * pelo painel de agendamentos — duas cópias da mesma regra divergiriam.
 *
 * Regra de negócio: pode cancelar antes do pagamento, e também depois dele
 * enquanto o horário não chegar — nesse caso com estorno automático. Depois
 * do horário o backend recusa, então o botão não aparece.
 */
@Pipe({
  name: 'canCancelAsCustomer',
  standalone: true,
})
export class CanCancelAsCustomerPipe implements PipeTransform {
  transform(appointment: AppointmentDto | null | undefined): boolean {
    return canCustomerCancelAppointment(appointment);
  }
}
