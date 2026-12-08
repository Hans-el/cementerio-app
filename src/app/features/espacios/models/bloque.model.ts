// Bloque tal como lo devuelve GET /api/bloques
export interface Bloque {
    id_bloque: number;
    numero_bloque: string; // puede tener sufijo: "17A"
    cantidad_espacios: number;
    id_manzana?: number;
    observaciones?: string;
    fecha_creacion?: string;
}

// GET /api/bloques/bloques-en-venta
export interface BloqueEnVenta {
    id_bloque_venta: number;
    descripcion: string | null;
    sector: number;
    numero_manzana: number;
    numero_bloque: string;
    foto_url: string | null;
    tipo_espacio: string;
    tipo_descripcion: string | null;
}

// GET /api/bloques/bloques-en-venta?page=N&limit=15&q=texto
export interface PaginaBloquesEnVenta {
    data: BloqueEnVenta[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
