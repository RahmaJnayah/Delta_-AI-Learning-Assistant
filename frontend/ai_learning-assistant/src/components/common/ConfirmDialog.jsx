import React from "react";
import { AlertTriangle } from "lucide-react";
import Modal from "./Modal";
import Button from "./Button";

const ConfirmDialog = ({ open, onClose, onConfirm, title, message, confirmText = "Delete", loading = false }) => (
  <Modal
    open={open}
    onClose={loading ? undefined : onClose}
    title={title}
    size="sm"
    footer={
      <>
        <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>{confirmText}</Button>
      </>
    }
  >
    <div className="flex gap-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-ink">
        <AlertTriangle size={21} />
      </div>
      <p className="text-sm leading-relaxed text-ink-500">{message}</p>
    </div>
  </Modal>
);

export default ConfirmDialog;
