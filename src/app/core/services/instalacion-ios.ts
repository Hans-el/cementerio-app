// iPhone/iPad no emiten 'beforeinstallprompt': la app solo se instala a mano desde
// el menú Compartir -> "Agregar a pantalla de inicio". Aquí se decide cuándo mostrar
// un banner con esas instrucciones.

export const CLAVE_CIERRE_AYUDA_IOS = 'ayudaInstalarIOSCerrada';
/** Si el usuario cierra el banner, no se vuelve a mostrar durante este tiempo. */
export const DIAS_SIN_MOSTRAR = 14;

export interface EntornoNavegador {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  /** true si la app ya se abrió desde el ícono de la pantalla de inicio */
  instalada: boolean;
  /** Fecha (ms) en que el usuario cerró el banner por última vez, o null */
  ultimoCierre: number | null;
  ahora: number;
}

export const esIOS = (userAgent: string, platform: string, maxTouchPoints: number): boolean =>
  /iPhone|iPad|iPod/i.test(userAgent) ||
  // iPadOS se presenta como un Mac de escritorio, pero con pantalla táctil
  (platform === 'MacIntel' && maxTouchPoints > 1);

/** Navegadores dentro de otras apps (Instagram, Facebook, TikTok...): no permiten instalar. */
export const esNavegadorIntegrado = (userAgent: string): boolean =>
  /FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|musical_ly|Snapchat|LinkedInApp|GSA\//i.test(userAgent);

export const debeMostrarAyudaIOS = (e: EntornoNavegador): boolean => {
  if (!esIOS(e.userAgent, e.platform, e.maxTouchPoints)) return false;
  if (e.instalada || esNavegadorIntegrado(e.userAgent)) return false;
  if (e.ultimoCierre && e.ahora - e.ultimoCierre < DIAS_SIN_MOSTRAR * 24 * 60 * 60 * 1000) return false;
  return true;
};

/** Lee el entorno real del navegador (localStorage puede fallar en modo privado). */
export const entornoActual = (): EntornoNavegador => {
  let ultimoCierre: number | null = null;
  try {
    ultimoCierre = Number(localStorage.getItem(CLAVE_CIERRE_AYUDA_IOS)) || null;
  } catch {
    ultimoCierre = null;
  }
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    instalada:
      (navigator as Navigator & { standalone?: boolean }).standalone === true ||
      window.matchMedia?.('(display-mode: standalone)').matches === true,
    ultimoCierre,
    ahora: Date.now(),
  };
};

export const recordarCierreAyudaIOS = (): void => {
  try {
    localStorage.setItem(CLAVE_CIERRE_AYUDA_IOS, String(Date.now()));
  } catch {
    // Sin almacenamiento (modo privado): simplemente volverá a mostrarse otro día
  }
};
