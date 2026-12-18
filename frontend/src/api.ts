import type { Entry, CreateEntryInput } from "./types";

export const getEntries = async (): Promise<Entry[]> => {
  const res = await fetch("/api/entries");

  if (!res.ok) {
    throw new Error("Could not load entries");
  }

  return res.json();
};

export const createEntry = async (input: CreateEntryInput): Promise<Entry> => {
  const res = await fetch("/api/entries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    throw new Error("Could not save entry");
  }

  return res.json();
};

export const updateEntry = async (
  id: string,
  title: string,
  text: string,
  date?: string,
  time?: string,
  location?: string,
  emotion?: string,
  medication?: string,
  dose?: { amount: number; unit: string },
): Promise<Entry> => {
  const res = await fetch(`/api/entries/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title,
      text,
      date,
      time,
      location,
      emotion,
      medication,
      dose,
    }),
  });
  if (!res.ok) {
    throw new Error("Entry could not be edited");
  }
  return res.json();
};

export const deleteEntry = async (id: string) => {
  const res = await fetch(`/api/entries/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error("Could not delete entry");
  }
};
