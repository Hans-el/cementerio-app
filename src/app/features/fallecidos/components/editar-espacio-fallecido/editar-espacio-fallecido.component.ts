//modal de editar espacio de fallecido, permite seleccionar un fallecido y cambiar su espacio a otro.
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { ModalActivo } from '../../../../core/modal/modal.service';
import { SectoresService } from '../../../espacios/services/sectores.service';
import { ManzanasService } from '../../../espacios/services/manzanas.service';
import { BloquesService } from '../../../espacios/services/bloques.service';
import { EspacioService } from '../../../espacios/services/espacio.service';
import { FallecidoService } from '../../services/fallecido.service';
import Swal from 'sweetalert2';
import { Sector } from '../../../espacios/models/sector.model';
import { Manzana } from '../../../espacios/models/manzana.model';
import { Bloque } from '../../../espacios/models/bloque.model';
import { Espacio } from '../../../espacios/models/espacio.model';
import { FallecidoBusqueda } from '../../models/fallecido.models';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-editar-espacio-fallecido',
    imports: [CommonModule, FormsModule],
    templateUrl: './editar-espacio-fallecido.component.html',
    styleUrl: './editar-espacio-fallecido.component.css'
})
export class EditarEspacioFallecidoComponent {
  activeModal = inject(ModalActivo);
  private fallecidoService = inject(FallecidoService);
  private sectoresService = inject(SectoresService);
  private manzanasService = inject(ManzanasService);
  private bloquesService = inject(BloquesService);
  private espaciosService = inject(EspacioService);

  nombreFallecido: string = '';
  fallecidoSeleccionado = signal<any>(null);
  sugerenciasFallecidos = signal<FallecidoBusqueda[]>([]);
  imagenBloqueUrl = signal<string>('');
  imagenError = signal<boolean>(false);

  sectores = signal<Sector[]>([]);
  nuevasManzanas = signal<Manzana[]>([]);
  nuevosBloques = signal<Bloque[]>([]);
  nuevosEspacios = signal<Espacio[]>([]);

  nuevoSector: number = 0;
  nuevaManzana = signal<number>(0);
  nuevoBloque = signal<number>(0);
  nuevoEspacio = signal<number>(0);

  private searchTerms = new Subject<string>();

  ngOnInit(): void {
    this.cargarSectores();
    this.searchTerms
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((term: string) =>
          this.fallecidoService.buscarFallecidos(term),
        ),
      )
      .subscribe((fallecidos) => {
        this.sugerenciasFallecidos.set(fallecidos);
      });
  }

  cargarSectores(): void {
    this.sectoresService.getSectores().subscribe((sectores) => {
      this.sectores.set(sectores);
    });
  }

  buscarFallecido(): void {
    this.searchTerms.next(this.nombreFallecido);
  }

  seleccionarFallecido(fallecido: any): void {
    this.fallecidoSeleccionado.set({
      id_fallecido: fallecido.id_fallecido,
      nombre_completo: fallecido.nombre_completo,
      codigo_bloque: fallecido.codigo_bloque,
      sector: fallecido.codigo_bloque.split('.')[0],
      manzana: fallecido.codigo_bloque.split('.')[1],
      bloque: fallecido.codigo_bloque.split('.')[2],
      espacio: fallecido.numero,
    });

    this.sugerenciasFallecidos.set([]);

    this.cargarFotoBloque(
      this.fallecidoSeleccionado().sector,
      this.fallecidoSeleccionado().manzana,
      this.fallecidoSeleccionado().bloque,
    );
  }

  onNuevoSectorChange(): void {
    this.nuevaManzana.set(0);
    this.nuevoBloque.set(0);
    this.nuevoEspacio.set(0);
    this.nuevasManzanas.set([]);
    this.nuevosBloques.set([]);
    this.nuevosEspacios.set([]);

    if (this.nuevoSector) {
      this.manzanasService
        .getManzanasid(this.nuevoSector)
        .subscribe((manzanas) => {
          this.nuevasManzanas.set(manzanas);
        });
    }
  }

  onNuevaManzanaChange(): void {
    this.nuevoBloque.set(0);
    this.nuevoEspacio.set(0);
    this.nuevosBloques.set([]);
    this.nuevosEspacios.set([]);

    if (this.nuevaManzana()) {
      this.bloquesService
        .getBloquesid(this.nuevaManzana())
        .subscribe((bloques) => {
          this.nuevosBloques.set(bloques);
        });
    }
  }

  onNuevoBloqueChange(): void {
    this.nuevoEspacio.set(0);
    this.nuevosEspacios.set([]);

    if (this.nuevoBloque()) {
      this.espaciosService
        .getEspacios(this.nuevoBloque())
        .subscribe((espacios) => {
          this.nuevosEspacios.set(espacios);
        });
    }
  }

  formatoDosDigitos(value: number | string): string {
    const strValue = value.toString();
    return strValue.length === 1 ? `0${strValue}` : strValue;
  }
  cargarFotoBloque(
    sector: number | string,
    manzana: number | string,
    bloque: number | string,
  ): void {
    const s = String(sector).padStart(2, '0');
    const m = String(manzana).padStart(2, '0');
    const b = String(bloque).padStart(2, '0');

    this.bloquesService.getFotoBloque(s, m, b).subscribe({
      next: (response) => {
        this.imagenBloqueUrl.set(response.foto_url ?? '');
        this.imagenError.set(!response.foto_url);
      },
      error: () => {
        this.imagenBloqueUrl.set('');
        this.imagenError.set(true);
      },
    });
  }
  //usamos Swal alert para mostrar mensajes de éxito o error al guardar los cambios. En caso de éxito, se cierra el modal y se muestra un mensaje de confirmación. En caso de error, se muestra un mensaje con el detalle del error.
  guardarCambios(): void {
    if (!this.fallecidoSeleccionado() || !this.nuevoEspacio()) {
      Swal.fire(
        'Error',
        'Por favor, seleccione un fallecido y un nuevo espacio.',
        'error',
      );
      return;
    }

    const data = {
      id_fallecido: this.fallecidoSeleccionado().id_fallecido,
      id_espacio_nuevo: this.nuevoEspacio(),
    };

    Swal.fire({
      title: '¿Confirmar cambio de espacio?',
      text: `¿Desea cambiar el espacio del fallecido ${this.fallecidoSeleccionado().nombre_completo}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, cambiar',
      cancelButtonText: 'No, cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.fallecidoService.editarEspacioFallecido(data).subscribe({
          next: () => {
            Swal.fire(
              'Éxito',
              'El espacio del fallecido ha sido actualizado correctamente.',
              'success',
            );
            this.activeModal.close();
          },
          error: (error) => {
            let errorMessage =
              'No se pudo actualizar el espacio del fallecido.';
            if (error.error && error.error.message) {
              errorMessage = error.error.message;
            }
            Swal.fire('Error', errorMessage, 'error');
          },
        });
      }
    });
  }
}
