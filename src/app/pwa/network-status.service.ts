import { Injectable, Signal, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NetworkStatusService {
  private readonly onlineState = signal(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  readonly isOnline: Signal<boolean> = this.onlineState.asReadonly();
  private readonly offlineNoticeState = signal(false);
  readonly showOfflineNotice: Signal<boolean> =
    this.offlineNoticeState.asReadonly();
  private readonly connectionRestoredState = signal(false);
  readonly connectionRestored: Signal<boolean> =
    this.connectionRestoredState.asReadonly();
  private noticeTimeout: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    if (typeof window === 'undefined') return;

    window.addEventListener('online', this.markOnline);
    window.addEventListener('offline', this.markOffline);

    if (!this.onlineState()) this.markOffline();
  }

  private readonly markOnline = () => {
    const connectionWasOffline = !this.onlineState();
    this.onlineState.set(true);
    if (connectionWasOffline) this.connectionRestoredState.set(true);
    this.offlineNoticeState.set(false);
    this.clearNoticeTimeout();
  };

  private readonly markOffline = () => {
    this.onlineState.set(false);
    this.connectionRestoredState.set(false);
    this.offlineNoticeState.set(true);
    this.clearNoticeTimeout();
    this.noticeTimeout = setTimeout(
      () => this.offlineNoticeState.set(false),
      3000,
    );
  };

  private clearNoticeTimeout(): void {
    if (this.noticeTimeout) clearTimeout(this.noticeTimeout);
    this.noticeTimeout = undefined;
  }
}
