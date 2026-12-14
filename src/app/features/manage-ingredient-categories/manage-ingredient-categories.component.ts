import { Component, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ManageIngredientCategoriesFacade } from './manage-ingredient-categories.facade';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { LoadingComponent } from '../../shared/layout/overlays/loading/loading.component';
import { HeaderShellComponent } from '../../shared/layout/shell/header-shell.component';
import { PageLayoutComponent } from '../../shared/layout/primitives/page-layout.component';
import { SectionComponent } from '../../shared/layout/primitives/section.component';
import { StackComponent } from '../../shared/layout/primitives/stack.component';
import { InlineComponent } from '../../shared/layout/primitives/inline.component';
import { RowComponent } from '../../shared/layout/primitives/row.component';

@Component({
  selector: 'app-ingredient-categories-selection-page',
  imports: [
    FormsModule,
    RouterLink,
    ButtonComponent,
    HeaderShellComponent,
    PageLayoutComponent,
    SectionComponent,
    StackComponent,
    RowComponent,
    InlineComponent,
    ButtonComponent,
    LoadingComponent,
  ],
  providers: [ManageIngredientCategoriesFacade],
  templateUrl: './manage-ingredient-categories.component.html',
  styleUrl: './manage-ingredient-categories.component.css',
})
export class ManageIngredientCategoriesComponent {
  /** Services */
  private facade = inject(ManageIngredientCategoriesFacade);

  /** Declaration of signals communicating with firestore */
  readonly dbIngredientCategories = this.facade.dbIngredientCategories;
  readonly ingredientCategoriesSorted = this.facade.ingredientCategoriesSorted;
  readonly pageIsLoading = this.facade.pageIsLoading;
  readonly openActionMenuCategoryId = signal<string | null>(null);

  private actionMenuTrigger: HTMLButtonElement | null = null;

  openAddModal(event: MouseEvent) {
    this.facade.openAddModal(event);
  }

  toggleActionMenu(event: MouseEvent, categoryId: string) {
    event.stopPropagation();

    if (this.openActionMenuCategoryId() === categoryId) {
      this.closeActionMenu();
      return;
    }

    this.openActionMenuCategoryId.set(categoryId);
    this.actionMenuTrigger =
      event.currentTarget instanceof HTMLButtonElement
        ? event.currentTarget
        : null;
  }

  @HostListener('document:click')
  closeActionMenu() {
    this.openActionMenuCategoryId.set(null);
    this.actionMenuTrigger = null;
  }

  @HostListener('document:keydown.escape')
  closeActionMenuOnEscape() {
    const trigger = this.actionMenuTrigger;
    this.closeActionMenu();
    trigger?.focus();
  }

  openUpdateModal(event: MouseEvent, ingredientCategory: any) {
    this.closeActionMenu();
    this.facade.openUpdateModal(event, ingredientCategory);
  }

  openDeleteModal(event: MouseEvent, ingredientCategoryId: string) {
    this.closeActionMenu();
    this.facade.openDeleteModal(event, ingredientCategoryId);
  }
}
