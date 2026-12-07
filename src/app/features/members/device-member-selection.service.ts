import { Injectable, signal } from '@angular/core';

const DEVICE_MEMBER_STORAGE_KEY = 'famappy.device-member-id';

@Injectable({ providedIn: 'root' })
export class DeviceMemberSelectionService {
  private readonly _selectedMemberId = signal<string | null>(
    localStorage.getItem(DEVICE_MEMBER_STORAGE_KEY),
  );
  readonly selectedMemberId = this._selectedMemberId.asReadonly();

  toggle(memberId: string): void {
    const selectedMemberId =
      this._selectedMemberId() === memberId ? null : memberId;

    if (selectedMemberId) {
      localStorage.setItem(DEVICE_MEMBER_STORAGE_KEY, selectedMemberId);
    } else {
      localStorage.removeItem(DEVICE_MEMBER_STORAGE_KEY);
    }

    this._selectedMemberId.set(selectedMemberId);
  }
}
