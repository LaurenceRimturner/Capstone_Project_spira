import { LuLogOut, LuUser } from "react-icons/lu";
import type { HeaderProps } from "../../types";

export default function Header({ userName, onLogout }: HeaderProps) {
  return (
    <header className="flex h-55 items-center justify-between">
      <div className="flex items-center gap-8">
        <img src="/spira.svg" alt="" className="h-34 w-34" />
        <h1>spira</h1>
      </div>
      <div className="flex items-center gap-13">
        {userName && (
          <div className="flex items-center gap-8 text-sm text-text-muted">
            <LuUser aria-hidden="true" size={16} />
            <span>{userName}</span>
          </div>
        )}
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            aria-label="Abmelden"
            title="Abmelden"
            className="flex min-h-34 min-w-34 items-center justify-center border-0 bg-transparent px-0 text-text-subtle hover:bg-transparent hover:text-text"
          >
            <LuLogOut aria-hidden="true" size={16} />
          </button>
        )}
      </div>
    </header>
  );
}
