"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useEditor, EditorContent, ReactNodeViewRenderer } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import {
  AlignLeft,
  AtSign,
  Bold,
  Check,
  ChevronDown,
  ChevronRight,
  Code,
  Columns3,
  Eraser,
  FileCode2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  MoreHorizontal,
  Plus,
  Redo2,
  Rows3,
  Strikethrough,
  Table2,
  TextQuote,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from "lucide-react";
import { EMPTY_TIPTAP_DOC, isSafeLinkHref, Member, TiptapDoc } from "@/lib/schemas/board";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MemberAvatar } from "./MemberAvatar";
import { MentionNode } from "./editor/MentionNode";
import { CodeBlockNodeView } from "./editor/CodeBlockNodeView";
import { editorLowlight } from "./editor/lowlight";
import { TableSizePicker } from "./editor/TableSizePicker";
import { EditorSkeleton } from "./EditorSkeleton";

const AsanaCodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockNodeView);
  },
  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (!this.editor.isActive("codeBlock")) return false;
        return this.editor.commands.insertContent("  ");
      },
    };
  },
}).configure({
  lowlight: editorLowlight,
  defaultLanguage: null,
});

interface RichTextEditorProps {
  taskId: string;
  initialContent: TiptapDoc;
  members?: Member[];
  onChange: (doc: TiptapDoc) => void;
}

interface ActiveMentionState {
  query: string;
  rangeFrom: number;
  rangeTo: number;
  top: number;
  left: number;
}

function Keycap({ keys }: { keys: string[] }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((k) => (
        <kbd
          key={k}
          className="tabular-mono inline-flex h-5 min-w-[20px] items-center justify-center rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-1.5 text-[11px] font-medium text-[var(--ink-muted)]"
        >
          {k}
        </kbd>
      ))}
    </span>
  );
}

export function RichTextEditor({
  taskId,
  initialContent,
  members = [],
  onChange,
}: RichTextEditorProps) {
  const debounceRef = useRef<number | null>(null);
  const pendingDocRef = useRef<TiptapDoc | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const lastTaskIdRef = useRef<string>(taskId);
  const containerRef = useRef<HTMLDivElement>(null);
  const linkInputRef = useRef<HTMLInputElement>(null);

  const [insertOpen, setInsertOpen] = useState(false);
  const [insertSubmenu, setInsertSubmenu] = useState<"none" | "mention" | "table">("none");
  const [styleOpen, setStyleOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [moreTableOpen, setMoreTableOpen] = useState(false);
  const submenuCloseTimerRef = useRef<number | null>(null);
  const moreTableTimerRef = useRef<number | null>(null);

  // Inline Embed Link popover state (replaces window.prompt — Image 4)
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrlDraft, setLinkUrlDraft] = useState("");
  const [hasExistingLink, setHasExistingLink] = useState(false);

  // Live @mention autocomplete inside Tiptap
  const [activeMention, setActiveMention] = useState<ActiveMentionState | null>(null);
  const [mentionIdx, setMentionIdx] = useState(0);

  const mentionCandidates = useMemo(() => {
    if (!activeMention) return [];
    const q = activeMention.query.toLowerCase();
    return members.filter(
      (m) => m.handle.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)
    );
  }, [activeMention, members]);

  // Keep refs fresh for ProseMirror handleKeyDown callback
  const mentionStateRef = useRef<{
    active: ActiveMentionState | null;
    candidates: Member[];
    index: number;
  }>({ active: null, candidates: [], index: 0 });

  useEffect(() => {
    mentionStateRef.current = {
      active: activeMention,
      candidates: mentionCandidates,
      index: mentionIdx,
    };
  }, [activeMention, mentionCandidates, mentionIdx]);

  const editorRef = useRef<ReturnType<typeof useEditor>>(null);

  const selectMentionMember = useCallback((member: Member, range?: { from: number; to: number }) => {
    const ed = editorRef.current;
    if (!ed) return;
    const chain = ed.chain().focus();
    if (range) {
      chain.deleteRange({ from: range.from, to: range.to });
    }
    chain
      .insertMention({
        id: member.id,
        handle: member.handle,
        label: member.name,
      })
      .run();
    setActiveMention(null);
    setMentionIdx(0);
  }, []);

  const detectCaretMention = useCallback((ed: NonNullable<ReturnType<typeof useEditor>>) => {
    const { state, view } = ed;
    const { selection } = state;

    if (!selection.empty || ed.isActive("codeBlock")) {
      setActiveMention(null);
      return;
    }

    const { $from } = selection;
    const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, "\ufffc");
    const match = textBefore.match(/(^|\s)@([A-Za-z0-9_.-]*)$/);
    if (!match) {
      setActiveMention(null);
      return;
    }

    const query = match[2];
    const rangeFrom = selection.from - query.length - 1;
    const rangeTo = selection.from;

    try {
      const coords = view.coordsAtPos(selection.from);
      const containerRect = containerRef.current?.getBoundingClientRect();
      const top = containerRect ? coords.bottom - containerRect.top + 6 : 48;
      const rawLeft = containerRect ? coords.left - containerRect.left : 12;
      const maxLeft = containerRect ? Math.max(8, containerRect.width - 236) : 200;
      const left = Math.max(8, Math.min(rawLeft, maxLeft));

      setActiveMention({ query, rangeFrom, rangeTo, top, left });
      setMentionIdx(0);
    } catch {
      setActiveMention(null);
    }
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
      }),
      AsanaCodeBlock,
      MentionNode,
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        isAllowedUri: (url, ctx) => ctx.defaultValidate(url) && isSafeLinkHref(url),
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      }),
      Table.configure({
        resizable: false,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder: "What is this task about? Type @ to mention someone or use + to insert blocks...",
      }),
    ],
    content: initialContent ?? EMPTY_TIPTAP_DOC,
    editorProps: {
      attributes: {
        class: "drafting-prose min-h-[168px] px-4 py-3.5 focus:outline-none",
        "aria-label": "Task description",
      },
      handleKeyDown: (_view, event) => {
        const { active, candidates, index } = mentionStateRef.current;
        if (!active || candidates.length === 0) return false;

        if (event.key === "ArrowDown") {
          event.preventDefault();
          setMentionIdx((i) => (i + 1) % candidates.length);
          return true;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          setMentionIdx((i) => (i - 1 + candidates.length) % candidates.length);
          return true;
        }
        if (event.key === "Enter" || event.key === "Tab") {
          event.preventDefault();
          const chosen = candidates[index] ?? candidates[0];
          if (chosen) {
            selectMentionMember(chosen, { from: active.rangeFrom, to: active.rangeTo });
          }
          return true;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          setActiveMention(null);
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      detectCaretMention(currentEditor);
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
      const json = currentEditor.getJSON() as TiptapDoc;
      pendingDocRef.current = json;
      debounceRef.current = window.setTimeout(() => {
        pendingDocRef.current = null;
        debounceRef.current = null;
        onChangeRef.current(json);
      }, 360);
    },
    onSelectionUpdate: ({ editor: currentEditor }) => {
      detectCaretMention(currentEditor);
    },
  });

  editorRef.current = editor;

  const flushPendingDescription = useCallback(() => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    if (pendingDocRef.current) {
      const pending = pendingDocRef.current;
      pendingDocRef.current = null;
      onChangeRef.current(pending);
    }
  }, []);

  useEffect(() => {
    if (!editor) return;
    if (lastTaskIdRef.current !== taskId) {
      flushPendingDescription();
      lastTaskIdRef.current = taskId;
      setActiveMention(null);
      setLinkPopoverOpen(false);
      editor.commands.setContent(initialContent ?? EMPTY_TIPTAP_DOC, false);
    }
  }, [editor, taskId, initialContent, flushPendingDescription]);

  useEffect(() => {
    return () => {
      flushPendingDescription();
      if (submenuCloseTimerRef.current) {
        window.clearTimeout(submenuCloseTimerRef.current);
      }
      if (moreTableTimerRef.current) {
        window.clearTimeout(moreTableTimerRef.current);
      }
    };
  }, [flushPendingDescription]);

  const cancelInsertSubmenuClose = () => {
    if (submenuCloseTimerRef.current) {
      window.clearTimeout(submenuCloseTimerRef.current);
      submenuCloseTimerRef.current = null;
    }
  };

  const openInsertSubmenu = (sub: "mention" | "table") => {
    cancelInsertSubmenuClose();
    setInsertSubmenu(sub);
  };

  const scheduleInsertSubmenuClose = () => {
    cancelInsertSubmenuClose();
    submenuCloseTimerRef.current = window.setTimeout(() => {
      setInsertSubmenu("none");
    }, 140);
  };

  const cancelMoreTableClose = () => {
    if (moreTableTimerRef.current) {
      window.clearTimeout(moreTableTimerRef.current);
      moreTableTimerRef.current = null;
    }
  };

  const scheduleMoreTableClose = () => {
    cancelMoreTableClose();
    moreTableTimerRef.current = window.setTimeout(() => {
      setMoreTableOpen(false);
    }, 140);
  };

  const ignoreSubmenuInteractOutside = (e: Event) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-editor-submenu="true"]')) {
      e.preventDefault();
    }
  };

  const openLinkEmbed = () => {
    if (!editor) return;
    const existingHref = (editor.getAttributes("link").href as string | undefined) ?? "";
    setLinkUrlDraft(existingHref);
    setHasExistingLink(Boolean(existingHref));
    setLinkPopoverOpen(true);
    window.requestAnimationFrame(() => linkInputRef.current?.focus());
  };

  const applyLinkEmbed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const trimmed = linkUrlDraft.trim();

    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setLinkPopoverOpen(false);
      return;
    }

    const safeUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const { empty } = editor.state.selection;

    if (empty && !editor.isActive("link")) {
      // Insert clickable link text directly when cursor is collapsed
      editor
        .chain()
        .focus()
        .insertContent([
          {
            type: "text",
            text: safeUrl,
            marks: [{ type: "link", attrs: { href: safeUrl } }],
          },
          { type: "text", text: " " },
        ])
        .run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href: safeUrl }).run();
    }

    setLinkPopoverOpen(false);
    setLinkUrlDraft("");
  };

  const removeLinkEmbed = () => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkPopoverOpen(false);
    setLinkUrlDraft("");
  };

  if (!editor) {
    return <EditorSkeleton />;
  }

  const activeBlockStyle = (() => {
    if (editor.isActive("heading", { level: 1 })) {
      return { id: "h1", label: "Large heading", icon: Heading1 };
    }
    if (editor.isActive("heading", { level: 2 })) {
      return { id: "h2", label: "Medium heading", icon: Heading2 };
    }
    if (editor.isActive("heading", { level: 3 })) {
      return { id: "h3", label: "Small heading", icon: Heading3 };
    }
    if (editor.isActive("bulletList")) {
      return { id: "bullet", label: "Bulleted list", icon: List };
    }
    if (editor.isActive("orderedList")) {
      return { id: "ordered", label: "Numbered list", icon: ListOrdered };
    }
    if (editor.isActive("codeBlock")) {
      return { id: "codeBlock", label: "Code block", icon: FileCode2 };
    }
    return { id: "paragraph", label: "Normal text", icon: AlignLeft };
  })();

  const ActiveBlockIcon = activeBlockStyle.icon;

  const styleOptions = [
    {
      id: "paragraph",
      label: "Normal text",
      icon: AlignLeft,
      keys: ["Ctrl", "Alt", "0"],
      run: () => editor.chain().focus().setParagraph().run(),
    },
    {
      id: "h1",
      label: "Large heading",
      icon: Heading1,
      keys: ["Ctrl", "Alt", "1"],
      run: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
    },
    {
      id: "h2",
      label: "Medium heading",
      icon: Heading2,
      keys: ["Ctrl", "Alt", "2"],
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      id: "h3",
      label: "Small heading",
      icon: Heading3,
      keys: ["Ctrl", "Alt", "3"],
      run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
  ];

  const listStyleOptions = [
    {
      id: "bullet",
      label: "Bulleted list",
      icon: List,
      keys: ["Ctrl", "Shift", "8"],
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      id: "ordered",
      label: "Numbered list",
      icon: ListOrdered,
      keys: ["Ctrl", "Shift", "7"],
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      id: "codeBlock",
      label: "Code block",
      icon: FileCode2,
      keys: ["Ctrl", "Shift", "C"],
      run: () => editor.chain().focus().toggleCodeBlock().run(),
    },
  ];

  const inlineButtons = [
    {
      label: "Bold",
      icon: Bold,
      active: editor.isActive("bold"),
      action: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic",
      icon: Italic,
      active: editor.isActive("italic"),
      action: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Strikethrough",
      icon: Strikethrough,
      active: editor.isActive("strike"),
      action: () => editor.chain().focus().toggleStrike().run(),
    },
    {
      label: "Underline",
      icon: UnderlineIcon,
      active: editor.isActive("underline"),
      action: () => editor.chain().focus().toggleUnderline().run(),
    },
  ];

  const trailingInlineButtons = [
    {
      label: "Inline code",
      icon: Code,
      active: editor.isActive("code"),
      action: () => editor.chain().focus().toggleCode().run(),
    },
    {
      label: "Quote",
      icon: TextQuote,
      active: editor.isActive("blockquote"),
      action: () => editor.chain().focus().toggleBlockquote().run(),
    },
  ];

  const isInsideTable = editor.isActive("table");

  return (
    <div
      ref={containerRef}
      className="relative overflow-visible rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/25 transition-colors focus-within:border-[var(--border-strong)]"
    >
      {/* Asana-Inspired Top Toolbar */}
      <div
        role="toolbar"
        aria-label="Description formatting"
        className="flex flex-wrap items-center gap-1 rounded-t-[8px] border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1.5"
      >
        {/* + Insert Block Popover (Asana-style side flyouts for Mention & Table) */}
        <Popover
          open={insertOpen}
          onOpenChange={(open) => {
            setInsertOpen(open);
            if (!open) {
              cancelInsertSubmenuClose();
              setInsertSubmenu("none");
            }
          }}
        >
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Insert block"
              title="Insert block"
              className={cn(
                "inline-flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors",
                insertOpen
                  ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
              )}
            >
              <Plus className="h-4 w-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={6}
            onInteractOutside={ignoreSubmenuInteractOutside}
            className="w-[232px] p-1.5"
          >
            <div className="space-y-0.5">
              <button
                type="button"
                onMouseEnter={() => setInsertSubmenu("none")}
                onClick={() => {
                  editor.chain().focus().toggleHeading({ level: 1 }).run();
                  setInsertOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Heading1 className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Large heading</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => setInsertSubmenu("none")}
                onClick={() => {
                  editor.chain().focus().toggleHeading({ level: 2 }).run();
                  setInsertOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Heading2 className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Medium heading</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => setInsertSubmenu("none")}
                onClick={() => {
                  editor.chain().focus().toggleHeading({ level: 3 }).run();
                  setInsertOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Heading3 className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Small heading</span>
              </button>

              <hr className="my-1 border-[var(--border-hairline)]" />

              <button
                type="button"
                onMouseEnter={() => setInsertSubmenu("none")}
                onClick={() => {
                  editor.chain().focus().toggleBulletList().run();
                  setInsertOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <List className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Bulleted list</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => setInsertSubmenu("none")}
                onClick={() => {
                  editor.chain().focus().toggleOrderedList().run();
                  setInsertOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <ListOrdered className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Numbered list</span>
              </button>

              <hr className="my-1 border-[var(--border-hairline)]" />

              {/* Side Cascading Flyout: Mention */}
              <Popover
                open={insertOpen && insertSubmenu === "mention"}
                onOpenChange={(open) => {
                  if (!open && insertSubmenu === "mention") setInsertSubmenu("none");
                }}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    onMouseEnter={() => openInsertSubmenu("mention")}
                    onMouseLeave={scheduleInsertSubmenuClose}
                    onClick={() =>
                      setInsertSubmenu((prev) => (prev === "mention" ? "none" : "mention"))
                    }
                    className={cn(
                      "flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-elevated)]",
                      insertSubmenu === "mention" && "bg-[var(--bg-elevated)]"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <AtSign className="h-4 w-4 text-[var(--ink-muted)]" />
                      <span>Mention</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  data-editor-submenu="true"
                  side="right"
                  align="start"
                  sideOffset={8}
                  collisionPadding={12}
                  onMouseEnter={cancelInsertSubmenuClose}
                  onMouseLeave={scheduleInsertSubmenuClose}
                  className="w-[232px] space-y-0.5 p-1.5"
                >
                  {members.length === 0 ? (
                    <p className="px-2.5 py-2 text-[12px] text-[var(--ink-muted)]">
                      No members available.
                    </p>
                  ) : (
                    members.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          selectMentionMember(m);
                          setInsertOpen(false);
                          setInsertSubmenu("none");
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <MemberAvatar member={m} size="sm" />
                          <span className="truncate">{m.name}</span>
                        </span>
                        <span className="tabular-mono text-[12px] text-[var(--ink-muted)]">
                          @{m.handle}
                        </span>
                      </button>
                    ))
                  )}
                </PopoverContent>
              </Popover>

              <button
                type="button"
                onMouseEnter={() => setInsertSubmenu("none")}
                onClick={() => {
                  setInsertOpen(false);
                  openLinkEmbed();
                }}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Link2 className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Embed link</span>
              </button>

              <hr className="my-1 border-[var(--border-hairline)]" />

              {/* Side Cascading Flyout: Table Size Picker (Asana style) */}
              <Popover
                open={insertOpen && insertSubmenu === "table"}
                onOpenChange={(open) => {
                  if (!open && insertSubmenu === "table") setInsertSubmenu("none");
                }}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    onMouseEnter={() => openInsertSubmenu("table")}
                    onMouseLeave={scheduleInsertSubmenuClose}
                    onClick={() =>
                      setInsertSubmenu((prev) => (prev === "table" ? "none" : "table"))
                    }
                    className={cn(
                      "flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-elevated)]",
                      insertSubmenu === "table" && "bg-[var(--bg-elevated)]"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Table2 className="h-4 w-4 text-[var(--ink-muted)]" />
                      <span>Table</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  data-editor-submenu="true"
                  side="right"
                  align="start"
                  sideOffset={8}
                  collisionPadding={12}
                  onMouseEnter={cancelInsertSubmenuClose}
                  onMouseLeave={scheduleInsertSubmenuClose}
                  className="w-auto p-1"
                >
                  <TableSizePicker
                    onInsert={(rows, cols) => {
                      editor
                        .chain()
                        .focus()
                        .insertTable({ rows, cols, withHeaderRow: true })
                        .run();
                      setInsertOpen(false);
                      setInsertSubmenu("none");
                    }}
                  />
                </PopoverContent>
              </Popover>

              <button
                type="button"
                onMouseEnter={() => setInsertSubmenu("none")}
                onClick={() => {
                  editor.chain().focus().setHorizontalRule().run();
                  setInsertOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Minus className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Divider</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => setInsertSubmenu("none")}
                onClick={() => {
                  editor.chain().focus().toggleBlockquote().run();
                  setInsertOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <TextQuote className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Quote</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => setInsertSubmenu("none")}
                onClick={() => {
                  editor.chain().focus().toggleCodeBlock().run();
                  setInsertOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <FileCode2 className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Code block</span>
              </button>
            </div>
          </PopoverContent>
        </Popover>

        <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

        {/* Undo / Redo */}
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          aria-label="Undo"
          title="Undo"
          className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)] disabled:opacity-35"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          aria-label="Redo"
          title="Redo"
          className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)] disabled:opacity-35"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>

        <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

        {/* Block Style Dropdown */}
        <Popover open={styleOpen} onOpenChange={setStyleOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Text style"
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2 text-[12px] font-medium transition-colors",
                styleOpen
                  ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)]"
                  : "text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              )}
            >
              <ActiveBlockIcon className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <span className="max-w-[116px] truncate">{activeBlockStyle.label}</span>
              <ChevronDown className="h-3 w-3 text-[var(--ink-muted)]" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={6} className="w-[min(310px,calc(100vw-2rem))] p-1.5">
            <div className="space-y-0.5">
              {styleOptions.map((item) => {
                const Icon = item.icon;
                const isSelected = activeBlockStyle.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.run();
                      setStyleOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors hover:bg-[var(--bg-elevated)]",
                      isSelected && "bg-[var(--bg-elevated)]/70"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span className="flex h-4 w-4 items-center justify-center">
                        {isSelected && <Check className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />}
                      </span>
                      <Icon className="h-4 w-4 text-[var(--ink-muted)]" />
                      <span className="font-medium text-[var(--ink-primary)]">{item.label}</span>
                    </span>
                    <Keycap keys={item.keys} />
                  </button>
                );
              })}

              <hr className="my-1 border-[var(--border-hairline)]" />

              {listStyleOptions.map((item) => {
                const Icon = item.icon;
                const isSelected = activeBlockStyle.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.run();
                      setStyleOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors hover:bg-[var(--bg-elevated)]",
                      isSelected && "bg-[var(--bg-elevated)]/70"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span className="flex h-4 w-4 items-center justify-center">
                        {isSelected && <Check className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />}
                      </span>
                      <Icon className="h-4 w-4 text-[var(--ink-muted)]" />
                      <span className="text-[var(--ink-primary)]">{item.label}</span>
                    </span>
                    <Keycap keys={item.keys} />
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>

        <span className="mx-0.5 h-4 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

        {/* Inline Format Buttons: B I S U */}
        {inlineButtons.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.label}
              type="button"
              onClick={btn.action}
              aria-label={btn.label}
              aria-pressed={btn.active}
              title={btn.label}
              className={cn(
                "inline-flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors",
                btn.active
                  ? "bg-[var(--accent-cobalt)]/15 text-[var(--accent-cobalt)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          );
        })}

        {/* Inline Embed Link Popover (Image 4 — zero browser window.prompt!) */}
        <Popover open={linkPopoverOpen} onOpenChange={setLinkPopoverOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              onClick={openLinkEmbed}
              aria-label="Embed link"
              aria-pressed={editor.isActive("link")}
              title="Embed link"
              className={cn(
                "inline-flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors",
                editor.isActive("link") || linkPopoverOpen
                  ? "bg-[var(--accent-cobalt)]/15 text-[var(--accent-cobalt)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
              )}
            >
              <Link2 className="h-3.5 w-3.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="center" sideOffset={8} className="w-[min(340px,calc(100vw-2rem))] p-3">
            <form onSubmit={applyLinkEmbed} className="space-y-2">
              <label
                htmlFor="embed-link-url"
                className="block text-[13px] font-medium text-[var(--ink-primary)]"
              >
                Embed link
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={linkInputRef}
                  id="embed-link-url"
                  type="text"
                  value={linkUrlDraft}
                  onChange={(e) => setLinkUrlDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setLinkPopoverOpen(false);
                    }
                  }}
                  placeholder="https://..."
                  className="h-9 min-w-0 flex-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-cobalt)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-cobalt)]"
                />
                <Button
                  type="submit"
                  variant={linkUrlDraft.trim() ? "default" : "secondary"}
                  size="default"
                  className="h-9 px-3.5"
                >
                  Add
                </Button>
              </div>
              {hasExistingLink && (
                <div className="flex justify-end pt-0.5">
                  <button
                    type="button"
                    onClick={removeLinkEmbed}
                    className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[12px] text-[var(--status-crimson)] hover:bg-[var(--bg-elevated)]"
                  >
                    <Unlink className="h-3 w-3" />
                    <span>Remove link</span>
                  </button>
                </div>
              )}
            </form>
          </PopoverContent>
        </Popover>

        {/* Inline Code & Quote */}
        {trailingInlineButtons.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.label}
              type="button"
              onClick={btn.action}
              aria-label={btn.label}
              aria-pressed={btn.active}
              title={btn.label}
              className={cn(
                "inline-flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors",
                btn.active
                  ? "bg-[var(--accent-cobalt)]/15 text-[var(--accent-cobalt)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          );
        })}

        {/* Overflow Menu (...) with Side Table Size Picker Flyout */}
        <Popover
          open={moreOpen}
          onOpenChange={(open) => {
            setMoreOpen(open);
            if (!open) {
              cancelMoreTableClose();
              setMoreTableOpen(false);
            }
          }}
        >
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="More formatting options"
              title="More formatting options"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={6}
            onInteractOutside={ignoreSubmenuInteractOutside}
            className="w-[196px] p-1.5"
          >
            <button
              type="button"
              onMouseEnter={() => setMoreTableOpen(false)}
              onClick={() => {
                editor.chain().focus().setHorizontalRule().run();
                setMoreOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Minus className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <span>Insert divider</span>
            </button>

            <Popover
              open={moreOpen && moreTableOpen}
              onOpenChange={(open) => {
                if (!open) setMoreTableOpen(false);
              }}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  onMouseEnter={() => {
                    cancelMoreTableClose();
                    setMoreTableOpen(true);
                  }}
                  onMouseLeave={scheduleMoreTableClose}
                  onClick={() => setMoreTableOpen((prev) => !prev)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-elevated)]",
                    moreTableOpen && "bg-[var(--bg-elevated)]"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Table2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    <span>Insert table</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                data-editor-submenu="true"
                side="right"
                align="start"
                sideOffset={8}
                collisionPadding={12}
                onMouseEnter={cancelMoreTableClose}
                onMouseLeave={scheduleMoreTableClose}
                className="w-auto p-1"
              >
                <TableSizePicker
                  onInsert={(rows, cols) => {
                    editor
                      .chain()
                      .focus()
                      .insertTable({ rows, cols, withHeaderRow: true })
                      .run();
                    setMoreOpen(false);
                    setMoreTableOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>

            <hr className="my-1 border-[var(--border-hairline)]" />
            <button
              type="button"
              onMouseEnter={() => setMoreTableOpen(false)}
              onClick={() => {
                editor.chain().focus().unsetAllMarks().clearNodes().run();
                setMoreOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span>Clear formatting</span>
            </button>
          </PopoverContent>
        </Popover>
      </div>

      {/* Contextual Asana-Style Table Controls Strip (visible whenever cursor is in a table) */}
      {isInsideTable && (
        <div
          role="toolbar"
          aria-label="Table controls"
          className="flex flex-wrap items-center gap-1 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]/70 px-2.5 py-1 text-[12px]"
        >
          <span className="mr-1 inline-flex items-center gap-1 font-medium text-[var(--ink-muted)]">
            <Table2 className="h-3.5 w-3.5" />
            <span>Table</span>
          </span>

          <button
            type="button"
            onClick={() => editor.chain().focus().addRowBefore().run()}
            className="inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
          >
            <Rows3 className="h-3 w-3 text-[var(--ink-muted)]" />
            <span>+ Row above</span>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().addRowAfter().run()}
            className="inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
          >
            <span>+ Row below</span>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteRow().run()}
            className="inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--status-crimson)]"
          >
            <span>− Row</span>
          </button>

          <span className="mx-0.5 h-3.5 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => editor.chain().focus().addColumnBefore().run()}
            className="inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
          >
            <Columns3 className="h-3 w-3 text-[var(--ink-muted)]" />
            <span>+ Col left</span>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().addColumnAfter().run()}
            className="inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
          >
            <span>+ Col right</span>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteColumn().run()}
            className="inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--status-crimson)]"
          >
            <span>− Col</span>
          </button>

          <span className="mx-0.5 h-3.5 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeaderRow().run()}
            className="inline-flex h-6 items-center rounded-[4px] px-2 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
          >
            Header row
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteTable().run()}
            className="inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-[var(--status-crimson)] hover:bg-[var(--bg-surface)]"
          >
            <Trash2 className="h-3 w-3" />
            <span>Delete</span>
          </button>
        </div>
      )}

      {/* Rich-Text Editing Canvas */}
      <EditorContent editor={editor} />

      {/* Live @mention Floating Autocomplete Popup at Caret */}
      {activeMention && (
        <div
          role="listbox"
          aria-label="Mention member"
          style={{ top: activeMention.top, left: activeMention.left }}
          className="absolute z-50 w-[228px] rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-overlay"
        >
          {mentionCandidates.length === 0 ? (
            <p className="px-2.5 py-2 text-[12px] text-[var(--ink-muted)]">
              No matching member
            </p>
          ) : (
            mentionCandidates.map((member, idx) => (
              <button
                key={member.id}
                type="button"
                role="option"
                aria-selected={idx === mentionIdx}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectMentionMember(member, {
                    from: activeMention.rangeFrom,
                    to: activeMention.rangeTo,
                  });
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 text-left text-[13px]",
                  idx === mentionIdx
                    ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)]"
                    : "text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]/70"
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <MemberAvatar member={member} size="sm" />
                  <span className="truncate">{member.name}</span>
                </span>
                <span className="tabular-mono shrink-0 text-[12px] text-[var(--ink-muted)]">
                  @{member.handle}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
