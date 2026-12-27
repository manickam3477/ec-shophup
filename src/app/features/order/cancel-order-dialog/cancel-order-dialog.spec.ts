import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CancelOrderDialog } from './cancel-order-dialog';

describe('CancelOrderDialog', () => {
  let component: CancelOrderDialog;
  let fixture: ComponentFixture<CancelOrderDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CancelOrderDialog],
    }).compileComponents();

    fixture = TestBed.createComponent(CancelOrderDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
