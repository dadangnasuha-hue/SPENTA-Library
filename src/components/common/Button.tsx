import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium transition-all duration-150 ease-out whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#060E1C] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-gradient-to-b from-[#163663] to-[#0E2342] text-white shadow-[0_6px_18px_-8px_rgba(14,35,66,0.55)] hover:from-[#1B4278] hover:to-[#0A1A33] dark:bg-gradient-to-b dark:from-[#F7A348] dark:to-[#E87B14] dark:text-[#071120] dark:font-semibold dark:shadow-[0_6px_20px_-8px_rgba(242,140,40,0.55)] dark:hover:from-[#FBB565] dark:hover:to-[#F28C28]',
        secondary:
          'bg-gradient-to-b from-[#3B82F6] to-[#2563EB] text-white shadow-[0_6px_18px_-8px_rgba(37,99,235,0.5)] hover:from-[#4F91FA] hover:to-[#1D4ED8]',
        accent:
          'bg-[#FFF4E5] text-[#9A4A06] border border-[#F8D8B0] font-semibold hover:bg-[#FDE6C4] dark:bg-[#F28C28]/15 dark:text-[#FDBA74] dark:border-[#F28C28]/30 dark:hover:bg-[#F28C28]/25',
        solidAccent:
          'bg-gradient-to-b from-[#F7A348] to-[#E87B14] text-white font-semibold shadow-[0_8px_20px_-8px_rgba(242,140,40,0.6)] hover:from-[#FBB15E] hover:to-[#D9700E]',
        outline:
          'border border-[#D2DDEC] dark:border-[#223554] bg-white/90 dark:bg-[#0D172A]/90 text-[#142338] dark:text-slate-100 hover:bg-[#F0F5FC] hover:border-[#B6C7DF] dark:hover:bg-[#14233F] dark:hover:border-[#2E4870]',
        ghost:
          'text-[#42546A] dark:text-slate-300 hover:bg-[#EAF0F8] hover:text-[#0E2342] dark:hover:bg-[#14233F] dark:hover:text-white',
        danger:
          'bg-[#C92A37] text-white shadow-[0_4px_12px_-6px_rgba(201,42,55,0.45)] hover:bg-[#a9202b]',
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
