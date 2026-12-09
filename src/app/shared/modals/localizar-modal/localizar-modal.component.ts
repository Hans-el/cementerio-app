import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { ModalActivo } from '../../../core/modal/modal.service';
import { FormsModule } from '@angular/forms';

import { DisponibilidadModalComponent } from '../disponibilidad-modal/disponibilidad-modal.component';
import { ImageModalComponent } from '../../components/image-modal/image-modal.component';
import { ModalService } from '../../../core/modal/modal.service';
import { FallecidoService } from '../../../features/fallecidos/services/fallecido.service';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators'; // para el autocompletado
import { Subject } from 'rxjs';
import Swal from 'sweetalert2';
import { environment } from '../../../../environments/environment';
import { BloquesService } from '../../../features/espacios/services/bloques.service';
import { AuthService } from '../../../features/auth/services/auth.service';
import { RequiereSesionComponent } from '../../components/requiere-sesion/requiere-sesion.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-localizar-modal',
    imports: [FormsModule, RequiereSesionComponent],
    templateUrl: './localizar-modal.component.html',
    styleUrls: ['./localizar-modal.component.css']
})
export class LocalizarModalComponent implements OnInit {
  activeModal = inject(ModalActivo);
  private modalService = inject(ModalService);
  private fallecidoService = inject(FallecidoService);
  private bloquesService = inject(BloquesService);
  private router = inject(Router);
  private authService = inject(AuthService);

  /** Sin sesión, las sugerencias funcionan pero el resultado (ubicación exacta) pide iniciar sesión. */
  requiereSesion = signal(false);

  nombreFallecido = signal<string>(''); // Nombre del fallecido a buscar
  cargando = signal<boolean>(false); // Indicador de carga
  resultadoBusqueda = signal<any[]>([]); // Resultados de la búsqueda
  mensajeError = signal<string>(''); // Mensaje de error en caso de fallo
  sugerencias = signal<string[]>([]); // Sugerencias para autocompletado
  selectedImageUrl: string | null = null; // URL de la imagen seleccionada para el modal
  private searchTerms = new Subject<string>(); // Para el autocompletado, sugerido por angular docs
  environment = environment; // Para acceder a la URL del API en el template
  imagenBloqueUrl = signal<string>('');
  imagenError = signal<boolean>(false);

  filtros = {
    busqueda: '',
    sector: null as number | null,
    manzana: null as number | null,
    bloque: null as number | null,
  };

  ngOnInit(): void {
    this.searchTerms
      .pipe(
        debounceTime(300), // Espera 300ms después de cada tecla
        distinctUntilChanged(), // Ignora si el término de búsqueda no ha cambiado
        switchMap((term: string) =>
          this.fallecidoService.obtenerSugerenciasNombres(term),
        ),
      )
      .subscribe((sugerencias) => {
        this.sugerencias.set(sugerencias);
      });
  }

  // Llama a este método cada vez que cambia el input
  onInputChange(): void {
    this.searchTerms.next(this.nombreFallecido());
  }

  /** Al ir a iniciar sesión o registrarse desde el aviso, se cierra el modal. */
  irAIniciarSesion(): void {
    this.activeModal.dismiss();
  }

  // Selecciona una sugerencia del autocompletado
  seleccionarSugerencia(sugerencia: string): void {
    this.nombreFallecido.set(sugerencia);
    this.sugerencias.set([]);
  }

  openImageModal() {
    if (!this.imagenBloqueUrl()) {
      this.mensajeError.set('No hay imagen disponible para este bloque.');
      return;
    }
    const modalRef = this.modalService.open(ImageModalComponent, {
      size: 'lg',
      centered: true,
    });
    modalRef.componentInstance.selectedImageUrl = this.imagenBloqueUrl();
  }

  cargarFotoBloque(
    sector: number | string,
    manzana: number | string,
    bloque: number | string,
  ): void {
    const s = String(sector).padStart(2, '0');
    const m = String(manzana).padStart(2, '0');
    const b = String(bloque).padStart(2, '0');

    this.bloquesService.getFotoBloque(s, m, b).subscribe({
      next: (response) => {
        this.imagenBloqueUrl.set(response.foto_url ?? '');
        this.imagenError.set(!response.foto_url);
      },
      error: () => {
        this.imagenBloqueUrl.set('');
        this.imagenError.set(true);
        this.mensajeError.set('Ocurrió un error al buscar la bóveda.');
        this.cargando.set(false);
      },
    });
  }

  // Método para buscar la ubicación por el nombre del fallecido
  buscar(): void {
    if (!this.nombreFallecido()) {
      this.mensajeError.set('Por favor, ingrese el nombre del fallecido.');
      return;
    }

    this.cargando.set(true);
    this.mensajeError.set('');
    this.resultadoBusqueda.set([]);
    this.requiereSesion.set(false);

    if (!this.authService.isAuthenticated()) {
      // Breve efecto de carga y, en el mismo lugar del resultado, el aviso para iniciar sesión
      setTimeout(() => {
        this.cargando.set(false);
        this.requiereSesion.set(true);
      }, 600);
      return;
    }

    this.fallecidoService
      .buscarBovedaPorNombre(this.nombreFallecido())
      .subscribe({
        next: (data) => {
          if (data && data.length > 0) {
            this.resultadoBusqueda.set(data.map((item) => ({
              nombresector: item.nombre_sector,
              sector: item.sector_cementerio,
              manzana: item.manzana,
              bloque: item.bloque_lote,
              espacio: item.numero,
            })));

            // Cargar imagen del bloque desde Supabase
            const boveda = this.resultadoBusqueda()[0];

            this.cargarFotoBloque(boveda.sector, boveda.manzana, boveda.bloque);
          } else {
            this.resultadoBusqueda.set([]);
            this.imagenBloqueUrl.set('');
            this.imagenError.set(true);

            this.mensajeError.set('No se encontró ninguna bóveda para el fallecido ingresado.');
          }

          this.cargando.set(false);
        },
        error: (err) => {
          // Antes no había manejo de error y la búsqueda se quedaba cargando para siempre
          this.cargando.set(false);
          if (err?.status === 401) {
            this.requiereSesion.set(true);
          } else {
            this.mensajeError.set('No se pudo completar la búsqueda. Inténtalo de nuevo.');
          }
        },
      });
  }

  openDisponibilidadModal() {
    // Abre el modal de disponibilidad que está puesto en el localizar para agilizar la adquisición de una bóveda
    this.modalService.open(DisponibilidadModalComponent, {
      centered: true,
      size: 'lg',
    });
  }

  // Esta funcion formatea un número o string para que tenga al menos dos dígitos (añade un cero delante si es necesario)
  // esto es importante para la correcta lectura de las imágenes de los bloques, ya que todas siguen un formato de dos dígitos
  // lo que hace es verificar la longitud del valor convertido a string, y si es 1, añade un '0' delante, fin.
  formatoDosDigitos(value: number | string): string {
    const strValue = value.toString();
    return strValue.length === 1 ? `0${strValue}` : strValue;
  }
  //La siguiente funcion es para localizar la busqeuda pero en el mapa. Por ahora solo es un mensaje de consola y una alerta
  //pero queremos mostrarlo en el mapa
  localizarEnMapa(boveda: any): void {
    this.activeModal.dismiss();

    const sector = this.formatoDosDigitos(boveda.sector);
    const manzana = this.formatoDosDigitos(boveda.manzana);
    const bloque = this.formatoDosDigitos(boveda.bloque);
    const codigoCompleto = `${sector}.${manzana}.${bloque}`;

    this.router.navigate(['/mapa'], {
      queryParams: {
        sector: boveda.sector,
        manzana: boveda.manzana,
        // Datos extra del fallecido localizado para mostrar en el popup del mapa
        nombre: this.nombreFallecido(),
        codigo: codigoCompleto,
        espacio: boveda.espacio ?? null,
      },
    });
  }
}
