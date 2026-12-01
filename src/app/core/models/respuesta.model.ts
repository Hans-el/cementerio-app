// Respuesta genérica de las operaciones de escritura del backend
export interface RespuestaApi {
    message?: string;
    mensaje?: string;
    [clave: string]: unknown;
}
