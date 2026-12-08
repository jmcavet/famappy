import { TestBed } from '@angular/core/testing';
import { SwPush } from '@angular/service-worker';
import { AuthService } from '../../services/backend/auth.service';
import { FirebaseService } from '../../services/backend/firebase.service';
import {
  formatMealReminderBody,
  getAssignedMealsForDate,
  MealReminderService,
} from './meal-reminder.service';

describe('formatMealReminderBody', () => {
  it('lists recipes grouped by meal type', () => {
    expect(
      formatMealReminderBody([
        { mealType: 'dinner', recipeName: 'Vegetable curry' },
        { mealType: 'lunch', recipeName: 'Tomato soup' },
        { mealType: 'lunch', recipeName: 'Grilled cheese' },
      ]),
    ).toBe(
      'Lunch: Tomato soup, Grilled cheese\nDinner: Vegetable curry',
    );
  });

  it('returns an empty body when there are no assigned meals', () => {
    expect(formatMealReminderBody([])).toBe('');
  });
});

describe('getAssignedMealsForDate', () => {
  it('returns only the selected parent’s meals for the exact local date', () => {
    const date = new Date(2026, 11, 8);
    const assignments = [
      {
        cookId: 'parent-1',
        weekDay: { year: 2026, monthName: 'December', dayOfMonth: 8 },
        mealType: 'lunch' as const,
        mealName: 'Tomato soup',
      },
      {
        cookId: 'parent-2',
        weekDay: { year: 2026, monthName: 'December', dayOfMonth: 8 },
        mealType: 'dinner' as const,
        mealName: 'Vegetable curry',
      },
      {
        cookId: 'parent-1',
        weekDay: { year: 2025, monthName: 'December', dayOfMonth: 8 },
        mealType: 'dinner' as const,
        mealName: 'Old assignment',
      },
    ];

    expect(getAssignedMealsForDate(assignments, 'parent-1', date)).toEqual([
      { mealType: 'lunch', recipeName: 'Tomato soup' },
    ]);
  });

  it('uses the fallback label when a meal has no recipe name', () => {
    expect(
      getAssignedMealsForDate(
        [
          {
            cookId: 'parent-1',
            weekDay: { year: 2026, monthName: 'December', dayOfMonth: 8 },
            mealType: 'dinner',
            mealName: undefined,
          },
        ],
        'parent-1',
        new Date(2026, 11, 8),
      ),
    ).toEqual([{ mealType: 'dinner', recipeName: 'Untitled recipe' }]);
  });
});

describe('MealReminderService banner dismissal', () => {
  const memberId = 'parent-1';
  const storageKey = `famappy.meal-reminder-banner-dismissed:${memberId}`;
  let service: MealReminderService;

  beforeEach(() => {
    localStorage.removeItem(storageKey);
    TestBed.configureTestingModule({
      providers: [
        MealReminderService,
        { provide: SwPush, useValue: { isEnabled: false } },
        { provide: AuthService, useValue: {} },
        { provide: FirebaseService, useValue: {} },
      ],
    });
    service = TestBed.inject(MealReminderService);
  });

  afterEach(() => {
    localStorage.removeItem(storageKey);
  });

  it('keeps the banner dismissed for that parent for the rest of the day', () => {
    const today = new Date(2026, 11, 8);

    service.dismissBannerForToday(memberId, today);

    expect(service.isBannerDismissedForToday(memberId, today)).toBeTrue();
    expect(
      service.isBannerDismissedForToday(memberId, new Date(2026, 11, 9)),
    ).toBeFalse();
    expect(
      service.isBannerDismissedForToday('parent-2', today),
    ).toBeFalse();
  });
});
