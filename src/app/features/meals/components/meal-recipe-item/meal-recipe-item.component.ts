import { Component, inject, input, Signal } from '@angular/core';
import { MinToHourPipe } from '../../../../shared/pipes/mintohour.pipe';
import { MealRecipeItemFacade } from './meal-recipe-item.facade';
import { InlineComponent } from '../../../../shared/layout/primitives/inline.component';
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { TagComponent } from '../../../../shared/ui/tag/tag.component';
import { MealWithId } from '../../state/mealCart.model';

export interface MealRecipeContext {
  recipe: Signal<any>;
  canDeleteMeal: Signal<boolean>;
  canViewRecipe: Signal<boolean>;
  servings: Signal<number>;
}

@Component({
  selector: 'app-meal-recipe-item',
  imports: [MinToHourPipe, InlineComponent, ButtonComponent, TagComponent],
  providers: [MealRecipeItemFacade],
  templateUrl: './meal-recipe-item.component.html',
  styleUrl: './meal-recipe-item.component.css',
})
export class MealRecipeItemComponent {
  /** Inputs */
  recipe = input.required<any>();
  canDeleteMeal = input.required<boolean>();
  canViewRecipe = input.required<boolean>();
  removeFromCart = input<boolean>(false);
  showImage = input<boolean>(true);
  servings = input<number>(1);

  /** UI Facade */
  private facade = inject(MealRecipeItemFacade);

  private ctx: MealRecipeContext = {
    recipe: this.recipe,
    canDeleteMeal: this.canDeleteMeal,
    canViewRecipe: this.canViewRecipe,
    servings: this.servings,
  };

  /** Rendered on UI */
  readonly totalTime = this.facade.totalTime;
  readonly recipeTitle = this.facade.recipeTitle;
  readonly thumbnailUrl = this.facade.thumbnailUrl;
  readonly mealCategoryName = this.facade.mealCategoryName;

  ngOnInit(): void {
    this.facade.connect(this.ctx);
  }

  onRemoveMeal(event: MouseEvent) {
    event.stopPropagation();

    if (this.canDeleteMeal()) {
      this.facade.openDeleteModal(event);
    } else if (this.removeFromCart()) {
      this.facade.removeRecipeFromCart();
    } else {
      this.facade.removeMealFromSummary();
    }
  }

  viewRecipe() {
    this.facade.viewRecipe();
  }

  onRecipeClick() {
    if (this.canViewRecipe()) {
      this.viewRecipe();
    }
  }
}
