import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ColorSwatches } from './color-swatches';

describe('ColorSwatches', () => {
  let component: ColorSwatches;
  let fixture: ComponentFixture<ColorSwatches>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ColorSwatches],
    }).compileComponents();

    fixture = TestBed.createComponent(ColorSwatches);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
