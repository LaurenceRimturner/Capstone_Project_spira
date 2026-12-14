import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createEntry } from "../../api";
import Notification from "../Notification/Notification";
import type { AlertMessage, FormProps } from "../../types";

const today = () => new Date().toLocaleDateString("en-CA");
const now = () => new Date().toTimeString().slice(0, 5);

const groupClass =
  "flex basis-full flex-wrap gap-13 rounded-sm border border-border p-13";
const fieldClass = "flex min-w-34 flex-1 basis-120 flex-col gap-8";
const labelClass = "text-xs text-text-muted";

export default function Form({
  onSaved,
  onCancel,
  defaultDate,
  type,
}: FormProps) {
  const [date, setDate] = useState(defaultDate ?? today());
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [time, setTime] = useState(now());
  const [location, setLocation] = useState("");
  const [alert, setAlert] = useState<AlertMessage | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 3000);
    return () => clearTimeout(timer);
  }, [alert]);

  function resetForm() {
    setDate(defaultDate ?? today());
    setTitle("");
    setText("");
    setTime(now());
    setLocation("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAlert(null);

    if (title.trim() === "" || text.trim() === "") {
      setAlert({ message: "Bitte Titel und Text eintragen.", type: "error" });
      return;
    }
    if (type === "appointment" && time.trim() === "") {
      setAlert({ message: "Bitte Zeit eintragen.", type: "error" });
      return;
    }

    try {
      setIsSaving(true);
      if (type === "appointment") {
        await createEntry({ date, title, text, type, time, location });
      } else {
        await createEntry({ date, title, text });
      }
      resetForm();
      setAlert({ message: "Eintrag gespeichert.", type: "success" });
      onSaved?.();
    } catch {
      setAlert({
        message:
          "Dein Eintrag konnte nicht gespeichert werden. Bitte versuche es erneut.",
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    resetForm();
    setAlert(null);
    onCancel?.();
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Neuer Eintrag</h2>
      {alert && <Notification message={alert.message} type={alert.type} />}

      <div className={type === "appointment" ? groupClass : "flex basis-full"}>
        <div className={fieldClass}>
          <label htmlFor="date" className={labelClass}>
            Datum
          </label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        {type === "appointment" && (
          <>
            <div className={fieldClass}>
              <label htmlFor="time" className={labelClass}>
                Zeit
              </label>
              <input
                id="time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
            <div className="flex basis-full flex-col gap-8">
              <label htmlFor="location" className={labelClass}>
                Ort
              </label>
              <input
                id="location"
                type="text"
                maxLength={100}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </>
        )}
      </div>

      <label htmlFor="title">Titel</label>
      <input
        id="title"
        type="text"
        maxLength={100}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <label htmlFor="text">Text</label>
      <textarea
        id="text"
        maxLength={5000}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <button disabled={isSaving} type="submit">
        Speichern
      </button>
      <button type="button" onClick={handleCancel}>
        Abbrechen
      </button>
    </form>
  );
}
