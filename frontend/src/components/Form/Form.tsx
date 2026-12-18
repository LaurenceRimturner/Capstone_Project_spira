import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createEntry } from "../../api";
import Notification from "../Notification/Notification";
import FilePicker from "../FilePicker/FilePicker";
import type { AlertMessage, FormProps } from "../../types";

const today = () => new Date().toLocaleDateString("en-CA");
const now = () => new Date().toTimeString().slice(0, 5);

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
  const [medication, setMedication] = useState("");
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState("mg");
  const [file, setFile] = useState<File | null>(null);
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
    setMedication("");
    setAmount("");
    setUnit("mg");
    setFile(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAlert(null);

    if (type === "intake") {
      if (medication.trim() === "" || !(Number(amount) > 0)) {
        setAlert({
          message: "Bitte Medikament und Dosis eintragen.",
          type: "error",
        });
        return;
      }
    }

    const isMilestone = type === "milestone";
    if (isMilestone && title.trim() === "") {
      setAlert({ message: "Bitte Titel eintragen.", type: "error" });
      return;
    }
    if (
      !isMilestone &&
      type !== "intake" &&
      (title.trim() === "" || text.trim() === "")
    ) {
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
      } else if (type === "milestone") {
        await createEntry({ date, title, text, type });
      } else if (type === "intake") {
        await createEntry({
          date,
          type,
          medication,
          dose: { amount: Number(amount), unit },
        });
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
    <form
      onSubmit={handleSubmit}
      className="rounded-sm border border-border bg-surface p-21"
    >
      <h2>Neuer Eintrag</h2>
      {alert && <Notification message={alert.message} type={alert.type} />}

      <div className="flex basis-full flex-wrap gap-13 border-b border-border pb-21">
        <div className="flex min-w-34 flex-1 basis-120 flex-col gap-5">
          <label htmlFor="date" className="text-xs text-text-muted">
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
          <div className="flex min-w-34 flex-1 basis-120 flex-col gap-5">
            <label htmlFor="time" className="text-xs text-text-muted">
              Zeit
            </label>
            <input
              id="time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </div>
        )}
        {type === "appointment" && (
          <div className="flex basis-full flex-col gap-5">
            <label
              htmlFor="location"
              data-optional
              className="text-xs text-text-muted"
            >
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
        )}
        {type === "intake" && (
          <>
            <div className="flex min-w-0 basis-full gap-8">
              <div className="flex min-w-0 flex-3 flex-col gap-5">
                <label htmlFor="medication" className="text-xs text-text-muted">
                  Medikament
                </label>
                <input
                  id="medication"
                  className="w-full min-w-0"
                  type="text"
                  maxLength={100}
                  value={medication}
                  onChange={(e) => setMedication(e.target.value)}
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-5">
                <label htmlFor="amount" className="text-xs text-text-muted">
                  Dosis
                </label>
                <input
                  id="amount"
                  className="w-full min-w-0 px-8"
                  type="number"
                  step="any"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-5">
                <label htmlFor="unit" className="text-xs text-text-muted">
                  Einheit
                </label>
                <select
                  id="unit"
                  className="w-full min-w-0 px-8"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                >
                  <option value="mg">mg</option>
                  <option value="µg">µg</option>
                  <option value="ml">ml</option>
                  <option value="Hub">Hub</option>
                  <option value="Tablette(n)">Tablette(n)</option>
                  <option value="Pflaster">Pflaster</option>
                </select>
              </div>
            </div>
          </>
        )}
      </div>

      {type !== "intake" && (
        <>
          <label htmlFor="title">Titel</label>
          <input
            id="title"
            type="text"
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <label
            htmlFor="text"
            data-optional={type === "milestone" ? "" : undefined}
          >
            Text
          </label>
          <textarea
            id="text"
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </>
      )}
      {type === "milestone" && (
        <FilePicker
          file={file}
          onChange={setFile}
          onReject={(message) => setAlert({ message, type: "error" })}
        />
      )}

      <button disabled={isSaving} type="submit">
        Speichern
      </button>
      <button type="button" onClick={handleCancel}>
        Abbrechen
      </button>
    </form>
  );
}
