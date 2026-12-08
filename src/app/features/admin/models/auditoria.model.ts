// Registro de la auditoría tal como lo devuelve GET /api/auditoria
export interface RegistroAuditoria {
  id: string;
  fecha: string;
  operacion: string;
  tabla: string | null;
  id_registro: string | null;
  datos_anteriores: Record<string, unknown> | null;
  datos_nuevos: Record<string, unknown> | null;
  campos_modificados: string[] | null;
  descripcion: string | null;
  id_usuario: number | null;
  rol_usuario: string | null;
  id_cementerio: number | null;
  ip: string | null;
  user_agent: string | null;
  id_peticion: string | null;
  origen: 'aplicacion' | 'sistema' | 'directo';
  usuario_bd: string;
  hash: string;
  nombre_usuario: string | null;
  cedula_usuario: string | null;
}

export interface PaginaAuditoria {
  data: RegistroAuditoria[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface VerificacionAuditoria {
  integra: boolean;
  problemas: { id: string; problema: string }[];
  total: number;
  desde: string | null;
  hasta: string | null;
  verificado_en: string;
}

export interface FiltrosAuditoria {
  desde?: string;
  hasta?: string;
  tabla?: string;
  operacion?: string;
  id_registro?: string;
  page?: number;
  limit?: number;
}
