import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ModalConfirmComponent } from '../../../../shared/layout/overlays/modal/modal-confirm/modal-confirm.component';
import {
  ModalOptions,
  ModalService,
} from '../../../../shared/layout/overlays/modal/modal.service';
import { ShoppingIngredientsSelectionFacade } from '../../shopping-ingredients-selection/shopping-ingredients-selection.facade';
import { ShoppingStateService } from '../../state/shopping.service';
import { StepperFacade } from './stepper.facade';

class ModalServiceMock {
  onConfirm?: ModalOptions['onConfirm'];
  open = jasmine.createSpy('open').and.callFake(
    (
      _component: typeof ModalConfirmComponent,
      _data: Record<string, unknown>,
      options?: ModalOptions,
    ) => {
      this.onConfirm = options?.onConfirm;
    },
  );
}

describe('Shopping StepperFacade', () => {
  it('confirms, resets the export, preserves the selected list, and navigates to meals', () => {
    const router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    const modalService = new ModalServiceMock();
    const shoppingIngredientsFacade = {
      resetForNewExport: jasmine.createSpy('resetForNewExport'),
    };
    const shoppingState = new ShoppingStateService();

    shoppingState.state.update((state) => ({
      ...state,
      shoppingMealsSelected: [{}],
      ingredientCategoryIdSelected: 'vegetables',
      measures: [{ id: 'ingredient-1', measure: 3 }],
      shoppingListNameSelected: 'Groceries',
      methodSelected: 'quick',
      shoppingCategoryNameSelected: 'Produce',
      currentNavStep: 3,
    }));

    TestBed.configureTestingModule({
      providers: [
        StepperFacade,
        { provide: Router, useValue: router },
        { provide: ModalService, useValue: modalService },
        {
          provide: ShoppingIngredientsSelectionFacade,
          useValue: shoppingIngredientsFacade,
        },
        { provide: ShoppingStateService, useValue: shoppingState },
      ],
    });

    const facade = TestBed.inject(StepperFacade);
    facade.exitToMeals();

    expect(modalService.open).toHaveBeenCalledWith(
      ModalConfirmComponent,
      jasmine.objectContaining({
        title: 'Discard shopping export?',
        btnConfirmText: 'Discard selection',
      }),
      jasmine.any(Object),
    );
    expect(router.navigate).not.toHaveBeenCalled();

    modalService.onConfirm?.(undefined);

    expect(shoppingIngredientsFacade.resetForNewExport).toHaveBeenCalled();
    expect(shoppingState.state()).toEqual({
      shoppingMealsSelected: [],
      ingredientCategoryIdSelected: '',
      measures: [],
      units: [],
      shoppingListNameSelected: 'Groceries',
      methodSelected: '',
      shoppingCategoryNameSelected: '',
      currentNavStep: 1,
    });
    expect(router.navigate).toHaveBeenCalledWith(['/meals']);
  });
});
