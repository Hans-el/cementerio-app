import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ModalActivo } from '../../../../core/modal/modal.service';
import { SectoresService } from '../../services/sectores.service';
import { ManzanasService } from '../../services/manzanas.service';
import { BloquesService } from '../../services/bloques.service';
import { EspacioService } from '../../services/espacio.service';
import Swal from 'sweetalert2';
import { Sector } from '../../models/sector.model';
import { Manzana } from '../../models/manzana.model';
import { Bloque } from '../../models/bloque.model';
import { Espacio } from '../../models/espacio.model';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-editar-espacios',
    imports: [FormsModule],
    templateUrl: './editar-espacios.component.html',
    styleUrl: './editar-espacios.component.css'
})
export class EditarEspaciosComponent implements OnInit {
  activeModal = inject(ModalActivo);
  private sectoresService = inject(SectoresService);
  private manzanasService = inject(ManzanasService);
  private bloquesService = inject(BloquesService);
  private espacioService = inject(EspacioService);

  espacioEdit = signal<any>({
    id_sector: null,
    id_manzana: null,
    id_bloque: null,
  });
  nuevosEspacios: any = {
    cantidad_espacios: null,
    id_tipo_espacio: 1,
  };

  sectores = signal<Sector[]>([]);
  manzanas = signal<Manzana[]>([]);
  bloques = signal<Bloque[]>([]);
  espacios = signal<Espacio[]>([]);
  tiposEspacio: any[] = [
    { id_tipo_espacio: 1, nombre: 'BOVEDA' },
    { id_tipo_espacio: 2, nombre: 'NICHO' },
  ];

  ngOnInit(): void {
    this.cargarSectores();
  }

  cargarSectores(): void {
    this.sectoresService.getSectores().subscribe({
      next: (sectores) => {
        this.sectores.set(sectores);
      },
      error: () => {
        Swal.fire('Error', 'No se pudieron cargar los sectores', 'error');
      },
    });
  }

  onSectorChange(): void {
    if (!this.espacioEdit().id_sector) return;
    this.manzanasService.getManzanasid(this.espacioEdit().id_sector).subscribe({
      next: (manzanas) => {
        this.manzanas.set(manzanas);
        this.espacioEdit.update((o) => ({ ...o, id_manzana: null }));
        this.bloques.set([]);
      },
      error: () => {
        Swal.fire('Error', 'No se pudieron cargar las manzanas', 'error');
      },
    });
  }

  onManzanaChange(): void {
    if (!this.espacioEdit().id_manzana) return;
    this.bloquesService.getBloquesid(this.espacioEdit().id_manzana).subscribe({
      next: (bloques) => {
        this.bloques.set(bloques);
        this.espacioEdit.update((o) => ({ ...o, id_bloque: null }));
        this.espacios.set([]);
      },
      error: () => {
        Swal.fire('Error', 'No se pudieron cargar los bloques', 'error');
      },
    });
  }

  onBloqueChange(): void {
    if (!this.espacioEdit().id_bloque) return;
    this.espacioService.getEspacios(this.espacioEdit().id_bloque).subscribe({
      next: (espacios) => {
        this.espacios.set(espacios);
      },
      error: () => {
        Swal.fire('Error', 'No se pudieron cargar los espacios', 'error');
      },
    });
  }

  onSubmit(): void {
    if (!this.espacioEdit().id_bloque || !this.nuevosEspacios.cantidad_espacios) {
      Swal.fire(
        'Error',
        'Debes seleccionar un bloque y especificar la cantidad de espacios a añadir',
        'error',
      );
      return;
    }

    const request = {
      cantidad_espacios: this.nuevosEspacios.cantidad_espacios,
      id_tipo_espacio: this.nuevosEspacios.id_tipo_espacio,
    };

    this.bloquesService
      .anadirEspacios(this.espacioEdit().id_bloque, request)
      .subscribe({
        next: (response) => {
          Swal.fire('Éxito', 'Espacios añadidos correctamente', 'success');
          this.onBloqueChange(); // Recargar los espacios después de añadir nuevos
        },
        error: () => {
          Swal.fire('Error', 'Error al añadir espacios', 'error');
        },
      });
  }
}
