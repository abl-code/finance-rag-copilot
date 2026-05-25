import React from "react";

function escHtml(t) {
  return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

/**
 * Lightweight markdown → HTML converter.
 * Handles: tables, code blocks, inline code, headings, bold, italic,
 *          unordered/ordered lists, blockquotes, paragraphs.
 */
export function renderMarkdown(text = "") {
  // Fenced code blocks
  text = text.replace(/```(\w*)\n?([\s\S]*?)```/g,
    (_, lang, code) => `<pre class="md-pre"><code>${escHtml(code.trim())}</code></pre>`
  );

  // Tables  (| col | col |)
  text = text.replace(/(\|[^\n]+\|\n?)(\|[-| :]+\|\n?)((?:\|[^\n]+\|\n?)*)/g, (_, header, sep, body) => {
    const thCols = header.split("|").slice(1,-1).map(c=>`<th>${c.trim()}</th>`).join("");
    const rows   = body.trim().split("\n").filter(Boolean).map(row => {
      const tds = row.split("|").slice(1,-1).map(c=>`<td>${c.trim()}</td>`).join("");
      return `<tr>${tds}</tr>`;
    }).join("");
    return `<div class="md-table-wrap"><table class="md-table"><thead><tr>${thCols}</tr></thead><tbody>${rows}</tbody></table></div>`;
  });

  // Headings
  text = text.replace(/^### (.+)$/gm, "<h3 class='md-h3'>$1</h3>");
  text = text.replace(/^## (.+)$/gm,  "<h2 class='md-h2'>$1</h2>");
  text = text.replace(/^# (.+)$/gm,   "<h1 class='md-h1'>$1</h1>");

  // Bold / italic
  text = text.replace(/\*\*(.+?)\*\*/g, "<strong class='md-strong'>$1</strong>");
  text = text.replace(/\*(.+?)\*/g,     "<em class='md-em'>$1</em>");

  // Inline code
  text = text.replace(/`([^`]+)`/g, "<code class='md-code'>$1</code>");

  // Unordered list (collect consecutive items)
  text = text.replace(/((?:^[-*•] .+\n?)+)/gm, match => {
    const items = match.trim().split("\n")
      .map(l => `<li class="md-li">${l.replace(/^[-*•] /,"")}</li>`).join("");
    return `<ul class="md-ul">${items}</ul>`;
  });

  // Ordered list
  text = text.replace(/((?:^\d+\. .+\n?)+)/gm, match => {
    const items = match.trim().split("\n")
      .map(l => `<li class="md-li">${l.replace(/^\d+\. /,"")}</li>`).join("");
    return `<ol class="md-ol">${items}</ol>`;
  });

  // Blockquote
  text = text.replace(/^> (.+)$/gm, "<blockquote class='md-blockquote'>$1</blockquote>");

  // Paragraphs — wrap bare text blocks
  text = text
    .split(/\n\n+/)
    .map(block => {
      block = block.trim();
      if (!block) return "";
      if (/^<(h[1-6]|ul|ol|pre|blockquote|div|table)/.test(block)) return block;
      return `<p class="md-p">${block.replace(/\n/g,"<br/>")}</p>`;
    })
    .join("\n");

  return text;
}

export function MarkdownRenderer({ content }) {
  return (
    <div
      className="md-body"
      dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
    />
  );
}