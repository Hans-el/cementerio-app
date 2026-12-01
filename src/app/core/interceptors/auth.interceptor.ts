// Interceptor de autenticación.
// El token de acceso viaja en una cookie httpOnly que pone el backend: el frontend nunca lo ve,
// así que un ataque XSS no puede robarlo. Aquí solo:
//  - enviamos las cookies (withCredentials) a nuestra API,
//  - añadimos la cabecera anti-CSRF que exige el backend,
//  - renovamos la sesión automáticamente si el acceso expiró (401).
import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpErrorResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../../features/auth/services/auth.service';
import { catchError, switchMap, throwError } from 'rxjs';
import { CementerioService } from '../../features/auth/services/cementerio.service';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<any>,
  next: HttpHandlerFn,
) => {
  // Solo modificamos las peticiones a nuestra API (no a assets ni a servicios externos)
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const cementerioService = inject(CementerioService);

  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest', // protección CSRF exigida por el backend
  };

  // Superadmin — agregar cementerio activo
  if (authService.getUserRole() === 'superadmin') {
    const cementerio = cementerioService.getCementerioActivoSnapshot();
    if (cementerio?.id_cementerio) {
      headers['x-cementerio-id'] = String(cementerio.id_cementerio);
    }
  }

  const authReq = req.clone({
    setHeaders: headers,
    withCredentials: true, // enviar las cookies de sesión
  });

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // 401 en una ruta protegida con sesión activa — renovar cookies y reintentar una vez
      if (
        error.status === 401 &&
        authService.isAuthenticated() &&
        !req.url.includes('/auth/')
      ) {
        return authService
          .renovarToken()
          .pipe(switchMap(() => next(authReq)));
      }
      return throwError(() => error);
    }),
  );
};
