import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { MealDefinitionFacade } from '../../../meals-definition/meals-definition.facade';
import { MealSelectionFacade } from '../../../meals-selection/meals-selection.facade';
import { MealCartStateService } from '../../../state/mealCart.service';
import { MealDefinitionStateService } from '../../../state/mealDefinition.service';
import { MealFilterStateService } from '../../../state/mealFilter.service';
import { MealStateService } from '../../../state/meal.service';
import { MealSelectionStateService } from '../../../state/mealSelection.service';
import { ModalConfirmComponent } from '../../../../../shared/layout/overlays/modal/modal-confirm/modal-confirm.component';
import { ModalService } from '../../../../../shared/layout/overlays/modal/modal.service';

@Injectable()
export class StepperFacade {
  private readonly router = inject(Router);
  private readonly modalService = inject(ModalService);
  private readonly mealDefinitionFacade = inject(MealDefinitionFacade);
  private readonly mealSelectionFacade = inject(MealSelectionFacade);
  private readonly mealDefinitionState = inject(MealDefinitionStateService);
  private readonly mealFilterState = inject(MealFilterStateService);
  private readonly mealSelectionState = inject(MealSelectionStateService);
  private readonly mealCartState = inject(MealCartStateService);
  private readonly mealState = inject(MealStateService);

  exitToMeals() {
    this.modalService.open(
      ModalConfirmComponent,
      {
        title: 'Discard meal plan?',
        message:
          'Your current planning selections will be cleared. Saved meals will not be affected.',
        btnConfirmText: 'Discard plan',
        btnConfirmColor: 'danger',
      },
      {
        onConfirm: () => {
          this.resetPlanningState();
          void this.router.navigate(['/meals']);
        },
      },
    );
  }

  private resetPlanningState() {
    this.mealDefinitionFacade.resetForNewPlan();
    this.mealSelectionFacade.resetForNewPlan();
    this.mealDefinitionState.state.set(this.mealDefinitionState.initialState);
    this.mealFilterState.state.set(this.mealFilterState.initialState);
    this.mealSelectionState.state.set(this.mealSelectionState.initialState);
    this.mealCartState.state.set(this.mealCartState.initialState);
    this.mealState.state.set(this.mealState.initialState);
  }
}
