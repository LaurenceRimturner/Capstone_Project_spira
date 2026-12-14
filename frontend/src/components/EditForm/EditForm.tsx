import { useState } from "react";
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

  return (
    <form onSubmit={handleSubmit}>
      <h2>Eintrag bearbeiten</h2>

      <label htmlFor="edit-date">Datum</label>
      <input
        id="edit-date"
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />

      {entry.type === "appointment" && (
        <>
          <label htmlFor="time">Zeit</label>
          <input
            id="time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
          <label htmlFor="location">Ort</label>
          <input
            type="text"
            id="location"
            maxLength={100}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </>
      )}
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
