// Proveedores comunes para los tests unitarios: HttpClient de prueba (no llama al backend),
// router vacío, modal activo de ng-bootstrap y un SwUpdate desactivado.
import { EnvironmentProviders, Provider } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { EMPTY } from 'rxjs';

export const proveedoresTest: (Provider | EnvironmentProviders)[] = [
  provideHttpClient(),
  provideHttpClientTesting(),
  provideRouter([]),
  NgbActiveModal,
  { provide: SwUpdate, useValue: { isEnabled: false, versionUpdates: EMPTY } },
];
