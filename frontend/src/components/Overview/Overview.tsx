import { useEffect, useState } from "react";
import useSWR from "swr";
import { getEntries, updateEntry, deleteEntry } from "../../api";
import { formatDay } from "../../formatDay";
import type { AlertMessage, Entry } from "../../types";
import EditForm from "../EditForm/EditForm";
import AddEntryButton from "../AddEntryButton/AddEntryButton";
import ThreeDotMenu from "../ThreeDotMenu/ThreeDotMenu";
import Notification from "../Notification/Notification";
import FadeIn from "../../animations/FadeIn";
import { LuTrophy } from "react-icons/lu";
import { typeLabels } from "../../entryTypes";

const cardClasses =
  "relative ml-34 flex flex-col items-start gap-8 before:absolute before:left-[calc(var(--spacing-13)-var(--spacing-34)-0.5px)] before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full";
const defaultCardClasses =
  "rounded-sm border border-border bg-surface p-21 before:top-34 before:h-8 before:w-8 before:bg-text-muted";
const pillCardClasses =
  "rounded-full border border-accent bg-surface py-13 pr-55 pl-34 before:top-1/2 before:h-13 before:w-13 before:bg-accent [&>div:first-child]:top-1/2 [&>div:first-child]:right-21 [&>div:first-child]:-translate-y-1/2";

export default function Overview() {
  const {
    data: entries,
    error,
    isLoading,
    mutate,
  } = useSWR("/api/entries", getEntries);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [alert, setAlert] = useState<AlertMessage | null>(null);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 3000);
    return () => clearTimeout(timer);
  }, [alert]);

  function startEdit(entry: Entry) {
    setEditingId(entry.id);
    setOpenMenuId(null);
    setAlert(null);
  }

  async function handleSave(
    date: string,
    title: string,
    text: string,
    time: string,
    location: string,
  ) {
    if (editingId === null) {
      return;
    }
    const entry = entries?.find((e) => e.id === editingId);
    const isAppointment = entry?.type === "appointment";
    const textIsRequired = entry?.type !== "milestone";
    setAlert(null);

    if (title.trim() === "" || (textIsRequired && text.trim() === "")) {
      setAlert({
        message: textIsRequired
          ? "Bitte Titel und Text eintragen."
          : "Bitte Titel eintragen.",
        type: "error",
      });
      return;
    }

    if (isAppointment && time.trim() === "") {
      setAlert({ message: "Bitte Zeit eintragen.", type: "error" });
      return;
    }

    try {
      if (isAppointment) {
        await updateEntry(
          editingId,
          title,
          text,
          date || undefined,
          time,
          location,
        );
      } else {
        await updateEntry(editingId, title, text, date || undefined);
      }
      setEditingId(null);
      await mutate();
      setAlert({ message: "Eintrag aktualisiert.", type: "success" });
    } catch {
      setAlert({
        message:
          "Dein Eintrag konnte nicht aktualisiert werden. Bitte versuche es erneut.",
        type: "error",
      });
    }
  }

  function isPill(entry: Entry) {
    return entry.type === "milestone" && editingId !== entry.id;
  }

  async function handleAdded() {
    await mutate();
    setAlert({ message: "Eintrag gespeichert.", type: "success" });
  }

  async function handleDelete(id: string) {
    setAlert(null);
    try {
      await deleteEntry(id);
      setEditingId(null);
      setOpenMenuId(null);
      await mutate();
      setAlert({ message: "Eintrag gelöscht.", type: "success" });
    } catch {
      setAlert({
        message:
          "Dein Eintrag konnte nicht gelöscht werden. Bitte versuche es erneut.",
        type: "error",
      });
    }
  }

  const notification = alert && (
    <Notification message={alert.message} type={alert.type} />
  );

  if (isLoading) {
    return <p>Einträge werden geladen …</p>;
  }

  if (error || !entries) {
    return (
      <div>
        <p>Deine Einträge konnten nicht geladen werden.</p>
        <button onClick={() => mutate()}>Erneut versuchen</button>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <>
        {notification}
        <h3>Noch keine Einträge. Schreibe deinen ersten.</h3>
        <AddEntryButton onSaved={handleAdded} />
      </>
    );
  }

  const newestFirst = [...entries].sort((a, b) => b.date.localeCompare(a.date));

  const days = [...new Set(newestFirst.map((e) => e.date.slice(0, 10)))];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-13">
        <h2>Zeitstrahl</h2>
        <AddEntryButton onSaved={handleAdded} />
      </div>
      {notification}
      <FadeIn
        selector="li"
        className="relative flex flex-col gap-21 before:absolute before:top-0 before:bottom-0 before:left-13 before:w-px before:bg-border"
      >
        {days.map((day) => (
          <section key={day} className="flex flex-col gap-13">
            <h3 className="relative ml-34 font-serif text-lg font-normal before:absolute before:top-1/2 before:left-[calc(var(--spacing-13)-var(--spacing-34)+0.5px)] before:h-21 before:w-21 before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-text">
              {formatDay(day)}
            </h3>
            <ul className="m-0 flex list-none flex-col gap-30 p-0">
              {newestFirst
                .filter((e) => e.date.slice(0, 10) === day)
                .map((entry) => (
                  <li
                    key={entry.id}
                    data-type={entry.type}
                    className={`${cardClasses} ${isPill(entry) ? pillCardClasses : defaultCardClasses}`}
                  >
                    <ThreeDotMenu
                      open={openMenuId === entry.id}
                      onToggle={() =>
                        setOpenMenuId(openMenuId === entry.id ? null : entry.id)
                      }
                      onEdit={() => startEdit(entry)}
                      onDelete={() => handleDelete(entry.id)}
                    />
                    {editingId === entry.id ? (
                      <EditForm
                        entry={entry}
                        onSave={handleSave}
                        onCancel={() => setEditingId(null)}
                      />
                    ) : isPill(entry) ? (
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
                          <p className="min-w-0 truncate text-text-muted">
                            {entry.text}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex w-full items-start gap-13">
                        <div className="flex min-w-0 flex-1 flex-col items-start gap-8">
                          <div className="flex w-full pr-55 text-xs text-text-subtle">
                            {typeLabels[entry.type ?? "entry"]}
                            <span className="flex-1 text-center">
                              {entry.time}
                              {entry.location && ` · ${entry.location}`}
                            </span>
                          </div>
                          <h4 className="pr-55">{entry.title}</h4>
                          {entry.text && <p>{entry.text.slice(0, 100)}</p>}
                        </div>
                      </div>
                    )}
                  </li>
                ))}
            </ul>
            <div className="ml-34">
              <AddEntryButton day={day} onSaved={handleAdded} />
            </div>
          </section>
        ))}
      </FadeIn>
    </>
  );
}
