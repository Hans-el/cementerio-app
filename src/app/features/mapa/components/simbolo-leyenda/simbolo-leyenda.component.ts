import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormaSimbolo } from '../../models/leyenda.model';

/** Dibuja un símbolo de la leyenda igual a como se ve en el plano. Es decorativo: el texto va al lado. */
@Component({
  selector: 'app-simbolo-leyenda',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', class: 'inline-flex size-7 shrink-0 items-center justify-center' },
  template: `
    @switch (forma()) {
      @case ('circulo') {
        <span class="flex size-6 items-center justify-center rounded-full text-[0.8rem] text-white shadow-sm ring-2 ring-white"
          [style.background-color]="color()">
          @if (icono()) { <i class="bi" [class]="icono()"></i> }
        </span>
      }
      @case ('area') {
        <span class="size-5 rounded-[4px] border-2" [style.border-color]="color()" [style.background-color]="color() + '33'"></span>
      }
      @case ('linea') {
        <span class="h-1.5 w-7 rounded-full ring-1 ring-black/25" [style.background-color]="color()"></span>
      }
      @case ('codigo') {
        <span class="rounded bg-white/90 px-1 font-mono text-[0.6rem] leading-4 font-bold ring-1 ring-stone-300" [style.color]="color()">01.29</span>
      }
    }
  `,
})
export class SimboloLeyendaComponent {
  forma = input.required<FormaSimbolo>();
  color = input.required<string>();
  icono = input<string | null>(null);
}
