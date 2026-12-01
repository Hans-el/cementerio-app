// Este está siendo usado por el componente difuntos en el sidebar.
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../../auth/services/auth.service';
import { environment } from '../../../../environments/environment';
import { RespuestaApi } from '../../../core/models/respuesta.model';
import { FallecidoBusqueda, BovedaEncontrada } from '../models/fallecido.models';
import { CementerioService } from '../../../features/auth/services/cementerio.service';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root',
})
export class FallecidoService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private cementerioService = inject(CementerioService);
  private router = inject(Router);

  private apiUrl = environment.apiUrl + '/fallecidos';

  getFallecidos(
    page: number,
    limit: number,
    q?: string,
    fechaInicio?: string,
    fechaFin?: string,
  ): Observable<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (q) params = params.set('q', q);
    if (fechaInicio) params = params.set('fechaInicio', fechaInicio);
    if (fechaFin) params = params.set('fechaFin', fechaFin);

    return this.http.get<{
      data: any[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(this.apiUrl, { params });
  }

  getTotalFallecidos(
    q?: string,
    fechaInicio?: string,
    fechaFin?: string,
  ): Observable<{ total: number }> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    if (fechaInicio) params = params.set('fechaInicio', fechaInicio);
    if (fechaFin) params = params.set('fechaFin', fechaFin);
    return this.http.get<{ total: number }>(`${this.apiUrl}/total`, { params });
  }

  buscarFallecidos(q: string): Observable<FallecidoBusqueda[]> {
    return this.http.get<FallecidoBusqueda[]>(`${this.apiUrl}/buscar`, {
      params: { q },
    });
  }

  buscarBovedaPorNombre(nombre: string): Observable<BovedaEncontrada[]> {
    const slug = this.cementerioService.getSlugActivo();

    return this.http.get<BovedaEncontrada[]>(`${this.apiUrl}/buscar-boveda`, {
      params: { nombre, cementerio: slug || '' },
    });
  }

  obtenerSugerenciasNombres(term: string): Observable<string[]> {
    const cementerio = this.cementerioService.getCementerioActivoSnapshot();
    const params: Record<string, string | number> = { term };
    if (cementerio) {
      params['id_cementerio'] = cementerio.id_cementerio;
    }
    return this.http.get<string[]>(`${this.apiUrl}/sugerencias-nombres`, {
      params,
    });
  }

  crearFallecido(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  actualizarFallecido(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, data);
  }

  editarEspacioFallecido(data: { id_fallecido: number; id_espacio_nuevo: number }): Observable<RespuestaApi> {
    return this.http.put<RespuestaApi>(
      `${this.apiUrl}/cambiar-espacio/${data.id_fallecido}`,
      data,
    );
  }
  registrarTraslado(id_fallecido: number, destino: string): Observable<RespuestaApi> {
    return this.http.post<RespuestaApi>(`${this.apiUrl}/traslado`, { id_fallecido, destino });
  }

  eliminarFallecido(id_fallecido: number): Observable<RespuestaApi> {
    return this.http.delete<RespuestaApi>(`${this.apiUrl}/${id_fallecido}`);
  }
}
