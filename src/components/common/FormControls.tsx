import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

const controlBase =
  'w-full rounded-lg border border-[#D7E0EC] dark:border-[#24344F] bg-white dark:bg-[#0D1626] px-3.5 py-2 text-sm text-[#1E2D40] dark:text-slate-100 placeholder:text-[#8A98AC] dark:placeholder:text-slate-500 shadow-[0_1px_2px_rgba(18,45,82,0.03)] focus:outline-none focus:ring-2 focus:ring-[#235D9C]/25 focus:border-[#235D9C] dark:focus:ring-[#F28C28]/25 dark:focus:border-[#F28C28] transition-all duration-150 disabled:opacity-50 disabled:bg-slate-50 dark:disabled:bg-slate-900';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(controlBase, 'h-10', className)} {...props} />
  )
);
Input.displayName = 'Input';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select ref={ref} className={cn(controlBase, 'h-10 pr-8 cursor-pointer', className)} {...props} />
  )
);
Select.displayName = 'Select';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(controlBase, 'min-h-[96px] leading-relaxed resize-y', className)} {...props} />
  )
);
Textarea.displayName = 'Textarea';

export function Label({ children, className, htmlFor }: { children: React.ReactNode; className?: string; htmlFor?: string }) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn('block text-xs font-medium text-[#42546A] dark:text-slate-300 mb-1.5', className)}
    >
      {children}
    </label>
  );
}
