import { useState } from "react";
import { LuPlus } from "react-icons/lu";
import Form from "../Form/Form";
import EntryTypePicker from "../EntryTypePicker/EntryTypePicker";
import type { AddEntryButtonProps, EntryType } from "../../types";

export default function AddEntryButton({ day, onSaved }: AddEntryButtonProps) {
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

  return (
    <button
      type="button"
      aria-label="Eintrag hinzufügen"
      onClick={() => setGridOpen(true)}
      className="min-h-55 w-full border-dashed border-border bg-transparent textrder-border-strong hover:bg-transparent hover:text-text-muted"
    >
      <LuPlus aria-hidden="true" size={24} />
    </button>
  );
}
