import React from 'react';

interface DropdownItem {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
}

interface DropdownProps {
  isOpen: boolean;
  title: string;
  titleIcon?: React.ReactNode;
  items: DropdownItem[];
  className?: string;
}

export const Dropdown: React.FC<DropdownProps> = ({
  isOpen,
  title,
  titleIcon,
  items,
  className = ''
}) => {
  if (!isOpen) return null;

  return (
    <div className={`absolute top-full right-0 mt-2 bg-bg-secondary border border-bg-light/20 shadow-lg min-w-48 z-50 transform transition-all duration-200 ease-out ${
      isOpen ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-2 scale-95'
    } ${className}`}>
      <div className="p-3">
        <div className="flex items-center space-x-2 text-text-primary text-sm font-medium mb-3 pb-2 border-b border-bg-light/10">
          {titleIcon}
          <span>{title}</span>
        </div>
        <div className="space-y-1">
          {items.map((item, index) => (
            <div
              key={index}
              onClick={item.onClick}
              className="flex items-center space-x-2 text-text-secondary text-xs hover:text-text-primary cursor-pointer p-2 hover:bg-bg-primary/20 transition-colors"
            >
              {item.icon && <span className="w-4 h-4 flex items-center justify-center">{item.icon}</span>}
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dropdown;