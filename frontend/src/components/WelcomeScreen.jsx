import { motion } from "framer-motion";
import { TrendingUp, FileText, BarChart2, Search, Receipt, Zap, ArrowDownUp } from "lucide-react";

const EXAMPLES = [
  { icon: BarChart2,    text: "Summarize my monthly spending breakdown" },
  { icon: TrendingUp,   text: "What are my top 5 expense categories?" },
  { icon: Search,       text: "Find any unusual or spike transactions" },
  { icon: Receipt,      text: "Compare total income vs total outflow" },
  { icon: Zap,          text: "Calculate my average daily spend" },
  { icon: ArrowDownUp,  text: "List all subscription payments found" },
];

const container = {
  hidden: { opacity: 0 },
  show:   { opacity: 1, transition: { staggerChildren: 0.07, delayChildren: 0.15 } },
};
const item = {
  hidden: { opacity: 0, y: 14 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.16, 1, 0.3, 1] } },
};

export function WelcomeScreen({ onQuestion, hasDocuments }) {
  return (
    <>
      <motion.div className="wl-wrap"
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>

        {/* Icon */}
        <div className="wl-icon-ring">
          <TrendingUp size={26} />
        </div>

        {/* Title */}
        <h1 className="wl-title">
          Your <em>Finance</em><br/>Intelligence
        </h1>

        {/* Sub */}
        <p className="wl-sub">
          {hasDocuments
            ? "Documents indexed and ready. Ask anything about your financial data below."
            : "Upload a bank statement or financial PDF in the sidebar to get started."}
        </p>

        {/* Examples */}
        {hasDocuments ? (
          <motion.div className="wl-grid" variants={container} initial="hidden" animate="show">
            {EXAMPLES.map(({ icon: Icon, text }) => (
              <motion.button key={text} className="wl-chip" variants={item}
                onClick={() => onQuestion(text)}
                whileHover={{ scale: 1.02, borderColor: "var(--vi-500)" }}
                whileTap={{ scale: 0.98 }}>
                <Icon size={14} className="wl-chip-icon" />
                <span>{text}</span>
              </motion.button>
            ))}
          </motion.div>
        ) : (
          <motion.div className="wl-prompt"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
            <div className="wl-prompt-icon"><FileText size={16} /></div>
            <p>Drop a PDF in the sidebar to get started</p>
          </motion.div>
        )}
      </motion.div>

      <style>{`
        .wl-wrap {
          display:flex; flex-direction:column; align-items:center;
          text-align:center; padding:56px 24px 40px;
          max-width:620px; margin:0 auto; width:100%;
        }
        .wl-icon-ring {
          position:relative; width:64px; height:64px; margin-bottom:24px;
          display:flex; align-items:center; justify-content:center;
          color:var(--vi-400);
          background:linear-gradient(135deg,rgba(99,87,240,.14),rgba(99,87,240,.05));
          border:1px solid rgba(99,87,240,.22); border-radius:18px;
        }
        .wl-title {
          font-family:var(--font-serif); font-size:38px; font-weight:300;
          color:var(--text); letter-spacing:-.025em; margin-bottom:14px; line-height:1.15;
        }
        .wl-title em { font-style:italic; color:var(--vi-300); }
        .wl-sub {
          font-size:15px; color:var(--text-2); line-height:1.7;
          margin-bottom:40px; max-width:400px;
        }
        .wl-grid {
          display:grid; grid-template-columns:repeat(2,1fr); gap:8px; width:100%;
        }
        .wl-chip {
          display:flex; align-items:flex-start; gap:10px; padding:13px 14px;
          background:var(--surface); border:1px solid var(--border-sub); border-radius:12px;
          font-size:13px; color:var(--text-2); text-align:left; line-height:1.5;
          transition:all .14s;
        }
        .wl-chip:hover { background:var(--surface-raised); color:var(--text); }
        .wl-chip-icon { color:var(--vi-400); flex-shrink:0; margin-top:1px; }
        .wl-prompt {
          display:flex; align-items:center; gap:10px; padding:16px 20px;
          background:var(--surface); border:1px dashed var(--border); border-radius:12px;
          font-size:14px; color:var(--text-2);
        }
        .wl-prompt-icon {
          width:32px; height:32px; border-radius:8px; background:var(--surface-over);
          display:flex; align-items:center; justify-content:center;
          color:var(--vi-400); flex-shrink:0;
        }
        @media (max-width:500px) {
          .wl-grid { grid-template-columns:1fr; }
          .wl-title { font-size:30px; }
        }
      `}</style>
    </>
  );
}