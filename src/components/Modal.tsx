"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { Button, cx } from "@/components/ui";

/**
 * Built on the native <dialog> element, so focus trapping, Escape-to-close and
 * the inert backdrop are handled by the browser rather than re-implemented.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Lock background scrolling while the dialog is up.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="modal-title"
      className={cx(
        "w-[calc(100vw-2rem)] bg-panel text-ink border border-line-strong rounded-[4px] p-0",
        "backdrop:bg-black/70 backdrop:backdrop-blur-sm",
        "max-h-[calc(100dvh-4rem)] overflow-hidden",
        size === "lg" ? "max-w-3xl" : "max-w-xl",
      )}
    >
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-line">
        <div className="min-w-0">
          <h2 id="modal-title" className="font-semibold tracking-tight">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-[0.8125rem] text-ink-dim">{description}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="shrink-0 inline-flex size-8 items-center justify-center rounded-[3px] border border-line text-ink-dim hover:text-ink hover:border-line-strong transition-colors"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="overflow-y-auto max-h-[calc(100dvh-14rem)] px-5 py-5">{children}</div>

      {footer ? (
        <div className="flex flex-wrap justify-end gap-2 px-5 py-4 border-t border-line bg-surface">
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title,
  message,
  confirmLabel = "Delete",
  busy = false,
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <Button variant="subtle" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Working…" : confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-ink-dim leading-relaxed">{message}</p>
    </Modal>
  );
}
