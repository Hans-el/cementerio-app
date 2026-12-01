import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { AuthService } from '../../../auth/services/auth.service';

import { Router, RouterLink } from '@angular/router';
import { CementerioService } from '../../../auth/services/cementerio.service';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-not-found',
    imports: [RouterLink],
    templateUrl: './not-found.component.html',
    styleUrl: './not-found.component.css'
})
export class NotFoundComponent {
  private router = inject(Router);
  private cementerioService = inject(CementerioService);

  tieneSesion: boolean = false;
  tieneCementerio: boolean = false;

  constructor() {
    this.tieneSesion = inject(AuthService).isAuthenticated();
    this.tieneCementerio =
      !!this.cementerioService.getCementerioActivoSnapshot();
  }

  volver(): void {
    if (this.tieneSesion) {
      this.router.navigate(['/mapa']);
    } else if (this.tieneCementerio) {
      this.router.navigate(['/login']);
    } else {
      this.router.navigate(['/cementerios']);
    }
  }
}
