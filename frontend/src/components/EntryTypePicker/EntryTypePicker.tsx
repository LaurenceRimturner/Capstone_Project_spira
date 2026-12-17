import {
  LuFileText,
  LuCalendarClock,
  LuX,
  LuTrophy,
  LuSmilePlus,
} from "react-icons/lu";
import FadeIn from "../../animations/FadeIn";
import type { EntryTypePickerProps } from "../../types";

export default function EntryTypePicker({
  onSelect,
  onCancel,
}: EntryTypePickerProps) {
  return (
    <FadeIn
      selector="button"
      className="flex flex-wrap items-center justify-center gap-8"
    >
      <button
        type="button"
        className="flex min-h-55 items-center gap-8 border-dashed border-border-strong px-21 text-sm bg-transparent text-text-muted hover:border-text-subtle hover:bg-transparent hover:text-text"
        onClick={() => onSelect("entry")}
      >
        <LuFileText aria-hidden="true" size={16} />
        Eintrag
      </button>
      <button
        type="button"
        className="flex min-h-55 items-center gap-8 border-dashed border-border-strong px-21 text-sm bg-transparent text-text-muted hover:border-text-subtle hover:bg-transparent hover:text-text"
        onClick={() => onSelect("appointment")}
      >
        <LuCalendarClock aria-hidden="true" size={16} />
        Termin
      </button>
      <button
        type="button"
        className="flex min-h-55 items-center gap-8 border-dashed border-border-strong px-21 text-sm bg-transparent text-text-muted hover:border-text-subtle hover:bg-transparent hover:text-text"
        onClick={() => onSelect("milestone")}
      >
        <LuTrophy aria-hidden="true" size={16} />
        Meilenstein
      </button>
      <button
        type="button"
        className="flex min-h-55 items-center gap-8 border-dashed border-border-strong px-21 text-sm bg-transparent text-text-muted hover:border-text-subtle hover:bg-transparent hover:text-text"
        onClick={() => onSelect("mood")}
      >
        <LuSmilePlus aria-hidden="true" size={16} />
        Stimmung
      </button>
      <button
        type="button"
        aria-label="Abbrechen"
        title="Abbrechen"
        className="flex h-34 w-34 items-center justify-center rounded-full border-0 bg-transparent p-0 text-text-subtle hover:bg-transparent hover:text-text"
        onClick={onCancel}
      >
        <LuX aria-hidden="true" size={16} />
      </button>
    </FadeIn>
  );
}
