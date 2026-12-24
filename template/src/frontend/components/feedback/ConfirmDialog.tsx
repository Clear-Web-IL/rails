"use client";

import { Button } from "@/frontend/components/ui/Button";

export function ConfirmDialog({
  open,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="dialog-backdrop" role="presentation">
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-message"
        data-testid="confirm-dialog"
      >
        <p id="confirm-dialog-message">{message}</p>
        <div className="row">
          <Button type="button" data-testid="confirm-dialog-accept" onClick={onConfirm}>
            {confirmLabel}
          </Button>
          <Button
            type="button"
            variant="secondary"
            data-testid="confirm-dialog-cancel"
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
