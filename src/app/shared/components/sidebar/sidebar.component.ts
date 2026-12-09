import {
  Component,
  HostListener,
  ElementRef,
  OnInit,
  OnDestroy,
  inject,
  signal,
  ChangeDetectionStrategy,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import Swal from 'sweetalert2';

import { ModalService } from '../../../core/modal/modal.service';
import { AuthService } from '../../../features/auth/services/auth.service';
import { LocalizarModalComponent } from '../../modals/localizar-modal/localizar-modal.component';
import { DisponibilidadModalComponent } from '../../modals/disponibilidad-modal/disponibilidad-modal.component';
import { GestionBovedasComponent } from '../../../features/espacios/components/gestion-bloques/gestion-bovedas.component';
import { filter } from 'rxjs/operators';
import { CementerioService } from '../../../features/auth/services/cementerio.service';
import { Cementerio } from '../../../features/publico/models/cementerio.model';
import { PushService } from '../../../core/services/push.service';
import { TramiteService } from '../../../features/tramites/services/tramite.service';

interface ItemNav {
  ruta?: string;
  accion?: 'localizar';
  icono: string;
  texto: string;
  contador?: boolean;
  /** Necesita iniciar sesión: a los visitantes se les muestra un candado */
  requiereSesion?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
})
export class SidebarComponent implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private router = inject(Router);
  private modalService = inject(ModalService);
  private elementRef = inject(ElementRef);
  private cementerioService = inject(CementerioService);
  private tramiteService = inject(TramiteService);
  private pushService = inject(PushService);
  private destroyRef = inject(DestroyRef);

  solicitudesPendientes = signal(0);
  userRole: string = 'Invitado'; // Valor por defecto si no inicia sesión
  userName: string = ''; // Nombre del usuario para mostrar en el sidebar
  isCollapsed = signal(false); // Estado del sidebar
  isMobile = signal(false); // Estado para dispositivos móviles
  hover: boolean = false;
  // Cementerio activo como signal: se actualiza solo y se desuscribe al destruir el componente
  cementerioActivo = toSignal(inject(CementerioService).getCementerioActivo(), {
    initialValue: null,
  });

  private intervaloPendientes: ReturnType<typeof setInterval> | null = null;

  // Menú del perfil (antes ngbDropdown)
  menuPerfilAbierto = signal(false);

  // Navegación: se pinta con @for para no repetir el mismo bloque de HTML
  readonly navPrincipal: ItemNav[] = [
    { ruta: '/mapa', icono: 'bi-map', texto: 'Mapa' },
    {
      ruta: '/tramites',
      icono: 'bi-file-earmark-text',
      texto: 'Trámites',
      requiereSesion: true,
    },
    {
      accion: 'localizar',
      icono: 'bi-pin-map',
      texto: 'Localizar',
      requiereSesion: true,
    },
    { ruta: '/adquisicion', icono: 'bi-tag', texto: 'Espacios en venta' },
    { ruta: '/contacto', icono: 'bi-telephone', texto: 'Contacto' },
  ];
  readonly navGestion: ItemNav[] = [
    { ruta: '/dashboard', icono: 'bi-speedometer2', texto: 'Dashboard' },
    { ruta: '/bloques', icono: 'bi-grid-3x3-gap', texto: 'Bloques' },
    { ruta: '/fallecidos', icono: 'bi-person-heart', texto: 'Fallecidos' },
    {
      ruta: '/admin/solicitudes',
      icono: 'bi-folder2-open',
      texto: 'Solicitudes',
      contador: true,
    },
    {
      ruta: '/reportes',
      icono: 'bi-file-earmark-spreadsheet',
      texto: 'Reportes',
    },
  ];
  // Solo superadministración (sección "Administración", al final del menú)
  readonly navAdministracion: ItemNav[] = [
    { ruta: '/superadmin', icono: 'bi-shield-check', texto: 'Cementerios' },
    { ruta: '/auditoria', icono: 'bi-shield-lock', texto: 'Auditoría' },
  ];

  // Este HostListener escucha los cambios en el tamaño de la ventana para adaptar el sidebar a dispositivos móviles
  @HostListener('window:resize')
  checkIfMobile() {
    this.isMobile.set(window.innerWidth <= 768);
    if (this.isMobile()) {
      this.isCollapsed.set(true);
    } else {
      this.isCollapsed.set(false);
    }
  }
  // Cierra el sidebar al tocar fuera de él en móvil
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (
      this.menuPerfilAbierto() &&
      !(event.target as HTMLElement).closest('.menu-perfil')
    ) {
      this.menuPerfilAbierto.set(false);
    }
    if (!this.isMobile() || this.isCollapsed()) return;

    const clickDentroSidebar = this.elementRef.nativeElement.contains(
      event.target,
    );
    const clickEnBotonToggle = (event.target as HTMLElement).closest(
      '.btn-toggle-sidebar',
    );

    if (!clickDentroSidebar && !clickEnBotonToggle) {
      this.isCollapsed.set(true);
    }
  }

  ngOnInit(): void {
    this.userRole = this.authService.getUserRole(); // Obtiene el rol al inicializar
    this.checkIfMobile();
    // Cierra el sidebar automáticamente al navegar en móvil
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        if (this.isMobile()) {
          this.isCollapsed.set(true);
        }
      });
    if (this.userRole === 'admin' || this.userRole === 'superadmin') {
      setTimeout(() => {
        this.cargarPendientes();
        this.iniciarPolling();
      }, 500);
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (this.userRole !== 'Invitado') {
      this.pushService.estasSuscrito().then((suscrito) => {
        if (!suscrito) {
          // Pequeño delay para no interrumpir la carga
          setTimeout(() => this.pushService.suscribir(), 3000);
        }
      });
    }
  }
  ngOnDestroy(): void {
    this.detenerPolling();
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      // Pestaña en background — detener el polling, ahorra recursos
      this.detenerPolling();
    } else {
      // Pestaña activa de nuevo — recargar inmediatamente y reanudar
      this.cargarPendientes();
      this.iniciarPolling();
    }
  };

  private iniciarPolling(): void {
    this.detenerPolling(); // evita duplicados si ya había uno corriendo
    this.intervaloPendientes = setInterval(
      () => this.cargarPendientes(),
      60000,
    );
  }

  private detenerPolling(): void {
    if (this.intervaloPendientes) {
      clearInterval(this.intervaloPendientes);
      this.intervaloPendientes = null;
    }
  }

  cargarPendientes(): void {
    this.tramiteService.getPendientesCount().subscribe({
      next: (res) => {
        this.solicitudesPendientes.set(res.total);
      },
      error: () => {},
    });
  }

  ejecutar(item: ItemNav): void {
    if (item.accion === 'localizar') this.openLocalizarModal();
    this.cerrarEnMovil();
  }

  get etiquetaRol(): string {
    return (
      {
        admin: 'Administración',
        superadmin: 'Gestión administrativa',
        usuario: 'Consultas y servicios',
      }[this.userRole] ?? 'Visitante'
    );
  }

  toggleSidebar() {
    this.isCollapsed.set(!this.isCollapsed());
  }

  cerrarEnMovil(): void {
    if (this.isMobile()) {
      this.isCollapsed.set(true);
    }
  }

  openLocalizarModal() {
    this.modalService.open(LocalizarModalComponent, {
      centered: true,
      size: 'md',
    });
  }

  openDisponibilidadModal() {
    this.modalService.open(DisponibilidadModalComponent, {
      centered: true,
      size: 'lg',
    });
  }

  editarBovedas() {
    this.modalService.open(GestionBovedasComponent, {
      centered: true,
      size: 'md',
    });
  }

  get isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  logout(): void {
    this.authService.logout();
    this.cementerioService.limpiar();
    Swal.fire({
      toast: true,
      position: 'top-end',
      title: 'Cierre de sesión!',
      text: 'Has cerrado sesión correctamente.',
      timerProgressBar: true,
      timer: 1000,
      icon: 'success',
      confirmButtonText: 'OK',
    }).then(() => {
      // Redirige al usuario a la página de inicio después de cerrar sesión
      this.router.navigate(['/cementerios']);
    });
  }
}
