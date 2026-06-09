import { forwardRef, type InputHTMLAttributes } from 'react';
import { twMerge } from 'tailwind-merge';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <div className="w-full">
        <input
          ref={ref}
          className={twMerge(
            'input',
            error ? 'border-[var(--error)]' : '',
            className
          )}
          {...props}
        />
        {error && <span className="text-xs text-[var(--error)] mt-1">{error}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';
