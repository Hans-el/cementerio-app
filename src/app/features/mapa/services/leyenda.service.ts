import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ElementoLeyenda, Leyenda } from '../models/leyenda.model';

@Injectable({ providedIn: 'root' })
export class LeyendaService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  /** Pública: la ve cualquier visitante, sin iniciar sesión. */
  obtener(slug: string): Observable<Leyenda> {
    return this.http.get<Leyenda>(`${this.apiUrl}/publico/leyenda/${encodeURIComponent(slug)}`);
  }

  /** Solo administradores. Una lista vacía vuelve a la leyenda predeterminada. */
  guardar(elementos: ElementoLeyenda[]): Observable<Leyenda & { mensaje: string }> {
    return this.http.put<Leyenda & { mensaje: string }>(`${this.apiUrl}/mapa/leyenda`, { elementos });
  }
}
