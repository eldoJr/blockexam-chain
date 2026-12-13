import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const sizes = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-xl' };

/** Native <dialog> modal: focus trap, Esc to close and top-layer for free. */
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md' }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (isOpen && !d.open) d.showModal();
    if (!isOpen && d.open) d.close();
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby={title ? titleId : undefined}
      className={`modal w-full ${sizes[size]} p-0 rounded-xl border border-line bg-surface text-ink shadow-float backdrop:bg-ink/30`}
    >
      <div className="p-5">
        {title && (
          <div className="flex items-center justify-between mb-3">
            <h2 id={titleId} className="text-base font-medium">
              {title}
            </h2>
            <button type="button" onClick={onClose} aria-label="Close" className="w-7 h-7 -mr-1.5 inline-flex items-center justify-center rounded-md text-ink-3 hover:text-ink hover:bg-raised transition-colors">
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        )}
        {children}
      </div>
    </dialog>
  );
};

export default Modal;
