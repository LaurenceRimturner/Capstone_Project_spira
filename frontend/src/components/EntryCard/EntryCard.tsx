import { LuTrophy } from "react-icons/lu";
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
  const isPill = entry.type === "milestone" && !editing;
  const mood = moods.find((m) => m.key === entry.emotion);
  const isMood = entry.type === "mood";
  const isMoodCard = isMood && !editing;

  return (
    <li
      data-type={entry.type}
      style={{ backgroundColor: isMoodCard ? mood?.color : undefined }}
      className={`relative ml-34 flex flex-col items-start gap-8 before:absolute before:left-[calc(var(--spacing-13)-var(--spacing-34)-0.5px)] before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full ${
        isMoodCard ? "text-bg" : ""
      } ${
        isPill
          ? "rounded-full border border-accent bg-surface py-13 pr-55 pl-34 before:top-1/2 before:h-13 before:w-13 before:bg-accent"
          : isMoodCard
            ? "min-h-44 justify-center rounded-sm border border-border px-21 py-8 before:top-1/2 before:h-8 before:w-8 before:bg-text-muted"
            : isMood
              ? "before:top-1/2 before:h-8 before:w-8 before:bg-text-muted"
              : "rounded-sm border border-border bg-surface p-21 before:top-34 before:h-8 before:w-8 before:bg-text-muted"
      }`}
    >
      {!(editing && isMood) && (
        <ThreeDotMenu
          open={menuOpen}
          onToggle={onToggleMenu}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}
      {editing ? (
        <EditForm entry={entry} onSave={onSave} onCancel={onCancelEdit} />
      ) : isPill ? (
        <div className="flex w-full items-center gap-13">
          <LuTrophy
            aria-hidden="true"
            size={28}
            className="shrink-0 text-accent"
          />
          <span className="shrink-0 text-xs text-text-subtle">
            {typeLabels.milestone}
          </span>
          <h4 className="min-w-0 truncate">{entry.title}</h4>
          {entry.text && (
            <p className="min-w-0 truncate text-text-muted">{entry.text}</p>
          )}
        </div>
      ) : isMoodCard ? (
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center">
          <span className="text-xs">{typeLabels.mood}</span>
          <h4 className="text-sm">{mood?.label}</h4>
        </div>
      ) : (
        <>
          <div className="flex w-full pr-55 text-xs text-text-subtle">
            {typeLabels[entry.type ?? "entry"]}
            <span className="flex-1 text-center">
              {entry.time}
              {entry.location && ` · ${entry.location}`}
            </span>
          </div>
          <h4 className="pr-55">{entry.title}</h4>
          {entry.text && <p>{entry.text.slice(0, 100)}</p>}
        </>
      )}
    </li>
  );
}
