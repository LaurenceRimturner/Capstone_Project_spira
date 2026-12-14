import type { ReactNode } from "react";

export type CreateEntryInput = {
  title: string;
  text: string;
  date: string;
  type?: EntryType;
  time?: string;
  location?: string;
};
export type EntryType = "entry" | "appointment";

export type Entry = {
  id: string;
  title: string;
  text: string;
  date: string;
  type?: EntryType;
  time?: string;
  location?: string;
};

export type FormProps = {
  onSaved?: () => void;
  onCancel?: () => void;
  defaultDate?: string;
  type?: EntryType;
};

export type HeaderProps = {
  onLogout?: () => void;
};

export type FadeSlideProps = {
  show: boolean;
  className?: string;
  children: ReactNode;
};

export type FadeInProps = {
  selector: string;
  className?: string;
  children: ReactNode;
};

export type AlertMessage = {
  message: string;
  type: "success" | "error";
};

export type NotificationProps = AlertMessage;

export type EditFormProps = {
  entry: Entry;
  onSave: (
    date: string,
    title: string,
    text: string,
    time: string,
    location: string,
  ) => void;
  onCancel: () => void;
};

export type AddEntryButtonProps = {
  day?: string;
  prominent?: boolean;
  onSaved: () => void;
};
export type DeleteEntryButtonProps = {
  onDelete: () => void;
};
export type ThreeDotMenuProps = {
  open: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export type EntryTypePickerProps = {
  onSelect: (type: EntryType) => void;
  onCancel: () => void;
};
