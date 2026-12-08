import { proveedoresTest } from '../../../../../testing/proveedores-test';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuditoriaComponent } from './auditoria.component';
import { RegistroAuditoria } from '../../models/auditoria.model';

describe('AuditoriaComponent', () => {
  let component: AuditoriaComponent;
  let fixture: ComponentFixture<AuditoriaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuditoriaComponent],
      providers: proveedoresTest,
    }).compileComponents();

    fixture = TestBed.createComponent(AuditoriaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra solo los campos modificados de un UPDATE', () => {
    const registro = {
      operacion: 'UPDATE',
      campos_modificados: ['telefono'],
      datos_anteriores: { telefono: '099', nombre: 'Ana' },
      datos_nuevos: { telefono: '098', nombre: 'Ana' },
    } as unknown as RegistroAuditoria;
    expect(component.cambios(registro)).toEqual([{ campo: 'telefono', antes: '099', despues: '098' }]);
  });

  it('distingue un valor vacío de uno nulo', () => {
    expect(component.valor(null)).toBe('—');
    expect(component.valor('')).toBe('(vacío)');
  });
});
