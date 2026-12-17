import { useState } from "react";
import { LuPlus } from "react-icons/lu";
import Form from "../Form/Form";
import EntryTypePicker from "../EntryTypePicker/EntryTypePicker";
import MoodPicker from "../MoodPicker/MoodPicker";
import Notification from "../Notification/Notification";
import type { AddEntryButtonProps, EntryType, AlertMessage } from "../../types";
import { createEntry } from "../../api";

export default function AddEntryButton({ day, onSaved }: AddEntryButtonProps) {
  const [gridOpen, setGridOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<EntryType | null>(null);

  const today = () => new Date().toLocaleDateString("en-CA");
  const [alert, setAlert] = useState<AlertMessage | null>(null);
  const [saving, setSaving] = useState(false);

  function close() {
    setAlert(null);
    setGridOpen(false);
    setSelectedType(null);
  }

  function handleSaved() {
    close();
    onSaved();
  }

  async function handleMoodSelect(key: string) {
    if (saving) return;
    setSaving(true);
    try {
      await createEntry({ date: day ?? today(), type: "mood", emotion: key });
      handleSaved();
    } catch {
      setAlert({
        message:
          "Deine Stimmung konnte nicht gespeichert werden. Bitte versuche es erneut.",
        type: "error",
      });
      setSaving(false);
    }
  }

  if (selectedType === "mood") {
    return (
      <>
        {alert && <Notification message={alert.message} type={alert.type} />}
        <MoodPicker onSelect={handleMoodSelect} onCancel={close} />
      </>
    );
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
