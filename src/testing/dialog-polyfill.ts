/**
 * Minimal `showModal()` / `close()` for jsdom, which doesn't implement them:
 * enough to test code that opens and closes a `<dialog>`. Returns a function
 * that restores the original prototype.
 */
export function installDialogStub(): () => void {
  const proto = HTMLDialogElement.prototype as Partial<HTMLDialogElement>;
  const original = { showModal: proto.showModal, close: proto.close };
  proto.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  proto.close = function (this: HTMLDialogElement) {
    if (this.hasAttribute('open')) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    }
  };
  return () => {
    proto.showModal = original.showModal;
    proto.close = original.close;
  };
}
