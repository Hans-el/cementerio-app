import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { ModalActivo } from '../../../../core/modal/modal.service';
import { LeyendaService } from '../../services/leyenda.service';
import {
  COLORES_SUGERIDOS,
  ElementoLeyenda,
  FORMAS_SIMBOLO,
  FormaSimbolo,
  ICONOS_MARCADOR,
  Leyenda,
} from '../../models/leyenda.model';
import { SimboloLeyendaComponent } from '../simbolo-leyenda/simbolo-leyenda.component';

const MAX_ELEMENTOS = 20;

/**
 * Editor de la leyenda (administradores). Los cambios son un borrador: nada se guarda
 * hasta pulsar "Guardar", y se puede descartar en cualquier momento.
 */
@Component({
  selector: 'app-editar-leyenda',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, SimboloLeyendaComponent],
  templateUrl: './editar-leyenda.component.html',
})
export class EditarLeyendaComponent {
  private activeModal = inject(ModalActivo);
  private leyendaService = inject(LeyendaService);

  readonly formas = FORMAS_SIMBOLO;
  readonly colores = COLORES_SUGERIDOS;
  readonly iconos = ICONOS_MARCADOR;
  readonly maximo = MAX_ELEMENTOS;

  elementos = signal<ElementoLeyenda[]>([]);
  seleccionado = signal(0);
  predeterminada = signal(false);
  guardando = signal(false);
  errorServidor = signal('');
  intentoGuardar = signal(false);
  private original = '[]';

  actual = computed(() => this.elementos()[this.seleccionado()] ?? null);
  hayCambios = computed(() => JSON.stringify(this.elementos()) !== this.original);
  /** Índices de los símbolos sin nombre (se marcan en la lista y en el formulario). */
  incompletos = computed(() =>
    this.elementos().flatMap((e, i) => (e.etiqueta.trim() ? [] : [i])),
  );

  /** Lo llama quien abre el modal, con la leyenda que se está mostrando. */
  iniciar(leyenda: Leyenda): void {
    const copia = leyenda.elementos.map((e) => ({ ...e }));
    this.elementos.set(copia);
    this.predeterminada.set(leyenda.predeterminada);
    this.original = JSON.stringify(copia);
  }

  seleccionar(i: number): void {
    this.seleccionado.set(i);
  }

  /** Modifica un campo del símbolo seleccionado. */
  cambiar<K extends keyof ElementoLeyenda>(campo: K, valor: ElementoLeyenda[K]): void {
    const i = this.seleccionado();
    this.elementos.update((lista) => lista.map((e, j) => (j === i ? { ...e, [campo]: valor } : e)));
    this.errorServidor.set('');
  }

  cambiarForma(forma: FormaSimbolo): void {
    this.cambiar('forma', forma);
    // Un marcador nuevo empieza con un ícono para que se vea como en el plano
    if (forma === 'circulo' && !this.actual()?.icono) this.cambiar('icono', 'bi-geo-alt');
  }

  agregar(): void {
    if (this.elementos().length >= MAX_ELEMENTOS) return;
    this.elementos.update((lista) => [
      ...lista,
      { id_leyenda: null, etiqueta: '', descripcion: null, forma: 'circulo', color: '#2563eb', icono: 'bi-geo-alt', orden: lista.length },
    ]);
    this.seleccionado.set(this.elementos().length - 1);
    // Llevar el foco al nombre del nuevo símbolo
    setTimeout(() => document.getElementById('ley-etiqueta')?.focus());
  }

  mover(i: number, delta: -1 | 1): void {
    const j = i + delta;
    const lista = [...this.elementos()];
    if (j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
    this.elementos.set(lista);
    this.seleccionado.set(j);
  }

  eliminar(i: number): void {
    // Sin confirmación: es un borrador y se puede descartar con "Cancelar"
    this.elementos.update((lista) => lista.filter((_, j) => j !== i));
    this.seleccionado.set(Math.max(0, Math.min(i, this.elementos().length - 1)));
  }

  guardar(): void {
    this.intentoGuardar.set(true);
    const incompletos = this.incompletos();
    if (incompletos.length) {
      this.seleccionado.set(incompletos[0]);
      setTimeout(() => document.getElementById('ley-etiqueta')?.focus());
      return;
    }
    this.enviar(this.elementos().map((e, i) => ({ ...e, orden: i })), 'Leyenda guardada');
  }

  async restablecer(): Promise<void> {
    const { isConfirmed } = await Swal.fire({
      title: '¿Volver a la leyenda predeterminada?',
      text: 'Se quitarán los símbolos personalizados de este cementerio.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, restablecer',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2d5a27',
    });
    if (isConfirmed) this.enviar([], 'Leyenda restablecida');
  }

  async cancelar(): Promise<void> {
    if (this.hayCambios()) {
      const { isConfirmed } = await Swal.fire({
        title: '¿Descartar los cambios?',
        text: 'Lo que modificaste en la leyenda no se guardará.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Descartar',
        cancelButtonText: 'Seguir editando',
        confirmButtonColor: '#dc2626',
      });
      if (!isConfirmed) return;
    }
    this.activeModal.dismiss();
  }

  nombreIcono(clase: string | null): string {
    return this.iconos.find((i) => i.clase === clase)?.nombre ?? 'Sin ícono';
  }

  private enviar(elementos: ElementoLeyenda[], mensaje: string): void {
    this.guardando.set(true);
    this.errorServidor.set('');
    this.leyendaService.guardar(elementos).subscribe({
      next: (leyenda) => {
        this.guardando.set(false);
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: mensaje, timer: 2200, showConfirmButton: false });
        this.activeModal.close({ elementos: leyenda.elementos, predeterminada: leyenda.predeterminada } satisfies Leyenda);
      },
      error: (err) => {
        this.guardando.set(false);
        this.errorServidor.set(err.error?.mensaje || 'No se pudo guardar la leyenda. Inténtalo de nuevo.');
      },
    });
  }
}
