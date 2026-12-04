"use client";

import { useEffect } from "react";

interface ContextMenuEvent {
  target: EventTarget | null;
  preventDefault: () => void;
}

export function preventImageContextMenu(event: ContextMenuEvent) {
  if (event.target instanceof Element && event.target.closest("img")) {
    event.preventDefault();
  }
}

export function ImageContextMenuGuard() {
  useEffect(() => {
    document.addEventListener("contextmenu", preventImageContextMenu, true);
    return () => {
      document.removeEventListener("contextmenu", preventImageContextMenu, true);
    };
  }, []);

  return null;
}
