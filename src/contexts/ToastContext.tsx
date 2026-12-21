import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../utils/cn';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setItems((prev) => [...prev, { id, message, variant }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const remove = (id: number) => setItems((prev) => prev.filter((item) => item.id !== id));

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm shadow-[0_12px_32px_-8px_rgba(11,28,51,0.18)] bg-white dark:bg-[#111A2C] text-[#1E2D40] dark:text-slate-100',
              item.variant === 'success' && 'border-[#12805C]/30',
              item.variant === 'error' && 'border-[#C92A37]/30',
              item.variant === 'info' && 'border-[#F28C28]/40'
            )}
            role="status"
          >
            {item.variant === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#12805C]" />}
            {item.variant === 'error' && <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#C92A37]" />}
            {item.variant === 'info' && <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#F28C28]" />}
            <span className="flex-1 leading-snug text-[13px]">{item.message}</span>
            <button
              onClick={() => remove(item.id)}
              className="text-[#8A98AC] hover:text-[#122D52] dark:hover:text-white transition-colors cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast harus digunakan di dalam ToastProvider');
  return ctx;
}
