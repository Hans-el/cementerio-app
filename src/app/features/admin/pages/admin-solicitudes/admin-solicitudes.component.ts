import { Component, OnInit, inject, signal, ChangeDetectionStrategy, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TramiteService } from '../../../../features/tramites/services/tramite.service';
import {
  TipoTramite,
  Solicitud,
  DocumentoSolicitud,
} from '../../../tramites/models/tramite.model';
import Swal from 'sweetalert2';
import { escaparHtml } from '../../../../shared/utils/escapar-html';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-admin-solicitudes',
    imports: [CommonModule, FormsModule, DatePipe],
    templateUrl: './admin-solicitudes.component.html',
    styleUrl: './admin-solicitudes.component.css'
})
export class AdminSolicitudesComponent implements OnInit {
  private tramiteService = inject(TramiteService);

  // Tipos de trámite disponibles
  tipos = signal<TipoTramite[]>([]);
  tipoActivo = signal<TipoTramite | null>(null);

  // Solicitudes
  solicitudes = signal<Solicitud[]>([]);
  documentosSolicitudActual = signal<DocumentoSolicitud[]>([]);
  solicitudSeleccionada = signal<Solicitud | null>(null);
  cargandoDocumento = signal<{ [id: number]: boolean }>({});

  // Conteo de pendientes por tipo
  pendientesPorTipo: Map<number, number> = new Map();

  // Flags
  loading = signal(false);
  loadingDocumentos = signal(false);
  subiendoRespuesta = signal(false);

  // Filtros
  filtroEstado = signal('TODOS');
  filtroFechaInicio = signal('');
  filtroFechaFin = signal('');

  ngOnInit(): void {
    this.cargarTipos();
    this.cargarPendientesPorTipo();
  }

  // ── Tipos

  cargarTipos(): void {
    this.tramiteService.getTipos().subscribe({
      next: (tipos) => {
        this.tipos.set(tipos);
        this.tipoActivo.set(tipos[0] ?? null);
        if (this.tipoActivo()) this.cargarSolicitudes();
      },
      error: () =>
        Swal.fire(
          'Error',
          'No se pudieron cargar los tipos de trámite.',
          'error',
        ),
    });
  }

  cambiarTipo(tipo: TipoTramite): void {
    if (this.tipoActivo()?.id_tipo_tramite === tipo.id_tipo_tramite) return;
    this.tipoActivo.set(tipo);
    this.solicitudSeleccionada.set(null);
    this.documentosSolicitudActual.set([]);
    this.limpiarFiltros();
    this.cargarSolicitudes();
  }

  // ── Pendientes por tipo

  cargarPendientesPorTipo(): void {
    this.tramiteService.getPendientesCountByTipo().subscribe({
      next: (data) => {
        this.pendientesPorTipo.clear();
        data.forEach((item) => {
          this.pendientesPorTipo.set(item.id_tipo_tramite, item.pendientes);
        });
      },
      error: () => {},
    });
  }

  getPendientes(id_tipo: number): number {
    return this.pendientesPorTipo.get(id_tipo) || 0;
  }

  // ── Solicitudes

  cargarSolicitudes(): void {
    const tipoActivo = this.tipoActivo();
    if (!tipoActivo) return;
    this.loading.set(true);
    this.solicitudes.set([]);

    this.tramiteService
      .getSolicitudes(tipoActivo.id_tipo_tramite)
      .subscribe({
        next: (data) => {
          this.solicitudes.set(data);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          Swal.fire('Error', 'No se pudieron cargar las solicitudes.', 'error');
        },
      });
  }

  solicitudesFiltradas = computed<Solicitud[]>(() => {
    return this.solicitudes().filter((s) => {
      if (this.filtroEstado() !== 'TODOS' && s.estado !== this.filtroEstado())
        return false;
      if (this.filtroFechaInicio()) {
        const inicio = new Date(this.filtroFechaInicio());
        inicio.setHours(0, 0, 0, 0);
        if (new Date(s.fecha_solicitud) < inicio) return false;
      }
      if (this.filtroFechaFin()) {
        const fin = new Date(this.filtroFechaFin());
        fin.setHours(23, 59, 59, 999);
        if (new Date(s.fecha_solicitud) > fin) return false;
      }
      return true;
    });
  });

  limpiarFiltros(): void {
    this.filtroEstado.set('TODOS');
    this.filtroFechaInicio.set('');
    this.filtroFechaFin.set('');
  }

  // ── Detalle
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

  verDocumentos(solicitud: Solicitud): void {
    this.solicitudSeleccionada.set(solicitud);
    this.loadingDocumentos.set(true);
    this.documentosSolicitudActual.set([]);

    this.tramiteService.getDocumentos(solicitud.id_solicitud).subscribe({
      next: (docs) => {
        this.documentosSolicitudActual.set(docs);
        this.loadingDocumentos.set(false);
      },
      error: () => {
        this.loadingDocumentos.set(false);
        Swal.fire('Error', 'No se pudieron cargar los documentos.', 'error');
      },
    });
  }

  // ── Aprobar / Rechazar

  aprobar(solicitud: Solicitud): void {
    const esPago = !this.tipoActivo()?.es_gratuito;
    Swal.fire({
      title: '¿Aprobar solicitud?',
      html: esPago
        ? `Confirmas que <strong>${escaparHtml(solicitud.nombre_usuario)}</strong> realizó el pago de <strong>$${escaparHtml(this.tipoActivo()?.costo)}</strong>.`
        : `¿Confirmas la aprobación de la solicitud de <strong>${escaparHtml(solicitud.nombre_usuario)}</strong>?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, aprobar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2d5a27',
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.tramiteService
        .cambiarEstado(solicitud.id_solicitud, 'APROBADA')
        .subscribe({
          next: () => {
            Swal.fire(
              'Aprobada',
              'La solicitud fue aprobada correctamente.',
              'success',
            );
            this.cargarSolicitudes();
            this.cargarPendientesPorTipo();
            this.solicitudSeleccionada.set(null);
          },
          error: () =>
            Swal.fire('Error', 'No se pudo aprobar la solicitud.', 'error'),
        });
    });
  }

  rechazar(solicitud: Solicitud): void {
    Swal.fire({
      title: 'Rechazar solicitud',
      input: 'textarea',
      inputLabel: 'Motivo del rechazo',
      inputPlaceholder: 'Escribe el motivo...',
      showCancelButton: true,
      confirmButtonText: 'Rechazar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
      inputValidator: (v) => (!v ? 'Debes ingresar un motivo.' : null),
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.tramiteService
        .cambiarEstado(solicitud.id_solicitud, 'RECHAZADA', result.value)
        .subscribe({
          next: () => {
            Swal.fire('Rechazada', 'La solicitud fue rechazada.', 'info');
            this.cargarSolicitudes();
            this.cargarPendientesPorTipo();
            this.solicitudSeleccionada.set(null);
          },
          error: () =>
            Swal.fire('Error', 'No se pudo rechazar la solicitud.', 'error'),
        });
    });
  }

  // ── Documento de respuesta

  onSubirRespuesta(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.[0] || !this.solicitudSeleccionada()) return;
    const archivo = input.files[0];

    if (archivo.type !== 'application/pdf') {
      Swal.fire(
        'Formato inválido',
        'Solo se permiten archivos PDF.',
        'warning',
      );
      input.value = '';
      return;
    }

    Swal.fire({
      title: '¿Subir documento de respuesta?',
      text: 'Este documento será visible para el usuario como validación del trámite.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, subir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2d5a27',
    }).then((result) => {
      if (!result.isConfirmed) {
        input.value = '';
        return;
      }

      this.subiendoRespuesta.set(true);
      this.tramiteService
        .subirDocumentoRespuesta(
          this.solicitudSeleccionada()!.id_solicitud,
          archivo,
        )
        .subscribe({
          next: () => {
            this.subiendoRespuesta.set(false);
            input.value = '';
            Swal.fire({
              toast: true,
              position: 'top-end',
              icon: 'success',
              title: 'Documento de respuesta subido.',
              timer: 2500,
              showConfirmButton: false,
            });
            this.cargarSolicitudes();
          },
          error: () => {
            this.subiendoRespuesta.set(false);
            input.value = '';
            Swal.fire('Error', 'No se pudo subir el documento.', 'error');
          },
        });
    });
  }

  // ── Helpers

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
}
