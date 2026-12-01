import { Component, inject, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Fallecido } from '../../models/fallecido.models';
import { AnadirDifuntoComponent } from '../anadir-difunto/anadir-difunto.component';
import Swal from 'sweetalert2';
import { SeleccionarAccionExhumacionComponent } from '../seleccionar-accion-exhumacion/seleccionar-accion-exhumacion.component';
import { EditarEspacioFallecidoComponent } from '../editar-espacio-fallecido/editar-espacio-fallecido.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-gestion-difuntos',
    imports: [FormsModule],
    templateUrl: './gestion-difuntos.component.html',
    styleUrls: ['./gestion-difuntos.component.css']
})
export class GestionDifuntosComponent {
  activeModal = inject(NgbActiveModal);
  private modalService = inject(NgbModal);

  mensajeError: string = '';
  cargando: boolean = false;
  abrirModalAnadir() {
    const modalRef = this.modalService.open(AnadirDifuntoComponent, {
      centered: true,
      size: 'lg',
    });
    modalRef.componentInstance.guardar.subscribe((nuevo: Fallecido) => {
      Swal.fire({
        icon: 'success',
        title: 'Difunto añadido',
        text: `${nuevo.nombre_completo} ha sido registrado correctamente.`,
        timer: 2000,
        showConfirmButton: false,
      });
    });
  }

  abrirModalEditar(): void {
    this.modalService.open(SeleccionarAccionExhumacionComponent, {
      centered: true,
      size: 'md',
    });
  }
}
