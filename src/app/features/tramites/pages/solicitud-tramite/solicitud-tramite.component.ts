import { RouterLink } from '@angular/router';
import { Component, OnInit, inject, signal, ChangeDetectionStrategy, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { TramiteService } from '../../services/tramite.service';
import {
  TipoTramite,
  DocumentoTipo,
  Solicitud,
  DocumentoSolicitud,
} from '../../models/tramite.model';
import { PuedeSalir } from '../../../../core/guards/unsaved-changes.guard';
import Swal from 'sweetalert2';
import { escaparHtml } from '../../../../shared/utils/escapar-html';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-solicitud-tramite',
    imports: [FormsModule, CommonModule, DatePipe, RouterLink],
    templateUrl: './solicitud-tramite.component.html',
    styleUrl: './solicitud-tramite.component.css'
})
export class SolicitudTramiteComponent implements OnInit, PuedeSalir {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private tramiteService = inject(TramiteService);

  tipoTramite = signal<TipoTramite | null>(null);
  documentosTipo = signal<DocumentoTipo[]>([]);

  solicitudActiva = signal<Solicitud | null>(null);
  documentosActivos = signal<DocumentoSolicitud[]>([]);
  //Ahora solo indica si existe, no guardamos URL
  tieneDocumentoRespuesta = signal(false);

  // Estados de carga de visualización de documentos
  cargandoDocumento = signal<{ [id: number]: boolean }>({});
  cargandoRespuesta = signal(false);

  archivos = signal<(File | null)[]>([]);

  // Flags de estado
  cargando = signal(false);
  enviando = signal(false);
  modoNuevaSolicitud = signal(false);

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      const id_tipo = parseInt(params['id_tipo']);
      if (isNaN(id_tipo)) {
        this.router.navigate(['/tramites']);
        return;
      }
      this.cargarTipo(id_tipo);
    });
  }

  cargarTipo(id_tipo: number): void {
    this.cargando.set(true);

    this.tramiteService.getTipos().subscribe({
      next: (tipos) => {
        this.tipoTramite.set(tipos.find((t) => t.id_tipo_tramite === id_tipo) ?? null);
        if (!this.tipoTramite()) {
          this.router.navigate(['/tramites']);
          return;
        }

        this.tramiteService.getDocumentosTipo(id_tipo).subscribe({
          next: (docs) => {
            this.documentosTipo.set(docs);
            this.archivos.set(new Array(docs.length).fill(null));
            this.verificarSolicitudActiva(id_tipo);
          },
        });
      },
    });
  }

  verificarSolicitudActiva(id_tipo: number): void {
    this.tramiteService.getSolicitudActiva(id_tipo).subscribe({
      next: (solicitud) => {
        this.solicitudActiva.set(solicitud);
        this.tieneDocumentoRespuesta.set(!!solicitud?.documento_respuesta);

        if (solicitud) {
          this.cargarDocumentosActivos(solicitud.id_solicitud);
        } else {
          this.cargando.set(false);
        }
      },
      error: () => {
        this.cargando.set(false);
      },
    });
  }

  cargarDocumentosActivos(id_solicitud: number): void {
    this.tramiteService.getDocumentos(id_solicitud).subscribe({
      next: (docs) => {
        this.documentosActivos.set(docs);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
      },
    });
  }

  verDocumento(doc: DocumentoSolicitud): void {
    this.cargandoDocumento.update((m) => ({ ...m, [doc.id_documento]: true }));
    this.tramiteService.verDocumento(doc.id_documento).subscribe({
      next: (blob) => {
        this.cargandoDocumento.update((m) => ({ ...m, [doc.id_documento]: false }));
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      },
      error: () => {
        this.cargandoDocumento.update((m) => ({ ...m, [doc.id_documento]: false }));
        Swal.fire('Error', 'No se pudo abrir el documento.', 'error');
      },
    });
  }
  verDocumentoRespuesta(): void {
    const solicitudActiva = this.solicitudActiva();
    if (!solicitudActiva) return;
    this.cargandoRespuesta.set(true);
    this.tramiteService
      .verRespuesta(solicitudActiva.id_solicitud)
      .subscribe({
        next: (blob) => {
          this.cargandoRespuesta.set(false);
          const url = window.URL.createObjectURL(blob);
          window.open(url, '_blank');
        },
        error: () => {
          this.cargandoRespuesta.set(false);
          Swal.fire(
            'Error',
            'No se pudo abrir el documento de respuesta.',
            'error',
          );
        },
      });
  }

  // --- Selección de archivos
  onArchivoSeleccionado(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.[0]) return;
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
    if (archivo.size > 10 * 1024 * 1024) {
      Swal.fire(
        'Archivo muy grande',
        'El archivo no puede superar 10MB.',
        'warning',
      );
      input.value = '';
      return;
    }
    this.archivos.update((lista) => lista.map((a, i) => (i === index ? archivo : a)));
  }

  eliminarArchivo(index: number): void {
    this.archivos.update((lista) => lista.map((a, i) => (i === index ? null : a)));
    const input = document.getElementById(`doc-${index}`) as HTMLInputElement;
    if (input) input.value = '';
  }

  onReemplazarDocumento(event: Event, doc: DocumentoSolicitud): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.[0]) return;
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
      title: '¿Reemplazar documento?',
      text: `Se reemplazará "${doc.nombre_documento}".`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, reemplazar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2d5a27',
    }).then((result) => {
      if (!result.isConfirmed) {
        input.value = '';
        return;
      }
      this.tramiteService
        .reemplazarDocumento(doc.id_documento, archivo)
        .subscribe({
          next: () => {
            Swal.fire(
              'Actualizado',
              'Documento reemplazado correctamente.',
              'success',
            );
            this.cargarDocumentosActivos(this.solicitudActiva()!.id_solicitud);
            input.value = '';
          },
          error: (err) => {
            Swal.fire(
              'Error',
              err.error?.mensaje || 'No se pudo reemplazar.',
              'error',
            );
            input.value = '';
          },
        });
    });
  }

  // --- Envío ---

  obligatoriosSubidos = computed<boolean>(() => {
    return this.documentosTipo().every(
      (doc, i) => !doc.obligatorio || this.archivos()[i] !== null,
    );
  });

  totalSubidos = computed<number>(() => {
    return this.archivos().filter((a) => a !== null).length;
  });

  enviarSolicitud(): void {
    if (!this.obligatoriosSubidos()) {
      Swal.fire(
        'Documentos incompletos',
        'Debes subir todos los documentos obligatorios.',
        'warning',
      );
      return;
    }

    const precio = this.tipoTramite()?.es_gratuito
      ? 'Trámite gratuito'
      : `Costo: <strong>$${this.tipoTramite()?.costo}</strong> (pago en administración)`;

    Swal.fire({
      title: '¿Enviar solicitud?',
      html: `Solicitud de <strong>${escaparHtml(this.tipoTramite()?.nombre)}</strong><br>${precio}`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, enviar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2d5a27',
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.enviando.set(true);

      const archivosAEnviar = this.archivos().filter((a) => a !== null) as File[];

      this.tramiteService
        .crearSolicitud(this.tipoTramite()!.id_tipo_tramite, archivosAEnviar)
        .subscribe({
          next: () => {
            this.enviando.set(false);
            this.modoNuevaSolicitud.set(false);
            Swal.fire({
              title: '¡Solicitud enviada!',
              html: `Tu solicitud de <strong>${escaparHtml(this.tipoTramite()?.nombre)}</strong> fue registrada.`,
              icon: 'success',
              confirmButtonColor: '#2d5a27',
            }).then(() =>
              this.verificarSolicitudActiva(this.tipoTramite()!.id_tipo_tramite),
            );
          },
          error: (err) => {
            this.enviando.set(false);
            Swal.fire(
              'Error',
              err.error?.mensaje || 'No se pudo enviar la solicitud.',
              'error',
            );
          },
        });
    });
  }

  // --- Nueva solicitud ---

  puedeEnviarNueva = computed<boolean>(() => {
    return (
      this.solicitudActiva()?.estado === 'RECHAZADA' ||
      this.solicitudActiva()?.estado === 'APROBADA'
    );
  });

  iniciarNuevaSolicitud(): void {
    Swal.fire({
      title: '¿Iniciar nueva solicitud?',
      html:
        this.solicitudActiva()?.estado === 'RECHAZADA'
          ? 'Tu solicitud anterior fue rechazada. Puedes enviar una nueva con los documentos corregidos.'
          : `¿Deseas iniciar una nueva solicitud de <strong>${escaparHtml(this.tipoTramite()?.nombre)}</strong>?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, nueva solicitud',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2d5a27',
    }).then((result) => {
      if (result.isConfirmed) {
        this.modoNuevaSolicitud.set(true);
        this.archivos.set(new Array(this.documentosTipo().length).fill(null));
      }
    });
  }

  cancelarNuevaSolicitud(): void {
    this.modoNuevaSolicitud.set(false);
    this.archivos.set(new Array(this.documentosTipo().length).fill(null));
  }

  // ── Helpers (ordenarlos despues en carpeta para centralizar)

  tieneCambiosSinGuardar(): boolean {
    const hayArchivos = this.archivos().some((a) => a !== null);
    const enModoEdicion = this.modoNuevaSolicitud() || !this.solicitudActiva();
    return hayArchivos && enModoEdicion && !this.enviando();
  }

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
}
