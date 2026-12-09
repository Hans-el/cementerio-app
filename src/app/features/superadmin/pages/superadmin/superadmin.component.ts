import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import {
  FormsModule,
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { SuperadminService } from '../../services/superadmin.service';
import Swal from 'sweetalert2';
import { escaparHtml } from '../../../../shared/utils/escapar-html';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-superadmin',
    imports: [FormsModule, ReactiveFormsModule, DecimalPipe],
    templateUrl: './superadmin.component.html',
    styleUrl: './superadmin.component.css'
})
export class SuperadminComponent implements OnInit {
  private fb = inject(FormBuilder);
  private superadminService = inject(SuperadminService);

  tabActivo = signal<'dashboard' | 'cementerios' | 'admins'>('dashboard');

  // Datos
  cementerios = signal<any[]>([]);
  admins = signal<any[]>([]);
  cargando = signal(false);

  // Modales
  modalCementerio = signal(false);
  modalAdmin = signal(false);
  editandoCementerio = signal<any>(null);
  editandoAdmin = signal<any>(null);

  // Formularios
  cementerioForm!: FormGroup;
  adminForm!: FormGroup;

  // Filtros
  filtroCementerio = '';
  filtroAdmin = '';

  // Propiedades nuevas para el dashboard superadmin
  dashboardGlobal = signal<any>(null);
  cargandoDashboard = signal(false);

  ngOnInit(): void {
    this.iniciarForms();
    this.cargarDashboardGlobal(); // <-- cargar al inicio
    this.cargarCementerios();
    this.cargarAdmins();
  }

  iniciarForms(): void {
    this.cementerioForm = this.fb.group({
      nombre: ['', Validators.required],
      slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
      descripcion: [''],
      direccion: [''],
      telefono: [''],
      correo: ['', Validators.email],
      color_primario: ['#2d5a27'],
    });

    this.adminForm = this.fb.group({
      nombre: ['', Validators.required],
      cedula: [
        '',
        [
          Validators.required,
          Validators.minLength(10),
          Validators.maxLength(10),
        ],
      ],
      correo: ['', [Validators.required, Validators.email]],
      telefono: [''],
      contrasena: ['', Validators.required],
      id_cementerio: [null, Validators.required],
    });
  }


  cargarDashboardGlobal(): void {
    this.cargandoDashboard.set(true);
    this.superadminService.getDashboardGlobal().subscribe({
      next: (data) => { this.dashboardGlobal.set(data); this.cargandoDashboard.set(false); },
      error: () => { this.cargandoDashboard.set(false); },
    });
  }

  // Actualizar cambiarTipo del tab para incluir dashboard
  cambiarTab(tab: 'dashboard' | 'cementerios' | 'admins'): void {
    this.tabActivo.set(tab);
    if (tab === 'dashboard' && !this.dashboardGlobal()) {
      this.cargarDashboardGlobal();
    }
  }
  // ── Cementerios ───────────────────────────────────────────

  cargarCementerios(): void {
    this.cargando.set(true);
    this.superadminService.getCementerios().subscribe({
      next: (data) => {
        this.cementerios.set(data);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
      },
    });
  }

  get cementeriosFiltrados(): any[] {
    if (!this.filtroCementerio) return this.cementerios();
    const t = this.filtroCementerio.toLowerCase();
    return this.cementerios().filter(
      (c) =>
        c.nombre.toLowerCase().includes(t) || c.slug.toLowerCase().includes(t),
    );
  }

  abrirModalCementerio(cementerio?: any): void {
    this.editandoCementerio.set(cementerio ?? null);
    this.cementerioForm.reset({ color_primario: '#2d5a27' });
    if (cementerio) {
      this.cementerioForm.patchValue(cementerio);
      this.cementerioForm.get('slug')?.disable();
    } else {
      this.cementerioForm.get('slug')?.enable();
    }
    this.modalCementerio.set(true);
  }

  guardarCementerio(): void {
    if (this.cementerioForm.invalid) {
      this.cementerioForm.markAllAsTouched();
      return;
    }

    const datos = this.cementerioForm.getRawValue();
    const obs$ = this.editandoCementerio()
      ? this.superadminService.editarCementerio(
        this.editandoCementerio().id_cementerio,
        datos,
      )
      : this.superadminService.crearCementerio(datos);

    obs$.subscribe({
      next: () => {
        this.modalCementerio.set(false);
        this.cargarCementerios();
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: this.editandoCementerio()
            ? 'Cementerio actualizado.'
            : 'Cementerio creado.',
          timer: 2500,
          showConfirmButton: false,
        });
      },
      error: (err) =>
        Swal.fire(
          'Error',
          err.error?.mensaje || 'No se pudo guardar.',
          'error',
        ),
    });
  }

  toggleActivo(c: any): void {
    const accion = c.activo ? 'desactivar' : 'activar';
    Swal.fire({
      titleText: `¿${accion.charAt(0).toUpperCase() + accion.slice(1)} "${c.nombre}"?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: `Sí, ${accion}`,
      cancelButtonText: 'Cancelar',
      confirmButtonColor: c.activo ? '#dc3545' : '#2d5a27',
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.superadminService.toggleActivoCementerio(c.id_cementerio).subscribe({
        next: () => this.cargarCementerios(),
        error: () =>
          Swal.fire('Error', 'No se pudo cambiar el estado.', 'error'),
      });
    });
  }

  // ── Administradores ───────────────────────────────────────

  cargarAdmins(): void {
    this.superadminService.getAdmins().subscribe({
      next: (data) => {
        this.admins.set(data);
      },
      error: () => { },
    });
  }

  get adminsFiltrados(): any[] {
    if (!this.filtroAdmin) return this.admins();
    const t = this.filtroAdmin.toLowerCase();
    return this.admins().filter(
      (a) =>
        a.nombre.toLowerCase().includes(t) ||
        a.cedula.includes(t) ||
        a.nombre_cementerio?.toLowerCase().includes(t),
    );
  }

  abrirModalAdmin(admin?: any): void {
    this.editandoAdmin.set(admin ?? null);
    this.adminForm.reset();

    if (admin) {
      this.adminForm.patchValue(admin);
      this.adminForm.get('contrasena')?.clearValidators();
    } else {
      this.adminForm
        .get('contrasena')
        ?.setValidators([Validators.required, Validators.minLength(6)]);
    }
    this.adminForm.get('contrasena')?.updateValueAndValidity();
    this.modalAdmin.set(true);
  }

  guardarAdmin(): void {
    if (this.adminForm.invalid) {
      this.adminForm.markAllAsTouched();
      return;
    }

    const datos = this.adminForm.value;
    const obs$ = this.editandoAdmin()
      ? this.superadminService.editarAdmin(this.editandoAdmin().id, datos)
      : this.superadminService.crearAdmin(datos);

    obs$.subscribe({
      next: () => {
        this.modalAdmin.set(false);
        this.cargarAdmins();
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: this.editandoAdmin() ? 'Admin actualizado.' : 'Admin creado.',
          timer: 2500,
          showConfirmButton: false,
        });
      },
      error: (err) =>
        Swal.fire(
          'Error',
          err.error?.mensaje || 'No se pudo guardar.',
          'error',
        ),
    });
  }

  eliminarAdmin(admin: any): void {
    Swal.fire({
      titleText: `¿Eliminar a "${admin.nombre}"?`,
      text: 'Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.superadminService.eliminarAdmin(admin.id).subscribe({
        next: () => {
          this.cargarAdmins();
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Admin eliminado.',
            timer: 2000,
            showConfirmButton: false,
          });
        },
        error: (err) =>
          Swal.fire(
            'Error',
            err.error?.mensaje || 'No se pudo eliminar.',
            'error',
          ),
      });
    });
  }

  resetContrasena(admin: any): void {
    Swal.fire({
      title: `Restablecer contraseña`,
      html: `Nueva contraseña para <strong>${escaparHtml(admin.nombre)}</strong>`,
      input: 'password',
      inputPlaceholder: 'Mínimo 6 caracteres',
      showCancelButton: true,
      confirmButtonText: 'Restablecer',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2d5a27',
      inputValidator: (v) =>
        !v || v.length < 6 ? 'Mínimo 6 caracteres.' : null,
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.superadminService.resetContrasena(admin.id, result.value).subscribe({
        next: () =>
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Contraseña restablecida.',
            timer: 2000,
            showConfirmButton: false,
          }),
        error: () =>
          Swal.fire('Error', 'No se pudo restablecer la contraseña.', 'error'),
      });
    });
  }

  // Helpers
  campo(f: string) {
    return this.cementerioForm.get(f);
  }
  campoAdmin(f: string) {
    return this.adminForm.get(f);
  }
  cerrarModales(): void {
    this.modalCementerio.set(false);
    this.modalAdmin.set(false);
  }
}
