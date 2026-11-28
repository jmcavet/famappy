import { Injectable, signal } from '@angular/core';
import { Meal, MealCartState, MealType } from './mealCart.model';
import { RecipeWithId } from '../../recipes/components/recipe-card/recipe.model';

@Injectable({
  providedIn: 'root',
})
export class MealCartStateService {
  initialState: MealCartState = {
    cart: [],
    finalCart: [],
    selectedDay: {
      dayName: '',
      dayOfMonth: 1,
      monthName: '',
      year: 2026,
    },
    selectedRecipes: [],
  };

  state = signal<MealCartState>(this.initialState);

  addRecipesToCart(recipes: RecipeWithId[]) {
    const currentCart = this.state().cart;
    this.updateProperty('cart', [...currentCart, ...recipes]);
  }

  removeRecipesFromCart() {
    const recipes = this.state().selectedRecipes;
    const recipeIdsToRemove = recipes.map((item) => item.id);

    const updatedRecipes = this.state().cart.filter(
      (item) => !recipeIdsToRemove.includes(item.id),
    );

    this.updateProperty('cart', updatedRecipes);
  }

  removeRecipeFromCart(recipeId: string) {
    this.state.update((state) => ({
      ...state,
      cart: state.cart.filter((recipe) => recipe.id !== recipeId),
      selectedRecipes: state.selectedRecipes.filter(
        (recipe) => recipe.id !== recipeId,
      ),
    }));
  }

  resetSelectedRecipes() {
    this.updateProperty('selectedRecipes', []);
  }

  assignCook(mealType: string, weekDayName: string, cookId: string) {
    this.state.update((state) => {
      return {
        ...state,
        finalCart: state.finalCart.map((item) => ({
          ...item,
          cookId:
            weekDayName === item.weekDay.dayName && mealType === item.mealType
              ? cookId
              : item.cookId,
        })),
      };
    });
  }

  allocateRecipesToWeekDay(
    mealType: MealType,
    servings: number,
    cookId: string | null,
  ) {
    const { selectedDay, selectedRecipes, finalCart } = this.state();

    const newMeals: Meal[] = selectedRecipes.map((recipe) => ({
      weekDay: selectedDay,
      recipe,
      mealType,
      servings,
      cookId,
      manualRecipe: null,
    }));

    this.updateProperty('finalCart', [...finalCart, ...newMeals]);
  }

  increaseServings(mealType: string) {
    this.state.update((state) => ({
      ...state,
      finalCart: state.finalCart.map((meal) =>
        meal.mealType === mealType && meal.weekDay === this.state().selectedDay
          ? { ...meal, servings: meal.servings + 1 }
          : meal,
      ),
    }));
  }

  decreaseServings(mealType: string) {
    this.state.update((state) => ({
      ...state,
      finalCart: state.finalCart.map((meal) =>
        meal.mealType === mealType && meal.weekDay === this.state().selectedDay
          ? { ...meal, servings: meal.servings - 1 }
          : meal,
      ),
    }));
  }

  getMealServings(mealType: MealType): number | undefined {
    const { finalCart, selectedDay } = this.state();

    return finalCart.find(
      (meal) =>
        meal.mealType === mealType &&
        this.isSameDay(meal.weekDay, selectedDay),
    )?.servings;
  }

  getCookId(mealType: MealType) {
    const { finalCart, selectedDay } = this.state();

    return finalCart.find(
      (meal) =>
        meal.mealType === mealType &&
        this.isSameDay(meal.weekDay, selectedDay),
    )?.cookId;
  }

  updateMealServings(mealType: MealType, servings: number) {
    this.state.update((state) => ({
      ...state,
      finalCart: state.finalCart.map((meal) =>
        meal.mealType === mealType &&
        this.isSameDay(meal.weekDay, state.selectedDay)
          ? { ...meal, servings }
          : meal,
      ),
    }));
  }

  private isSameDay(
    first: Meal['weekDay'],
    second: Meal['weekDay'],
  ): boolean {
    return (
      first.dayName === second.dayName &&
      first.dayOfMonth === second.dayOfMonth &&
      first.monthName === second.monthName &&
      first.year === second.year
    );
  }

  removeRecipeFromWeekDay(recipe: RecipeWithId) {
    const recipeIdToRemove = recipe.id;

    const updatedRecipes = this.state().finalCart.filter(
      (item) => recipeIdToRemove !== item.recipe?.id,
    );

    this.updateProperty('finalCart', updatedRecipes);
    console.log('AFTER: ', this.state().finalCart);
  }

  updateProperty<key extends keyof MealCartState>(
    key: key,
    value: MealCartState[key],
  ) {
    this.state.update((state) => {
      return {
        ...state,
        [key]: value,
      };
    });
  }

  resetFinalCart() {
    this.state.update((state) => ({
      ...state,
      finalCart: [],
    }));
  }
}
