import { Component, computed, inject } from '@angular/core';
import { NetworkStatusService } from '../../../pwa/network-status.service';

@Component({
  selector: 'app-header-shell',
  standalone: true,
  template: `
    <ng-content />
    @if (!isOnline()) {
      <div class="offline-indicator" role="status" aria-label="Offline">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          style="width: 16px; height: 16px; flex: none"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M2 8.5a15 15 0 0 1 19.2-1.4" />
          <path d="M5 12a10 10 0 0 1 11.5-1.2" />
          <path d="M8.5 15.5a5 5 0 0 1 4.7-.8" />
          <path d="m3 3 18 18" />
          <path d="M12 20h.01" />
        </svg>
        <span>Offline</span>
      </div>
    }
  `,
  host: {
    '[class]': 'hostClasses()',
  },
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }

      .offline-indicator {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.375rem;
        padding: 0.25rem 0.75rem;
        color: #78350f;
        background: #fffbeb;
        border-top: 1px solid #fcd34d;
        font-size: 0.75rem;
        font-weight: 600;
      }

      .offline-indicator svg {
        width: 1rem;
        height: 1rem;
        flex: none;
      }
    `,
  ],
})
export class HeaderShellComponent {
  readonly isOnline = inject(NetworkStatusService).isOnline;

  hostClasses = computed(() => {
    return ['sticky top-0 z-10', 'surface-nav'].join(' ');
  });
}
