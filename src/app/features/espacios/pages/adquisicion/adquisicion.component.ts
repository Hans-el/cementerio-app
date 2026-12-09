import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';

import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ModalService } from '../../../../core/modal/modal.service';
import { SectoresService } from '../../services/sectores.service';
import { ManzanasService } from '../../services/manzanas.service';
import { BloquesService } from '../../services/bloques.service';
import { ImageModalComponent } from '../../../../shared/components/image-modal/image-modal.component';
import { AuthService } from '../../../auth/services/auth.service';
import { CementerioService } from '../../../auth/services/cementerio.service';
import Swal from 'sweetalert2';
import { Sector } from '../../models/sector.model';
import { Manzana } from '../../models/manzana.model';
import { Bloque } from '../../models/bloque.model';

const CORREO_INSTITUCION = 'coloncementerio@gmail.com';
const BLOQUES_POR_PAGINA = 15;

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-adquisicion',
    imports: [FormsModule, RouterLink],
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
  private cementerioService = inject(CementerioService);

  /** Cementerio elegido por el visitante (no hace falta iniciar sesión). */
  cementerio = this.cementerioService.getCementerioActivoSnapshot();
  errorCarga = signal(false);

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

  // Búsqueda (en el servidor, con debounce)
  filtroTexto = '';
  private busqueda$ = new Subject<string>();
  private peticion?: Subscription;

  // Paginación (en el servidor)
  pagina = signal(1);
  totalPaginas = signal(0);
  total = signal(0);

  espaciosDisponibles = signal<any[]>([]);

  constructor() {
    this.busqueda$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(() => this.cargarBloquesEnVenta(1));
  }

  onBusquedaInput(): void {
    this.busqueda$.next(this.filtroTexto.trim());
  }

  limpiarBusqueda(): void {
    this.filtroTexto = '';
    this.onBusquedaInput();
  }

  irAPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas() || pagina === this.pagina()) return;
    this.cargarBloquesEnVenta(pagina);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** Números de página a mostrar: 1 … 4 5 [6] 7 8 … 20 */
  paginasVisibles(): (number | null)[] {
    const total = this.totalPaginas();
    const actual = this.pagina();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const desde = Math.max(2, actual - 1);
    const hasta = Math.min(total - 1, actual + 1);
    const paginas: (number | null)[] = [1];
    if (desde > 2) paginas.push(null);
    for (let i = desde; i <= hasta; i++) paginas.push(i);
    if (hasta < total - 1) paginas.push(null);
    paginas.push(total);
    return paginas;
  }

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

  cargarBloquesEnVenta(pagina = this.pagina()): void {
    this.cargando.set(true);
    // Si llega otra petición (búsqueda o cambio de página), se descarta la anterior
    this.peticion?.unsubscribe();
    this.errorCarga.set(false);
    const slug = this.cementerio?.slug;
    if (!slug) {
      // Sin cementerio elegido no hay nada que mostrar: la vista ofrece elegir uno
      this.cargando.set(false);
      return;
    }
    // Ruta pública: cualquier persona ve los espacios en venta sin iniciar sesión
    this.peticion = this.bloquesService.getBloquesEnVentaPublicos(slug, pagina, BLOQUES_POR_PAGINA, this.filtroTexto).subscribe({
      next: ({ data: bloques, total, totalPages }) => {
        // Página vacía fuera de rango (p. ej. se retiró el último bloque de la última página)
        if (!bloques.length && pagina > 1 && totalPages > 0) {
          this.cargarBloquesEnVenta(totalPages);
          return;
        }
        this.pagina.set(pagina);
        this.total.set(total);
        this.totalPaginas.set(totalPages);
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
        // Se muestra en la página con un botón para reintentar (no un aviso que desaparece)
        this.cargando.set(false);
        this.errorCarga.set(true);
      },
    });
  }

  irASeleccionCementerio(): void {
    this.router.navigate(['/cementerios']);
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
