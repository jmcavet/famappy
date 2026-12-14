import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  Input,
  signal,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '../../../../ui/button/button.component';
import { ModalService } from '../modal.service';
import { RowComponent } from '../../../primitives/row.component';
import { StackComponent } from '../../../primitives/stack.component';
import { SectionComponent } from '../../../primitives/section.component';
import { InlineComponent } from '../../../primitives/inline.component';
import { ChipComponent } from '../../../../ui/chip/chip.component';

@Component({
  selector: 'app-modal-add-ingredient',
  imports: [
    ButtonComponent,
    FormsModule,
    SectionComponent,
    StackComponent,
    RowComponent,
    InlineComponent,
    ChipComponent,
  ],
  templateUrl: './modal-add-ingredient.component.html',
  styleUrl: './modal-add-ingredient.component.css',
})
export class ModalAddIngredientComponent {
  @Input() title: string = '';
  @Input() existingItems: any[] = [];
  @Input() btnConfirmText: string = '';
  @Input() btnConfirmColor: 'primary' | 'secondary' | 'danger' = 'primary';

  name = signal<string>('');
  measure = signal<number | null>(null);
  unit = signal<string | null>(null);
  isFavorite = signal<boolean>(false);

  private modalService = inject(ModalService);

  invalidMessage: string | undefined = undefined;

  onCancel() {
    this.modalService.cancel();
  }

  toggleFavorite() {
    this.isFavorite.set(!this.isFavorite());
  }

  ngOnInit(): void {
    // Initialize the unit as null (& measure = 1)
    this.selectUnit(null);

    if (this.name().length === 0) return;

    this.invalidMessage = 'This name already exists in the database!';
  }

  onInputChange(value: string) {
    this.invalidMessage = this.existingItems.includes(value)
      ? 'This name already exists in the database!'
      : undefined;
  }

  selectUnit(unit: string | null) {
    this.unit.set(unit);

    if (unit === null) {
      this.measure.set(1);
    } else {
      this.measure.set(null);
    }
  }

  onConfirm() {
    const name = this.name().trim();
    const measure = this.measure();

    if (this.invalidMessage || name.length === 0 || measure === null) return;

    this.modalService.confirm({
      name,
      measure,
      unit: this.unit(),
      favorite: this.isFavorite(),
    });
  }
}
