// Proveedores comunes para los tests unitarios: HttpClient de prueba (no llama al backend),
// router vacío, modal activo falso y un SwUpdate desactivado.
import { EnvironmentProviders, Provider } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { ModalActivo } from '../app/core/modal/modal.service';
import { EMPTY } from 'rxjs';

export const proveedoresTest: (Provider | EnvironmentProviders)[] = [
  provideHttpClient(),
  provideHttpClientTesting(),
  provideRouter([]),
  { provide: ModalActivo, useValue: { close: () => {}, dismiss: () => {} } },
  { provide: SwUpdate, useValue: { isEnabled: false, versionUpdates: EMPTY } },
];
