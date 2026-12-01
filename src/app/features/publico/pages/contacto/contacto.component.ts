import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import Swal from 'sweetalert2';
import { ContactoService } from '../../services/contacto.service';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-contacto',
    imports: [FormsModule, HttpClientModule],
    templateUrl: './contacto.component.html',
    styleUrls: ['./contacto.component.css']
})
export class ContactoComponent {
  private contactoService = inject(ContactoService);

  formData = signal({
    nombre: '',
    email: '',
    telefono: '',
    asunto: '',
    mensaje: '',
  });

  mensajeEnviado = signal<string | null>(null);
  error = signal<string | null>(null);

  enviarMensaje() {
    this.mensajeEnviado.set(null);
    this.error.set(null);

    this.contactoService.enviarMensaje(this.formData()).subscribe({
      next: (res: any) => {
        Swal.fire({
          title: 'Enviado!',
          text: 'Correo enviado exitosamente.',
          timerProgressBar: true,
          timer: 3000,
          icon: 'success',
          confirmButtonText: 'OK',
        });
        this.mensajeEnviado.set(res.mensaje);
        this.formData.set({
          nombre: '',
          email: '',
          telefono: '',
          asunto: '',
          mensaje: '',
        }); // Limpiar formulario
      },
      error: (err) => {
        const mensaje = 'Error al enviar el mensaje. Inténtalo de nuevo.';
        this.error.set(mensaje);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: mensaje,
          confirmButtonText: 'Aceptar',
        });
        console.error(err);
      },
    });
  }
}
