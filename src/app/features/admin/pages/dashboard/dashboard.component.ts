import { Component, OnInit, inject, signal, ChangeDetectionStrategy, computed, DestroyRef, afterNextRender, Injector } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { forkJoin } from 'rxjs';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardResumen, InhumacionAnio } from '../../models/dashboard.model';

Chart.register(...registerables);

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-dashboard',
    imports: [CommonModule, DatePipe],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private dashboardService = inject(DashboardService);
  private injector = inject(Injector);

  fechaActual = new Date();
  loading = signal(true);

  resumen = signal<DashboardResumen | null>(null);
  inhumaciones = signal<InhumacionAnio[]>([]);

  // KPIs derivados: se recalculan solos cuando cambia el resumen
  totalOcupados = computed(() => {
    const r = this.resumen();
    return r ? r.bovedas_ocup + r.nichos_ocup + r.cruces_ocup : 0;
  });
  totalDisponibles = computed(() => (this.resumen()?.total ?? 0) - this.totalOcupados());
  pctOcupacion = computed(() => {
    const total = this.resumen()?.total ?? 0;
    return total ? Math.round((this.totalOcupados() / total) * 100) : 0;
  });

  private charts: Chart[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.destruirGraficos());
  }

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.loading.set(true);

    forkJoin({
      resumen: this.dashboardService.getDashboardResumen(),
      inhumaciones: this.dashboardService.getInhumacionesPorAnio(),
    }).subscribe({
      next: ({ resumen, inhumaciones }) => {
        this.resumen.set(resumen);
        this.inhumaciones.set(inhumaciones);
        this.loading.set(false);
        // Dibujar cuando Angular haya pintado los <canvas> (no antes)
        afterNextRender(() => this.renderizarGraficos(), { injector: this.injector });
      },
      error: (err) => {
        console.error('Error cargando dashboard:', err);
        this.loading.set(false);
      },
    });
  }

  pct(n: number, total: number): number {
    return total ? Math.round((n / total) * 100) : 0;
  }

  private destruirGraficos(): void {
    this.charts.forEach((c) => c.destroy());
    this.charts = [];
  }

  private renderizarGraficos(): void {
    this.destruirGraficos();
    const r = this.resumen();
    if (!r) return;

    // Estilo de los gráficos acorde al diseño: fuente Inter y color de marca del cementerio
    const marca =
      getComputedStyle(document.documentElement).getPropertyValue('--color-cementerio').trim() || '#16470f';
    Chart.defaults.font.family = 'Inter, ui-sans-serif, system-ui, sans-serif';
    Chart.defaults.color = '#78716c';
    Chart.defaults.borderColor = '#f5f5f4';

    const ctxTipos = document.getElementById(
      'chart-tipos',
    ) as HTMLCanvasElement;
    if (ctxTipos) {
      this.charts.push(
        new Chart(ctxTipos, {
          type: 'bar',
          data: {
            labels: ['Bóvedas', 'Nichos', 'Cruces'],
            datasets: [
              {
                label: 'Ocupados',
                data: [r.bovedas_ocup, r.nichos_ocup, r.cruces_ocup],
                backgroundColor: ['#0d9488', '#0284c7', '#e11d48'],
                borderRadius: 4,
                borderSkipped: false,
              },
              {
                label: 'Disponibles',
                data: [
                  r.bovedas - r.bovedas_ocup,
                  r.nichos - r.nichos_ocup,
                  r.cruces - r.cruces_ocup,
                ],
                backgroundColor: '#e7e5e4',
                borderRadius: 4,
                borderSkipped: false,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: { legend: { display: false } },
            scales: {
              x: {
                stacked: true,
                grid: { color: 'rgba(0,0,0,0.05)' },
                ticks: { font: { size: 11 } },
              },
              y: {
                stacked: true,
                grid: { display: false },
                ticks: { font: { size: 12 } },
              },
            },
          },
        }),
      );
    }

    const ctxDonut = document.getElementById(
      'chart-donut',
    ) as HTMLCanvasElement;
    if (ctxDonut) {
      this.charts.push(
        new Chart(ctxDonut, {
          type: 'doughnut',
          data: {
            labels: ['Ocupados', 'Disponibles'],
            datasets: [
              {
                data: [this.totalOcupados(), this.totalDisponibles()],
                backgroundColor: [marca, '#e7e5e4'],
                hoverOffset: 4,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '72%',
            plugins: { legend: { display: false } },
          },
        }),
      );
    }

    const ctxSectores = document.getElementById(
      'chart-sectores',
    ) as HTMLCanvasElement;
    if (ctxSectores) {
      this.charts.push(
        new Chart(ctxSectores, {
          type: 'bar',
          data: {
            labels: r.sectores.map((s) => s.nombre.replace('Cementerio ', '')),
            datasets: [
              {
                label: 'Ocupados',
                data: r.sectores.map((s) => s.ocupados),
                backgroundColor: ['#0d9488', '#0284c7'],
                borderRadius: 4,
              },
              {
                label: 'Disponibles',
                data: r.sectores.map((s) => s.total - s.ocupados),
                backgroundColor: '#e7e5e4',
                borderRadius: 4,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: {
                stacked: true,
                grid: { display: false },
                ticks: { font: { size: 11 } },
              },
              y: {
                stacked: true,
                grid: { color: 'rgba(0,0,0,0.05)' },
                ticks: { font: { size: 10 } },
              },
            },
          },
        }),
      );
    }

    const ctxAnios = document.getElementById(
      'chart-anios',
    ) as HTMLCanvasElement;
    if (ctxAnios) {
      this.charts.push(
        new Chart(ctxAnios, {
          type: 'line',
          data: {
            labels: this.inhumaciones().map((i) => i.anio),
            datasets: [
              {
                label: 'Inhumaciones',
                data: this.inhumaciones().map((i) => i.n),
                borderColor: marca,
                backgroundColor: 'rgba(120, 113, 108, 0.08)',
                borderWidth: 2,
                pointRadius: 3,
                pointBackgroundColor: marca,
                tension: 0.35,
                fill: true,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, ticks: { font: { size: 10 } } },
              y: {
                grid: { color: 'rgba(0,0,0,0.05)' },
                ticks: { font: { size: 10 } },
              },
            },
          },
        }),
      );
    }
  }
}
