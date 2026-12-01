import Swal from 'sweetalert2';
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { ModalService, ModalActivo } from '../../../core/modal/modal.service';
import { Input } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { SectoresService } from '../../../features/espacios/services/sectores.service';
import { ManzanasService } from '../../../features/espacios//services/manzanas.service';
import { BloquesService } from '../../../features/espacios//services/bloques.service';
import { ImageModalComponent } from '../../components/image-modal/image-modal.component';
import { environment } from '../../../../environments/environment'; // Para acceder a la URL del API en el template
import { AuthService } from '../../../features/auth/services/auth.service';
import { Sector } from '../../../features/espacios/models/sector.model';
import { Manzana } from '../../../features/espacios/models/manzana.model';
import { Bloque } from '../../../features/espacios/models/bloque.model';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-disponibilidad-modal',
    imports: [FormsModule],
    templateUrl: './disponibilidad-modal.component.html',
    styleUrls: ['./disponibilidad-modal.component.css']
})
export class DisponibilidadModalComponent {
  activeModal = inject(ModalActivo);
  private modalService = inject(ModalService);
  private sectoresService = inject(SectoresService);
  private manzanasService = inject(ManzanasService);
  private bloquesService = inject(BloquesService);
  private authService = inject(AuthService);

  userRole = signal<string>('Invitado'); // Valor por defecto si no inicia sesión
  @Input() admin: boolean = false; // Indica si el usuario es admin o no
  // Selectores
  sectores = signal<Sector[]>([]);
  manzanas = signal<Manzana[]>([]);
  bloques = signal<Bloque[]>([]);
  // Valores seleccionados
  selectedSector: number | null = null;
  selectedManzana = signal<number | null>(null);
  selectedBloque = signal<number | null>(null);
  environment = environment; // Para acceder a la URL del API en el template

  espaciosDisponibles = signal<any[]>([]);

  ngOnInit(): void {
    this.userRole.set(this.authService.getUserRole()); // Obtiene el rol al inicializar, si sí es...
    this.cargarSectores(); //... carga los sectores. Luego de seleccionar sector y manzana se cargan los demás.
    this.cargarBloquesEnVenta(); // Carga los bloques en venta al iniciar el modal en caso de que sea admin
  }

  cargarSectores(): void {
    this.sectoresService.getSectores().subscribe({
      // Sin parámetros
      next: (sectores) => {
        this.sectores.set(sectores);
      },
      error: () => {
        Swal.fire('Error', 'No se pudieron cargar los sectores', 'error');
      },
    });
  }

  onSectorChange(): void {
    if (!this.selectedSector) return;
    this.manzanasService.getManzanasid(this.selectedSector).subscribe({
      next: (manzanas) => {
        this.manzanas.set(manzanas);
        this.selectedManzana.set(null);
        this.bloques.set([]);
      },
      error: () => {
        Swal.fire('Error', 'No se pudieron cargar las manzanas', 'error');
      },
    });
  }

  onManzanaChange(): void {
    const selectedManzana = this.selectedManzana();
    if (!selectedManzana) return;
    this.bloquesService.getBloquesid(selectedManzana).subscribe({
      next: (bloques) => {
        this.bloques.set(bloques);
        this.selectedBloque.set(null);
      },
      error: () => {
        Swal.fire('Error', 'No se pudieron cargar los bloques', 'error');
      },
    });
  }
  localizarEnMapa(boveda: any) {
    // Cerrar el modal actual
    this.activeModal.dismiss();
    //Solo mostraremos una alerta Swal con el codigo del SECTOR y la MANZANA pero en negritas para que resalte, y un mensaje que diga "LOCALIZADO EN EL MAPA"
    Swal.fire({
      title: 'LOCALIZADO EN EL MAPA',
      html: `El bloque se encuentra en: <h1> <strong> ${this.formatoDosDigitos(boveda.sector)}.${this.formatoDosDigitos(boveda.manzana)}</strong> </h1> 
       Con el código: <h4> <strong> ${this.formatoDosDigitos(boveda.sector)}.${this.formatoDosDigitos(boveda.manzana)}.${this.formatoDosDigitos(boveda.bloque)}</strong> </h4>
       <em> <h6> Nota: Los códigos están anotados en cada bloque. </h6> </em>`,
      icon: 'success',
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#28a745',
    });
  }

  formatoDosDigitos(value: number | string): string {
    const strValue = value.toString();
    return strValue.length === 1 ? `0${strValue}` : strValue;
  }

  ponerEnVenta(): void {
    if (!this.selectedSector || !this.selectedManzana() || !this.selectedBloque()) {
      Swal.fire(
        'Error',
        'Por favor, seleccione un sector, manzana y bloque.',
        'error',
      );
      return;
    }
    //usamos sweetalert2 para pedir una descripcion del bloque
    Swal.fire({
      title: 'Descripción del Bloque',
      input: 'textarea',
      inputLabel: 'Ingrese una breve descripción del bloque',
      inputPlaceholder: 'Ej: Contacto para más información...',
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      inputValidator: (value) => {
        if (!value) {
          return 'Debe ingresar una descripción';
        }
        return null;
      },
    }).then((result) => {
      if (result.isConfirmed) {
        const descripcion = result.value;
        const id_bloque = this.selectedBloque();
        if (!id_bloque) return;
        const bloqueData = {
          id_bloque,
          descripcion: descripcion,
        };

        this.bloquesService.ponerEnVenta(bloqueData).subscribe({
          next: () => {
            this.cargarBloquesEnVenta();
            Swal.fire('Éxito', 'El bloque ha sido puesto en venta.', 'success');
          },
          error: () => {
            Swal.fire('Error', 'No se pudo poner el bloque en venta.', 'error');
          },
        });
      }
    });
  }
  //fotos desde supabase
  cargarBloquesEnVenta(): void {
    this.bloquesService.getBloquesEnVenta().subscribe({
      next: (bloques) => {
        this.espaciosDisponibles.set(bloques.map((bloque) => ({
          id_bloque_venta: bloque.id_bloque_venta,
          sector: bloque.sector,
          manzana: bloque.numero_manzana,
          bloque: bloque.numero_bloque,
          descripcion: bloque.descripcion,
          // La foto llega en la misma respuesta (antes: una petición extra por bloque)
          imagenUrl: bloque.foto_url ?? '',
        })));
      },

      error: () => {
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'error',
          title: 'No se pudieron cargar los bloques en venta',
          showConfirmButton: false,
          timer: 3000,
          timerProgressBar: true,
        });
      },
    });
  }
  borrarBloqueEnVenta(id_bloque_venta: number): void {
    Swal.fire({
      title: '¿Estás seguro?',
      text: '¡Esta acción no se puede deshacer!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#008f39 ',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, confirmar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.bloquesService.borrarBloqueEnVenta(id_bloque_venta).subscribe({
          next: () => {
            Swal.fire(
              '¡Borrado!',
              'El bloque ha sido eliminado de la venta.',
              'success',
            );
            this.cargarBloquesEnVenta(); // Recargar la lista de bloques en venta
          },
          error: () => {
            Swal.fire(
              'Error',
              'No se pudo borrar el bloque en venta.',
              'error',
            );
          },
        });
      }
    });
  }
  // Función para visualizar imagen en modal, usando ImageModalComponent que se usa tambiene en localizar
  visualizarImagen(imagenUrl: string): void {
    const modalRef = this.modalService.open(ImageModalComponent, {
      size: 'lg',
      centered: true,
    });
    modalRef.componentInstance.selectedImageUrl = imagenUrl;
  }
}
