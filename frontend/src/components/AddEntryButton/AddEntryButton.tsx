import { useState } from "react";
import { LuPlus } from "react-icons/lu";
import Form from "../Form/Form";
import EntryTypePicker from "../EntryTypePicker/EntryTypePicker";
import type { AddEntryButtonProps, EntryType } from "../../types";

export default function AddEntryButton({
  day,
  onSaved,
  prominent,
}: AddEntryButtonProps) {
  const [gridOpen, setGridOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<EntryType | null>(null);

  function close() {
    setGridOpen(false);
    setSelectedType(null);
  }

  if (selectedType) {
    return (
      <Form
      
        defaultDate={day}
        type={selectedType}
        onCancel={close}
        onSaved={() => {
          close();
          onSaved();
        }}
      />
    );
  }

  if (gridOpen) {
    return <EntryTypePicker onSelect={setSelectedType} onCancel={close} />;
  }

  if (prominent) {
    return (
      <button
        type="button"
        aria-label="Eintrag hinzufügen"
        onClick={() => setGridOpen(true)}
        className="flex min-h-44 items-center gap-8 border-dashed border-border-strong bg-transparent px-21 text-sm text-text-muted hover:border-text-subtle hover:bg-transparent hover:text-text"
      >
        <LuPlus aria-hidden="true" size={16} />
        Eintrag
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-label="Eintrag hinzufügen"
      onClick={() => setGridOpen(true)}
      className="mx-auto flex h-34 w-34 items-center justify-center rounded-full border-border bg-transparent p-0 text-text-subtle hover:bg-transparent hover:text-text"
    >
      <LuPlus aria-hidden="true" size={24} />
    </button>
  );
}
