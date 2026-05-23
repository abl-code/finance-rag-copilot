import React from "react";

export function MarkdownRenderer({ content }) {
  return (
    <div
      style={{
        whiteSpace: "pre-wrap",
        lineHeight: "1.6",
      }}
    >
      {content}
    </div>
  );
}