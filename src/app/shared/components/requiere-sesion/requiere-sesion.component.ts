import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Aviso para visitantes sin sesión en funciones que la necesitan (trámites, localizar
 * fallecidos…). Explica por qué y ofrece el siguiente paso: iniciar sesión o crear cuenta.
 */
@Component({
  selector: 'app-requiere-sesion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="flex flex-col items-center px-4 py-8 text-center" role="status">
      <span class="flex size-14 items-center justify-center rounded-2xl bg-cementerio/10 text-2xl text-cementerio">
        <i class="bi bi-lock" aria-hidden="true"></i>
      </span>
      <h2 class="mt-4 text-lg font-semibold text-stone-900">{{ titulo() }}</h2>
      <p class="mt-1 max-w-md text-sm text-stone-500">{{ descripcion() }}</p>
      <div class="mt-5 flex w-full max-w-xs flex-col gap-2 sm:max-w-md sm:flex-row sm:justify-center">
        <a routerLink="/login" class="btn btn-primary" (click)="navegar.emit()">
          <i class="bi bi-box-arrow-in-right"></i> Iniciar sesión
        </a>
        <a routerLink="/registro" class="btn btn-secondary" (click)="navegar.emit()">
          <i class="bi bi-person-plus"></i> Crear cuenta gratis
        </a>
      </div>
    </div>
  `,
})
export class RequiereSesionComponent {
  titulo = input('Para usar esta función debes iniciar sesión');
  descripcion = input('Inicia sesión con tu cédula o crea una cuenta gratis en pocos pasos.');
  /** Se emite al pulsar un botón (p. ej. para cerrar el modal que contiene el aviso). */
  navegar = output<void>();
}
