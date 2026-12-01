import { Component, inject, ChangeDetectionStrategy } from '@angular/core';

import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { EditarEspacioFallecidoComponent } from '../editar-espacio-fallecido/editar-espacio-fallecido.component';
import { TrasladoFallecidoComponent } from '../traslado-fallecido/traslado-fallecido.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-seleccionar-accion-exhumacion',
    imports: [],
    templateUrl: './seleccionar-accion-exhumacion.component.html',
    styleUrl: './seleccionar-accion-exhumacion.component.css'
})
export class SeleccionarAccionExhumacionComponent {
  activeModal = inject(NgbActiveModal);
  private modalService = inject(NgbModal);


  elegirEditarEspacio(): void {
    this.activeModal.close();
    this.modalService.open(EditarEspacioFallecidoComponent, {
      centered: true,
      size: 'lg',
    });
  }

  elegirTraslado(): void {
    this.activeModal.close();
    this.modalService.open(TrasladoFallecidoComponent, {
      centered: true,
      size: 'lg',
    });
  }
}
