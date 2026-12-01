import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ModalService } from '../../../../core/modal/modal.service';
import { SectoresService } from '../../services/sectores.service';
import { ManzanasService } from '../../services/manzanas.service';
import { BloquesService } from '../../services/bloques.service';
import { ImageModalComponent } from '../../../../shared/components/image-modal/image-modal.component';
import { AuthService } from '../../../auth/services/auth.service';
import Swal from 'sweetalert2';
import { Sector } from '../../models/sector.model';
import { Manzana } from '../../models/manzana.model';
import { Bloque } from '../../models/bloque.model';

const CORREO_INSTITUCION = 'coloncementerio@gmail.com';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-adquisicion',
    imports: [FormsModule],
    templateUrl: './adquisicion.component.html',
    styleUrl: './adquisicion.component.css'
})
export class AdquisicionComponent implements OnInit {
  private router = inject(Router);
  private modalService = inject(ModalService);
  private sectoresService = inject(SectoresService);
  private manzanasService = inject(ManzanasService);
  private bloquesService = inject(BloquesService);
  private authService = inject(AuthService);

  userRole = 'Invitado';
  cargando = signal(true);

  // Selectores — solo admin
  sectores = signal<Sector[]>([]);
  manzanas = signal<Manzana[]>([]);
  bloques = signal<Bloque[]>([]);

  selectedSector = signal<number | null>(null);
  selectedManzana = signal<number | null>(null);
  selectedBloque = signal<number | null>(null);

  mostrarFormAdmin = signal(false);

  // Filtro de búsqueda en la grilla
  filtroTexto = '';

  espaciosDisponibles = signal<any[]>([]);

  ngOnInit(): void {
    this.userRole = this.authService.getUserRole();
    this.cargarBloquesEnVenta();

    if (this.esAdmin) {
      this.cargarSectores();
    }
  }

  get esAdmin(): boolean {
    return this.userRole === 'admin' || this.userRole === 'superadmin';
  }

  get espaciosFiltrados(): any[] {
    if (!this.filtroTexto.trim()) return this.espaciosDisponibles();
    const t = this.filtroTexto.toLowerCase();
    return this.espaciosDisponibles().filter(
      (e) =>
        e.codigo.toLowerCase().includes(t) ||
        e.descripcion?.toLowerCase().includes(t),
    );
  }

  // ── Admin — formulario para poner en venta ────────────────

  toggleFormAdmin(): void {
    this.mostrarFormAdmin.set(!this.mostrarFormAdmin());
  }

  cargarSectores(): void {
    this.sectoresService.getSectores().subscribe({
      next: (sectores) => {
        this.sectores.set(sectores);
      },
      error: () =>
        Swal.fire('Error', 'No se pudieron cargar los sectores', 'error'),
    });
  }

  onSectorChange(): void {
    const selectedSector = this.selectedSector();
    if (!selectedSector) return;
    this.manzanasService.getManzanasid(selectedSector).subscribe({
      next: (manzanas) => {
        this.manzanas.set(manzanas);
        this.selectedManzana.set(null);
        this.bloques.set([]);
      },
      error: () =>
        Swal.fire('Error', 'No se pudieron cargar las manzanas', 'error'),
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
      error: () =>
        Swal.fire('Error', 'No se pudieron cargar los bloques', 'error'),
    });
  }

  ponerEnVenta(): void {
    if (!this.selectedSector() || !this.selectedManzana() || !this.selectedBloque()) {
      Swal.fire(
        'Error',
        'Por favor, seleccione un sector, manzana y bloque.',
        'error',
      );
      return;
    }

    Swal.fire({
      title: 'Descripción del Bloque',
      input: 'textarea',
      inputLabel: 'Ingrese una breve descripción del bloque',
      inputPlaceholder:
        'Ej: Espacio disponible, contactar para más información...',
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2d5a27',
      inputValidator: (value) =>
        !value ? 'Debe ingresar una descripción' : null,
    }).then((result) => {
      const id_bloque = this.selectedBloque();
      if (!result.isConfirmed || !id_bloque) return;

      const bloqueData = {
        id_bloque,
        descripcion: result.value,
      };

      this.bloquesService.ponerEnVenta(bloqueData).subscribe({
        next: () => {
          this.cargarBloquesEnVenta();
          this.mostrarFormAdmin.set(false);
          this.selectedSector.set(null);
          this.selectedManzana.set(null);
          this.selectedBloque.set(null);
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Bloque puesto en venta correctamente.',
            timer: 2500,
            showConfirmButton: false,
          });
        },
        error: () =>
          Swal.fire('Error', 'No se pudo poner el bloque en venta.', 'error'),
      });
    });
  }

  // ── Listado de espacios disponibles ────────────────────────

  cargarBloquesEnVenta(): void {
    this.cargando.set(true);
    this.bloquesService.getBloquesEnVenta().subscribe({
      next: (bloques) => {
        this.espaciosDisponibles.set(bloques.map((bloque) => ({
          id_bloque_venta: bloque.id_bloque_venta,
          sector: bloque.sector,
          manzana: bloque.numero_manzana,
          bloque: bloque.numero_bloque,
          codigo: `${this.formatoDosDigitos(bloque.sector)}.${this.formatoDosDigitos(bloque.numero_manzana)}.${this.formatoDosDigitos(bloque.numero_bloque)}`,
          descripcion: bloque.descripcion,
          // La foto llega en la misma respuesta (antes: una petición extra por bloque)
          imagenUrl: bloque.foto_url ?? '',
          cargandoImg: false,
        })));

        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'error',
          title: 'No se pudieron cargar los espacios disponibles',
          timer: 3000,
          showConfirmButton: false,
        });
      },
    });
  }

  formatoDosDigitos(value: number | string): string {
    const strValue = value.toString();
    return strValue.length === 1 ? `0${strValue}` : strValue;
  }

  // ── Acciones por card ───────────────────────────────────────

  localizarEnMapa(espacio: any): void {
    this.router.navigate(['/mapa'], {
      queryParams: {
        sector: espacio.sector,
        manzana: espacio.manzana,
      },
    });
  }

  visualizarImagen(imagenUrl: string): void {
    if (!imagenUrl) {
      Swal.fire(
        'Sin imagen',
        'Este bloque no tiene una imagen disponible.',
        'info',
      );
      return;
    }
    const modalRef = this.modalService.open(ImageModalComponent, {
      size: 'lg',
      centered: true,
    });
    modalRef.componentInstance.selectedImageUrl = imagenUrl;
  }

  contactarDueno(espacio: any): void {
    const asunto = encodeURIComponent(
      `Consulta sobre espacio disponible ${espacio.codigo}`,
    );
    const cuerpo = encodeURIComponent(
      `Hola,\n\nEstoy interesado/a en el espacio con código ${espacio.codigo}.\n\n` +
        `Descripción: ${espacio.descripcion}\n\n` +
        `Quisiera solicitar más información y agendar una revisión.\n\nGracias.`,
    );
    window.location.href = `mailto:${CORREO_INSTITUCION}?subject=${asunto}&body=${cuerpo}`;
  }

  borrarBloqueEnVenta(id_bloque_venta: number): void {
    Swal.fire({
      title: '¿Estás seguro?',
      text: 'Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#2d5a27',
      cancelButtonColor: '#dc3545',
      confirmButtonText: 'Sí, eliminar',
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.bloquesService.borrarBloqueEnVenta(id_bloque_venta).subscribe({
        next: () => {
          Swal.fire(
            'Eliminado',
            'El espacio fue retirado de la venta.',
            'success',
          );
          this.cargarBloquesEnVenta();
        },
        error: () =>
          Swal.fire('Error', 'No se pudo eliminar el espacio.', 'error'),
      });
    });
  }
}
