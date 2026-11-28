import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MealDefinitionFacade } from '../../../meals-definition/meals-definition.facade';
import { MealSelectionFacade } from '../../../meals-selection/meals-selection.facade';
import { MealCartStateService } from '../../../state/mealCart.service';
import { MealDefinitionStateService } from '../../../state/mealDefinition.service';
import { MealFilterStateService } from '../../../state/mealFilter.service';
import { MealStateService } from '../../../state/meal.service';
import { MealSelectionStateService } from '../../../state/mealSelection.service';
import { ModalConfirmComponent } from '../../../../../shared/layout/overlays/modal/modal-confirm/modal-confirm.component';
import { ModalService, ModalOptions } from '../../../../../shared/layout/overlays/modal/modal.service';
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

describe('StepperFacade', () => {
  it('confirms, resets the planning state, and navigates to meals', () => {
    const router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    const modalService = new ModalServiceMock();
    const mealDefinitionFacade = {
      resetForNewPlan: jasmine.createSpy('resetForNewPlan'),
    };
    const mealSelectionFacade = {
      resetForNewPlan: jasmine.createSpy('resetForNewPlan'),
    };
    const definitionState = new MealDefinitionStateService();
    const filterState = new MealFilterStateService();
    const selectionState = new MealSelectionStateService();
    const cartState = new MealCartStateService();
    const mealState = new MealStateService();

    definitionState.state.set({
      plannedMealsCount: 6,
      mealCategoriesSelected: [],
    });
    filterState.state.update((state) => ({
      ...state,
      seasonsSelected: ['summer'],
    }));
    selectionState.state.update((state) => ({ ...state, ratio: 3 }));
    cartState.state.update((state) => ({
      ...state,
      finalCart: [
        {
          weekDay: {
            dayName: 'monday',
            dayOfMonth: 2,
            monthName: 'March',
            year: 2026,
          },
          recipe: null,
          mealType: 'lunch',
          servings: 2,
          cookId: null,
          manualRecipe: null,
        },
      ],
    }));
    mealState.state.update((state) => ({ ...state, currentNavStep: 4 }));

    TestBed.configureTestingModule({
      providers: [
        StepperFacade,
        { provide: Router, useValue: router },
        { provide: ModalService, useValue: modalService },
        { provide: MealDefinitionFacade, useValue: mealDefinitionFacade },
        { provide: MealSelectionFacade, useValue: mealSelectionFacade },
        { provide: MealDefinitionStateService, useValue: definitionState },
        { provide: MealFilterStateService, useValue: filterState },
        { provide: MealSelectionStateService, useValue: selectionState },
        { provide: MealCartStateService, useValue: cartState },
        { provide: MealStateService, useValue: mealState },
      ],
    });

    const facade = TestBed.inject(StepperFacade);
    facade.exitToMeals();

    expect(modalService.open).toHaveBeenCalledWith(
      ModalConfirmComponent,
      jasmine.objectContaining({
        title: 'Discard meal plan?',
        btnConfirmText: 'Discard plan',
      }),
      jasmine.any(Object),
    );
    expect(router.navigate).not.toHaveBeenCalled();

    modalService.onConfirm?.(undefined);

    expect(mealDefinitionFacade.resetForNewPlan).toHaveBeenCalled();
    expect(mealSelectionFacade.resetForNewPlan).toHaveBeenCalled();
    expect(definitionState.state()).toEqual(definitionState.initialState);
    expect(filterState.state()).toEqual(filterState.initialState);
    expect(selectionState.state()).toEqual(selectionState.initialState);
    expect(cartState.state()).toEqual(cartState.initialState);
    expect(mealState.state()).toEqual(mealState.initialState);
    expect(router.navigate).toHaveBeenCalledWith(['/meals']);
  });
});
