import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Espacio } from '../models/espacio.model';
import { RespuestaApi } from '../../../core/models/respuesta.model';
@Injectable({
  providedIn: 'root',
})
export class EspacioService {
  private http = inject(HttpClient);

  private apiUrl = environment.apiUrl + '/espacios';

  // Obtener todos los espacios (opcionalmente por bloque)
  getEspacios(idBloque?: number): Observable<Espacio[]> {
    const params: Record<string, number> = {};
    if (idBloque) {
      params['id_bloque'] = idBloque;
    }
    return this.http.get<Espacio[]>(this.apiUrl, { params });
  }

  // Obtener solo los espacios disponibles (opcional por bloque)
  getEspaciosDisponibles(idBloque?: number): Observable<Espacio[]> {
    const params: Record<string, number> = {};
    if (idBloque) {
      params['id_bloque'] = idBloque;
    }
    return this.http.get<Espacio[]>(`${this.apiUrl}/disponibles`, { params });
  }

  getResumenEspacios(): Observable<{
    bovedas: number;
    nichos: number;
    cruces: number;
    lotes: number;
  }> {
    return this.http.get<{
      bovedas: number;
      nichos: number;
      cruces: number;
      lotes: number;
    }>(`${this.apiUrl}/resumen`);
  }
  //eliminar espacio por id
  eliminarEspacio(id_espacio: number): Observable<RespuestaApi> {
    return this.http.delete<RespuestaApi>(`${this.apiUrl}/${id_espacio}`);
  }
}
