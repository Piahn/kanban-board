"use client";

import React from "react";
import {
  Download,
  FilePlus2,
  FolderOpen,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sun,
} from "lucide-react";
import { Lane, LANE_COLOR_DOT_CLASS, Task } from "@/lib/schemas/board";
import { useTheme } from "@/components/providers/AppProviders";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lanes: Lane[];
  tasks: Task[];
  onSelectTask: (taskId: string) => void;
  onCreateTask: () => void;
  onFocusSearch: () => void;
  onOpenFile: () => void;
  onSaveFile: () => void;
  onLoadSample: () => void;
  onResetBoard: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  lanes,
  tasks,
  onSelectTask,
  onCreateTask,
  onFocusSearch,
  onOpenFile,
  onSaveFile,
  onLoadSample,
  onResetBoard,
}: CommandPaletteProps) {
  const { theme, toggleTheme } = useTheme();
  const laneMap = new Map(lanes.map((l) => [l.id, l]));

  const runAndClose = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="max-w-[560px] overflow-hidden p-0">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command>
          <CommandInput placeholder="Type a command or jump to a task ID..." />
          <CommandList>
            <CommandEmpty>No matching commands or tasks.</CommandEmpty>

            <CommandGroup heading="Workspace actions">
              <CommandItem onSelect={() => runAndClose(onCreateTask)}>
                <span className="flex items-center gap-2">
                  <Plus className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Create task</span>
                </span>
                <CommandShortcut>N</CommandShortcut>
              </CommandItem>

              <CommandItem onSelect={() => runAndClose(onFocusSearch)}>
                <span className="flex items-center gap-2">
                  <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Search board</span>
                </span>
                <CommandShortcut>Ctrl+F</CommandShortcut>
              </CommandItem>

              <CommandItem onSelect={() => runAndClose(onOpenFile)}>
                <span className="flex items-center gap-2">
                  <FolderOpen className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Open JSON board file</span>
                </span>
                <CommandShortcut>Ctrl+O</CommandShortcut>
              </CommandItem>

              <CommandItem onSelect={() => runAndClose(onSaveFile)}>
                <span className="flex items-center gap-2">
                  <Download className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Save board as JSON</span>
                </span>
                <CommandShortcut>Ctrl+S</CommandShortcut>
              </CommandItem>

              <CommandItem onSelect={() => runAndClose(toggleTheme)}>
                <span className="flex items-center gap-2">
                  {theme === "dark" ? (
                    <Sun className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  )}
                  <span>{theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}</span>
                </span>
              </CommandItem>

              <CommandItem onSelect={() => runAndClose(onLoadSample)}>
                <span className="flex items-center gap-2">
                  <FilePlus2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Load sample tasks</span>
                </span>
              </CommandItem>

              <CommandItem onSelect={() => runAndClose(onResetBoard)}>
                <span className="flex items-center gap-2">
                  <RotateCcw className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Reset board to empty</span>
                </span>
              </CommandItem>
            </CommandGroup>

            {tasks.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Jump to task">
                  {tasks.map((task) => {
                    const lane = laneMap.get(task.status);
                    return (
                      <CommandItem
                        key={task.id}
                        value={`${task.id} ${task.title}`}
                        onSelect={() => runAndClose(() => onSelectTask(task.id))}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className={cn(
                              "h-[6px] w-[6px] shrink-0 rounded-full",
                              lane ? LANE_COLOR_DOT_CLASS[lane.color] : "bg-[var(--ink-muted)]"
                            )}
                          />
                          <span className="tabular-mono shrink-0 text-[12px] text-[var(--ink-muted)]">
                            {task.id}
                          </span>
                          <span className="truncate">{task.title}</span>
                        </span>
                        <span className="shrink-0 text-[12px] text-[var(--ink-muted)]">
                          {lane?.label ?? task.status}
                        </span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
