// Este servicio se crea para manejar las operaciones relacionadas con el perfil de usuario
// Como actualizar perfil, obtener detalles de usuario, etc.
// La autenticación va en cookies httpOnly que añade el navegador (ver auth.interceptor.ts).
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class PerfilService {
  private http = inject(HttpClient);

  private apiUrl = environment.apiUrl + '/usuarios';

  getPerfil(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  updatePerfil(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, data);
  }

  cambiarContrasena(
    contrasenaActual: string,
    contrasenaNueva: string,
  ): Observable<any> {
    return this.http.put(`${this.apiUrl}/cambiar-contrasena`, {
      contrasenaActual,
      contrasenaNueva,
    });
  }
}
