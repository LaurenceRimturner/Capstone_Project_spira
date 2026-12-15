export type EntryType = "entry" | "appointment" | "milestone";

export type EntryDoc = {
  owner: string;
  title: string;
  text: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
  type: EntryType;
  time?: string;
  location?: string;
};

export type Entry = {
  id: string;
  title: string;
  text: string;
  date: string;
  type: EntryType;
  time?: string;
  location?: string;
};
