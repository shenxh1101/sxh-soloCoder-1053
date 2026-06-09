import { useEffect, useRef, type ReactNode } from 'react';

export type ContextMenuItem =
  | {
      type: 'divider';
    }
  | {
      label: string;
      icon?: ReactNode | string;
      action?: () => void;
      onClick?: () => void;
      danger?: boolean;
      type?: never;
    };

interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

export function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="context-menu animate-fade-in"
      style={{ left: x, top: y }}
    >
      {items.map((item, index) => {
        if (item.type === 'divider') {
          return <div key={`divider-${index}`} className="my-1 border-t border-[var(--border-color)]" />;
        }

        const handleClick = () => {
          item.action?.();
          item.onClick?.();
          onClose();
        };

        return (
          <button
            key={index}
            className={`context-menu-item ${item.danger ? 'context-menu-danger' : ''}`}
            onClick={handleClick}
          >
            {typeof item.icon === 'string' ? null : item.icon}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
