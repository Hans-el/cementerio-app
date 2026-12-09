import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import Swal from 'sweetalert2';
import { CommonModule } from '@angular/common';
import { CementerioService } from '../../services/cementerio.service';
import { Cementerio } from '../../../publico/models/cementerio.model';
import { AuthService } from '../../services/auth.service';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-login',
    imports: [CommonModule, ReactiveFormsModule, RouterModule],
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cementerioService = inject(CementerioService);

  loginForm: FormGroup;
  showPassword = signal<boolean>(false);
  errorMessage = signal<string>('');
  cementerios = signal<Cementerio[]>([]);
  cargando = false;
  loading = signal(false);
  error = false;
  cementerioActivo = signal<Cementerio | null>(null);

  constructor() {
    this.loginForm = this.fb.group({
      cedula: ['', Validators.required],
      contrasena: ['', Validators.required],
      rememberMe: [false],
    });
  }

  ngOnInit() {
    this.cementerioActivo.set(this.cementerioService.getCementerioActivoSnapshot());

    // "Recuérdame" solo recuerda la cédula: guardar la contraseña en el navegador
    // permitiría robarla con un ataque XSS.
    const savedCedula = localStorage.getItem('rememberedCedula');
    const rememberMe = localStorage.getItem('rememberMe') === 'true';

    if (rememberMe && savedCedula) {
      this.loginForm.patchValue({
        cedula: savedCedula,
        rememberMe: true,
      });
    }
    this.cementerioService.getCementerios().subscribe({
      next: (data) => {
        this.cementerios.set(data);
        this.cargando = false;
      },
      error: () => {
        this.error = true;
        this.cargando = false;
      },
    });
  }

  togglePasswordVisibility() {
    this.showPassword.set(!this.showPassword());
  }

  onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.errorMessage.set('Por favor, completa todos los campos.');
      return;
    }
    this.loading.set(true);
    {
      const { cedula, contrasena, rememberMe } = this.loginForm.value;

      this.authService.login(cedula, contrasena).subscribe(
        (response: any) => {
          // La sesión ya la guardó AuthService (cookies httpOnly + datos de interfaz)
          if (rememberMe) {
            localStorage.setItem('rememberedCedula', cedula);
            localStorage.setItem('rememberMe', 'true');
          } else {
            localStorage.removeItem('rememberedCedula');
            localStorage.removeItem('rememberMe');
          }
          this.loading.set(false);

          Swal.fire({
            toast: true, //Con este atributo se muestra como una notificación en la esquina, es mucho más elegante que un alert tradicional
            position: 'top-end',
            title: 'Bienvenido!',
            text: 'Has iniciado sesión correctamente.',
            timerProgressBar: true,
            timer: 1200,
            icon: 'success',
            showConfirmButton: false,
          }).then(() => {
            this.router.navigate(['/mapa']);
          });
        },
        (error) => {
          // 429: demasiados intentos (protección contra fuerza bruta)
          const texto =
            error?.status === 429
              ? error.error?.mensaje || 'Demasiados intentos. Intenta de nuevo en 15 minutos.'
              : 'Usuario o contraseña incorrecta.';
          Swal.fire({
            toast: true,
            position: 'top-end',
            title: 'Ups!',
            text: texto,
            timerProgressBar: true,
            timer: 2200,
            icon: 'error',
          });
          console.error('Error al iniciar sesión:', error);
          this.loading.set(false);
        },
      );
    }
  }
}
