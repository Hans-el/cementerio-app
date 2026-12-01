import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { AuthService } from '../../../auth/services/auth.service';
import { PerfilService } from '../../services/perfil.service';
import { CementerioService } from '../../../../features/auth/services/cementerio.service';
import { Cementerio } from '../../models/cementerio.model';
import Swal from 'sweetalert2';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-perfil',
    imports: [ReactiveFormsModule],
    templateUrl: './perfil.component.html',
    styleUrls: ['./perfil.component.css']
})
export class PerfilComponent implements OnInit {
  private fb = inject(FormBuilder);
  private perfilService = inject(PerfilService);
  private authService = inject(AuthService);
  private cementerioService = inject(CementerioService);

  tabActivo = signal<'datos' | 'contrasena'>('datos');
  guardando = signal(false);
  cambiando = signal(false);
  cargando = signal(true);
  userId: number = 0;
  userRol = '';
  cementerioActivo = signal<Cementerio | null>(null);

  // Mostrar/ocultar contraseñas
  verActual = signal(false);
  verNueva = signal(false);
  verConfirm = signal(false);

  datosForm!: FormGroup;
  contrasenaForm!: FormGroup;

  ngOnInit(): void {
    this.cementerioActivo.set(this.cementerioService.getCementerioActivoSnapshot());
    this.userRol = this.authService.getUserRole();

    this.datosForm = this.fb.group({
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
      direccion: [''],
      contactoEmergencia: [''],
      telefonoEmergencia: [''],
    });

    this.contrasenaForm = this.fb.group(
      {
        contrasenaActual: ['', Validators.required],
        contrasenaNueva: ['', [Validators.required, Validators.minLength(6)]],
        confirmarContrasena: ['', Validators.required],
      },
      { validators: this.contrasenasIguales },
    );

    const user = this.authService.getUserFromToken();
    if (user?.id) {
      this.userId = user.id;
      this.cargarPerfil(user.id);
    }
  }

  cargarPerfil(id: number): void {
    this.cargando.set(true);
    this.perfilService.getPerfil(id).subscribe({
      next: (data) => {
        this.datosForm.patchValue(data);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        Swal.fire('Error', 'No se pudo cargar el perfil.', 'error');
      },
    });
  }

  // Validador personalizado — contraseñas deben coincidir
  contrasenasIguales(form: FormGroup) {
    const nueva = form.get('contrasenaNueva')?.value;
    const confirmar = form.get('confirmarContrasena')?.value;
    return nueva === confirmar ? null : { noCoinciden: true };
  }

  guardarDatos(): void {
    if (this.datosForm.invalid) {
      this.datosForm.markAllAsTouched();
      return;
    }

    Swal.fire({
      title: '¿Guardar cambios?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, guardar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2d5a27',
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.guardando.set(true);

      this.perfilService
        .updatePerfil(this.userId, this.datosForm.value)
        .subscribe({
          next: () => {
            this.guardando.set(false);
            Swal.fire({
              toast: true,
              position: 'top-end',
              icon: 'success',
              title: 'Perfil actualizado correctamente.',
              timer: 2500,
              showConfirmButton: false,
            });
          },
          error: (err) => {
            this.guardando.set(false);
            Swal.fire(
              'Error',
              err.error?.mensaje || 'No se pudo actualizar el perfil.',
              'error',
            );
          },
        });
    });
  }

  cambiarContrasena(): void {
    if (this.contrasenaForm.invalid) {
      this.contrasenaForm.markAllAsTouched();
      return;
    }

    const { contrasenaActual, contrasenaNueva } = this.contrasenaForm.value;
    this.cambiando.set(true);

    this.perfilService
      .cambiarContrasena(contrasenaActual, contrasenaNueva)
      .subscribe({
        next: () => {
          this.cambiando.set(false);
          this.contrasenaForm.reset();
          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Contraseña actualizada correctamente.',
            timer: 2500,
            showConfirmButton: false,
          });
        },
        error: (err) => {
          this.cambiando.set(false);
          Swal.fire(
            'Error',
            err.error?.mensaje || 'No se pudo cambiar la contraseña.',
            'error',
          );
        },
      });
  }

  // Helpers para validación en el HTML
  campo(nombre: string) {
    return this.datosForm.get(nombre);
  }
  campoClave(nombre: string) {
    return this.contrasenaForm.get(nombre);
  }

  get rolLabel(): string {
    switch (this.userRol) {
      case 'admin':
        return 'Administrador';
      case 'superadmin':
        return 'Super Administrador';
      default:
        return 'Usuario';
    }
  }

  get inicialesNombre(): string {
    const nombre = this.datosForm.get('nombre')?.value || '';
    return (
      nombre
        .split(' ')
        .slice(0, 2)
        .map((n: string) => n[0])
        .join('')
        .toUpperCase() || '?'
    );
  }
  get seguridadPorcentaje(): number {
    const val = this.contrasenaForm.get('contrasenaNueva')?.value || '';
    let puntos = 0;
    if (val.length >= 6) puntos += 25;
    if (val.length >= 10) puntos += 25;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) puntos += 25;
    if (/[0-9]/.test(val) || /[^a-zA-Z0-9]/.test(val)) puntos += 25;
    return puntos;
  }

  // Colores de Tailwind para la barra y el texto del indicador de seguridad
  get seguridadClase(): string {
    const p = this.seguridadPorcentaje;
    if (p <= 25) return 'bg-red-500 text-red-600';
    if (p <= 50) return 'bg-amber-500 text-amber-600';
    if (p <= 75) return 'bg-lime-500 text-lime-700';
    return 'bg-emerald-500 text-emerald-600';
  }

  get seguridadTexto(): string {
    const p = this.seguridadPorcentaje;
    if (p <= 25) return 'Débil';
    if (p <= 50) return 'Media';
    if (p <= 75) return 'Buena';
    return 'Fuerte';
  }
}
