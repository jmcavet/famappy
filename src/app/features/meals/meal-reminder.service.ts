import { Injectable, signal } from '@angular/core';
import { months } from '../../shared/utils/calendar';

export type MealTypeForReminder = 'lunch' | 'dinner';

export interface MealReminderItem {
  mealType: MealTypeForReminder;
  recipeName: string;
}

export interface MealReminderAssignment {
  cookId: string | null;
  mealType: MealTypeForReminder;
  weekDay: {
    year: number;
    monthName: string;
    dayOfMonth: number;
  };
  mealName: string | undefined;
}

export type MealReminderEnableResult =
  | 'enabled'
  | 'denied'
  | 'dismissed'
  | 'unsupported';

const REMINDERS_ENABLED_STORAGE_KEY = 'famappy.meal-reminders-enabled';

@Injectable({ providedIn: 'root' })
export class MealReminderService {
  readonly enabled = signal(
    localStorage.getItem(REMINDERS_ENABLED_STORAGE_KEY) === 'true',
  );
  private readonly pendingNotifications = new Set<string>();

  async enable(): Promise<MealReminderEnableResult> {
    if (typeof Notification === 'undefined') {
      return 'unsupported';
    }

    const permission =
      Notification.permission === 'default'
        ? await Notification.requestPermission()
        : Notification.permission;

    if (permission !== 'granted') {
      return permission === 'denied' ? 'denied' : 'dismissed';
    }

    localStorage.setItem(REMINDERS_ENABLED_STORAGE_KEY, 'true');
    this.enabled.set(true);
    return 'enabled';
  }

  disable(): void {
    localStorage.removeItem(REMINDERS_ENABLED_STORAGE_KEY);
    this.enabled.set(false);
  }

  isBannerDismissedForToday(memberId: string, date: Date): boolean {
    return (
      localStorage.getItem(createBannerDismissalKey(memberId)) ===
      createDateKey(date)
    );
  }

  dismissBannerForToday(memberId: string, date: Date): void {
    localStorage.setItem(
      createBannerDismissalKey(memberId),
      createDateKey(date),
    );
  }

  async notifyForToday(
    memberId: string,
    meals: readonly MealReminderItem[],
    now: Date = new Date(),
  ): Promise<void> {
    if (
      !this.enabled() ||
      typeof Notification === 'undefined' ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    const body = formatMealReminderBody(meals);
    if (!body) return;

    const key = createMealReminderKey(memberId, now);
    if (
      localStorage.getItem(key) === 'sent' ||
      this.pendingNotifications.has(key)
    ) {
      return;
    }

    this.pendingNotifications.add(key);

    try {
      const registration =
        'serviceWorker' in navigator
          ? await navigator.serviceWorker.getRegistration()
          : undefined;

      if (registration) {
        await registration.showNotification('Meals to prepare today', {
          body,
          tag: key,
        });
      } else {
        new Notification('Meals to prepare today', { body, tag: key });
      }

      localStorage.setItem(key, 'sent');
    } finally {
      this.pendingNotifications.delete(key);
    }
  }
}

export function formatMealReminderBody(
  meals: readonly MealReminderItem[],
): string {
  return (['lunch', 'dinner'] as const)
    .map((mealType) => {
      const recipeNames = meals
        .filter((meal) => meal.mealType === mealType)
        .map((meal) => meal.recipeName);

      if (recipeNames.length === 0) return null;

      const label = mealType[0].toUpperCase() + mealType.slice(1);
      return `${label}: ${recipeNames.join(', ')}`;
    })
    .filter((line): line is string => line !== null)
    .join('\n');
}

export function getAssignedMealsForDate(
  meals: readonly MealReminderAssignment[],
  memberId: string,
  date: Date,
): MealReminderItem[] {
  return meals
    .filter(
      (meal) =>
        meal.cookId === memberId &&
        meal.weekDay.year === date.getFullYear() &&
        meal.weekDay.monthName === months[date.getMonth()] &&
        meal.weekDay.dayOfMonth === date.getDate(),
    )
    .map((meal) => ({
      mealType: meal.mealType,
      recipeName: meal.mealName ?? 'Untitled recipe',
    }));
}

function createMealReminderKey(memberId: string, date: Date): string {
  return `famappy.meal-reminder:${memberId}:${createDateKey(date)}`;
}

function createBannerDismissalKey(memberId: string): string {
  return `famappy.meal-reminder-banner-dismissed:${memberId}`;
}

function createDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}
