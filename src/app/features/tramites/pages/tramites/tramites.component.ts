import { Component, OnInit, inject, signal, ChangeDetectionStrategy, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TramiteService } from '../../services/tramite.service';
import {
  TipoTramite,
  Solicitud,
  DocumentoSolicitud,
} from '../../models/tramite.model';
import Swal from 'sweetalert2';
import { AuthService } from '../../../auth/services/auth.service';
import { RequiereSesionComponent } from '../../../../shared/components/requiere-sesion/requiere-sesion.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-tramites',
    imports: [CommonModule, FormsModule, DatePipe, RequiereSesionComponent],
    templateUrl: './tramites.component.html',
    styleUrl: './tramites.component.css'
})
export class TramitesComponent implements OnInit {
  private tramiteService = inject(TramiteService);
  private router = inject(Router);
  /** Sin sesión se explica cómo iniciarla en vez de cargar datos que el servidor rechazaría. */
  readonly haySesion = inject(AuthService).isAuthenticated();

  tipos = signal<TipoTramite[]>([]);
  cargando = signal(true);
  // ── Tabs
  tabActivo = signal<'tramites' | 'historial'>('tramites');
  solicitudes = signal<Solicitud[]>([]);
  cargandoHistorial = signal(false);
  filtroEstado = signal<string>('TODOS');
  filtroTipo = signal<number | null>(null);

  solicitudExpandida = signal<number | null>(null);
  documentosCache = signal<{ [id: number]: DocumentoSolicitud[] }>({});
  cargandoDocumento = signal<{ [id: number]: boolean }>({});

  ngOnInit(): void {
    if (!this.haySesion) {
      this.cargando.set(false);
      return;
    }
    this.tramiteService.getTipos().subscribe({
      next: (data) => {
        this.tipos.set(data);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
      },
    });
  }

  cambiarTab(tab: 'tramites' | 'historial'): void {
    this.tabActivo.set(tab);
    if (tab === 'historial' && !this.solicitudes().length) {
      this.cargarHistorial();
    }
  }

  // ── Historial ─────────────────────────────────────────────

  cargarHistorial(): void {
    this.cargandoHistorial.set(true);
    this.solicitudExpandida.set(null);
    this.tramiteService
      .getMisSolicitudes(
        this.filtroEstado() !== 'TODOS' ? this.filtroEstado() : undefined,
        this.filtroTipo() ?? undefined,
      )
      .subscribe({
        next: (data) => {
          this.solicitudes.set(data);
          this.cargandoHistorial.set(false);
        },
        error: () => {
          this.cargandoHistorial.set(false);
        },
      });
  }

  aplicarFiltros(): void {
    this.solicitudes.set([]);
    this.solicitudExpandida.set(null);
    this.cargarHistorial();
  }

  limpiarFiltros(): void {
    this.filtroEstado.set('TODOS');
    this.filtroTipo.set(null);
    this.aplicarFiltros();
  }

  toggleDetalle(solicitud: Solicitud): void {
    const id = solicitud.id_solicitud;

    if (this.solicitudExpandida() === id) {
      this.solicitudExpandida.set(null);
      return;
    }

    this.solicitudExpandida.set(id);

    if (!this.documentosCache()[id]) {
      this.cargandoDocumento.update((m) => ({ ...m, [id]: true }));

      this.tramiteService.getDocumentos(id).subscribe({
        next: (docs) => {
          this.documentosCache.update((m) => ({ ...m, [id]: docs }));
          this.cargandoDocumento.update((m) => ({ ...m, [id]: false }));
        },
        error: () => {
          this.documentosCache.update((m) => ({ ...m, [id]: [] }));
          this.cargandoDocumento.update((m) => ({ ...m, [id]: false }));
        },
      });
    }
  }
  cargandoRespuesta = signal<{ [id: number]: boolean }>({});

  verDocumento(doc: DocumentoSolicitud): void {
    const id = doc.id_documento;
    this.cargandoDocumento.update((m) => ({ ...m, [id]: true }));
    this.tramiteService.verDocumento(id).subscribe({
      next: (blob) => {
        this.cargandoDocumento.update((m) => ({ ...m, [id]: false }));
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
      error: () => {
        this.cargandoDocumento.update((m) => ({ ...m, [id]: false }));
        Swal.fire('Error', 'No se pudo abrir el documento.', 'error');
      },
    });
  }
  verDocumentoRespuesta(solicitud: Solicitud): void {
    const id = solicitud.id_solicitud;
    this.cargandoRespuesta.update((m) => ({ ...m, [id]: true }));
    this.tramiteService.verRespuesta(id).subscribe({
      next: (blob) => {
        this.cargandoRespuesta.update((m) => ({ ...m, [id]: false }));

        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
      error: () => {
        this.cargandoRespuesta.update((m) => ({ ...m, [id]: false }));
        Swal.fire(
          'Error',
          'No se pudo abrir el documento de respuesta.',
          'error',
        );
      },
    });
  }

  irATramite(id_tipo: number): void {
    this.router.navigate(['/tramites', id_tipo]);
  }

  // ── Helpers
  hayFiltros = computed<boolean>(() => {
    return this.filtroEstado() !== 'TODOS' || this.filtroTipo() !== null;
  });
  badgeClass(estado: string): string {
    switch (estado) {
      case 'APROBADA':
        return 'badge-success';
      case 'RECHAZADA':
        return 'badge-danger';
      default:
        return 'badge-warning';
    }
  }
  badgeIcon(estado: string): string {
    switch (estado) {
      case 'APROBADA':
        return 'bi-check-circle-fill';
      case 'RECHAZADA':
        return 'bi-x-circle-fill';
      default:
        return 'bi-clock-fill';
    }
  }
  iconoPorTipo(nombre: string): string {
    const n = nombre.toLowerCase();
    if (n.includes('inhumación') || n.includes('inhumacion'))
      return 'bi-file-earmark-arrow-up';
    if (n.includes('exhumación') || n.includes('exhumacion'))
      return 'bi-file-earmark-arrow-down';
    if (n.includes('construcción') || n.includes('construccion'))
      return 'bi-building-add';
    if (n.includes('mejora')) return 'bi-tools';
    return 'bi-file-earmark-text';
  }
  // Clases de Tailwind para el icono de cada tipo de trámite
  colorPorTipo(nombre: string): string {
    const n = nombre.toLowerCase();
    if (n.includes('inhumación') || n.includes('inhumacion')) return 'bg-emerald-50 text-emerald-600';
    if (n.includes('exhumación') || n.includes('exhumacion')) return 'bg-amber-50 text-amber-600';
    if (n.includes('construcción') || n.includes('construccion')) return 'bg-sky-50 text-sky-600';
    return 'bg-violet-50 text-violet-600';
  }
}
