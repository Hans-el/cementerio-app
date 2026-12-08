import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuditoriaService } from '../../services/auditoria.service';
import { AuthService } from '../../../auth/services/auth.service';
import { RegistroAuditoria, VerificacionAuditoria } from '../../models/auditoria.model';

interface CambioCampo {
  campo: string;
  antes: unknown;
  despues: unknown;
}

// Nombres legibles para la interfaz
const OPERACIONES: Record<string, { texto: string; clase: string; icono: string }> = {
  INSERT: { texto: 'Creación', clase: 'badge-success', icono: 'bi-plus-circle' },
  UPDATE: { texto: 'Modificación', clase: 'badge-warning', icono: 'bi-pencil' },
  DELETE: { texto: 'Eliminación', clase: 'badge-danger', icono: 'bi-trash' },
  LOGIN: { texto: 'Inicio de sesión', clase: 'badge-info', icono: 'bi-box-arrow-in-right' },
  LOGIN_FALLIDO: { texto: 'Login fallido', clase: 'badge-danger', icono: 'bi-shield-exclamation' },
  LOGOUT: { texto: 'Cierre de sesión', clase: 'badge-neutral', icono: 'bi-box-arrow-right' },
  CONSULTA_DOCUMENTO: { texto: 'Consulta de documento', clase: 'badge-brand', icono: 'bi-file-earmark-text' },
  ALERTA_INTEGRIDAD: { texto: 'Alerta de integridad', clase: 'badge-danger', icono: 'bi-exclamation-octagon' },
  AUDITORIA_ACTIVADA: { texto: 'Auditoría activada', clase: 'badge-neutral', icono: 'bi-shield-check' },
};

@Component({
  selector: 'app-auditoria',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DatePipe, DecimalPipe],
  templateUrl: './auditoria.component.html',
})
export class AuditoriaComponent implements OnInit {
  private auditoriaService = inject(AuditoriaService);
  readonly esSuperadmin = inject(AuthService).getUserRole() === 'superadmin';

  readonly operaciones = Object.entries(OPERACIONES).map(([valor, o]) => ({ valor, texto: o.texto }));

  // Filtros (ngModel)
  desde = '';
  hasta = '';
  tabla = '';
  operacion = '';
  idRegistro = '';

  registros = signal<RegistroAuditoria[]>([]);
  tablas = signal<string[]>([]);
  total = signal(0);
  pagina = signal(1);
  totalPaginas = signal(1);
  cargando = signal(true);
  error = signal<string | null>(null);
  expandido = signal<string | null>(null);

  verificacion = signal<VerificacionAuditoria | null>(null);
  verificando = signal(false);

  // Getter (no computed): depende de campos ligados con ngModel, que no son signals
  get hayFiltros(): boolean {
    return !!(this.desde || this.hasta || this.tabla || this.operacion || this.idRegistro);
  }

  ngOnInit(): void {
    this.auditoriaService.tablas().subscribe({ next: (t) => this.tablas.set(t) });
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.auditoriaService
      .listar({
        desde: this.desde,
        hasta: this.hasta,
        tabla: this.tabla,
        operacion: this.operacion,
        id_registro: this.idRegistro.trim(),
        page: this.pagina(),
        limit: 50,
      })
      .subscribe({
        next: (r) => {
          this.registros.set(r.data);
          this.total.set(r.total);
          this.totalPaginas.set(Math.max(r.totalPages, 1));
          this.cargando.set(false);
        },
        error: () => {
          this.error.set('No se pudo cargar la auditoría.');
          this.cargando.set(false);
        },
      });
  }

  filtrar(): void {
    this.pagina.set(1);
    this.expandido.set(null);
    this.cargar();
  }

  limpiar(): void {
    this.desde = this.hasta = this.tabla = this.operacion = this.idRegistro = '';
    this.filtrar();
  }

  irAPagina(p: number): void {
    if (p < 1 || p > this.totalPaginas()) return;
    this.pagina.set(p);
    this.expandido.set(null);
    this.cargar();
  }

  /** Muestra solo el historial del registro de esta fila. */
  verHistorial(r: RegistroAuditoria): void {
    if (!r.tabla || !r.id_registro) return;
    this.tabla = r.tabla;
    this.idRegistro = r.id_registro;
    this.desde = this.hasta = this.operacion = '';
    this.filtrar();
  }

  toggle(id: string): void {
    this.expandido.update((actual) => (actual === id ? null : id));
  }

  verificar(): void {
    this.verificando.set(true);
    this.auditoriaService.verificar().subscribe({
      next: (v) => {
        this.verificacion.set(v);
        this.verificando.set(false);
      },
      error: () => this.verificando.set(false),
    });
  }

  info(operacion: string) {
    return OPERACIONES[operacion] ?? { texto: operacion, clase: 'badge-neutral', icono: 'bi-dot' };
  }

  /** Cambios campo a campo de un UPDATE (o todos los campos en INSERT/DELETE). */
  cambios(r: RegistroAuditoria): CambioCampo[] {
    const antes = r.datos_anteriores ?? {};
    const despues = r.datos_nuevos ?? {};
    const campos = r.campos_modificados?.length ? r.campos_modificados : Object.keys({ ...antes, ...despues });
    return campos.map((campo) => ({ campo, antes: antes[campo], despues: despues[campo] }));
  }

  valor(v: unknown): string {
    if (v === null || v === undefined) return '—';
    if (v === '') return '(vacío)';
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  }

  /** Resumen en una línea de lo que pasó. */
  resumen(r: RegistroAuditoria): string {
    if (r.descripcion) return r.descripcion;
    if (r.operacion === 'UPDATE' && r.campos_modificados?.length) return `Cambió: ${r.campos_modificados.join(', ')}`;
    if (r.operacion === 'INSERT') return 'Registro creado';
    if (r.operacion === 'DELETE') return 'Registro eliminado';
    return '';
  }

  navegador(ua: string | null): string {
    if (!ua) return '—';
    const m = ua.match(/(Edg|Firefox|Chrome|Safari|curl)\/[\d.]+/);
    const so = ua.match(/\(([^;)]+)/)?.[1];
    return [m?.[0]?.replace('Edg', 'Edge'), so].filter(Boolean).join(' · ') || ua.slice(0, 40);
  }
}
