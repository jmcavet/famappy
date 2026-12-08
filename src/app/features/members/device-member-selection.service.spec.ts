import { DeviceMemberSelectionService } from './device-member-selection.service';

describe('DeviceMemberSelectionService', () => {
  const storageKey = 'famappy.device-member-id';

  beforeEach(() => {
    localStorage.removeItem(storageKey);
  });

  it('starts without a selected member when the device has no saved selection', () => {
    const service = new DeviceMemberSelectionService();

    expect(service.selectedMemberId()).toBeNull();
  });

  it('persists a selected member and switches the selection exclusively', () => {
    const service = new DeviceMemberSelectionService();

    service.toggle('parent-1');
    expect(service.selectedMemberId()).toBe('parent-1');
    expect(localStorage.getItem(storageKey)).toBe('parent-1');

    service.toggle('parent-2');
    expect(service.selectedMemberId()).toBe('parent-2');
    expect(localStorage.getItem(storageKey)).toBe('parent-2');
  });

  it('clears the selection when the selected member is toggled off', () => {
    const service = new DeviceMemberSelectionService();
    service.toggle('parent-1');

    service.toggle('parent-1');

    expect(service.selectedMemberId()).toBeNull();
    expect(localStorage.getItem(storageKey)).toBeNull();
  });

  it('restores a saved selection when recreated', () => {
    localStorage.setItem(storageKey, 'parent-2');

    const service = new DeviceMemberSelectionService();

    expect(service.selectedMemberId()).toBe('parent-2');
  });
});
