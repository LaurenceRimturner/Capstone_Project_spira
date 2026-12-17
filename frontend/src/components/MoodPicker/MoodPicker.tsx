import FadeIn from "../../animations/FadeIn";
import { moods } from "../../moods";
import type { MoodPickerProps } from "../../types";
import { LuX } from "react-icons/lu";

export default function MoodPicker({ onSelect, onCancel }: MoodPickerProps) {
  return (
    <FadeIn
      selector="button"
      className="grid w-full grid-cols-4 gap-8"
    >
      {moods.map((mood) => (
        <button
          type="button"
          key={mood.key}
          className="h-55 min-w-0 rounded-sm border-0 px-5 text-xs text-bg hover:brightness-110"
          style={{ backgroundColor: mood.color }}
          onClick={() => onSelect(mood.key)}
        >
          {mood.label}
        </button>
      ))}
      <button
        type="button"
        aria-label="Abbrechen"
        title="Abbrechen"
        className="col-span-4 flex h-34 items-center justify-center rounded-sm border-border-strong bg-transparent px-13 text-text-muted hover:bg-border hover:text-text"
        onClick={onCancel}
      >
        <LuX aria-hidden="true" size={16} />
      </button>
    </FadeIn>
  );
}
