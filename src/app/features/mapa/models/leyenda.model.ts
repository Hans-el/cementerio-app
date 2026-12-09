// Leyenda del mapa: GET /api/publico/leyenda/:slug  ·  PUT /api/mapa/leyenda

export type FormaSimbolo = 'circulo' | 'area' | 'linea' | 'codigo';

export interface ElementoLeyenda {
  /** null = símbolo nuevo o de la leyenda predeterminada (aún no guardado) */
  id_leyenda: number | null;
  etiqueta: string;
  descripcion: string | null;
  forma: FormaSimbolo;
  color: string; // #rrggbb
  icono: string | null; // clase de Bootstrap Icons, solo para 'circulo'
  orden: number;
}

export interface Leyenda {
  elementos: ElementoLeyenda[];
  /** true mientras el administrador no haya guardado una leyenda propia */
  predeterminada: boolean;
}

export const FORMAS_SIMBOLO: { valor: FormaSimbolo; nombre: string; ayuda: string }[] = [
  { valor: 'circulo', nombre: 'Marcador', ayuda: 'Puntos del plano: entradas, servicios, oficinas…' },
  { valor: 'area', nombre: 'Zona', ayuda: 'Manzanas, sectores o áreas pintadas' },
  { valor: 'linea', nombre: 'Línea', ayuda: 'Caminos, cercas o límites' },
  { valor: 'codigo', nombre: 'Rótulo', ayuda: 'Textos escritos sobre el plano (p. ej. 01.29)' },
];

/** Colores sugeridos (los del plano y la marca); también se puede elegir uno libre. */
export const COLORES_SUGERIDOS = [
  '#15803d', '#16a34a', '#ea8a1e', '#dc2626', '#2563eb', '#7c3aed', '#c2bba3', '#1c1917', '#64748b',
];

/** Íconos para marcadores, con su nombre en español (reconocer en vez de recordar). */
export const ICONOS_MARCADOR: { clase: string; nombre: string }[] = [
  { clase: 'bi-arrow-down-up', nombre: 'Entrada y salida' },
  { clase: 'bi-box-arrow-in-right', nombre: 'Entrada' },
  { clase: 'bi-box-arrow-right', nombre: 'Salida' },
  { clase: 'bi-arrow-down', nombre: 'Flecha abajo' },
  { clase: 'bi-arrow-up', nombre: 'Flecha arriba' },
  { clase: 'bi-door-open', nombre: 'Puerta' },
  { clase: 'bi-building', nombre: 'Oficina' },
  { clase: 'bi-info-lg', nombre: 'Información' },
  { clase: 'bi-p-circle', nombre: 'Parqueadero' },
  { clase: 'bi-badge-wc', nombre: 'Baños' },
  { clase: 'bi-droplet', nombre: 'Agua' },
  { clase: 'bi-trash3', nombre: 'Basura' },
  { clase: 'bi-tree', nombre: 'Área verde' },
  { clase: 'bi-plus-lg', nombre: 'Capilla' },
  { clase: 'bi-person-wheelchair', nombre: 'Accesible' },
  { clase: 'bi-exclamation-triangle', nombre: 'Precaución' },
  { clase: 'bi-geo-alt', nombre: 'Punto de interés' },
  { clase: 'bi-star', nombre: 'Destacado' },
];
