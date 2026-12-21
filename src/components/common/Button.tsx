import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-all duration-150 ease-out whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#235D9C] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0A111F] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.985] cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[#122D52] text-white shadow-[0_1px_2px_rgba(18,45,82,0.18)] hover:bg-[#0B1C33] dark:bg-[#F28C28] dark:text-[#0B1C33] dark:font-semibold dark:hover:bg-[#ff9f43]',
        secondary:
          'bg-[#235D9C] text-white shadow-[0_1px_2px_rgba(35,93,156,0.18)] hover:bg-[#1b4b80]',
        accent:
          'bg-[#FFF4E5] text-[#9A4A06] border border-[#F8D8B0] font-semibold hover:bg-[#FDE6C4] dark:bg-[#F28C28]/15 dark:text-[#FDBA74] dark:border-[#F28C28]/30 dark:hover:bg-[#F28C28]/25',
        solidAccent:
          'bg-[#F28C28] text-white font-semibold shadow-[0_1px_2px_rgba(242,140,40,0.28)] hover:bg-[#d97714]',
        outline:
          'border border-[#D7E0EC] dark:border-[#24344F] bg-white dark:bg-[#111A2C] text-[#1E2D40] dark:text-slate-100 hover:bg-[#F3F6FA] hover:border-[#C2CFE0] dark:hover:bg-[#18253D]',
        ghost:
          'text-[#42546A] dark:text-slate-300 hover:bg-[#EDF2F7] hover:text-[#122D52] dark:hover:bg-[#18253D] dark:hover:text-white',
        danger:
          'bg-[#C92A37] text-white shadow-[0_1px_2px_rgba(201,42,55,0.2)] hover:bg-[#a9202b]',
      },
      size: {
        sm: 'h-9 px-3.5 text-xs',
        md: 'h-10 px-4 py-2 text-sm',
        lg: 'h-11 px-6 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
