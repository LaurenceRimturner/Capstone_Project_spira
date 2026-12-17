import FadeIn from "../../animations/FadeIn";
import { moods } from "../../moods";
import type { MoodPickerProps } from "../../types";
import { LuX } from "react-icons/lu";

export default function MoodPicker({ onSelect, onCancel }: MoodPickerProps) {
  return (
    <FadeIn
      selector="button"
      className="flex flex-wrap items-center justify-center gap-8"
    >
      {moods.map((mood) => (
        <button
          type="button"
          key={mood.key}
          className="h-89 w-89 rounded-sm border-0 p-0 text-xs text-bg hover:brightness-110"
          style={{ backgroundColor: mood.color }}
          onClick={() => onSelect(mood.key)}
        >
          {mood.label}
        </button>
      ))}
      <button type="button" onClick={onCancel}>
        <LuX aria-hidden="true" size={16} />
      </button>
    </FadeIn>
  );
}
