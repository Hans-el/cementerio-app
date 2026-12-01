import { Component, inject, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ModalService, ModalActivo } from '../../../../core/modal/modal.service';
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
  activeModal = inject(ModalActivo);
  private modalService = inject(ModalService);

  mensajeError: string = '';
  cargando: boolean = false;
  abrirModalAnadir() {
    const modalRef = this.modalService.open(AnadirDifuntoComponent, {
      centered: true,
      size: 'lg',
    });
    // AnadirDifunto guarda y se cierra devolviendo el fallecido creado
    // (antes se usaba un output "guardar" que no existe y lanzaba un TypeError)
    modalRef.result.then((nuevo: Fallecido) => {
      Swal.fire({
        icon: 'success',
        title: 'Difunto añadido',
        text: `${nuevo.nombre_completo} ha sido registrado correctamente.`,
        timer: 2000,
        showConfirmButton: false,
      });
    }).catch(() => {});
  }

  abrirModalEditar(): void {
    this.modalService.open(SeleccionarAccionExhumacionComponent, {
      centered: true,
      size: 'md',
    });
  }
}
