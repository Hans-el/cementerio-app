// Modales sobre @angular/cdk/dialog (sustituye a NgbModal de ng-bootstrap).
// Mantiene la misma API que usaba el proyecto:
//   const ref = modal.open(Componente, { size: 'lg' });
//   ref.componentInstance.algo = valor;
//   ref.result.then(valor => ...).catch(() => ...);   // close() resuelve, dismiss() rechaza
// Dentro del modal se inyecta ModalActivo para cerrar: activeModal.close(valor) / activeModal.dismiss().
import { Injectable, Type, inject } from '@angular/core';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { filter } from 'rxjs';

export type TamanoModal = 'sm' | 'md' | 'lg' | 'xl';

export interface OpcionesModal {
  size?: TamanoModal;
  /** Se mantiene por compatibilidad: todos los modales se centran. */
  centered?: boolean;
}

type Cierre = { tipo: 'close' | 'dismiss'; valor?: unknown };

/** Referencia que se inyecta dentro del componente abierto como modal. */
export class ModalActivo {
  constructor(private ref: DialogRef<Cierre>) {}

  close(valor?: unknown): void {
    this.ref.close({ tipo: 'close', valor });
  }

  dismiss(motivo?: unknown): void {
    this.ref.close({ tipo: 'dismiss', valor: motivo });
  }
}

/** Lo que devuelve ModalService.open(). */
export class ModalRef<T> {
  readonly result: Promise<any>;

  constructor(private ref: DialogRef<Cierre, T>) {
    this.result = new Promise((resolve, reject) => {
      ref.closed.subscribe((cierre) => {
        // Sin valor = se cerró con Escape: equivale a dismiss
        if (cierre?.tipo === 'close') resolve(cierre.valor);
        else reject(cierre?.valor ?? 'cerrado');
      });
    });
    // Evita "Uncaught (in promise)" cuando quien abre el modal no captura el dismiss
    this.result.catch(() => {});
  }

  get componentInstance(): T {
    return this.ref.componentInstance as T;
  }

  close(valor?: unknown): void {
    this.ref.close({ tipo: 'close', valor });
  }

  dismiss(motivo?: unknown): void {
    this.ref.close({ tipo: 'dismiss', valor: motivo });
  }
}

const ANCHOS: Record<TamanoModal, string> = {
  sm: '24rem',
  md: '32rem',
  lg: '50rem',
  xl: '72rem',
};

@Injectable({ providedIn: 'root' })
export class ModalService {
  private dialog = inject(Dialog);

  open<T>(componente: Type<T>, opciones: OpcionesModal = {}): ModalRef<T> {
    const size = opciones.size ?? 'md';
    const ref = this.dialog.open<Cierre, unknown, T>(componente, {
      // backdrop "static": un clic fuera no cierra el modal (igual que antes)
      disableClose: true,
      width: `min(${ANCHOS[size]}, calc(100vw - 2rem))`,
      maxHeight: 'calc(100dvh - 2rem)',
      panelClass: 'modal-panel',
      backdropClass: 'modal-backdrop',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
      providers: (dialogRef) => [
        { provide: ModalActivo, useValue: new ModalActivo(dialogRef as DialogRef<Cierre>) },
      ],
    });

    // Escape sí cierra el modal (como en ng-bootstrap)
    ref.keydownEvents
      .pipe(filter((e) => e.key === 'Escape'))
      .subscribe(() => ref.close({ tipo: 'dismiss', valor: 'escape' }));

    return new ModalRef<T>(ref);
  }
}
