import { useEffect } from "react";
import { X, AlertCircle, CheckCircle, Info } from "lucide-react";

const ICONS = {
  error:   <AlertCircle size={16} color="var(--red)" />,
  success: <CheckCircle size={16} color="var(--green)" />,
  info:    <Info size={16} color="var(--accent2)" />,
};

export function Toast({ toasts, remove }) {
  return (
    <div className="toast-container">
      {toasts.map((t) => <ToastItem key={t.id} toast={t} remove={remove} />)}
    </div>
  );
}

function ToastItem({ toast, remove }) {
  useEffect(() => {
    const timer = setTimeout(() => remove(toast.id), toast.duration ?? 4000);
    return () => clearTimeout(timer);
  }, [toast, remove]);

  return (
    <div className={`toast ${toast.type ?? "info"}`}>
      <span className="toast-icon">{ICONS[toast.type] ?? ICONS.info}</span>
      <span className="toast-msg">{toast.message}</span>
      <button className="toast-close" onClick={() => remove(toast.id)}>
        <X size={14} />
      </button>
    </div>
  );
}