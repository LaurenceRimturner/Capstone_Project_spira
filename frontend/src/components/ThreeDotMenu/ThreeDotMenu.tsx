import EditButton from "../EditButton/EditButton";
import DeleteButton from "../DeleteButton/DeleteButton";
import FadeSlide from "../../animations/FadeSlide";
import type { ThreeDotMenuProps } from "../../types";

export default function ThreeDotMenu({
  open,
  onToggle,
  onEdit,
  onDelete,
  isMood,
}: ThreeDotMenuProps) {
  const color = isMood
    ? "text-bg hover:text-bg"
    : "text-text-subtle hover:text-text";

  return (
    <div className="absolute top-3 right-5 flex items-center rounded-sm">
      <FadeSlide show={open} className="flex">
        <EditButton onEdit={onEdit} />
        <DeleteButton onDelete={onDelete} />
      </FadeSlide>
      <button
        type="button"
        onClick={onToggle}
        className={`flex min-h-44 min-w-44 items-center justify-center border-0 bg-transparent px-0 text-lg leading-none hover:bg-transparent ${color}`}
      >
        ⋯
      </button>
    </div>
  );
}
