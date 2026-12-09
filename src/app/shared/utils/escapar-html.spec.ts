import { escaparHtml } from './escapar-html';

describe('escaparHtml', () => {
  it('neutraliza etiquetas y atributos', () => {
    expect(escaparHtml('<img src=x onerror="alert(1)">')).toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  });
  it('conserva texto normal y acepta null/undefined/números', () => {
    expect(escaparHtml('José Ñúñez')).toBe('José Ñúñez');
    expect(escaparHtml(null)).toBe('');
    expect(escaparHtml(undefined)).toBe('');
    expect(escaparHtml(17)).toBe('17');
  });
});
