import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { NetworkStatusService } from './network-status.service';

describe('NetworkStatusService', () => {
  let service: NetworkStatusService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NetworkStatusService);
  });

  it('updates its online signal when the browser connection changes', () => {
    window.dispatchEvent(new Event('offline'));
    expect(service.isOnline()).toBeFalse();

    window.dispatchEvent(new Event('online'));
    expect(service.isOnline()).toBeTrue();
  });

  it('marks a real offline-to-online transition as restored', () => {
    window.dispatchEvent(new Event('offline'));
    expect(service.connectionRestored()).toBeFalse();

    window.dispatchEvent(new Event('online'));
    expect(service.connectionRestored()).toBeTrue();

    window.dispatchEvent(new Event('online'));
    expect(service.connectionRestored()).toBeTrue();

    window.dispatchEvent(new Event('offline'));
    expect(service.connectionRestored()).toBeFalse();
  });

  it('shows the offline notice briefly, then hides it', fakeAsync(() => {
    window.dispatchEvent(new Event('offline'));
    expect(service.showOfflineNotice()).toBeTrue();

    tick(3000);
    expect(service.showOfflineNotice()).toBeFalse();
  }));

  it('hides the offline notice immediately when connectivity returns', fakeAsync(() => {
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));

    expect(service.showOfflineNotice()).toBeFalse();
    tick(3000);
    expect(service.showOfflineNotice()).toBeFalse();
  }));
});
