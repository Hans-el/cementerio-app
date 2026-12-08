import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { FiltrosAuditoria, PaginaAuditoria, RegistroAuditoria, VerificacionAuditoria } from '../models/auditoria.model';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl + '/auditoria';

  listar(filtros: FiltrosAuditoria): Observable<PaginaAuditoria> {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== null && valor !== '') params = params.set(clave, String(valor));
    }
    return this.http.get<PaginaAuditoria>(this.apiUrl, { params });
  }

  tablas(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/tablas`);
  }

  historial(tabla: string, id: string): Observable<RegistroAuditoria[]> {
    return this.http.get<RegistroAuditoria[]>(`${this.apiUrl}/historial/${tabla}/${encodeURIComponent(id)}`);
  }

  verificar(): Observable<VerificacionAuditoria> {
    return this.http.get<VerificacionAuditoria>(`${this.apiUrl}/verificar`);
  }
}
