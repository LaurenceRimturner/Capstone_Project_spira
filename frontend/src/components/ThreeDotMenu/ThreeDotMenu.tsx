import EditButton from "../EditButton/EditButton";
import DeleteButton from "../DeleteButton/DeleteButton";
import FadeSlide from "../../animations/FadeSlide";
import type { ThreeDotMenuProps } from "../../types";

export default function ThreeDotMenu({
  open,
  onToggle,
  onEdit,
  onDelete,
}: ThreeDotMenuProps) {
  return (
    <div className="absolute top-3 right-5 z-10 flex items-center rounded-sm in-data-[type=mood]:top-1/2 in-data-[type=mood]:-translate-y-1/2">
      <FadeSlide show={open} className="flex">
        <EditButton onEdit={onEdit} />
        <DeleteButton onDelete={onDelete} />
      </FadeSlide>
      <button
        type="button"
        onClick={onToggle}
        className="flex min-h-44 min-w-44 items-center justify-center border-0 bg-transparent px-0 text-lg leading-none text-text-subtle in-data-[type=mood]:text-bg hover:bg-transparent hover:text-text hover:in-data-[type=mood]:text-bg"
      >
        ⋯
      </button>
    </div>
  );
}
