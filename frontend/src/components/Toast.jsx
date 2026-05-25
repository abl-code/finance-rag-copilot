import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, AlertCircle, CheckCircle, Info } from "lucide-react";

const META = {
  error:   { icon: AlertCircle, bg: "rgba(244,63,94,.08)",  border: "rgba(244,63,94,.22)",  color: "var(--ro-400)" },
  success: { icon: CheckCircle, bg: "rgba(16,185,129,.08)", border: "rgba(16,185,129,.22)", color: "var(--em-400)" },
  info:    { icon: Info,        bg: "rgba(99,87,240,.08)",  border: "rgba(99,87,240,.2)",   color: "var(--vi-300)" },
};

export function Toast({ toasts, remove }) {
  return (
    <div style={{
      position:"fixed", bottom:20, right:20,
      zIndex:200, display:"flex", flexDirection:"column", gap:8,
    }}>
      <AnimatePresence>
        {toasts.map(t => <ToastItem key={t.id} toast={t} remove={remove} />)}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({ toast, remove }) {
  useEffect(() => {
    const timer = setTimeout(() => remove(toast.id), toast.duration ?? 4000);
    return () => clearTimeout(timer);
  }, [toast, remove]);

  const m = META[toast.type] ?? META.info;
  const Icon = m.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: 16, scale: 0.96 }}
      animate={{ opacity: 1, x: 0,  scale: 1    }}
      exit={{    opacity: 0, x: 16, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      style={{
        minWidth:280, maxWidth:360, padding:"11px 14px",
        borderRadius:12, border:`1px solid ${m.border}`,
        background:m.bg, backdropFilter:"blur(14px)",
        boxShadow:"0 8px 28px rgba(0,0,0,.35)",
        display:"flex", alignItems:"flex-start", gap:10,
        fontFamily:"var(--font)",
      }}
    >
      <Icon size={14} style={{ color:m.color, flexShrink:0, marginTop:2 }} />
      <span style={{ flex:1, fontSize:13, color:"var(--text-2)", lineHeight:1.5 }}>
        {toast.message}
      </span>
      <button onClick={() => remove(toast.id)}
        style={{ color:"var(--text-4)", padding:2, marginTop:1, flexShrink:0 }}
        aria-label="Dismiss">
        <X size={12} />
      </button>
    </motion.div>
  );
}