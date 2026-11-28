import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ModalConfirmComponent } from '../../../../shared/layout/overlays/modal/modal-confirm/modal-confirm.component';
import { ModalService } from '../../../../shared/layout/overlays/modal/modal.service';
import { ShoppingIngredientsSelectionFacade } from '../../shopping-ingredients-selection/shopping-ingredients-selection.facade';
import { ShoppingStateService } from '../../state/shopping.service';

@Injectable()
export class StepperFacade {
  private readonly router = inject(Router);
  private readonly modalService = inject(ModalService);
  private readonly shoppingIngredientsFacade = inject(
    ShoppingIngredientsSelectionFacade,
  );
  private readonly shoppingState = inject(ShoppingStateService);

  exitToMeals() {
    this.modalService.open(
      ModalConfirmComponent,
      {
        title: 'Discard shopping export?',
        message:
          'Your current meal and ingredient selections will be cleared. Saved shopping lists and items will not be affected.',
        btnConfirmText: 'Discard selection',
        btnConfirmColor: 'danger',
      },
      {
        onConfirm: () => {
          this.shoppingState.resetStateKeepListSelected();
          this.shoppingIngredientsFacade.resetForNewExport();
          void this.router.navigate(['/meals']);
        },
      },
    );
  }
}
