import { TrendingUp } from "lucide-react";

const EXAMPLES = [
  "What was my total spending last month?",
  "Break down my expenses by category",
  "What are my top 5 largest transactions?",
  "Calculate my monthly savings rate",
  "Show me days with the highest spending",
  "Compare income vs expenses",
  "Any unusual or spike transactions?",
  "What's my average daily spending?",
];

export function WelcomeScreen({ onQuestion, hasDocuments }) {
  return (
    <div className="welcome">
      <div className="welcome-icon">
        <TrendingUp size={28} />
      </div>
      <h1>Finance<span>RAG</span> Copilot</h1>
      <p>
        {hasDocuments
          ? "Your documents are indexed. Ask anything about your finances below."
          : "Upload a PDF bank statement or financial report in the sidebar, then ask questions about it."}
      </p>
      {hasDocuments && (
        <>
          <p style={{ fontSize: 12, color: "var(--text3)", marginBottom: 16 }}>Try one of these:</p>
          <div className="welcome-chips">
            {EXAMPLES.map((q) => (
              <button key={q} className="welcome-chip" onClick={() => onQuestion(q)}>
                {q}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}