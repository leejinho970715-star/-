"use client";

import { useEffect } from "react";

interface ShortcutEvent {
  code: string;
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

interface ContextMenuEvent {
  target: EventTarget | null;
  preventDefault: () => void;
}

const INSPECTOR_KEYS = new Set(["KeyI", "KeyJ", "KeyC"]);
const EDITABLE_SELECTOR = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";

// Uses `code`, because macOS Option changes `key` (e.g. Cmd+Option+I reports "ˆ").
export function isDevToolsShortcut(event: ShortcutEvent) {
  if (event.code === "F12" || event.key === "F12") return true;

  const windowsInspector = event.ctrlKey && event.shiftKey && INSPECTOR_KEYS.has(event.code);
  const macInspector = event.metaKey && event.altKey && INSPECTOR_KEYS.has(event.code);
  const viewSource = (event.ctrlKey || event.metaKey) && !event.shiftKey && event.code === "KeyU";

  return windowsInspector || macInspector || viewSource;
}

export function preventPageContextMenu(event: ContextMenuEvent) {
  if (event.target instanceof Element && event.target.closest(EDITABLE_SELECTOR)) return;
  event.preventDefault();
}

function preventDevToolsShortcut(event: KeyboardEvent) {
  if (!isDevToolsShortcut(event)) return;
  event.preventDefault();
  event.stopPropagation();
}

// Deters casual inspection only; browser menus, extensions, and direct requests still work.
export function DevToolsGuard() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;

    document.addEventListener("keydown", preventDevToolsShortcut, true);
    document.addEventListener("contextmenu", preventPageContextMenu, true);
    return () => {
      document.removeEventListener("keydown", preventDevToolsShortcut, true);
      document.removeEventListener("contextmenu", preventPageContextMenu, true);
    };
  }, []);

  return null;
}
