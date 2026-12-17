import { LuPencil } from "react-icons/lu";
import type { EditButtonProps } from "../../types";

export default function EditButton({ onEdit }: EditButtonProps) {
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label="Bearbeiten"
      title="Bearbeiten"
      className="flex min-h-34 min-w-34 items-center justify-center border-0 bg-transparent px-0 text-text-subtle in-data-[type=mood]:text-bg hover:bg-transparent hover:text-text hover:in-data-[type=mood]:text-bg"
    >
      <LuPencil aria-hidden="true" size={16} />
    </button>
  );
}
