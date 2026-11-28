import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MealFacade } from '../../meals/meals.facade';
import { CalendarDay } from '../../meals/components/calendar/calendar.facade';
import { MealWithId } from '../../meals/state/mealCart.model';
import { ShoppingStateService } from '../state/shopping.service';
import { ShoppingMealsSelectionComponent } from './shopping-meals-selection.component';

describe('ShoppingMealsSelectionComponent', () => {
  it('selects all available meals once and toggles all selections off', () => {
    const dailyMealPlans = signal<
      { weekDay: CalendarDay; recipes: MealWithId[] }[] | undefined
    >([]);

    TestBed.configureTestingModule({
      providers: [
        { provide: MealFacade, useValue: { dailyMealPlans } },
        ShoppingStateService,
      ],
    });

    const component = TestBed.runInInjectionContext(
      () => new ShoppingMealsSelectionComponent(),
    );
    const day = component.weekDays[0];

    dailyMealPlans.set([
      {
        weekDay: day,
        recipes: [
          {
            id: 'lunch',
            weekDay: day,
            recipe: null,
            mealType: 'lunch',
            servings: 1,
            cookId: null,
            manualRecipe: null,
          },
          {
            id: 'dinner',
            weekDay: day,
            recipe: null,
            mealType: 'dinner',
            servings: 1,
            cookId: null,
            manualRecipe: null,
          },
        ],
      },
    ]);

    component.toggleSelectAll();
    expect(component.selectedMeals()).toEqual([
      { dayName: day.dayName, mealType: 'lunch' },
      { dayName: day.dayName, mealType: 'dinner' },
    ]);
    expect(component.allAvailableMealsSelected()).toBeTrue();

    component.toggleSelection(day.dayName, 'lunch');
    expect(component.allAvailableMealsSelected()).toBeFalse();

    component.toggleSelectAll();
    expect(component.selectedMeals().length).toBe(2);
    component.toggleSelectAll();
    expect(component.selectedMeals()).toEqual([]);
  });
});
