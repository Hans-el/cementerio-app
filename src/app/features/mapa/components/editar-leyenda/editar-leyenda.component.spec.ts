import { ComponentFixture, TestBed } from '@angular/core/testing';
import { proveedoresTest } from '../../../../../testing/proveedores-test';
import { ModalActivo } from '../../../../core/modal/modal.service';
import { EditarLeyendaComponent } from './editar-leyenda.component';
import { Leyenda } from '../../models/leyenda.model';

describe('EditarLeyendaComponent', () => {
  let fixture: ComponentFixture<EditarLeyendaComponent>;
  let c: EditarLeyendaComponent;
  const leyenda: Leyenda = {
    predeterminada: false,
    elementos: [
      { id_leyenda: 1, etiqueta: 'Entrada', descripcion: null, forma: 'circulo', color: '#15803d', icono: 'bi-arrow-down-up', orden: 0 },
      { id_leyenda: 2, etiqueta: 'Camino', descripcion: null, forma: 'linea', color: '#c2bba3', icono: null, orden: 1 },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditarLeyendaComponent],
      providers: [...proveedoresTest, { provide: ModalActivo, useValue: { close: () => {}, dismiss: () => {} } }],
    }).compileComponents();
    fixture = TestBed.createComponent(EditarLeyendaComponent);
    c = fixture.componentInstance;
    c.iniciar(leyenda);
    fixture.detectChanges();
  });

  it('empieza sin cambios y detecta una edición', () => {
    expect(c.hayCambios()).toBeFalse();
    c.cambiar('etiqueta', 'Entrada principal');
    expect(c.hayCambios()).toBeTrue();
  });

  it('agrega un símbolo nuevo seleccionado y sin nombre', () => {
    c.agregar();
    expect(c.elementos().length).toBe(3);
    expect(c.seleccionado()).toBe(2);
    expect(c.incompletos()).toEqual([2]);
  });

  it('no guarda si hay símbolos sin nombre y selecciona el primero incompleto', () => {
    c.agregar();
    c.seleccionar(0);
    c.guardar();
    expect(c.intentoGuardar()).toBeTrue();
    expect(c.guardando()).toBeFalse();
    expect(c.seleccionado()).toBe(2);
  });

  it('reordena y elimina', () => {
    c.mover(0, 1);
    expect(c.elementos().map((e) => e.etiqueta)).toEqual(['Camino', 'Entrada']);
    c.eliminar(0);
    expect(c.elementos().map((e) => e.etiqueta)).toEqual(['Entrada']);
  });

  it('el ícono solo se asigna por defecto al cambiar a marcador', () => {
    c.seleccionar(1);
    c.cambiarForma('circulo');
    expect(c.actual()?.icono).toBe('bi-geo-alt');
  });
});
