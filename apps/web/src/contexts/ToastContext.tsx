import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
}

interface ToastContextValue {
  toast: (type: ToastItem['type'], title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((type: ToastItem['type'], title: string, message?: string) => {
    const id = Math.random().toString(36).slice(2);
    setItems((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((i) => i.id !== id));
    }, 4500);
  }, []);

  const iconMap = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />,
    error: <XCircle className="w-5 h-5 text-red-600 shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />,
    info: <Info className="w-5 h-5 text-blue-600 shrink-0" />,
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed top-20 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
        {items.map((item) => (
          <div
            key={item.id}
            className="pointer-events-auto civic-card p-3.5 flex items-start gap-3 border-l-4"
            style={{
              borderLeftColor:
                item.type === 'success'
                  ? '#15803D'
                  : item.type === 'error'
                  ? '#B91C1C'
                  : item.type === 'warning'
                  ? '#D97706'
                  : '#8957FF',
            }}
          >
            {iconMap[item.type]}
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold">{item.title}</div>
              {item.message && <div className="text-xs opacity-75 mt-0.5 break-words">{item.message}</div>}
            </div>
            <button
              onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
              className="p-1 rounded hover:bg-black/5"
              aria-label="Close notification"
            >
              <X className="w-4 h-4 opacity-60" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
