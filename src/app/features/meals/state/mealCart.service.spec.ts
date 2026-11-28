import { Meal, MealType } from './mealCart.model';
import { CalendarDay } from '../components/calendar/calendar.facade';
import { MealCartStateService } from './mealCart.service';
import { RecipeWithId } from '../../recipes/components/recipe-card/recipe.model';

function createRecipe(id: string): RecipeWithId {
  return {
    id,
    title: `Recipe ${id}`,
    preparationTime: 10,
    cookingTime: 20,
    servings: 2,
    difficulty: 'easy',
    price: 'low',
    frequency: 'weekly',
    seasonsSelected: [],
    recipeCategoryIds: [],
    mealCategoryId: 'category-id',
    cuisineId: 'cuisine-id',
    source: '',
    comment: '',
    ingredients: [],
    instructions: [],
    imageUrl: null,
    thumbnailUrl: '',
  };
}

describe('MealCartStateService', () => {
  it('removes a recipe from the cart and its selected recipes', () => {
    const service = new MealCartStateService();
    const recipeToRemove = createRecipe('recipe-to-remove');
    const remainingRecipe = createRecipe('remaining-recipe');
    service.state.update((state) => ({
      ...state,
      cart: [recipeToRemove, remainingRecipe],
      selectedRecipes: [recipeToRemove],
    }));

    service.removeRecipeFromCart(recipeToRemove.id);

    expect(service.state().cart).toEqual([remainingRecipe]);
    expect(service.state().selectedRecipes).toEqual([]);
  });

  it('updates servings only for meals on the selected day and meal type', () => {
    const service = new MealCartStateService();
    const selectedDay: CalendarDay = {
      dayName: 'monday',
      dayOfMonth: 2,
      monthName: 'March',
      year: 2026,
    };
    const makeMeal = (
      weekDay: CalendarDay,
      mealType: MealType,
    ): Meal => ({
      weekDay,
      recipe: null,
      mealType,
      servings: 2,
      cookId: null,
      manualRecipe: null,
    });

    service.state.update((state) => ({
      ...state,
      selectedDay,
      finalCart: [
        makeMeal(selectedDay, 'lunch'),
        makeMeal(selectedDay, 'lunch'),
        makeMeal(selectedDay, 'dinner'),
        makeMeal({ ...selectedDay, dayOfMonth: 9 }, 'lunch'),
      ],
    }));

    service.updateMealServings('lunch', 5);

    expect(service.state().finalCart.map((meal) => meal.servings)).toEqual([
      5, 5, 2, 2,
    ]);
  });
});
