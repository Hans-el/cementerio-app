import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { tap, catchError, finalize, shareReplay } from 'rxjs/operators';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { CementerioService } from '../services/cementerio.service';
import { PushService } from '../../../core/services/push.service';

/**
 * Datos de la sesión que el frontend usa para pintar la interfaz.
 * NO es una credencial: el token real viaja en cookies httpOnly que JavaScript no puede leer,
 * así que un ataque XSS no puede robarlo. El backend valida rol y permisos en cada petición.
 */
export interface SesionUsuario {
  id: number;
  rol: string;
  id_cementerio: number | null;
  exp?: number;
}

const CLAVE_SESION = 'sesion';

export interface RespuestaLogin {
  usuario: SesionUsuario;
  id_cementerio: number | null;
  nombre_cementerio: string | null;
}

export interface DatosRegistro {
  nombre: string;
  cedula: string;
  correo: string;
  contrasena: string;
  genero: string;
  fechaNacimiento: string;
  slug?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private pushService = inject(PushService);
  private cementerioService = inject(CementerioService);
  private router = inject(Router);

  private apiUrl = environment.apiUrl; // Usamos la URL del entorno
  private refrescando$: Observable<{ usuario: SesionUsuario }> | null = null;

  constructor() {
    // Limpieza de versiones anteriores que guardaban el token y la contraseña en localStorage
    ['token', 'userRole', 'rememberedContrasena'].forEach((k) =>
      localStorage.removeItem(k),
    );
  }

  login(cedula: string, contrasena: string): Observable<RespuestaLogin> {
    const slug = this.cementerioService.getSlugActivo();
    if (!slug) {
      this.router.navigate(['/cementerios']);
      return throwError(() => new Error('No hay cementerio seleccionado.'));
    }

    return this.http
      .post<RespuestaLogin>(`${this.apiUrl}/auth/login`, { cedula, contrasena, slug })
      .pipe(tap((response) => this.guardarSesion(response.usuario)));
  }

  // Método para registrar un nuevo usuario
  registrar(userData: DatosRegistro): Observable<{ mensaje: string }> {
    const slug = this.cementerioService.getSlugActivo();
    if (!slug) {
      // Redirigir a selección de cementerio si no hay slug
      this.router.navigate(['/cementerios']);
      return throwError(() => new Error('No hay cementerio seleccionado.'));
    }

    userData.slug = slug; // Agregar el slug al objeto de datos del usuario
    return this.http.post<{ mensaje: string }>(`${this.apiUrl}/auth/registrar`, userData);
  }

  // Método para obtener todos los usuarios (ruta protegida, solo admin)
  getUsuarios(): Observable<unknown[]> {
    return this.http.get<unknown[]>(`${this.apiUrl}/usuarios`);
  }

  /**
   * Pide al backend nuevas cookies de sesión usando la cookie de refresh.
   * Si varias peticiones reciben 401 a la vez, todas comparten UNA sola renovación:
   * el refresh token se rota en cada uso y dos renovaciones simultáneas cerrarían la sesión.
   */
  renovarToken(): Observable<{ usuario: SesionUsuario }> {
    if (!this.refrescando$) {
      this.refrescando$ = this.http
        .post<{ usuario: SesionUsuario }>(`${this.apiUrl}/auth/refresh`, {})
        .pipe(
          tap((response) => this.guardarSesion(response.usuario)),
          catchError((err) => {
            // Si el refresh falla — cerrar sesión
            this.logout();
            this.router.navigate(['/login']);
            return throwError(() => err);
          }),
          finalize(() => (this.refrescando$ = null)),
          shareReplay(1),
        );
    }
    return this.refrescando$;
  }

  logout(): void {
    // Dispositivo compartido: este navegador deja de recibir las notificaciones de la cuenta
    // (debe ir ANTES de cerrar la sesión en el backend, porque necesita las cookies).
    // Como mucho se espera 1,5 s para no retrasar el cierre de sesión.
    const quitarPush = Promise.race([
      this.pushService.desuscribir(),
      new Promise((resolver) => setTimeout(resolver, 1500)),
    ]);
    quitarPush.finally(() => {
      // El backend invalida el refresh token y borra las cookies httpOnly
      this.http
        .post(`${this.apiUrl}/auth/logout`, {})
        .subscribe({ error: () => {} }); // silencioso si falla
    });

    localStorage.removeItem(CLAVE_SESION);
    this.cementerioService.limpiar();
  }

  // ¿Hay una sesión iniciada (de cualquier rol)?
  isAuthenticated(): boolean {
    return this.getSesion() !== null;
  }

  // Método para verificar si el usuario es administrador (mas sencillo y practico)
  isAdmin(): boolean {
    const rol = this.getUserRole();
    return rol === 'admin' || rol === 'superadmin'; // Consideramos superadmin como admin también
  }

  // Se mantiene el comportamiento anterior: true solo para admin/superadmin
  isLoggedIn(): boolean {
    return this.isAdmin();
  }

  // Rol del usuario actual, o 'Invitado' si no hay sesión. De igual forma podrá ver el mapa.
  getUserRole(): string {
    return this.getSesion()?.rol || 'Invitado';
  }

  // Datos del usuario actual (id, rol, id_cementerio)
  getUserFromToken(): SesionUsuario | null {
    return this.getSesion();
  }

  private guardarSesion(usuario: SesionUsuario | undefined): void {
    if (!usuario) return;
    const { id, rol, id_cementerio, exp } = usuario;
    localStorage.setItem(
      CLAVE_SESION,
      JSON.stringify({ id, rol, id_cementerio, exp }),
    );
  }

  private getSesion(): SesionUsuario | null {
    try {
      const data = localStorage.getItem(CLAVE_SESION);
      return data ? (JSON.parse(data) as SesionUsuario) : null;
    } catch {
      return null;
    }
  }
}
