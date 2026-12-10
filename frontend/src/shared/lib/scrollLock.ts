let lockCount = 0;
let savedOverflow = '';

/**
 * Reference-counted body scroll lock for stacked/overlapping modals & drawers.
 * Keeps `document.body.style.overflow = 'hidden'` while any lock is active and
 * restores the initial overflow value once the last lock releases.
 */
export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }

  if (lockCount === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  lockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) {
      document.body.style.overflow = savedOverflow;
      savedOverflow = '';
    }
  };
}
