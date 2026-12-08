import { inject, Injectable, signal } from '@angular/core';
import { SwPush } from '@angular/service-worker';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { AuthService } from '../../services/backend/auth.service';
import { FirebaseService } from '../../services/backend/firebase.service';
import { environment } from '../../../environments/environment';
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
  | 'unsupported'
  | 'service-worker-unavailable'
  | 'configuration-missing';

const REMINDERS_ENABLED_STORAGE_KEY = 'famappy.meal-reminders-enabled';
const PUSH_DEVICE_ID_STORAGE_KEY = 'famappy.push-device-id';

@Injectable({ providedIn: 'root' })
export class MealReminderService {
  private readonly swPush = inject(SwPush);
  private readonly authService = inject(AuthService);
  private readonly firebaseService = inject(FirebaseService);

  readonly enabled = signal(
    localStorage.getItem(REMINDERS_ENABLED_STORAGE_KEY) === 'true',
  );

  async enable(memberId: string): Promise<MealReminderEnableResult> {
    if (typeof Notification === 'undefined') {
      return 'unsupported';
    }

    if (!this.swPush.isEnabled) {
      return 'service-worker-unavailable';
    }

    if (!environment.webPushVapidPublicKey) {
      return 'configuration-missing';
    }

    const userId = this.requireUserId();
    const permission =
      Notification.permission === 'default'
        ? await Notification.requestPermission()
        : Notification.permission;

    if (permission !== 'granted') {
      return permission === 'denied' ? 'denied' : 'dismissed';
    }

    const subscription = await this.swPush.requestSubscription({
      serverPublicKey: environment.webPushVapidPublicKey,
    });
    const serializedSubscription = subscription.toJSON();
    const endpoint = serializedSubscription.endpoint;
    const auth = serializedSubscription.keys?.['auth'];
    const p256dh = serializedSubscription.keys?.['p256dh'];

    if (!endpoint || !auth || !p256dh) {
      throw new Error('The browser returned an incomplete push subscription.');
    }

    const deviceId =
      localStorage.getItem(PUSH_DEVICE_ID_STORAGE_KEY) ?? uuidv4();

    await setDoc(
      doc(this.firebaseService.db, 'notification-devices', deviceId),
      {
        userId,
        memberId,
        subscription: { endpoint, keys: { auth, p256dh } },
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        enabled: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    localStorage.setItem(PUSH_DEVICE_ID_STORAGE_KEY, deviceId);
    localStorage.setItem(REMINDERS_ENABLED_STORAGE_KEY, 'true');
    this.enabled.set(true);
    return 'enabled';
  }

  async disable(): Promise<void> {
    const deviceId = localStorage.getItem(PUSH_DEVICE_ID_STORAGE_KEY);
    if (deviceId) {
      const userId = this.requireUserId();
      const deviceRef = doc(
        this.firebaseService.db,
        'notification-devices',
        deviceId,
      );
      const device = await getDoc(deviceRef);

      if (device.exists()) {
        if (device.data()['userId'] !== userId) {
          throw new Error('The push subscription belongs to another account.');
        }

        await deleteDoc(deviceRef);
      }
    }

    if (this.swPush.isEnabled) {
      await this.swPush.unsubscribe();
    }

    localStorage.removeItem(PUSH_DEVICE_ID_STORAGE_KEY);
    localStorage.removeItem(REMINDERS_ENABLED_STORAGE_KEY);
    this.enabled.set(false);
  }

  async updateDeviceMember(memberId: string | null): Promise<void> {
    const deviceId = localStorage.getItem(PUSH_DEVICE_ID_STORAGE_KEY);
    if (!deviceId) return;

    const userId = this.requireUserId();
    const deviceRef = doc(
      this.firebaseService.db,
      'notification-devices',
      deviceId,
    );
    const device = await getDoc(deviceRef);

    if (!device.exists() || device.data()['userId'] !== userId) {
      throw new Error('The push subscription could not be found for this account.');
    }

    await updateDoc(deviceRef, {
      memberId,
      enabled: memberId !== null,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      updatedAt: serverTimestamp(),
    });
    const isEnabled = memberId !== null;
    localStorage.setItem(
      REMINDERS_ENABLED_STORAGE_KEY,
      isEnabled ? 'true' : 'false',
    );
    this.enabled.set(isEnabled);
  }

  private requireUserId(): string {
    const userId = this.authService.user()?.uid;
    if (!userId) {
      throw new Error('Sign in before enabling meal reminders.');
    }

    return userId;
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

function createBannerDismissalKey(memberId: string): string {
  return `famappy.meal-reminder-banner-dismissed:${memberId}`;
}

function createDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}
