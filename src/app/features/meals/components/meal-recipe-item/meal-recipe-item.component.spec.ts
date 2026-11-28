import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MealRecipeItemComponent } from './meal-recipe-item.component';
import { MealRecipeItemFacade } from './meal-recipe-item.facade';

describe('MealRecipeItemComponent', () => {
  let fixture: ComponentFixture<MealRecipeItemComponent>;
  let viewRecipe: jasmine.Spy;

  beforeEach(async () => {
    viewRecipe = jasmine.createSpy('viewRecipe');

    await TestBed.configureTestingModule({
      imports: [MealRecipeItemComponent],
    })
      .overrideComponent(MealRecipeItemComponent, {
        set: {
          providers: [
            {
              provide: MealRecipeItemFacade,
              useValue: {
                connect: () => {},
                totalTime: () => 0,
                recipeTitle: () => 'Test recipe',
                thumbnailUrl: () => '',
                mealCategoryName: () => 'Dinner',
                viewRecipe,
              },
            },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(MealRecipeItemComponent);
    fixture.componentRef.setInput('recipe', {});
    fixture.componentRef.setInput('canDeleteMeal', false);
    fixture.componentRef.setInput('canViewRecipe', false);
    fixture.detectChanges();
  });

  it('lets disabled recipe-view clicks bubble to the parent', () => {
    const parentClick = jasmine.createSpy('parentClick');
    const host = fixture.nativeElement as HTMLElement;
    host.addEventListener('click', parentClick);
    const recipeSurface = host.querySelector('a')!;

    recipeSurface.click();

    expect(viewRecipe).not.toHaveBeenCalled();
    expect(parentClick).toHaveBeenCalled();
  });

  it('opens the recipe when recipe viewing is enabled', () => {
    fixture.componentRef.setInput('canViewRecipe', true);
    fixture.detectChanges();
    const recipeSurface = (fixture.nativeElement as HTMLElement).querySelector(
      'a',
    )!;

    recipeSurface.click();

    expect(viewRecipe).toHaveBeenCalled();
  });
});
