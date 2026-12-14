import {
  Component,
  computed,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { IngredientsFacade } from './ingredients.facade';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { ChipComponent } from '../../shared/ui/chip/chip.component';
import { LoadingComponent } from '../../shared/layout/overlays/loading/loading.component';
import { HeaderShellComponent } from '../../shared/layout/shell/header-shell.component';
import { PageLayoutComponent } from '../../shared/layout/primitives/page-layout.component';
import { SectionComponent } from '../../shared/layout/primitives/section.component';
import { StackComponent } from '../../shared/layout/primitives/stack.component';
import { RowComponent } from '../../shared/layout/primitives/row.component';
import { InlineComponent } from '../../shared/layout/primitives/inline.component';
import { ModalService } from '../../shared/layout/overlays/modal/modal.service';
import { ModalEditIngredientComponent } from '../../shared/layout/overlays/modal/modal-edit-ingredient/modal-edit-ingredient.component';
import { ModalConfirmComponent } from '../../shared/layout/overlays/modal/modal-confirm/modal-confirm.component';
import { ModalAddIngredientComponent } from '../../shared/layout/overlays/modal/modal-add-ingredient/modal-add-ingredient.component';
import { IngredientDocInBackend } from '../../models/ingredient.model';

@Component({
  selector: 'app-ingredients',
  imports: [
    FormsModule,
    RouterLink,
    ButtonComponent,
    ChipComponent,
    HeaderShellComponent,
    PageLayoutComponent,
    SectionComponent,
    StackComponent,
    RowComponent,
    InlineComponent,
    ButtonComponent,
    LoadingComponent,
  ],
  providers: [IngredientsFacade],
  templateUrl: './ingredients.component.html',
  styleUrl: './ingredients.component.css',
})
export class IngredientsComponent {
  private facade = inject(IngredientsFacade);
  private modalService = inject(ModalService);
  private route = inject(ActivatedRoute);
  private readonly queryParamMap = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly isSelectionMode = computed(
    () => this.queryParamMap().get('mode') === 'select',
  );
  readonly pageTitle = computed(() =>
    this.isSelectionMode() ? 'Select Ingredient' : 'Ingredients',
  );
  readonly openActionMenuIngredientId = signal<string | null>(null);
  inputText = this.facade.inputText;
  pageIsLoading = this.facade.pageIsLoading;
  ingredientsFiltered = this.facade.ingredientsFiltered;
  ingredientCategoriesNames = this.facade.ingredientCategoriesNames;
  ingredientCategoryNameSelected = this.facade.ingredientCategoryNameSelected;
  selectedIngredientCategory = this.facade.selectedIngredientCategory;

  private actionMenuTrigger: HTMLButtonElement | null = null;

  toggleActionMenu(event: MouseEvent, ingredientId: string) {
    event.stopPropagation();

    if (this.openActionMenuIngredientId() === ingredientId) {
      this.closeActionMenu();
      return;
    }

    this.openActionMenuIngredientId.set(ingredientId);
    this.actionMenuTrigger =
      event.currentTarget instanceof HTMLButtonElement
        ? event.currentTarget
        : null;
  }

  @HostListener('document:click')
  closeActionMenu() {
    this.openActionMenuIngredientId.set(null);
    this.actionMenuTrigger = null;
  }

  @HostListener('document:keydown.escape')
  closeActionMenuOnEscape() {
    const trigger = this.actionMenuTrigger;
    this.closeActionMenu();
    trigger?.focus();
  }

  onResetInput() {
    this.facade.resetInput();
  }

  selectIngredientCategoryName(ingredientCategoryName: string) {
    this.facade.selectIngredientCategoryName(ingredientCategoryName);
  }

  selectIngredient(ingredientId: string) {
    this.facade.selectIngredient(ingredientId);
  }

  openAddIngredientModal() {
    const category = this.selectedIngredientCategory();
    if (!category) return;

    this.modalService.open(
      ModalAddIngredientComponent,
      {
        title: 'Enter a new ingredient',
        btnConfirmText: 'Create',
        btnConfirmColor: 'primary',
        existingItems: this.facade.dbIngredients().map((item) => item.name),
      },
      {
        onConfirm: (ingredient: {
          name: string;
          measure: number;
          unit: string | null;
          favorite: boolean;
        }) => {
          this.facade.addIngredient(
            category.id,
            ingredient.name,
            ingredient.measure,
            ingredient.unit ?? '',
            ingredient.favorite,
          );
        },
      },
    );
  }

  openUpdateModal(ingredient: IngredientDocInBackend) {
    this.closeActionMenu();
    this.modalService.open(
      ModalEditIngredientComponent,
      {
        title: 'Update ingredient',
        btnConfirmText: 'Update',
        btnConfirmColor: 'primary',
        existingItems: this.facade
          .dbIngredients()
          .filter((item) => item.id !== ingredient.id)
          .map((item) => item.name),
        ingredient,
      },
      {
        onConfirm: (changes: {
          name: string;
          measure: number;
          unit: string;
          isFavorite: boolean;
        }) => {
          this.facade.updateIngredient({ ...ingredient, ...changes });
        },
      },
    );
  }

  openDeleteModal(ingredient: IngredientDocInBackend) {
    this.closeActionMenu();
    this.modalService.open(
      ModalConfirmComponent,
      {
        title: 'Delete confirmation',
        message: `Do you really want to remove '${ingredient.name}'?`,
        btnConfirmText: 'Delete',
        btnConfirmColor: 'danger',
      },
      {
        onConfirm: () => this.facade.deleteIngredient(ingredient.id),
      },
    );
  }
}
