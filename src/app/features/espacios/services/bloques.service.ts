import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Bloque, BloqueEnVenta, PaginaBloquesEnVenta } from '../models/bloque.model';
import { RespuestaApi } from '../../../core/models/respuesta.model';

@Injectable({
  providedIn: 'root',
})
export class BloquesService {
  private http = inject(HttpClient);

  private apiUrl = environment.apiUrl + '/bloques';

  // Obtener todos los bloques
  getBloques(): Observable<Bloque[]> {
    return this.http.get<Bloque[]>(this.apiUrl);
  }
  //este lo uso para el modal de añadir difunto
  getBloquesid(idManzana?: number): Observable<Bloque[]> {
    const params: Record<string, number> = {};
    if (idManzana) {
      params['id_manzana'] = idManzana;
    }
    return this.http.get<Bloque[]>(this.apiUrl, { params });
  }

  // Obtener bloques por ID de manzana
  getBloquesByManzanaId(idManzana: number): Observable<Bloque[]> {
    const params = new HttpParams().set('id_manzana', idManzana.toString());
    return this.http.get<Bloque[]>(this.apiUrl, { params });
  }

  // este es para los contadores de los badges y obtener el resumen de estados de todos los tipos de bloques
  // bloqueController -> getResumenEstadosBloques
  getResumenBloques(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/resumen-estados`);
  }
  // Crear nuevo bloque
  createBloque(data: {
    id_manzana: number;
    numero_bloque: number;
    cantidad_espacios: number;
    id_tipo_espacio: number;
    observaciones?: string;
  }): Observable<RespuestaApi> {
    return this.http.post<RespuestaApi>(this.apiUrl, data);
  }
  // Actualizar bloque para añadir mas espacios por si algun dia se quiere ampliar
  anadirEspacios(
    idBloque: number,
    espacios: { cantidad_espacios: number; id_tipo_espacio: number },
  ): Observable<RespuestaApi> {
    return this.http.post<RespuestaApi>(`${this.apiUrl}/${idBloque}/espacios`, espacios);
  }

  //esta parte es para los bloques en venta
  ponerEnVenta(bloqueData: { id_bloque: number; descripcion?: string }): Observable<RespuestaApi> {
    return this.http.post<RespuestaApi>(`${this.apiUrl}/poner-en-venta`, bloqueData);
  }

  getBloquesEnVenta(): Observable<BloqueEnVenta[]> {
    return this.http.get<BloqueEnVenta[]>(`${this.apiUrl}/bloques-en-venta`);
  }
  /**
   * Bloques en venta del cementerio (público: no requiere iniciar sesión).
   * Paginados en el servidor, con búsqueda por código o descripción.
   */
  getBloquesEnVentaPublicos(slug: string, page: number, limit: number, q = ''): Observable<PaginaBloquesEnVenta> {
    const params: Record<string, string | number> = { page, limit };
    if (q.trim()) params['q'] = q.trim();
    return this.http.get<PaginaBloquesEnVenta>(
      `${environment.apiUrl}/publico/bloques-en-venta/${encodeURIComponent(slug)}`,
      { params },
    );
  }

  /** Bloques en venta paginados en el servidor, con búsqueda por código o descripción. */
  getBloquesEnVentaPaginados(page: number, limit: number, q = ''): Observable<PaginaBloquesEnVenta> {
    const params: Record<string, string | number> = { page, limit };
    if (q.trim()) params['q'] = q.trim();
    return this.http.get<PaginaBloquesEnVenta>(`${this.apiUrl}/bloques-en-venta`, { params });
  }
  borrarBloqueEnVenta(id_bloque_venta: number): Observable<RespuestaApi> {
    return this.http.delete<RespuestaApi>(
      `${this.apiUrl}/bloques-en-venta/${id_bloque_venta}`,
    );
  }
  subirImagenBloque(
    sector: string,
    manzana: string,
    bloque: string,
    archivo: File,
  ): Observable<{ message: string; url: string }> {
    const formData = new FormData();
    formData.append('imagen', archivo);
    return this.http.post<{ message: string; url: string }>(
      `${this.apiUrl}/imagen/${sector}/${manzana}/${bloque}`,
      formData,
    );
  }
  /**
   * Obtiene la URL de la foto de un bloque desde la base de datos.
   * Cuando migremos a Cloudinary, solo el backend cambia — este método ya no se toca.
   */
  getFotoBloque(
    sector: string,
    manzana: string,
    bloque: string,
  ): Observable<{ foto_url: string | null }> {
    return this.http.get<{ foto_url: string | null }>(
      `${this.apiUrl}/imagen/${sector}/${manzana}/${bloque}`,
    );
  }
}
