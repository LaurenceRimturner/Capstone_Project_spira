import { useState } from "react";
import type { FormEvent } from "react";
import type { EditFormProps } from "../../types";

const groupClass =
  "flex basis-full flex-wrap gap-13 rounded-sm border border-border p-13";
const fieldClass = "flex min-w-34 flex-1 basis-120 flex-col gap-8";
const labelClass = "text-xs text-text-muted";

export default function EditForm({ entry, onSave, onCancel }: EditFormProps) {
  const [date, setDate] = useState(entry.date.slice(0, 10));
  const [title, setTitle] = useState(entry.title);
  const [text, setText] = useState(entry.text);
  const [time, setTime] = useState(entry.time ?? "");
  const [location, setLocation] = useState(entry.location ?? "");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSave(date, title, text, time, location);
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Eintrag bearbeiten</h2>

      <div className={entry.type === "appointment" ? groupClass : "flex basis-full"}>
        <div className={fieldClass}>
          <label htmlFor="edit-date" className={labelClass}>
            Datum
          </label>
          <input
            id="edit-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        {entry.type === "appointment" && (
          <>
            <div className={fieldClass}>
              <label htmlFor="edit-time" className={labelClass}>
                Zeit
              </label>
              <input
                id="edit-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
            <div className="flex basis-full flex-col gap-8">
              <label htmlFor="edit-location" className={labelClass}>
                Ort
              </label>
              <input
                id="edit-location"
                type="text"
                maxLength={100}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </>
        )}
      </div>
      <label htmlFor="edit-title">Titel</label>
      <input
        id="edit-title"
        type="text"
        maxLength={100}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <label htmlFor="edit-text">Text</label>
      <textarea
        id="edit-text"
        maxLength={5000}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      {
        <>
          <button type="submit">Speichern</button>
          <button type="button" onClick={onCancel}>
            Abbrechen
          </button>
        </>
      }
    </form>
  );
}
