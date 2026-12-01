import { Component, OnInit, inject, signal, ChangeDetectionStrategy, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-bloque-publico',
    imports: [RouterLink],
    templateUrl: './bloque-publico.component.html',
    styleUrl: './bloque-publico.component.css'
})
export class BloquePublicoComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  cargando = signal(true);
  error = signal(false);
  datos = signal<any>(null);

  ngOnInit(): void {
    const slug = this.route.snapshot.params['slug'];
    const codigo = this.route.snapshot.params['codigo'];

    // Realizar la solicitud HTTP para obtener los datos del bloque de una vez aqui para no crear servicio para consulta publica
    this.http
      .get(`${environment.apiUrl}/publico/bloque/${slug}/${codigo}`)
      .subscribe({
        next: (data) => {
          this.datos.set(data);
          this.cargando.set(false);
        },
        error: () => {
          this.error.set(true);
          this.cargando.set(false);
        },
      });
  }

  espaciosOcupados = computed<number>(() => {
    return (
      this.datos()?.fallecidos?.filter((f: any) => f.nombre_completo).length ?? 0
    );
  });

  espaciosLibres = computed<number>(() => {
    return (
      this.datos()?.fallecidos?.filter((f: any) => !f.nombre_completo).length ?? 0
    );
  });

  formatearFecha(fecha: string | null): string {
    if (!fecha) return '—';
    return new Date(fecha).toLocaleDateString('es-EC', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }
}
