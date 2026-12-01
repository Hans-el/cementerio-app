import { Component, OnInit, ElementRef, inject, signal, ChangeDetectionStrategy, DestroyRef, afterNextRender, Injector } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { HttpClient } from '@angular/common/http';
import { Router, ActivatedRoute } from '@angular/router';
import {
  ManzanaMapa,
  ManzanaMapaJson,
  MapaConfigJson,
} from '../../models/mapas';
import { CementerioService } from '../../../auth/services/cementerio.service';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-mapa-bovedas',
    imports: [],
    templateUrl: './mapa-bovedas.component.html',
    styleUrl: './mapa-bovedas.component.css'
})
export class MapaBovedasComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private elRef = inject(ElementRef);
  private cementerioService = inject(CementerioService);
  private destroyRef = inject(DestroyRef);
  private injector = inject(Injector);

  cargando = signal(true);
  errorCarga = signal(false);

  urlMapa = signal('');
  urlMapaNatural = signal('');
  anchoImg = signal(0);
  altoImg = signal(0);
  manzanas = signal<ManzanaMapa[]>([]);
  caminoPoints = signal('');
  caminoActivo = signal(false);

  manzanaActiva = signal<ManzanaMapa | null>(null);
  manzanaPulsando = signal<boolean>(false); // controla la animación de pulso

  fallecidoLocalizado = signal<{
    nombre: string;
    codigo: string;
    espacio: string | null;
  } | null>(null);

  //Controla qué capa se muestra. Inicialmente se miuestra la capa con las coordenadas.
  vistaNatural = signal(false);

  ngOnInit(): void {
    this.cargarMapaDelCementerio();

    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      if (params['sector'] && params['manzana']) {
        // Guardar datos del fallecido si vienen en la URL
        if (params['nombre'] && params['codigo']) {
          this.fallecidoLocalizado.set({
            nombre: params['nombre'],
            codigo: params['codigo'],
            espacio: params['espacio'] ?? null,
          });
        } else {
          this.fallecidoLocalizado.set(null);
        }

        if (!this.cargando()) {
          this.resaltarYScrollear(
            parseInt(params['sector'], 10),
            parseInt(params['manzana'], 10),
          );
        } else {
          this.pendienteResaltar = {
            sector: parseInt(params['sector'], 10),
            manzana: parseInt(params['manzana'], 10),
          };
        }
      }
    });
  }

  private pendienteResaltar: { sector: number; manzana: number } | null = null;

  cargarMapaDelCementerio(): void {
    const cementerio = this.cementerioService.getCementerioActivoSnapshot();
    const slug = cementerio?.slug ?? 'colon';

    this.http.get<MapaConfigJson>(`assets/mapas/${slug}.json`).subscribe({
      next: (config) => {
        this.urlMapa.set(config.urlMapa);
        this.urlMapaNatural.set(config.urlMapaNatural);
        this.anchoImg.set(config.anchoImg);
        this.altoImg.set(config.altoImg);
        this.caminoPoints.set(this.convertirCoords(config.camino.coords));

        this.manzanas.set(config.manzanas.map((m) => ({
          sector: m.sector,
          manzana: m.manzana,
          codigo: `${String(m.sector).padStart(2, '0')}.${String(m.manzana).padStart(2, '0')}`,
          points: this.convertirCoords(m.coords),
        })));

        this.cargando.set(false);

        // Si llegó un query param mientras cargaba, resaltamos ahora
        // (antes el setTimeout leía pendienteResaltar después de ponerlo a null y fallaba)
        const pendiente = this.pendienteResaltar;
        if (pendiente) {
          this.pendienteResaltar = null;
          // Esperar a que Angular pinte los polígonos antes de resaltar
          afterNextRender(
            () => this.resaltarYScrollear(pendiente.sector, pendiente.manzana),
            { injector: this.injector },
          );
        }
      },
      error: () => {
        this.errorCarga.set(true);
        this.cargando.set(false);
      },
    });
  }
  //alternar entre la imagen del mapa con coordenadas y la imagen del mapa natural
  toggleVista(): void {
    this.vistaNatural.set(!this.vistaNatural());
    // Al pasar a vista natural, cerramos cualquier popup activo
    if (this.vistaNatural()) {
      this.cerrarPopup();
    }
  }

  // Convierte "x1,y1,x2,y2,..." → "x1,y1 x2,y2 x3,y3"
  private convertirCoords(coords: string): string {
    const nums = coords.split(',').map((n) => parseInt(n.trim(), 10));
    const puntos: string[] = [];
    for (let i = 0; i < nums.length; i += 2) {
      puntos.push(`${nums[i]},${nums[i + 1]}`);
    }
    return puntos.join(' ');
  }

  resaltarYScrollear(sector: number, manzana: number): void {
    const item = this.manzanas().find(
      (m) => m.sector === sector && m.manzana === manzana,
    );
    if (!item) return;

    this.manzanaActiva.set(item);
    this.manzanaPulsando.set(true);

    // Apagar el pulso después de la animación (3 ciclos de ~1s)
    setTimeout(() => {
      this.manzanaPulsando.set(false);
    }, 3000);

    setTimeout(() => {
      const svgElement = this.elRef.nativeElement.querySelector(
        `polygon[data-codigo="${item.codigo}"]`,
      ) as SVGPolygonElement;

      if (svgElement) {
        svgElement.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'center',
        });
      }
    }, 150);
  }

  seleccionarManzana(manzana: ManzanaMapa): void {
    this.manzanaActiva.set(manzana);
    this.manzanaPulsando.set(false); // click manual no necesita pulso
    this.caminoActivo.set(false);
    this.fallecidoLocalizado.set(null); // click manual limpia la info de localización
  }
  seleccionarCamino(): void {
    this.manzanaActiva.set(null);
    this.manzanaPulsando.set(false);
    this.caminoActivo.set(true);
    this.fallecidoLocalizado.set(null);
  }

  cerrarPopup(): void {
    this.manzanaActiva.set(null);
    this.caminoActivo.set(false);
    this.fallecidoLocalizado.set(null);
  }

  irABloques(): void {
    const activa = this.manzanaActiva();
    if (!activa) return;
    this.router.navigate(['/bloques'], {
      queryParams: {
        sector: activa.sector,
        manzana: activa.manzana,
      },
    });
  }

  nombreSector(sector: number): string {
    return sector === 1 ? 'Cementerio Viejo' : 'Cementerio Nuevo';
  }
}
