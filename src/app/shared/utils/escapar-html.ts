/**
 * Escapa texto antes de insertarlo en HTML construido a mano (p. ej. la opción `html` de
 * SweetAlert2, que NO sanea su contenido). Todo dato que venga del servidor o del usuario
 * (nombres, descripciones, códigos) debe pasar por aquí; si no, un nombre como
 * `<img src=x onerror=...>` ejecutaría código en la sesión de quien abre la ventana.
 */
export const escaparHtml = (valor: unknown): string =>
  String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
