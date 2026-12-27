import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CategoryTab } from './category-tab';

describe('CategoryTab', () => {
  let component: CategoryTab;
  let fixture: ComponentFixture<CategoryTab>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoryTab],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryTab);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
