// difunto.model.ts
export interface Fallecido {
    id_fallecido: number;
    nombre_completo: string;
    fecha_fallecimiento: string | null;
    fecha_fallecimiento_raw?: string;
    fecha_inhumacion: string | null;
    fecha_exhumacion: string | null;
    observaciones: string | null;
}

// GET /api/fallecidos/buscar — fallecido con su ubicación
export interface FallecidoBusqueda extends Fallecido {
    codigo_bloque: string;
    numero: number;
    relevancia?: number;
}

// GET /api/fallecidos/buscar-boveda — ubicación encontrada por nombre
export interface BovedaEncontrada {
    codigo_bloque: string;
    nombre_sector: string;
    sector_cementerio: number;
    manzana: number;
    bloque_lote: string;
    tipo_ubicacion: string;
    numero: number;
    nombre_fallecido: string;
    fecha_fallecimiento: string | null;
    relevancia?: number;
}
