import { proveedoresTest } from '../../../../../testing/proveedores-test';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdquisicionComponent } from './adquisicion.component';

describe('AdquisicionComponent', () => {
  let component: AdquisicionComponent;
  let fixture: ComponentFixture<AdquisicionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdquisicionComponent],
      providers: proveedoresTest
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdquisicionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra todas las páginas cuando son pocas', () => {
    component.totalPaginas.set(5);
    expect(component.paginasVisibles()).toEqual([1, 2, 3, 4, 5]);
  });

  it('abrevia la paginación cuando hay muchas páginas', () => {
    component.totalPaginas.set(20);
    component.pagina.set(10);
    expect(component.paginasVisibles()).toEqual([1, null, 9, 10, 11, null, 20]);
    component.pagina.set(1);
    expect(component.paginasVisibles()).toEqual([1, 2, null, 20]);
  });
});
