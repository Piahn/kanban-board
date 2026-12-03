"use client";

import React, { useMemo, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { Comment, Member } from "@/lib/schemas/board";
import { cn, formatCommentTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MemberAvatar } from "./MemberAvatar";

interface CommentThreadProps {
  comments: Comment[];
  members: Member[];
  activeAuthorId: string;
  onChangeAuthor: (memberId: string) => void;
  onAddComment: (content: string) => Promise<boolean>;
  onDeleteComment: (commentId: string) => Promise<boolean>;
}

function renderCommentWithMentions(content: string, members: Member[]) {
  const handles = new Set(members.map((m) => m.handle.toLowerCase()));
  const parts = content.split(/(@[A-Za-z0-9_.-]+)/g);

  return parts.map((part, idx) => {
    if (part.startsWith("@") && handles.has(part.slice(1).toLowerCase())) {
      return (
        <span
          key={idx}
          className="font-medium text-[var(--accent-cobalt)]"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function CommentThread({
  comments,
  members,
  activeAuthorId,
  onChangeAuthor,
  onAddComment,
  onDeleteComment,
}: CommentThreadProps) {
  const [draft, setDraft] = useState("");
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionStartIndex, setMentionStartIndex] = useState<number>(-1);
  const [activeMentionIdx, setActiveMentionIdx] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return members.filter(
      (m) => m.handle.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)
    );
  }, [members, mentionQuery]);

  const detectMention = (value: string, cursor: number) => {
    const beforeCursor = value.slice(0, cursor);
    const match = beforeCursor.match(/(^|\s)@([A-Za-z0-9_.-]*)$/);
    if (match) {
      const query = match[2];
      const start = cursor - query.length - 1;
      setMentionQuery(query);
      setMentionStartIndex(start);
      setActiveMentionIdx(0);
    } else {
      setMentionQuery(null);
      setMentionStartIndex(-1);
    }
  };

  const insertMention = (member: Member) => {
    const textarea = textareaRef.current;
    const cursor = textarea?.selectionStart ?? draft.length;
    if (mentionStartIndex < 0) return;

    const before = draft.slice(0, mentionStartIndex);
    const after = draft.slice(cursor);
    const inserted = `@${member.handle} `;
    const nextValue = `${before}${inserted}${after}`;

    setDraft(nextValue);
    setMentionQuery(null);
    setMentionStartIndex(-1);

    window.requestAnimationFrame(() => {
      if (textarea) {
        const nextPos = before.length + inserted.length;
        textarea.focus();
        textarea.setSelectionRange(nextPos, nextPos);
      }
    });
  };

  const handleSubmit = async () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const ok = await onAddComment(trimmed);
    if (ok) {
      setDraft("");
      setMentionQuery(null);
      setMentionStartIndex(-1);
    }
  };

  return (
    <section aria-label="Comments" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
          Comments ({comments.length})
        </h3>
        <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)]">
          <span>As</span>
          <Select value={activeAuthorId} onValueChange={onChangeAuthor}>
            <SelectTrigger
              aria-label="Comment author"
              className="h-7 w-[124px] px-2 text-[12px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {members.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Existing comment thread */}
      {comments.length > 0 ? (
        <ul className="space-y-2.5">
          {comments.map((comment) => {
            const author = memberMap.get(comment.authorId);
            return (
              <li
                key={comment.id}
                className="group rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/40 px-3 py-2.5"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <MemberAvatar member={author} size="sm" />
                    <span className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                      {author?.name ?? "Unknown"}
                    </span>
                    <span className="tabular-mono text-[12px] text-[var(--ink-muted)]">
                      {formatCommentTime(comment.createdAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteComment(comment.id)}
                    aria-label="Delete comment"
                    className="rounded-[6px] p-1 text-[var(--ink-muted)] opacity-0 transition-opacity hover:bg-[var(--bg-elevated)] hover:text-[var(--status-crimson)] group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="whitespace-pre-wrap break-words text-[13px] leading-[1.55] text-[var(--ink-primary)]">
                  {renderCommentWithMentions(comment.content, members)}
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-[13px] text-[var(--ink-muted)]">
          No comments yet. Mention teammates with @ to leave context.
        </p>
      )}

      {/* Composer with @mention autocomplete popover */}
      <div className="relative">
        {mentionQuery !== null && mentionCandidates.length > 0 && (
          <div
            role="listbox"
            aria-label="Mention member"
            className="absolute bottom-full left-0 z-50 mb-1.5 w-56 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-overlay"
          >
            {mentionCandidates.map((member, index) => (
              <button
                key={member.id}
                type="button"
                role="option"
                aria-selected={index === activeMentionIdx}
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertMention(member);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 text-left text-[13px]",
                  index === activeMentionIdx
                    ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)]"
                    : "text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <MemberAvatar member={member} size="sm" />
                  <span className="truncate">{member.name}</span>
                </span>
                <span className="tabular-mono text-[12px] text-[var(--ink-muted)]">
                  @{member.handle}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/50 p-2 focus-within:border-[var(--border-strong)]">
          <textarea
            ref={textareaRef}
            rows={2}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              detectMention(e.target.value, e.target.selectionStart);
            }}
            onClick={(e) => {
              const target = e.currentTarget;
              detectMention(target.value, target.selectionStart);
            }}
            onKeyDown={(e) => {
              if (mentionQuery !== null && mentionCandidates.length > 0) {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActiveMentionIdx((i) => (i + 1) % mentionCandidates.length);
                  return;
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveMentionIdx(
                    (i) => (i - 1 + mentionCandidates.length) % mentionCandidates.length
                  );
                  return;
                }
                if (e.key === "Enter" || e.key === "Tab") {
                  e.preventDefault();
                  insertMention(mentionCandidates[activeMentionIdx]);
                  return;
                }
                if (e.key === "Escape") {
                  e.preventDefault();
                  setMentionQuery(null);
                  return;
                }
              }

              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                void handleSubmit();
              }
            }}
            placeholder="Add a comment or @mention..."
            aria-label="Add a comment"
            className="w-full resize-none bg-transparent text-[13px] leading-[1.5] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="tabular-mono text-[11px] text-[var(--ink-muted)]">
              Ctrl+Enter to post
            </span>
            <Button
              type="button"
              size="sm"
              disabled={!draft.trim()}
              onClick={() => void handleSubmit()}
            >
              Post comment
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
