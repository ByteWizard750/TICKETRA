import { describe, expect, it, vi } from 'vitest';

describe('HTMLDialogElement jsdom stub', () => {
  it('sets open on showModal() and clears open + dispatches close on close()', () => {
    const dialog = document.createElement('dialog');
    const onClose = vi.fn();
    dialog.addEventListener('close', onClose);

    dialog.showModal();
    expect(dialog.open).toBe(true);

    dialog.close();
    expect(dialog.open).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
