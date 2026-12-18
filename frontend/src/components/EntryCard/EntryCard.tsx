import {
  LuCalendar,
  LuCloudSun,
  LuFileText,
  LuPill,
  LuTrophy,
} from "react-icons/lu";
import EditForm from "../EditForm/EditForm";
import ThreeDotMenu from "../ThreeDotMenu/ThreeDotMenu";
import { moods } from "../../moods";
import { typeLabels } from "../../entryTypes";
import type { EntryCardProps } from "../../types";

const typeIcons = {
  entry: LuFileText,
  appointment: LuCalendar,
  milestone: LuTrophy,
  mood: LuCloudSun,
  intake: LuPill,
};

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
  const Icon = typeIcons[type];
  const mood = moods.find((m) => m.key === entry.emotion);
  const isMood = type === "mood";
  const isMoodCard = isMood && !editing;
  const isMilestoneCard = type === "milestone" && !editing;

  const dot =
    "relative ml-34 flex flex-col items-start gap-8 before:absolute before:left-[calc(var(--spacing-13)-var(--spacing-34)-0.5px)] before:top-[22px] before:h-8 before:w-8 before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-text-muted";
  const card = "rounded-sm border border-border bg-surface";
  const smallCard = "min-h-44 justify-center px-21 py-8";
  const bigCard = "px-21 pt-13 pb-21";

  let className = `${dot} ${card} ${bigCard}`;
  if (isMilestoneCard) {
    className = `${dot} ${card} ${smallCard}`;
  }
  if (isMoodCard) {
    className = `${dot} rounded-sm border border-border text-bg ${smallCard}`;
  }
  if (isMood && editing) {
    className = dot;
  }

  const label = (
    <span
      className={`flex items-center gap-8 text-xs ${isMoodCard ? "" : "text-text-subtle"}`}
    >
      <Icon aria-hidden="true" size={16} />
      {typeLabels[type]}
    </span>
  );

  return (
    <li
      data-type={entry.type}
      data-compact={isMoodCard || isMilestoneCard ? "" : undefined}
      style={{ backgroundColor: isMoodCard ? mood?.color : undefined }}
      className={className}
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
      ) : isMilestoneCard ? (
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center">
          {label}
          <h4 className="text-sm">{entry.title}</h4>
        </div>
      ) : isMoodCard ? (
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center">
          {label}
          <h4 className="text-sm">{mood?.label}</h4>
        </div>
      ) : (
        <>
          <div className="flex w-full items-center pr-55">
            {label}
            <span className="flex-1 text-center text-xs text-text-subtle">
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
