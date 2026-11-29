import {
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { LoadingComponent } from '../../../shared/layout/overlays/loading/loading.component';
import { HeaderShellComponent } from '../../../shared/layout/shell/header-shell.component';
import { PageLayoutComponent } from '../../../shared/layout/primitives/page-layout.component';
import { SectionComponent } from '../../../shared/layout/primitives/section.component';
import { StackComponent } from '../../../shared/layout/primitives/stack.component';
import { InlineComponent } from '../../../shared/layout/primitives/inline.component';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { GridComponent } from '../../../shared/layout/primitives/grid.component';
import { ChipComponent } from '../../../shared/ui/chip/chip.component';
import { RouterLink } from '@angular/router';
import { getWeekDays } from '../../../shared/utils/calendar';
import { CapitalizePipe } from '../../../shared/pipes/capitalize.pipe';
import { MealFacade } from '../../meals/meals.facade';
import { NgClass } from '@angular/common';
import { ShoppingIngredientsSelectionFacade } from '../shopping-ingredients-selection/shopping-ingredients-selection.facade';
import { ShoppingStateService } from '../state/shopping.service';
import { StepperComponent } from '../components/stepper/stepper.component';

@Component({
  selector: 'app-shopping-meals-selection',
  imports: [
    RouterLink,
    LoadingComponent,
    HeaderShellComponent,
    PageLayoutComponent,
    StepperComponent,
    SectionComponent,
    StackComponent,
    InlineComponent,
    ButtonComponent,
    GridComponent,
    ChipComponent,
    CapitalizePipe,
    NgClass,
  ],
  templateUrl: './shopping-meals-selection.component.html',
  styleUrl: './shopping-meals-selection.component.css',
})
export class ShoppingMealsSelectionComponent {
  private mealFacade = inject(MealFacade);

  private shoppingService = inject(ShoppingStateService);

  readonly dailyMealPlans = computed(() => this.mealFacade.dailyMealPlans());

  readonly dataIsLoading = computed(() => false);

  weekDays = getWeekDays();

  readonly availableMeals = computed(() => {
    const meals: { dayName: string; mealType: 'lunch' | 'dinner' }[] = [];

    this.weekDays.forEach(({ dayName }) => {
      if (this.mealPlannedForDay(dayName, 'lunch')) {
        meals.push({ dayName, mealType: 'lunch' });
      }
      if (this.mealPlannedForDay(dayName, 'dinner')) {
        meals.push({ dayName, mealType: 'dinner' });
      }
    });

    return meals;
  });

  readonly allAvailableMealsSelected = computed(() => {
    const meals = this.availableMeals();
    return (
      meals.length > 0 &&
      meals.every(({ dayName, mealType }) =>
        this.isSelected(dayName, mealType),
      )
    );
  });

  // readonly selectedMeals = signal<{ dayName: string; mealType: string }[]>([]);
  selectedMeals = linkedSignal(() => {
    const shoppingMealsSelected =
      this.shoppingService.state().shoppingMealsSelected;

    const mixedShoppingMealsSelected = shoppingMealsSelected.map((meal) => {
      return { dayName: meal.weekDay.dayName, mealType: meal.recipe.mealType };
    });

    const uniqueShoppingMealsSelected = Array.from(
      new Map(
        mixedShoppingMealsSelected.map((item) => [
          `${item.dayName}|${item.mealType}`,
          item,
        ]),
      ).values(),
    );

    return uniqueShoppingMealsSelected;
  });

  public toggleSelectAll() {
    this.selectedMeals.set(
      this.allAvailableMealsSelected() ? [] : this.availableMeals(),
    );
  }

  public toggleSelection(dayName: string, mealType: string) {
    const isSelected = this.isSelected(dayName, mealType);
    if (isSelected) {
      this.selectedMeals.update((previous) =>
        previous.filter(
          (meal) => !(meal.dayName === dayName && meal.mealType === mealType),
        ),
      );
    } else {
      this.selectedMeals.update((previous) => [
        ...previous,
        { dayName, mealType },
      ]);
    }
  }

  isSelected(dayName: string, mealType: string): boolean {
    return this.selectedMeals().some(
      (meal) => meal.dayName === dayName && meal.mealType === mealType,
    );
  }

  mealPlannedForDay(dayName: string, mealType: string) {
    const mealExists = this.dailyMealPlans()?.some((meal) => {
      const test1 = meal.recipes.some((recipe) => recipe.mealType === mealType);
      return (
        meal.weekDay.dayName === dayName && meal.recipes.length > 0 && test1
      );
    });

    return mealExists;
  }

  readonly vaidateButtonText = computed(() => {
    const nbMeals = this.selectedMeals().length;
    if (nbMeals === 1) return `Validate 1 meal`;
    if (nbMeals > 1) return `Validate ${nbMeals} meals`;
    else return 'Validate';
  });

  validateMeals() {
    this.shoppingService.saveMealsForShoppingList(
      this.filteredMealPlans() ?? [],
    );
  }

  filteredMealPlans = computed(() => {
    const selected = this.selectedMeals();

    return this.dailyMealPlans()?.flatMap((plan) =>
      plan.recipes
        .filter((recipe) =>
          selected.some(
            (meal) =>
              meal.dayName === plan.weekDay.dayName &&
              meal.mealType === recipe.mealType,
          ),
        )
        .map((recipe) => ({
          weekDay: plan.weekDay,
          recipe,
        })),
    );
  });
}
