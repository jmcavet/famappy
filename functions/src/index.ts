import { initializeApp } from 'firebase-admin/app';
import {
  DocumentReference,
  FieldValue,
  getFirestore,
  Timestamp,
} from 'firebase-admin/firestore';
import { defineSecret, defineString } from 'firebase-functions/params';
import * as logger from 'firebase-functions/logger';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as webpush from 'web-push';

initializeApp();

const db = getFirestore();
const vapidPublicKey = defineSecret('WEB_PUSH_VAPID_PUBLIC_KEY');
const vapidPrivateKey = defineSecret('WEB_PUSH_VAPID_PRIVATE_KEY');
const vapidContact = defineString('WEB_PUSH_CONTACT');
const deliveryLeaseMs = 15 * 60 * 1000;

interface PushSubscription {
  endpoint: string;
  keys: {
    auth: string;
    p256dh: string;
  };
}

interface LocalDateTime {
  dateKey: string;
  year: number;
  monthName: string;
  dayOfMonth: number;
  hour: number;
}

interface DueDevice {
  ref: DocumentReference;
  deviceId: string;
  userId: string;
  memberId: string;
  localDateTime: LocalDateTime;
  subscription: PushSubscription;
}

interface ReminderItem {
  mealType: 'lunch' | 'dinner';
  recipeName: string;
}

interface HouseholdMealData {
  meals: FirebaseFirestore.QueryDocumentSnapshot[];
  recipeTitles: Map<string, string>;
}

export const sendDailyMealReminders = onSchedule(
  {
    schedule: 'every 5 minutes',
    timeZone: 'Etc/UTC',
    timeoutSeconds: 300,
    secrets: [vapidPublicKey, vapidPrivateKey],
  },
  async () => {
    webpush.setVapidDetails(
      vapidContact.value(),
      vapidPublicKey.value(),
      vapidPrivateKey.value(),
    );

    const devicesSnapshot = await db
      .collection('notification-devices')
      .where('enabled', '==', true)
      .get();
    const dueDevicesByUser = new Map<string, DueDevice[]>();
    const now = new Date();

    for (const deviceSnapshot of devicesSnapshot.docs) {
      const data = deviceSnapshot.data();
      const userId = readString(data['userId']);
      const memberId = readString(data['memberId']);
      const timeZone = readString(data['timeZone']);
      const subscription = readPushSubscription(data['subscription']);

      if (!userId || !memberId || !timeZone || !subscription) continue;

      let localDateTime: LocalDateTime;
      try {
        localDateTime = getLocalDateTime(now, timeZone);
      } catch (error) {
        logger.warn('Skipping a reminder device with an invalid timezone.', {
          deviceId: deviceSnapshot.id,
          timeZone,
          error,
        });
        continue;
      }

      if (localDateTime.hour !== 21) continue;

      const dueDevice: DueDevice = {
        ref: deviceSnapshot.ref,
        deviceId: deviceSnapshot.id,
        userId,
        memberId,
        localDateTime,
        subscription,
      };
      const userDevices = dueDevicesByUser.get(userId) ?? [];
      userDevices.push(dueDevice);
      dueDevicesByUser.set(userId, userDevices);
    }

    for (const [userId, userDevices] of dueDevicesByUser) {
      const householdData = await loadHouseholdMealData(userId);

      for (const device of userDevices) {
        const reminderItems = getReminderItems(
          householdData,
          device.memberId,
          device.localDateTime,
        );
        if (reminderItems.length === 0) continue;

        const claimed = await claimDailyDelivery(device, now.getTime());
        if (!claimed) continue;

        try {
          await webpush.sendNotification(
            device.subscription,
            createNotificationPayload(reminderItems),
            { TTL: 60 * 60 },
          );
          await device.ref.update({
            lastReminderDate: device.localDateTime.dateKey,
            lastReminderAt: FieldValue.serverTimestamp(),
            deliveryDate: device.localDateTime.dateKey,
            deliveryStatus: 'sent',
            deliveryLeaseUntil: FieldValue.delete(),
          });
        } catch (error) {
          const statusCode = readStatusCode(error);

          if (statusCode === 404 || statusCode === 410) {
            await device.ref.delete();
            logger.warn('Removed an expired meal reminder subscription.', {
              deviceId: device.deviceId,
              statusCode,
            });
            continue;
          }

          await device.ref.update({
            deliveryStatus: 'failed',
            deliveryLeaseUntil: FieldValue.delete(),
          });
          logger.error('Could not send a meal reminder.', {
            deviceId: device.deviceId,
            error,
          });
        }
      }
    }
  },
);

/**
 * Loads the recipes and meal assignments owned by one household.
 * @param {string} userId The account that owns the data.
 * @return {Promise<HouseholdMealData>} The meals and recipe title lookup.
 */
async function loadHouseholdMealData(
  userId: string,
): Promise<HouseholdMealData> {
  const [mealsSnapshot, recipesSnapshot] = await Promise.all([
    db.collection('meals').where('userId', '==', userId).get(),
    db.collection('recipes').where('userId', '==', userId).get(),
  ]);
  const recipeTitles = new Map<string, string>();

  for (const recipeSnapshot of recipesSnapshot.docs) {
    const title = readString(recipeSnapshot.data()['title']);
    if (title) recipeTitles.set(recipeSnapshot.id, title);
  }

  return {
    meals: mealsSnapshot.docs,
    recipeTitles,
  };
}

/**
 * Reserves a device's daily delivery to prevent duplicate scheduled runs.
 * @param {DueDevice} device The target device and local date.
 * @param {number} now Current time in milliseconds.
 * @return {Promise<boolean>} Whether this run acquired the reservation.
 */
async function claimDailyDelivery(
  device: DueDevice,
  now: number,
): Promise<boolean> {
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(device.ref);
    if (!snapshot.exists) return false;

    const data = snapshot.data();
    if (!data) return false;
    if (
      data['enabled'] !== true ||
      data['userId'] !== device.userId ||
      data['memberId'] !== device.memberId ||
      data['lastReminderDate'] === device.localDateTime.dateKey
    ) {
      return false;
    }

    const currentSubscription = readPushSubscription(data['subscription']);
    if (
      !currentSubscription ||
      currentSubscription.endpoint !== device.subscription.endpoint
    ) {
      return false;
    }

    const leaseUntil = data['deliveryLeaseUntil'];
    if (
      data['deliveryDate'] === device.localDateTime.dateKey &&
      data['deliveryStatus'] === 'sending' &&
      leaseUntil instanceof Timestamp &&
      leaseUntil.toMillis() > now
    ) {
      return false;
    }

    transaction.update(device.ref, {
      deliveryDate: device.localDateTime.dateKey,
      deliveryStatus: 'sending',
      deliveryLeaseUntil: Timestamp.fromMillis(now + deliveryLeaseMs),
    });
    return true;
  });
}

/**
 * Selects recipes assigned to a member on the device's local date.
 * @param {HouseholdMealData} householdData The meals and recipe title lookup.
 * @param {string} memberId The parent assigned to this device.
 * @param {LocalDateTime} localDateTime The device's local calendar date.
 * @return {ReminderItem[]} The assigned lunch and dinner recipes.
 */
function getReminderItems(
  householdData: HouseholdMealData,
  memberId: string,
  localDateTime: LocalDateTime,
): ReminderItem[] {
  const items: ReminderItem[] = [];

  for (const mealSnapshot of householdData.meals) {
    const meal = mealSnapshot.data();
    const weekDay = asRecord(meal['weekDay']);

    if (
      meal['cookId'] !== memberId ||
      !weekDay ||
      weekDay['year'] !== localDateTime.year ||
      weekDay['monthName'] !== localDateTime.monthName ||
      weekDay['dayOfMonth'] !== localDateTime.dayOfMonth
    ) {
      continue;
    }

    const mealType = meal['mealType'];
    if (mealType !== 'lunch' && mealType !== 'dinner') continue;

    const manualRecipe = asRecord(meal['manualRecipe']);
    const manualName = readString(manualRecipe?.['name']);
    const recipeId = readString(meal['recipeId']);
    const recipeName =
      manualName ??
      (recipeId ? householdData.recipeTitles.get(recipeId) : undefined);

    if (recipeName) items.push({ mealType, recipeName });
  }

  return items;
}

/**
 * Formats grouped meal names for the Angular service worker.
 * @param {ReminderItem[]} items The assigned recipes for the day.
 * @return {string} A serialized notification payload.
 */
function createNotificationPayload(items: readonly ReminderItem[]): string {
  const body = (['lunch', 'dinner'] as const)
    .map((mealType) => {
      const recipeNames = items
        .filter((item) => item.mealType === mealType)
        .map((item) => item.recipeName);
      if (recipeNames.length === 0) return null;

      const label = mealType[0].toUpperCase() + mealType.slice(1);
      return `${label}: ${recipeNames.join(', ')}`;
    })
    .filter((line): line is string => line !== null)
    .join('\n');

  return JSON.stringify({
    notification: {
      title: 'Meals to prepare today',
      body,
      data: {
        onActionClick: {
          default: {
            operation: 'openWindow',
            url: '/',
          },
        },
      },
    },
  });
}

/**
 * Gets local calendar fields for an IANA timezone.
 * @param {Date} date The current instant.
 * @param {string} timeZone The device's stored timezone.
 * @return {LocalDateTime} The local date, month, day, and hour.
 */
function getLocalDateTime(date: Date, timeZone: string): LocalDateTime {
  const parts: Record<string, string> = {};
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  });
  for (const part of formatter.formatToParts(date)) {
    parts[part.type] = part.value;
  }

  const year = Number(parts['year']);
  const month = Number(parts['month']);
  const dayOfMonth = Number(parts['day']);
  const hour = Number(parts['hour']);
  if (![year, month, dayOfMonth, hour].every(Number.isFinite)) {
    throw new Error('Could not determine the device local date and time.');
  }

  const monthName = new Intl.DateTimeFormat('en-US', {
    timeZone,
    month: 'long',
  }).format(date);
  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(
    dayOfMonth,
  ).padStart(2, '0')}`;

  return { dateKey, year, monthName, dayOfMonth, hour };
}

/**
 * Validates a stored Web Push subscription.
 * @param {unknown} value The untyped Firestore field.
 * @return {PushSubscription | null} The validated subscription.
 */
function readPushSubscription(value: unknown): PushSubscription | null {
  const subscription = asRecord(value);
  const keys = asRecord(subscription?.['keys']);
  const endpoint = readString(subscription?.['endpoint']);
  const auth = readString(keys?.['auth']);
  const p256dh = readString(keys?.['p256dh']);

  if (!endpoint || !auth || !p256dh || !isAllowedPushEndpoint(endpoint)) {
    return null;
  }

  return { endpoint, keys: { auth, p256dh } };
}

/**
 * Restricts outbound requests to recognized browser push-service hosts.
 * @param {string} endpoint The subscription endpoint to validate.
 * @return {boolean} Whether the endpoint uses an approved HTTPS host.
 */
function isAllowedPushEndpoint(endpoint: string): boolean {
  let hostname: string;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:') return false;
    hostname = url.hostname.toLowerCase();
  } catch {
    return false;
  }

  return (
    hostname === 'fcm.googleapis.com' ||
    hostname.endsWith('.fcm.googleapis.com') ||
    hostname === 'updates.push.services.mozilla.com' ||
    hostname.endsWith('.push.services.mozilla.com') ||
    hostname === 'web.push.apple.com' ||
    hostname.endsWith('.push.apple.com')
  );
}

/**
 * Reads a non-empty string from untyped Firestore data.
 * @param {unknown} value The value to check.
 * @return {string | null} The string, or null when invalid.
 */
function readString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/**
 * Narrows an unknown value to an object-like record.
 * @param {unknown} value The value to check.
 * @return {Record<string, unknown> | null} The record, or null when invalid.
 */
function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

/**
 * Reads an HTTP status code from a Web Push error.
 * @param {unknown} error The error raised while sending.
 * @return {number | null} The status code, or null when unavailable.
 */
function readStatusCode(error: unknown): number | null {
  const errorRecord = asRecord(error);
  const statusCode = errorRecord?.['statusCode'];
  return typeof statusCode === 'number' ? statusCode : null;
}
