import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { AuthService } from '../../services/auth.service';

import { Router } from '@angular/router';
import { CementerioService } from '../../services/cementerio.service';
import { Cementerio } from '../../../publico/models/cementerio.model';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-cementerios',
    imports: [],
    templateUrl: './cementerios.component.html',
    styleUrl: './cementerios.component.css'
})
export class CementeriosComponent implements OnInit {
  private cementerioService = inject(CementerioService);
  private router = inject(Router);

  cementerios = signal<Cementerio[]>([]);
  cargando = signal(true);
  error = signal(false);
  anioActual = new Date().getFullYear();

  private authService = inject(AuthService);

  getAccentoCard(index: number): string {
    const colores = [
      'rgba(59, 130, 246, 0.35)', // Azul
      'rgba(20, 184, 166, 0.35)', // Turquesa
      'rgba(30, 64, 175, 0.35)', // Azul Oscuro
      'rgba(180, 83, 9, 0.35)', // Ámbar/Dorado
      'rgba(16, 185, 129, 0.35)', // Verde Esmeralda
      'rgba(124, 58, 237, 0.35)', // Violeta
      'rgba(217, 119, 6, 0.35)', // Dorado
    ];
    return colores[index % colores.length];
  }

  ngOnInit(): void {
    // Si ya hay cementerio seleccionado y sesión iniciada, ir directo al mapa
    const cementerio = this.cementerioService.getCementerioActivoSnapshot();

    if (this.authService.isAuthenticated() && cementerio) {
      this.router.navigate(['/mapa']);
      return;
    }

    this.cementerioService.getCementerios().subscribe({
      next: (data) => {
        this.cementerios.set(data);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set(true);
        this.cargando.set(false);
      },
    });
  }
  recargar() {
    // Tu lógica para recargar los cementerios
    this.cementerioService.getCementerios(); // o el método que uses para cargar
  }

  seleccionar(cementerio: Cementerio): void {
    this.cementerioService.seleccionar(cementerio);
    this.router.navigate(['/login']);
  }
}
