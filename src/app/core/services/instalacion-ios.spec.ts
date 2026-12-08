import { debeMostrarAyudaIOS, EntornoNavegador, DIAS_SIN_MOSTRAR } from './instalacion-ios';

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const MAC_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const DIA = 24 * 60 * 60 * 1000;

const entorno = (cambios: Partial<EntornoNavegador> = {}): EntornoNavegador => ({
  userAgent: IPHONE_SAFARI,
  platform: 'iPhone',
  maxTouchPoints: 5,
  instalada: false,
  ultimoCierre: null,
  ahora: 100 * DIA,
  ...cambios,
});

describe('debeMostrarAyudaIOS', () => {
  it('se muestra en iPhone con Safari', () => {
    expect(debeMostrarAyudaIOS(entorno())).toBeTrue();
  });

  it('se muestra en iPad (iPadOS se presenta como Mac táctil)', () => {
    expect(debeMostrarAyudaIOS(entorno({ userAgent: MAC_SAFARI, platform: 'MacIntel', maxTouchPoints: 5 }))).toBeTrue();
  });

  it('no se muestra en Android ni en un Mac de escritorio', () => {
    expect(debeMostrarAyudaIOS(entorno({ userAgent: ANDROID_CHROME, platform: 'Linux armv8l' }))).toBeFalse();
    expect(debeMostrarAyudaIOS(entorno({ userAgent: MAC_SAFARI, platform: 'MacIntel', maxTouchPoints: 0 }))).toBeFalse();
  });

  it('no se muestra si la app ya está instalada', () => {
    expect(debeMostrarAyudaIOS(entorno({ instalada: true }))).toBeFalse();
  });

  it('no se muestra dentro de Instagram o Facebook (no permiten instalar)', () => {
    expect(debeMostrarAyudaIOS(entorno({ userAgent: IPHONE_SAFARI + ' Instagram 300.0' }))).toBeFalse();
    expect(debeMostrarAyudaIOS(entorno({ userAgent: IPHONE_SAFARI + ' [FBAN/FBIOS;FBAV/450.0]' }))).toBeFalse();
  });

  it('si el usuario lo cerró, vuelve a salir solo pasados los días configurados', () => {
    const ahora = 100 * DIA;
    expect(debeMostrarAyudaIOS(entorno({ ahora, ultimoCierre: ahora - 2 * DIA }))).toBeFalse();
    expect(debeMostrarAyudaIOS(entorno({ ahora, ultimoCierre: ahora - (DIAS_SIN_MOSTRAR + 1) * DIA }))).toBeTrue();
  });
});
