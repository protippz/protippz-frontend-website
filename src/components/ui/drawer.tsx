"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  /** Panel width in px (capped to the viewport). */
  width?: number;
  side?: "left" | "right";
  children: ReactNode;
  className?: string;
}

const subscribeNoop = () => () => {};

/**
 * Lightweight side drawer (replaces antd Drawer): portal, backdrop, Escape,
 * focus return and body scroll lock – no dependencies.
 */
export function Drawer({ open, onClose, title, width = 300, side = "right", children, className }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div className="fixed inset-0 z-1000">
      <div
        className="absolute inset-0 bg-black/45 animate-in fade-in duration-200 motion-reduce:animate-none"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        style={{ width: `min(${width}px, 100vw)` }}
        className={cn(
          "absolute inset-y-0 flex flex-col bg-white outline-none duration-300 animate-in motion-reduce:animate-none",
          side === "right" ? "right-0 slide-in-from-right" : "left-0 slide-in-from-left",
          className,
        )}
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-ml-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">{title}</div>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
