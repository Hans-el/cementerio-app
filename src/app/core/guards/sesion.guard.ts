import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../features/auth/services/auth.service';

/**
 * Pantallas que necesitan una sesión de cualquier rol (enviar trámites, perfil…).
 * Sin sesión se redirige a la página de Trámites, que explica cómo iniciar sesión,
 * en vez de mostrar una pantalla que se queda cargando.
 */
export const sesionGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isAuthenticated() ? true : inject(Router).createUrlTree(['/tramites']);
};
