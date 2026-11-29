import { Location } from '@angular/common';
import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../../services/backend/auth.service';
import { CuisineBackendService } from '../../services/backend/cuisine.service';
import { IngredientCategoryBackendService } from '../../services/backend/ingredient-category.service';
import { IngredientBackendService } from '../../services/backend/ingredient.service';
import { MealBackendService } from '../../services/backend/meal.service';
import { MealCategoryBackendService } from '../../services/backend/meal-category.service';
import { RecipeCategoryBackendService } from '../../services/backend/recipe-category.service';
import { RecipeBackendService } from '../../services/backend/recipe.service';
import { RecipeStateService } from '../../services/state/recipe.service';
import { RecipesComponent } from './recipes.component';

describe('RecipesComponent', () => {
  let component: RecipesComponent;
  let authLoading: WritableSignal<boolean>;
  let recipeCategoriesLoading: WritableSignal<boolean>;

  beforeEach(() => {
    authLoading = signal(true);
    recipeCategoriesLoading = signal(false);

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: {} },
        { provide: Location, useValue: {} },
        { provide: AuthService, useValue: { userLoading: authLoading } },
        { provide: MealBackendService, useValue: {} },
        {
          provide: RecipeBackendService,
          useValue: { recipes: signal([]), loading: signal(false) },
        },
        {
          provide: MealCategoryBackendService,
          useValue: {
            mealCategories: signal([]),
            loading: signal(false),
          },
        },
        {
          provide: CuisineBackendService,
          useValue: { cuisines: signal([]), loading: signal(false) },
        },
        {
          provide: RecipeCategoryBackendService,
          useValue: {
            recipeCategories: signal([]),
            loading: recipeCategoriesLoading,
          },
        },
        {
          provide: IngredientBackendService,
          useValue: { ingredients: signal([]), loading: signal(false) },
        },
        {
          provide: IngredientCategoryBackendService,
          useValue: {
            ingredientCategories: signal([]),
            loading: signal(false),
          },
        },
        { provide: RecipeStateService, useValue: new RecipeStateService() },
      ],
    });

    component = TestBed.runInInjectionContext(() => new RecipesComponent());
  });

  it('waits for authentication before showing the empty state', () => {
    expect(component.canShowPage()).toBeTrue();

    authLoading.set(false);

    expect(component.canShowPage()).toBeFalse();
  });

  it('waits for recipe categories to finish loading', () => {
    authLoading.set(false);
    recipeCategoriesLoading.set(true);

    expect(component.canShowPage()).toBeTrue();
  });
});
