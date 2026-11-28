import { Component, computed, inject, Input } from '@angular/core';
import { Router } from '@angular/router';
import { ShoppingStateService } from '../../state/shopping.service';
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { StepperFacade } from './stepper.facade';

@Component({
  selector: 'app-shopping-stepper',
  imports: [ButtonComponent],
  providers: [StepperFacade],
  templateUrl: './stepper.component.html',
  styleUrl: './stepper.component.css',
})
export class StepperComponent {
  private shoppingService = inject(ShoppingStateService);
  private router = inject(Router);
  private stepperFacade = inject(StepperFacade);

  @Input() navStep: number = 0;

  urls = [
    '/shopping/meals-selection',
    '/shopping/ingredients-selection',
    '/shopping/shopping-list-definition',
  ];

  steps = ['Meals', 'Ingredients', 'Shopping List'];

  selectStep(iter: number) {
    this.shoppingService.updateProperty('currentNavStep', iter);
    this.router.navigate([this.urls[iter - 1]]);
  }

  exitToMeals() {
    this.stepperFacade.exitToMeals();
  }

  currentNavStep = computed(() => this.shoppingService.state().currentNavStep);

  readonly canSelectStep2 = computed<boolean>(
    () => this.shoppingService.state().shoppingMealsSelected.length > 0,
  );
}
