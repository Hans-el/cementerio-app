import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ModalService, ModalActivo } from '../../../../core/modal/modal.service';
import { FormsModule } from '@angular/forms';

import { EditarEspaciosComponent } from '../editar-espacios/editar-espacios.component';
import { AnadirManzanaComponent } from '../anadir-manzana/anadir-manzana.component';
import { AnadirBovedaComponent } from '../anadir-bloque/anadir-boveda.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-gestion-bovedas',
    imports: [FormsModule],
    templateUrl: './gestion-bovedas.component.html',
    styleUrl: './gestion-bovedas.component.css'
})
export class GestionBovedasComponent {
  activeModal = inject(ModalActivo);
  private modalService = inject(ModalService);

  cedula: string = '';
  mensajeError: string | null = null; // Mensaje de error si no se encuentra nada
  cedulaInvalida: boolean = false; //para validar que la cédula tenga 10 dígitos
  cargando: boolean = false;

  //Funciones para abrir los modales correspondientes a cada botón
  //1. Abrimos el modal de añadir manzana
  abrirModalAnadirManzana(): void {
    const modalRef = this.modalService.open(AnadirManzanaComponent);
    // Cerrar el modal sin guardar rechaza la promesa: no es un error
    modalRef.result.catch(() => {});
  }
  //2. Abrimos el modal de añadir bloques
  abrirModalAnadirBloque(): void {
    const modalRef = this.modalService.open(AnadirBovedaComponent);
    // Cerrar el modal sin guardar rechaza la promesa: no es un error
    modalRef.result.catch(() => {});
  }
  //3. Abrimos el modal de editar espacios
  abrirModalEditarEspacio() {
    const modalRef = this.modalService.open(EditarEspaciosComponent, {
      size: 'lg',
    });
    // Cerrar el modal sin guardar rechaza la promesa: no es un error
    modalRef.result.catch(() => {});
  }
}
