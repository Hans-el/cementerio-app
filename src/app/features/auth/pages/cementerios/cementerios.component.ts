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


  ngOnInit(): void {
    // Si ya hay cementerio seleccionado y sesión iniciada, ir directo al mapa
    const cementerio = this.cementerioService.getCementerioActivoSnapshot();

    if (this.authService.isAuthenticated() && cementerio) {
      this.router.navigate(['/mapa']);
      return;
    }

    this.recargar();
  }

  // Carga (o vuelve a cargar tras un error) la lista de cementerios
  recargar(): void {
    this.cargando.set(true);
    this.error.set(false);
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

  seleccionar(cementerio: Cementerio): void {
    this.cementerioService.seleccionar(cementerio);
    this.router.navigate(['/login']);
  }
}
