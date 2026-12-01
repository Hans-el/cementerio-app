// Manzana tal como la devuelve GET /api/manzanas
export interface Manzana {
    id_manzana: number;
    numero_manzana: number;
    sector_codigo: number;
    id_sector?: number;
    descripcion?: string;
}
