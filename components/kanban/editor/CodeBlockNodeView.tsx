"use client";

import React, { useMemo, useState } from "react";
import { NodeViewContent, NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { Check, ChevronDown, Copy, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const CODE_LANGUAGES = [
  { id: "none", label: "None" },
  { id: "javascript", label: "JavaScript" },
  { id: "typescript", label: "TypeScript" },
  { id: "python", label: "Python" },
  { id: "java", label: "Java" },
  { id: "sql", label: "SQL" },
  { id: "html", label: "HTML" },
  { id: "css", label: "CSS" },
  { id: "json", label: "JSON" },
  { id: "bash", label: "Bash" },
  { id: "go", label: "Go" },
  { id: "rust", label: "Rust" },
  { id: "markdown", label: "Markdown" },
  { id: "yaml", label: "YAML" },
  { id: "cpp", label: "C++" },
  { id: "php", label: "PHP" },
] as const;

export function CodeBlockNodeView({
  node,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  const [langOpen, setLangOpen] = useState(false);
  const [langQuery, setLangQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const rawLanguage = (node.attrs.language as string | null | undefined) ?? "none";
  const currentLang =
    CODE_LANGUAGES.find((l) => l.id === rawLanguage.toLowerCase()) ?? CODE_LANGUAGES[0];

  const textContent = node.textContent ?? "";
  const lineCount = Math.max(1, textContent.split("\n").length);

  const filteredLanguages = useMemo(() => {
    const q = langQuery.trim().toLowerCase();
    if (!q) return CODE_LANGUAGES;
    return CODE_LANGUAGES.filter(
      (lang) =>
        lang.label.toLowerCase().includes(q) || lang.id.toLowerCase().includes(q)
    );
  }, [langQuery]);

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(textContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <NodeViewWrapper className="not-prose group relative my-2.5 overflow-hidden rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/85">
      {/* Compact Non-Overlapping Header Bar: Language Selector + Copy + Delete */}
      <div
        contentEditable={false}
        className="flex items-center justify-between border-b border-[var(--border-hairline)]/80 bg-[var(--bg-surface)]/80 px-2.5 py-1"
      >
        <Popover
          open={langOpen}
          onOpenChange={(open) => {
            setLangOpen(open);
            if (!open) setLangQuery("");
          }}
        >
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Select code language"
              className="inline-flex h-6 items-center gap-1 rounded-[4px] px-1.5 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <span>{currentLang.label}</span>
              <ChevronDown className="h-3 w-3 text-[var(--ink-muted)]" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={6} className="w-[224px] p-1.5">
            <div className="mb-1.5 flex items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-1">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              <input
                autoFocus
                type="text"
                value={langQuery}
                onChange={(e) => setLangQuery(e.target.value)}
                placeholder="Search for a language..."
                aria-label="Search code language"
                className="w-full bg-transparent text-[12px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
            </div>

            <div className="max-h-[210px] space-y-0.5 overflow-y-auto pr-0.5">
              {filteredLanguages.length === 0 ? (
                <p className="px-2 py-3 text-center text-[12px] text-[var(--ink-muted)]">
                  No matching language
                </p>
              ) : (
                filteredLanguages.map((lang) => {
                  const isActive = currentLang.id === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => {
                        updateAttributes({
                          language: lang.id === "none" ? null : lang.id,
                        });
                        setLangOpen(false);
                      }}
                      className={cn(
                        "relative flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left text-[13px] transition-colors",
                        isActive
                          ? "bg-[var(--bg-elevated)] font-medium text-[var(--ink-primary)] before:absolute before:bottom-1 before:left-0 before:top-1 before:w-[3px] before:rounded-r before:bg-[var(--accent-cobalt)]"
                          : "text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]/70"
                      )}
                    >
                      <span>{lang.label}</span>
                    </button>
                  );
                })
              )}
            </div>
          </PopoverContent>
        </Popover>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy code"
            title={copied ? "Copied" : "Copy code"}
            className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--status-sage)]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={deleteNode}
            aria-label="Remove code block"
            title="Remove code block"
            className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--status-crimson)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Code Surface with Left Line Number Gutter & Full Width */}
      <div className="flex overflow-x-auto py-3 font-mono text-[13px] leading-[1.6]">
        <div
          contentEditable={false}
          aria-hidden="true"
          className="tabular-mono flex select-none flex-col items-end border-r border-[var(--border-hairline)]/60 pl-3 pr-3 text-[12px] leading-[1.6] text-[var(--ink-muted)]/70"
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <span key={idx + 1}>{idx + 1}</span>
          ))}
        </div>

        <pre className="asana-code-pre m-0 flex-1 bg-transparent px-3.5 py-0 font-mono text-[13px] leading-[1.6] text-[var(--ink-primary)]">
          <NodeViewContent as="code" className="block min-w-full bg-transparent p-0 font-mono" />
        </pre>
      </div>
    </NodeViewWrapper>
  );
}
