import { useState } from "react";
import MoodPicker from "../MoodPicker/MoodPicker";
import type { FormEvent } from "react";
import type { EditFormProps } from "../../types";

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

  if (entry.type === "mood") {
    return (
      <MoodPicker
        onSelect={(key) => onSave(date, "", "", "", "", key)}
        onCancel={onCancel}
      />
    );
  }
  return (
    <form onSubmit={handleSubmit}>
      <h2>Eintrag bearbeiten</h2>

      <div className="flex basis-full flex-wrap gap-13 border-b border-border pb-21">
        <div className="flex min-w-34 flex-1 basis-120 flex-col gap-5">
          <label htmlFor="edit-date" className="text-xs text-text-muted">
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
            <div className="flex min-w-34 flex-1 basis-120 flex-col gap-5">
              <label htmlFor="edit-time" className="text-xs text-text-muted">
                Zeit
              </label>
              <input
                id="edit-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
            <div className="flex basis-full flex-col gap-5">
              <label
                htmlFor="edit-location"
                data-optional
                className="text-xs text-text-muted"
              >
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

      <label
        htmlFor="edit-text"
        data-optional={entry.type === "milestone" ? "" : undefined}
      >
        Text
      </label>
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
