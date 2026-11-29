import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MealFacade } from './meals.facade';
import { MealBackendService } from '../../services/backend/meal.service';
import { MealWithId } from './state/mealCart.model';
import { AuthService } from '../../services/backend/auth.service';
import { MemberDomainFacade } from '../../domain-facades/member.facade';
import { RecipeBackendService } from '../../services/backend/recipe.service';
import { MealCategoryBackendService } from '../../services/backend/meal-category.service';

/* ---------------------------------------------------
   MOCKS
--------------------------------------------------- */

class MealBackendServiceMock {
  loading = signal(false);
  meals = signal([]);
  deleteMealFromStore = jasmine.createSpy('deleteMealFromStore');
}

class RecipeBackendServiceMock {
  loading = signal(false);
  recipes = signal([]);
}

class MealCategoryBackendServiceMock {
  loading = signal(false);
  mealCategories = signal([]);
}

/* ---------------------------------------------------
   HELPERS
--------------------------------------------------- */

function createMeal(
  id: string,
  year: number,
  monthName: string,
  dayName: string,
  dayOfMonth: number,
): MealWithId {
  return {
    id,
    weekDay: {
      dayName,
      year,
      monthName,
      dayOfMonth,
    },
    mealType: 'lunch',
    servings: 2,
    cookId: null,
    manualRecipe: null,
    recipe: {
      id: 'recipe-id',
      title: 'Test recipe',
      preparationTime: 10,
      cookingTime: 20,
      servings: 2,
      difficulty: 'easy',
      price: 'low',
      frequency: 'weekly',
      seasonsSelected: [],
      recipeCategoryIds: [],
      mealCategoryId: 'cat-1',
      cuisineId: 'cuisine-1',
      source: '',
      comment: '',
      ingredients: [],
      instructions: [],
      imageUrl: null,
      thumbnailUrl: '',
    },
  };
}

/* ---------------------------------------------------
   TEST SUITE
--------------------------------------------------- */

describe('MealFacade', () => {
  let facade: MealFacade;
  let mealBackendService: MealBackendServiceMock;
  let authService: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MealFacade,
        { provide: MealBackendService, useClass: MealBackendServiceMock },
        { provide: RecipeBackendService, useClass: RecipeBackendServiceMock },
        {
          provide: MealCategoryBackendService,
          useClass: MealCategoryBackendServiceMock,
        },
        {
          provide: MemberDomainFacade,
          useValue: {
            membersLoading: signal(false),
            dbMembers: signal([]),
          },
        },
        {
          provide: AuthService,
          useValue: {
            userLoading: signal(true),
            user: signal(null),
          },
        },
      ],
    });

    facade = TestBed.inject(MealFacade);
    authService = TestBed.inject(AuthService);
    mealBackendService = TestBed.inject(
      MealBackendService,
    ) as unknown as MealBackendServiceMock;
  });

  /* ---------------------------------------------------
     BASIC
  --------------------------------------------------- */

  it('should be created', () => {
    expect(facade).toBeTruthy();
  });

  it('should wait for authentication before showing the empty-parent state', () => {
    expect(facade.nbParents()).toBe(0);
    expect(facade.dataIsLoading()).toBeTrue();

    authService.userLoading.set(false);

    expect(facade.dataIsLoading()).toBeFalse();
  });

  /* ---------------------------------------------------
     cleanOldMeals()
  --------------------------------------------------- */

  it('should do nothing when meal list is empty', () => {
    facade.cleanOldMeals([]);

    expect(mealBackendService.deleteMealFromStore).not.toHaveBeenCalled();
  });

  it('should not delete meals in the future', () => {
    const futureYear = new Date().getFullYear() + 1;

    const meals = [
      createMeal('future-meal', futureYear, 'January', 'monday', 10),
    ];

    facade.cleanOldMeals(meals);

    expect(mealBackendService.deleteMealFromStore).not.toHaveBeenCalled();
  });

  it('should delete meals older than today', () => {
    const pastYear = new Date().getFullYear() - 1;

    const meals = [createMeal('old-meal', pastYear, 'January', 'tuesday', 1)];

    facade.cleanOldMeals(meals);

    expect(mealBackendService.deleteMealFromStore).toHaveBeenCalledOnceWith(
      'old-meal',
    );
  });

  it('should delete only old meals when list is mixed', () => {
    const pastYear = new Date().getFullYear() - 1;
    const futureYear = new Date().getFullYear() + 1;

    const meals = [
      createMeal('old-meal', pastYear, 'January', 'thursday', 1),
      createMeal('future-meal', futureYear, 'January', 'friday', 1),
    ];

    facade.cleanOldMeals(meals);

    expect(mealBackendService.deleteMealFromStore).toHaveBeenCalledTimes(1);
    expect(mealBackendService.deleteMealFromStore).toHaveBeenCalledWith(
      'old-meal',
    );
  });

  it('should not issue duplicate deletes while an old meal is being removed', () => {
    const pastYear = new Date().getFullYear() - 1;
    const meals = [createMeal('old-meal', pastYear, 'January', 'tuesday', 1)];

    void facade.cleanOldMeals(meals);
    void facade.cleanOldMeals(meals);

    expect(mealBackendService.deleteMealFromStore).toHaveBeenCalledOnceWith(
      'old-meal',
    );
  });

  it('should log failures when cleaning up old meals', async () => {
    const pastYear = new Date().getFullYear() - 1;
    const error = new Error('Delete failed');
    const meals = [createMeal('old-meal', pastYear, 'January', 'tuesday', 1)];
    mealBackendService.deleteMealFromStore.and.returnValue(
      Promise.reject(error),
    );
    spyOn(console, 'error');

    await facade.cleanOldMeals(meals);

    expect(console.error).toHaveBeenCalledWith(
      'Failed to clean up old meal old-meal:',
      error,
    );
  });
});
