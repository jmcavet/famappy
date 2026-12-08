import {
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  Signal,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/backend/auth.service';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { GridResponsiveComponent } from '../../shared/layout/primitives/grid-responsive.component';
import { StackComponent } from '../../shared/layout/primitives/stack.component';
import { LoadingComponent } from '../../shared/layout/overlays/loading/loading.component';
import { SectionComponent } from '../../shared/layout/primitives/section.component';
import { HeaderShellComponent } from '../../shared/layout/shell/header-shell.component';
import { PageLayoutComponent } from '../../shared/layout/primitives/page-layout.component';
import { RowComponent } from '../../shared/layout/primitives/row.component';
import { CardComponent } from '../../shared/ui/card/card.component';
import { InlineComponent } from '../../shared/layout/primitives/inline.component';
import { currentDate, getWeekDays } from '../../shared/utils/calendar';
import { MealBackendService } from '../../services/backend/meal.service';
import { MealDocWithIdInBackend } from '../meals/state/mealCart.model';
import { CapitalizePipe } from '../../shared/pipes/capitalize.pipe';
import { MemberDomainFacade } from '../../domain-facades/member.facade';
import { RecipeDomainFacade } from '../../domain-facades/recipe.facade';
import { GridComponent } from '../../shared/layout/primitives/grid.component';
import { ShoppingListDomainFacade } from '../../domain-facades/shopping-list.facade';
import { ShoppingQuickItemsDomainFacade } from '../../domain-facades/shopping-quick-items.facade';
import { RecipeCardComponent } from '../recipes/components/recipe-card/recipe-card.component';
import { ModalService } from '../../shared/layout/overlays/modal/modal.service';
import { ManualEntryViewComponent } from '../meals/components/manual-entry-view/manual-entry-view.component';
import { ShoppingFacade } from '../shopping/shopping.facade';
import { ShoppingStateService } from '../shopping/state/shopping.service';
import { MinToHourPipe } from '../../shared/pipes/mintohour.pipe';
import { DeviceMemberSelectionService } from '../members/device-member-selection.service';
import {
  getAssignedMealsForDate,
  MealReminderItem,
  MealReminderService,
} from '../meals/meal-reminder.service';

interface MealReminderBanner {
  memberId: string;
  date: Date;
  meals: MealReminderItem[];
}

@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    HeaderShellComponent,
    PageLayoutComponent,
    RowComponent,
    ButtonComponent,
    StackComponent,
    GridResponsiveComponent,
    GridComponent,
    SectionComponent,
    InlineComponent,
    CardComponent,
    RecipeCardComponent,
    LoadingComponent,
    CapitalizePipe,
    MinToHourPipe,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  /* ════════════════════════════════
   * Dependencies (injected)
   * ════════════════════════════════*/

  private authService = inject(AuthService);
  private modalService = inject(ModalService);
  private router = inject(Router);

  /** Domain access (business state & actions) */
  private memberDomainFacade = inject(MemberDomainFacade);
  private recipeDomainFacade = inject(RecipeDomainFacade);
  private shoppingListDomainFacade = inject(ShoppingListDomainFacade);
  private shoppingQuickItemsDomainFacade = inject(
    ShoppingQuickItemsDomainFacade,
  );

  private mealBackendService = inject(MealBackendService);
  private deviceMemberSelection = inject(DeviceMemberSelectionService);
  private mealReminderService = inject(MealReminderService);

  /* ════════════════════════════════
   * Domain Data Access (proxies)
   * ════════════════════════════════ */
  readonly mealsLoading: Signal<boolean> = this.mealBackendService.loading;
  readonly membersLoading = this.memberDomainFacade.membersLoading;
  readonly recipesLoading = this.recipeDomainFacade.recipesLoading;
  readonly shoppingListsLoading =
    this.shoppingListDomainFacade.shoppingListsLoading;
  readonly shoppingQuickItemsLoading =
    this.shoppingQuickItemsDomainFacade.shoppingQuickItemsLoading;

  readonly dbMeals: Signal<MealDocWithIdInBackend[]> =
    this.mealBackendService.meals;
  private parents = this.memberDomainFacade.parents;
  readonly dbRecipes = this.recipeDomainFacade.dbRecipes;
  readonly shoppingListsWithItemCounts = computed(() => {
    const quickItems = this.shoppingQuickItemsDomainFacade.dbShoppingQuickItems();

    return this.shoppingListDomainFacade
      .dbShoppingLists()
      .map((shoppingList) => ({
        ...shoppingList,
        itemCount:
          (shoppingList.ingredients ?? []).length +
          (shoppingList.categoryItemIds ?? []).length +
          quickItems.filter((item) => item.shoppingListId === shoppingList.id)
            .length,
      }));
  });

  private shoppingFacade = inject(ShoppingFacade);
  private shoppingService = inject(ShoppingStateService);

  /** Declaration of local signals */
  readonly userName = this.authService.userName;
  readonly mealReminderBanner = signal<MealReminderBanner | null>(null);
  readonly mealReminderError = signal<string | null>(null);

  weekDays = getWeekDays();
  currentDate = currentDate();
  readonly currentYear = new Date().getFullYear();

  readonly user = this.authService.user;

  dataIsLoading = computed(() => {
    if (!this.authService.user() && !this.authService.userLoading()) {
      return false;
    }

    return (
      this.authService.userLoading() ||
      this.mealsLoading() ||
      this.membersLoading() ||
      this.recipesLoading() ||
      this.shoppingListsLoading() ||
      this.shoppingQuickItemsLoading()
    );
  });

  readonly dayMeals = computed(() => {
    // A meal from the backend represents only 1 recipe!
    // Transform the meals so that we get the recipe object itself instead of its id

    // Wait until the recipes and mealCategories have been loaded from the database
    if (this.dataIsLoading()) return;

    const { dayOfMonth, monthName, year } = this.weekDays[0];
    const meals = this.dbMeals().filter((meal) => {
      const weekDay = meal.weekDay;
      return (
        weekDay.dayOfMonth === dayOfMonth &&
        weekDay.monthName === monthName &&
        weekDay.year === year
      );
    });

    const dayMeals = meals.map((meal) => {
      const recipe = meal.recipeId
        ? this.dbRecipes().find((item) => item.id === meal.recipeId)
        : undefined;

      return {
        id: meal.id,
        weekDay: meal.weekDay,
        mealType: meal.mealType,
        cookId: meal.cookId,
        mealName: meal.manualRecipe?.name ?? recipe?.title,
        recipeId: meal.recipeId,
        servings: meal.servings,
        totalTime: recipe
          ? Number(recipe.preparationTime) + Number(recipe.cookingTime)
          : undefined,
        manualRecipe: meal.manualRecipe,
      };
    });

    // Sort the day meals by meal type (lunch first, then dinner)
    const dayMealsSorted = dayMeals.sort((a, b) =>
      b.mealType.localeCompare(a.mealType),
    );

    return dayMealsSorted;
  });

  constructor() {
    effect(() => {
      if (this.dataIsLoading()) return;

      const memberId = this.deviceMemberSelection.selectedMemberId();
      const dayMeals = this.dayMeals();
      if (
        !this.user() ||
        !memberId ||
        !dayMeals ||
        !this.mealReminderService.enabled()
      ) {
        this.mealReminderBanner.set(null);
        return;
      }

      const today = new Date();
      const meals: MealReminderItem[] = getAssignedMealsForDate(
        dayMeals,
        memberId,
        today,
      );
      if (meals.length === 0) {
        this.mealReminderBanner.set(null);
        return;
      }

      this.mealReminderBanner.set(
        this.mealReminderService.isBannerDismissedForToday(memberId, today)
          ? null
          : { memberId, date: today, meals },
      );

      void this.mealReminderService
        .notifyForToday(memberId, meals, today)
        .then(() => this.mealReminderError.set(null))
        .catch((error: unknown) => {
          console.error('Could not show today’s meal reminder:', error);
          this.mealReminderError.set(
            'Could not show today’s meal reminder. Check your browser notification settings.',
          );
        });
    });
  }

  dismissMealReminderBanner() {
    const banner = this.mealReminderBanner();
    if (!banner) return;

    this.mealReminderService.dismissBannerForToday(
      banner.memberId,
      banner.date,
    );
    this.mealReminderBanner.set(null);
  }

  private getRecipeNamebyId(recipeId: string) {
    return this.dbRecipes().find((recipe) => recipe.id === recipeId)?.title;
  }

  public getCookNameById(cookId: string | null) {
    return this.parents().find((parent) => parent.id === cookId)?.name ?? '?';
  }

  public getCookPosition(cookId: string | null) {
    const cookIndex = this.parents().findIndex(
      (parent) => parent.id === cookId,
    );

    if (!cookId) {
      return 'none';
    }

    if (cookIndex === 0) {
      return 'first';
    }
    return 'second';
  }

  randomRecipes = linkedSignal(() => {
    const nbRandomRecipes = 6;

    const shuffleRecipes = [...this.dbRecipes()]
      .sort(() => Math.random() - 0.5)
      .slice(0, nbRandomRecipes);

    return shuffleRecipes;
  });

  shuffleReipes() {
    const nbRandomRecipes = 6;

    const shuffleRecipes = [...this.dbRecipes()]
      .sort(() => Math.random() - 0.5)
      .slice(0, nbRandomRecipes);

    this.randomRecipes.set(shuffleRecipes);
  }

  public viewManualRecipe(manualRecipe: {
    name: string;
    ingredients: {
      name: string;
      measure: number | null;
      unit: string | null;
    }[];
    instructions: string[];
  }) {
    const { name, ingredients, instructions } = manualRecipe;
    this.modalService.open(ManualEntryViewComponent, {
      name,
      ingredients,
      instructions,
    });
  }

  navigateToShoppingPage(shoppingListName: string) {
    this.shoppingService.saveShoppingListSelection(shoppingListName);

    this.router.navigate(['/shopping']);
  }

  public viewRecipe(recipeId: string | null | undefined, servings: number) {
    if (!recipeId) return;

    const recipe = this.dbRecipes().find((item) => item.id === recipeId);
    if (!recipe) return;

    this.router.navigate(['/recipes', recipe.id], {
      state: { recipe, initialServings: servings },
    });
  }
}
