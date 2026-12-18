import {
  LuCalendar,
  LuCloudSun,
  LuFileText,
  LuHeartPulse,
  LuTrophy,
} from "react-icons/lu";
import EditForm from "../EditForm/EditForm";
import ThreeDotMenu from "../ThreeDotMenu/ThreeDotMenu";
import { moods } from "../../moods";
import { typeLabels } from "../../entryTypes";
import type { EntryCardProps } from "../../types";

export default function EntryCard({
  entry,
  menuOpen,
  editing,
  onToggleMenu,
  onEdit,
  onDelete,
  onSave,
  onCancelEdit,
}: EntryCardProps) {
  const type = entry.type ?? "entry";
  const mood = moods.find((m) => m.key === entry.emotion);

  if (type === "mood" && editing) {
    return (
      <li
        data-type={entry.type}
        className="relative ml-34 flex flex-col items-start gap-8 before:absolute before:left-[calc(var(--spacing-13)-var(--spacing-34)-0.5px)] before:top-[22px] before:h-8 before:w-8 before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-text-muted"
      >
        <EditForm entry={entry} onSave={onSave} onCancel={onCancelEdit} />
      </li>
    );
  }

  if (type === "mood") {
    return (
      <li
        data-type={entry.type}
        data-compact=""
        style={{ backgroundColor: mood?.color }}
        className="relative ml-34 flex min-h-44 flex-col items-start justify-center gap-8 rounded-sm border border-border px-21 py-8 text-bg before:absolute before:left-[calc(var(--spacing-13)-var(--spacing-34)-0.5px)] before:top-[22px] before:h-8 before:w-8 before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-text-muted"
      >
        <ThreeDotMenu
          open={menuOpen}
          onToggle={onToggleMenu}
          onEdit={onEdit}
          onDelete={onDelete}
        />
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center">
          <span className="flex items-center gap-8 text-xs">
            <LuCloudSun aria-hidden="true" size={16} />
            {typeLabels.mood}
          </span>
          <h4 className="text-sm">{mood?.label}</h4>
        </div>
      </li>
    );
  }

  return (
    <li
      data-type={entry.type}
      className="relative ml-34 flex min-h-44 flex-col items-start justify-center gap-8 rounded-sm border border-border bg-surface px-21 py-13 before:absolute before:left-[calc(var(--spacing-13)-var(--spacing-34)-0.5px)] before:top-[22px] before:h-8 before:w-8 before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-text-muted"
    >
      <ThreeDotMenu
        open={menuOpen}
        onToggle={onToggleMenu}
        onEdit={onEdit}
        onDelete={onDelete}
      />
      {editing && (
        <EditForm entry={entry} onSave={onSave} onCancel={onCancelEdit} />
      )}
      {!editing && (
        <>
          <div className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-center gap-8">
            <span className="flex items-center gap-8 text-xs text-text-subtle">
              {type === "entry" && <LuFileText aria-hidden="true" size={16} />}
              {type === "appointment" && (
                <LuCalendar aria-hidden="true" size={16} />
              )}
              {type === "milestone" && <LuTrophy aria-hidden="true" size={16} />}
              {type === "intake" && (
                <LuHeartPulse aria-hidden="true" size={16} />
              )}
              {typeLabels[type]}
            </span>
            <div className="flex min-w-0 flex-col items-center gap-5 text-center wrap-anywhere">
              {(entry.time || entry.location) && (
                <span className="text-xs text-text-subtle">
                  {entry.time}
                  {entry.location && ` · ${entry.location}`}
                </span>
              )}
              {type !== "intake" && (
                <h4 className="font-serif text-md italic">{entry.title}</h4>
              )}
              {type === "intake" && (
                <h4 className="flex items-center justify-center gap-13">
                  <span className="font-serif text-md italic">
                    {entry.medication}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-13 w-px bg-border-strong"
                  />
                  <span className="text-xs text-text-muted">
                    {entry.dose?.amount} {entry.dose?.unit}
                  </span>
                </h4>
              )}
              {entry.text && (
                <p className="text-text-muted">{entry.text.slice(0, 100)}</p>
              )}
            </div>
          </div>
        </>
      )}
    </li>
  );
}
