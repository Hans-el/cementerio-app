import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ModalActivo } from '../../../../core/modal/modal.service';
import Swal from 'sweetalert2';
import { SectoresService } from '../../../espacios/services/sectores.service';
import { ManzanasService } from '../../../espacios/services/manzanas.service';
import { BloquesService } from '../../../espacios/services/bloques.service';
import { EspacioService } from '../../../espacios/services/espacio.service';
import { FallecidoService } from '../../services/fallecido.service';
import { Sector } from '../../../espacios/models/sector.model';
import { Manzana } from '../../../espacios/models/manzana.model';
import { Bloque } from '../../../espacios/models/bloque.model';
import { Espacio } from '../../../espacios/models/espacio.model';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-anadir-difunto',
    imports: [FormsModule],
    templateUrl: './anadir-difunto.component.html',
    styleUrls: ['./anadir-difunto.component.css']
})
export class AnadirDifuntoComponent implements OnInit {
  activeModal = inject(ModalActivo);
  private sectoresService = inject(SectoresService);
  private manzanasService = inject(ManzanasService);
  private bloquesService = inject(BloquesService);
  private espacioService = inject(EspacioService);
  private fallecidoService = inject(FallecidoService);

  // Variable para limitar la fecha de fallecimiento a hoy
  today: string = new Date().toISOString().split('T')[0];
  // Datos del difunto
  nuevoDifunto: any = {
    nombre_completo: '',
    fecha_fallecimiento: null,
    fecha_inhumacion: null,
    fecha_exhumacion: null,
    observaciones: '',
    id_espacio: null,
  };

  // Selectores
  sectores = signal<Sector[]>([]);
  manzanas = signal<Manzana[]>([]);
  bloques = signal<Bloque[]>([]);
  espacios = signal<Espacio[]>([]);

  // Valores seleccionados
  selectedSector: number | null = null;
  selectedManzana = signal<number | null>(null);
  selectedBloque = signal<number | null>(null);

  ngOnInit(): void {
    this.cargarSectores();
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
        this.espacios.set([]);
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
        this.espacios.set([]);
      },
      error: () => {
        Swal.fire('Error', 'No se pudieron cargar los bloques', 'error');
      },
    });
  }

  onBloqueChange(): void {
    const selectedBloque = this.selectedBloque();
    if (!selectedBloque) return;
    this.espacioService.getEspacios(selectedBloque).subscribe({
      next: (espacios) => {
        this.espacios.set(espacios);
      },
      error: (err) => {
        console.error('Error al cargar espacios:', err);
        Swal.fire('Error', 'No se pudieron cargar los espacios', 'error');
      },
    });
  }

  onSubmit(): void {
    if (!this.nuevoDifunto.nombre_completo || !this.nuevoDifunto.id_espacio) {
      Swal.fire('Error', 'Nombre completo y espacio son obligatorios', 'error');
      return;
    }

    //usamos swal para preguntar si realmente quiere guardar el registro
    Swal.fire({
      title: '¿Estás seguro?',
      text: '¿Quieres guardar este registro?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, guardar',
      confirmButtonColor: '#163212',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        this.fallecidoService.crearFallecido(this.nuevoDifunto).subscribe({
          next: (response) => {
            Swal.fire({
              toast: true,
              position: 'top-end',
              showConfirmButton: false,
              title: 'Registro Guardado',
              text: 'Difunto registrado correctamente',
              icon: 'success',
              timer: 2000,
              timerProgressBar: true,
            });
            this.activeModal.close(this.nuevoDifunto);
          },
          error: () => {
            Swal.fire('Error', 'Error al registrar el difunto', 'error');
          },
        });
      }
    });
  }
}
