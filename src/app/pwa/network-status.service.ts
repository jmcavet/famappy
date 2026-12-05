import { Injectable, Signal, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NetworkStatusService {
  private readonly onlineState = signal(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  readonly isOnline: Signal<boolean> = this.onlineState.asReadonly();

  constructor() {
    if (typeof window === 'undefined') return;

    window.addEventListener('online', this.markOnline);
    window.addEventListener('offline', this.markOffline);
  }

  private readonly markOnline = () => this.onlineState.set(true);
  private readonly markOffline = () => this.onlineState.set(false);
}
