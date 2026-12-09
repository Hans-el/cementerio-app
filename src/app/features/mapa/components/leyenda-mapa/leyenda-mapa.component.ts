import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { ElementoLeyenda } from '../../models/leyenda.model';
import { SimboloLeyendaComponent } from '../simbolo-leyenda/simbolo-leyenda.component';

const CLAVE_ABIERTA = 'mapaLeyendaAbierta';

/**
 * Panel flotante con la leyenda del mapa.
 * - Siempre a la vista en escritorio y plegable (en móvil empieza plegado para no tapar el plano).
 * - Recuerda si el usuario lo dejó abierto o cerrado.
 */
@Component({
  selector: 'app-leyenda-mapa',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SimboloLeyendaComponent],
  templateUrl: './leyenda-mapa.component.html',
  host: { '(keydown.escape)': 'cerrar()' },
})
export class LeyendaMapaComponent {
  elementos = input.required<ElementoLeyenda[]>();
  cargando = input(false);
  error = input(false);
  puedeEditar = input(false);
  editar = output<void>();
  reintentar = output<void>();

  abierta = signal(this.estadoInicial());

  alternar(): void {
    this.abierta.update((v) => !v);
    this.recordar();
  }

  cerrar(): void {
    if (!this.abierta()) return;
    this.abierta.set(false);
    this.recordar();
  }

  private estadoInicial(): boolean {
    try {
      const guardado = localStorage.getItem(CLAVE_ABIERTA);
      if (guardado !== null) return guardado === '1';
    } catch {
      /* sin almacenamiento: se usa el valor por defecto */
    }
    return typeof window !== 'undefined' && window.matchMedia?.('(min-width: 768px)').matches === true;
  }

  private recordar(): void {
    try {
      localStorage.setItem(CLAVE_ABIERTA, this.abierta() ? '1' : '0');
    } catch {
      /* sin almacenamiento */
    }
  }
}
