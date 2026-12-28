import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminDahsboard } from './admin-dahsboard';

describe('AdminDahsboard', () => {
  let component: AdminDahsboard;
  let fixture: ComponentFixture<AdminDahsboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminDahsboard],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDahsboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
