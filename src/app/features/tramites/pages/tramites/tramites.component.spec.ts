import { proveedoresTest } from '../../../../../testing/proveedores-test';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TramitesComponent } from './tramites.component';

describe('TramitesComponent', () => {
  let component: TramitesComponent;
  let fixture: ComponentFixture<TramitesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TramitesComponent],
      providers: proveedoresTest
    })
    .compileComponents();

    fixture = TestBed.createComponent(TramitesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
