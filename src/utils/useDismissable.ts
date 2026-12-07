import { RefObject, useEffect } from 'react';

/**
 * Closes popovers, dropdowns, and dialogs when pressing Escape or clicking outside their container.
 */
export function useDismissable(
  isOpen: boolean,
  onClose: () => void,
  containerRef?: RefObject<HTMLElement | null>
) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (!containerRef?.current) return;
      const target = e.target as Node | null;
      if (target && !containerRef.current.contains(target)) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    if (containerRef) {
      document.addEventListener('mousedown', handlePointerDown);
      document.addEventListener('touchstart', handlePointerDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (containerRef) {
        document.removeEventListener('mousedown', handlePointerDown);
        document.removeEventListener('touchstart', handlePointerDown);
      }
    };
  }, [isOpen, onClose, containerRef]);
}
