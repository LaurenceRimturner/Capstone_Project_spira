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

  function handleSaved() {
    close();
    onSaved();
  }

  if (selectedType) {
    return (
      <Form
        defaultDate={day}
        type={selectedType}
        onCancel={close}
        onSaved={handleSaved}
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
      className="mx-auto flex h-34 w-34 items-center justify-center rounded-full border-border bg-transparent p-0 text-text-subtle hover:bg-transparent hover:text-text"
    >
      <LuPlus aria-hidden="true" size={24} />
    </button>
  );
}
