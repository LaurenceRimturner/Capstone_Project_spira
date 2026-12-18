export type CreateEntryInput = {
  title?: string;
  text?: string;
  date: string;
  type?: EntryType;
  time?: string;
  location?: string;
  emotion?: string;
  medication?: string;
  dose?: { amount: number; unit: string };
};
export type UpdateEntryInput = {
  title: string;
  text: string;
  date?: string;
  time?: string;
  location?: string;
  emotion?: string;
  medication?: string;
  dose?: { amount: number; unit: string };
};
export type EntryType =
  | "entry"
  | "appointment"
  | "milestone"
  | "mood"
  | "intake";

export type Entry = {
  id: string;
  title: string;
  text: string;
  date: string;
  type?: EntryType;
  time?: string;
  location?: string;
  emotion?: string;
  medication?: string;
  dose?: { amount: number; unit: string };
};

export type FormProps = {
  onSaved?: () => void;
  onCancel?: () => void;
  defaultDate?: string;
  type?: EntryType;
};

export type HeaderProps = {
  userName?: string;
  onLogout?: () => void;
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
    emotion?: string,
    medication?: string,
    dose?: { amount: number; unit: string },
  ) => void;
  onCancel: () => void;
};

export type AddEntryButtonProps = {
  day?: string;
  onSaved: () => void;
};
export type EditButtonProps = {
  onEdit: () => void;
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

export type FilePickerProps = {
  file: File | null;
  onChange: (file: File | null) => void;
  onReject: (message: string) => void;
};

export type EntryCardProps = {
  entry: Entry;
  menuOpen: boolean;
  editing: boolean;
  onToggleMenu: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSave: EditFormProps["onSave"];
  onCancelEdit: () => void;
};

export type EntryTypePickerProps = {
  onSelect: (type: EntryType) => void;
  onCancel: () => void;
};

export type MoodPickerProps = {
  onSelect: (key: string) => void;
  onCancel: () => void;
};
