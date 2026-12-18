import { useEffect, useState } from "react";
import useSWR from "swr";
import { getEntries, updateEntry, deleteEntry } from "../../api";
import { formatDay } from "../../formatDay";
import type { AlertMessage, Entry } from "../../types";
import EntryCard from "../EntryCard/EntryCard";
import AddEntryButton from "../AddEntryButton/AddEntryButton";
import Notification from "../Notification/Notification";
import FadeIn from "../../animations/FadeIn";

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
    emotion?: string,
    medication?: string,
    dose?: { amount: number; unit: string },
  ) {
    if (editingId === null) {
      return;
    }
    const entry = entries?.find((e) => e.id === editingId);
    const isAppointment = entry?.type === "appointment";
    const isMilestone = entry?.type === "milestone";
    const isMood = entry?.type === "mood";
    const isIntake = entry?.type === "intake";
    setAlert(null);

    if (isMilestone && title.trim() === "") {
      setAlert({ message: "Bitte Titel eintragen.", type: "error" });
      return;
    }
    if (
      !isMilestone &&
      !isMood &&
      !isIntake &&
      (title.trim() === "" || text.trim() === "")
    ) {
      setAlert({ message: "Bitte Titel und Text eintragen.", type: "error" });
      return;
    }

    if (isAppointment && time.trim() === "") {
      setAlert({ message: "Bitte Zeit eintragen.", type: "error" });
      return;
    }
    if (isIntake && (medication?.trim() === "" || !(dose && dose.amount > 0))) {
      setAlert({
        message: "Bitte Medikament und Dosis eintragen.",
        type: "error",
      });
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
      } else if (isIntake) {
        await updateEntry(
          editingId,
          "",
          "",
          date || undefined,
          undefined,
          undefined,
          undefined,
          medication,
          dose,
        );
      } else {
        await updateEntry(
          editingId,
          title,
          text,
          date || undefined,
          undefined,
          undefined,
          emotion,
        );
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
      <h2>Zeitstrahl</h2>
      <AddEntryButton onSaved={handleAdded} />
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
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    menuOpen={openMenuId === entry.id}
                    editing={editingId === entry.id}
                    onToggleMenu={() =>
                      setOpenMenuId(openMenuId === entry.id ? null : entry.id)
                    }
                    onEdit={() => startEdit(entry)}
                    onDelete={() => handleDelete(entry.id)}
                    onSave={handleSave}
                    onCancelEdit={() => setEditingId(null)}
                  />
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
