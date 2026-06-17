import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { vi } from 'vitest';

import { CustomerFiltersComponent } from './customer-filters.component';
import { CUSTOMER_ALL_CATEGORY } from '../../customer.constants';

describe('CustomerFiltersComponent', () => {
  let component: CustomerFiltersComponent;
  let fixture: ComponentFixture<CustomerFiltersComponent>;

  const CATEGORIES = [CUSTOMER_ALL_CATEGORY, 'Limpeza', 'Manutenção', 'Beleza'];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        CustomerFiltersComponent,
        ReactiveFormsModule,
        NoopAnimationsModule,
        TranslateModule.forRoot(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CustomerFiltersComponent);
    component = fixture.componentInstance;
    component.categories = CATEGORIES;
    component.selectedCategory = CUSTOMER_ALL_CATEGORY;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('chips de categoria', () => {
    it('deve renderizar um chip para cada categoria', () => {
      const chips: NodeListOf<HTMLButtonElement> =
        fixture.nativeElement.querySelectorAll('.filter-chip');
      expect(chips.length).toBe(CATEGORIES.length);
    });

    it('deve aplicar filter-chip--active ao chip da categoria selecionada', () => {
      // fixture.componentRef.setInput() é a forma correta de alterar @Input()
      // após o primeiro detectChanges — evita NG0100 (ExpressionChangedAfterItHasBeenChecked)
      fixture.componentRef.setInput('selectedCategory', 'Limpeza');
      fixture.detectChanges();

      const chips: NodeListOf<HTMLButtonElement> =
        fixture.nativeElement.querySelectorAll('.filter-chip');

      // index 0 = __ALL__, index 1 = Limpeza
      expect(chips[0].classList).not.toContain('filter-chip--active');
      expect(chips[1].classList).toContain('filter-chip--active');
    });

    it('deve manter apenas um chip ativo por vez', () => {
      fixture.componentRef.setInput('selectedCategory', 'Manutenção');
      fixture.detectChanges();

      const activeChips = fixture.nativeElement.querySelectorAll('.filter-chip--active');
      expect(activeChips.length).toBe(1);
    });

    it('deve aplicar filter-chip--active ao chip "Todos" quando selectedCategory é __ALL__', () => {
      component.selectedCategory = CUSTOMER_ALL_CATEGORY;
      fixture.detectChanges();

      const firstChip: HTMLButtonElement =
        fixture.nativeElement.querySelector('.filter-chip');
      expect(firstChip.classList).toContain('filter-chip--active');
    });
  });

  describe('isAllCategory', () => {
    it('deve retornar true para CUSTOMER_ALL_CATEGORY', () => {
      expect(component.isAllCategory(CUSTOMER_ALL_CATEGORY)).toBe(true);
    });

    it('deve retornar false para qualquer outra categoria', () => {
      expect(component.isAllCategory('Limpeza')).toBe(false);
      expect(component.isAllCategory('Manutenção')).toBe(false);
      expect(component.isAllCategory('')).toBe(false);
    });
  });

  describe('seleção de categoria', () => {
    it('deve emitir categoryChange ao clicar em um chip', () => {
      const spy = vi.spyOn(component.categoryChange, 'emit');
      const chips: NodeListOf<HTMLButtonElement> =
        fixture.nativeElement.querySelectorAll('.filter-chip');

      chips[1].click(); // Limpeza
      expect(spy).toHaveBeenCalledWith('Limpeza');
    });

    it('deve emitir CUSTOMER_ALL_CATEGORY ao clicar no chip "Todos"', () => {
      const spy = vi.spyOn(component.categoryChange, 'emit');
      const firstChip: HTMLButtonElement =
        fixture.nativeElement.querySelector('.filter-chip');

      firstChip.click();
      expect(spy).toHaveBeenCalledWith(CUSTOMER_ALL_CATEGORY);
    });
  });

  describe('busca', () => {
    it('deve emitir searchTermChange ao digitar no campo de busca', () => {
      const spy = vi.spyOn(component.searchTermChange, 'emit');
      component.searchControl.setValue('corte');
      expect(spy).toHaveBeenCalledWith('corte');
    });

    it('deve refletir o searchTerm recebido via @Input', () => {
      component.searchTerm = 'manutencao';
      expect(component.searchControl.value).toBe('manutencao');
    });

    it('não deve emitir evento ao sincronizar searchTerm via @Input', () => {
      const spy = vi.spyOn(component.searchTermChange, 'emit');
      component.searchTerm = 'teste';
      expect(spy).not.toHaveBeenCalled();
    });
  });
});
