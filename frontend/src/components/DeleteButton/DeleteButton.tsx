import { useState } from "react";
import { createPortal } from "react-dom";
import { LuTrash2 } from "react-icons/lu";
import type { DeleteEntryButtonProps } from "../../types";

export default function DeleteButton({ onDelete }: DeleteEntryButtonProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  function confirm() {
    setConfirmingDelete(false);
    onDelete();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmingDelete(true)}
        aria-label="Löschen"
        title="Löschen"
        className="flex min-h-34 min-w-34 items-center justify-center border-0 bg-transparent px-0 text-error in-data-[type=mood]:text-bg hover:bg-transparent hover:text-error/70 hover:in-data-[type=mood]:text-bg"
      >
        <LuTrash2 aria-hidden="true" size={16} />
      </button>
      {confirmingDelete &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-dim p-21">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-title"
              className="flex w-full max-w-377 flex-col items-start gap-8 rounded-sm border border-border bg-surface p-21 text-text"
            >
              <h2 id="delete-title">Eintrag löschen?</h2>
              <p>Das kann nicht rückgängig gemacht werden.</p>
              <div className="flex gap-8">
                <button
                  type="button"
                  onClick={confirm}
                  className="border-error bg-error text-bg hover:bg-error/80"
                >
                  Endgültig löschen
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                >
                  Abbrechen
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
