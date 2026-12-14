import { LuFileText, LuCalendarClock } from "react-icons/lu";
import type { EntryTypePickerProps } from "../../types";

export default function EntryTypePicker({
  onSelect,
  onCancel,
}: EntryTypePickerProps) {
  return (
    <div>
      <button type="button" onClick={() => onSelect("entry")}>
        <LuFileText aria-hidden="true" size={24} />
        Eintrag
      </button>
      <button type="button" onClick={() => onSelect("appointment")}>
        <LuCalendarClock aria-hidden="true" size={24} />
        Termin
      </button>
      <button type="button" onClick={onCancel}>
        Abbrechen
      </button>
    </div>
  );
}
