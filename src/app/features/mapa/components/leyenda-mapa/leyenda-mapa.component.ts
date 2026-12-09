import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ElementoLeyenda } from '../../models/leyenda.model';
import { SimboloLeyendaComponent } from '../simbolo-leyenda/simbolo-leyenda.component';

/**
 * Panel con la leyenda del mapa. Se abre y se cierra desde el botón "Leyenda" de la barra
 * de herramientas del mapa (quien lo usa decide si se ve).
 */
@Component({
  selector: 'app-leyenda-mapa',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SimboloLeyendaComponent],
  templateUrl: './leyenda-mapa.component.html',
  host: { '(keydown.escape)': 'cerrar.emit()' },
})
export class LeyendaMapaComponent {
  elementos = input.required<ElementoLeyenda[]>();
  cargando = input(false);
  error = input(false);
  puedeEditar = input(false);
  editar = output<void>();
  reintentar = output<void>();
  cerrar = output<void>();
}
