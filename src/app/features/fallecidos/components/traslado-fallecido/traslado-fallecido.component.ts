import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { ModalActivo } from '../../../../core/modal/modal.service';
import { FallecidoService } from '../../services/fallecido.service';
import Swal from 'sweetalert2';
import { FallecidoBusqueda } from '../../models/fallecido.models';
import { escaparHtml } from '../../../../shared/utils/escapar-html';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-traslado-fallecido',
    imports: [FormsModule],
    templateUrl: './traslado-fallecido.component.html',
    styleUrl: './traslado-fallecido.component.css'
})
export class TrasladoFallecidoComponent implements OnInit {
  activeModal = inject(ModalActivo);
  private fallecidoService = inject(FallecidoService);

  nombreFallecido = signal<string>('');
  fallecidoSeleccionado = signal<any>(null);
  sugerenciasFallecidos = signal<FallecidoBusqueda[]>([]);
  destino = signal<string>('');
  guardando = signal<boolean>(false);

  private searchTerms = new Subject<string>();

  ngOnInit(): void {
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

  buscarFallecido(): void {
    this.fallecidoSeleccionado.set(null);
    this.searchTerms.next(this.nombreFallecido());
  }

  seleccionarFallecido(fallecido: any): void {
    this.fallecidoSeleccionado.set(fallecido);
    this.nombreFallecido.set(fallecido.nombre_completo);
    this.sugerenciasFallecidos.set([]);
  }

  limpiarSeleccion(): void {
    this.fallecidoSeleccionado.set(null);
    this.nombreFallecido.set('');
    this.destino.set('');
  }

  guardarTraslado(): void {
    if (!this.fallecidoSeleccionado()) {
      Swal.fire('Error', 'Debes seleccionar un fallecido.', 'warning');
      return;
    }
    if (!this.destino().trim()) {
      Swal.fire('Error', 'Debes indicar el destino del traslado.', 'warning');
      return;
    }

    Swal.fire({
      title: '¿Confirmar traslado?',
      html: `Se registrará el traslado de <strong>${escaparHtml(this.fallecidoSeleccionado().nombre_completo)}</strong> hacia:<br><strong>${escaparHtml(this.destino())}</strong>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, registrar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2d5a27',
    }).then((result) => {
      if (!result.isConfirmed) return;

      this.guardando.set(true);
      this.fallecidoService
        .registrarTraslado(
          this.fallecidoSeleccionado().id_fallecido,
          this.destino().trim(),
        )
        .subscribe({
          next: () => {
            this.guardando.set(false);
            Swal.fire(
              'Registrado',
              'El traslado fue registrado correctamente.',
              'success',
            );
            this.activeModal.close();
          },
          error: (err) => {
            this.guardando.set(false);
            Swal.fire(
              'Error',
              err.error?.mensaje || err.error?.message || 'No se pudo registrar el traslado.',
              'error',
            );
          },
        });
    });
  }
}
