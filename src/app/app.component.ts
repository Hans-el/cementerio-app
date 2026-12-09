import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CementerioService } from './features/auth/services/cementerio.service';
import {
  Router,
  NavigationStart,
  NavigationEnd,
  NavigationCancel,
  NavigationError,
  RouterOutlet,
} from '@angular/router';

import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs/operators';
import { debeMostrarAyudaIOS, entornoActual, recordarCierreAyudaIOS } from './core/services/instalacion-ios';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-root',
    imports: [RouterOutlet],
    templateUrl: './app.component.html',
    styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private cementerioService = inject(CementerioService);
  private router = inject(Router);
  private swUpdate = inject(SwUpdate);

  title = 'cementerio-app';
  isSidebarCollapsed = false;
  // Barra de progreso fina mientras se navega entre páginas
  navegando = signal(false);
  mostrarBannerInstalar = signal(false);
  mostrarBannerUpdate = signal(false);
  // iPhone/iPad: instrucciones para instalar (Safari no tiene botón "Instalar")
  mostrarAyudaIOS = signal(false);
  // En login y registro no se muestra: taparía el formulario y el botón de "Ver espacios en venta"
  private enPantallaDeAcceso = signal(false);
  ayudaIOSVisible = computed(() => this.mostrarAyudaIOS() && !this.enPantallaDeAcceso());

  private deferredPrompt: any = null;

  ngOnInit(): void {
    // Restaurar tema del cementerio al recargar
    const cementerio = this.cementerioService.getCementerioActivoSnapshot();
    if (cementerio) {
      this.cementerioService.aplicarTema(cementerio);
    }

    // Loader entre navegaciones — igual que antes
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.navegando.set(true);
      }
      if (event instanceof NavigationEnd) {
        this.enPantallaDeAcceso.set(/^\/(login|registro)(\/|\?|$)/.test(event.urlAfterRedirects));
      }
      if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        setTimeout(() => {
          this.navegando.set(false);
        }, 200);
      }
    });

    // Capturar prompt de instalación del navegador
    window.addEventListener('beforeinstallprompt', (e: any) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.mostrarBannerInstalar.set(true);
    });

    // En iPhone/iPad se muestran las instrucciones unos segundos después de abrir la web
    if (debeMostrarAyudaIOS(entornoActual())) {
      setTimeout(() => this.mostrarAyudaIOS.set(true), 3000);
    }

    // Detectar nueva versión del Service Worker
    if (this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
        .subscribe(() => {
          this.mostrarBannerUpdate.set(true);
        });
    }
  }

  instalarApp(): void {
    if (!this.deferredPrompt) return;
    this.deferredPrompt.prompt();
    this.deferredPrompt.userChoice.then(() => {
      this.deferredPrompt = null;
      this.mostrarBannerInstalar.set(false);
    });
  }

  actualizarApp(): void {
    window.location.reload();
  }

  cerrarBannerInstalar(): void {
    this.mostrarBannerInstalar.set(false);
  }
  cerrarAyudaIOS(): void {
    this.mostrarAyudaIOS.set(false);
    recordarCierreAyudaIOS();
  }
  cerrarBannerUpdate(): void {
    this.mostrarBannerUpdate.set(false);
  }

  onToggleSidebar(collapsed: boolean): void {
    this.isSidebarCollapsed = collapsed;
  }
}
