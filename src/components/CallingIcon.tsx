import { CLASS_BY_ID } from "../data";
import type { ClassId } from "../types";

const INK = "#3a2a22";

export function CallingIcon({ id, size = 56 }: { id: ClassId; size?: number }) {
  const name = CLASS_BY_ID[id]?.name ?? "Helper";
  return (
    <svg className="calling-icon" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={name}>
      <title>{name}</title>
      {id === "arcanist" && (
        <g>
          <rect x="10" y="14" width="44" height="36" rx="8" fill="#7eb6e8" stroke={INK} strokeWidth="3" />
          <path d="M32 22l4 8h8l-6 5 2 8-8-5-8 5 2-8-6-5h8z" fill="#ffe08a" stroke={INK} strokeWidth="2" />
        </g>
      )}
      {id === "alchemist" && (
        <g>
          <path d="M26 12h12v10l12 26a8 8 0 0 1-7 10H21a8 8 0 0 1-7-10l12-26z" fill="#8ed0a4" stroke={INK} strokeWidth="3" />
          <circle cx="28" cy="42" r="3" fill="#fff" />
          <circle cx="38" cy="46" r="2" fill="#ffe08a" />
        </g>
      )}
      {id === "chronicler" && (
        <g>
          <path d="M14 16h28c6 0 8 4 8 8v28H22c-6 0-8-4-8-8z" fill="#f7e7c6" stroke={INK} strokeWidth="3" />
          <path d="M22 24h18M22 32h16M22 40h12" stroke={INK} strokeWidth="2" />
        </g>
      )}
      {id === "bard" && (
        <g>
          <path d="M12 18h18c2 8 2 20 0 28H12z" fill="#8ed0a4" stroke={INK} strokeWidth="3" />
          <path d="M34 18h18v28H34c-2-8-2-20 0-28z" fill="#f3b6d0" stroke={INK} strokeWidth="3" />
        </g>
      )}
      {id === "merchant" && (
        <g>
          <circle cx="32" cy="32" r="18" fill="#ffe08a" stroke={INK} strokeWidth="3" />
          <path d="M32 18v28M24 26h12a6 6 0 0 1 0 12H24" fill="none" stroke={INK} strokeWidth="3" />
        </g>
      )}
      {id === "artificer" && (
        <g>
          <circle cx="32" cy="32" r="10" fill="#c9dff8" stroke={INK} strokeWidth="3" />
          <path d="M32 8v10M32 46v10M8 32h10M46 32h10M14 14l7 7M43 43l7 7M50 14l-7 7M21 43l-7 7" stroke="#7aa0c4" strokeWidth="4" />
        </g>
      )}
      {id === "illuminator" && (
        <g>
          <circle cx="24" cy="28" r="10" fill="#f3b6d0" stroke={INK} strokeWidth="3" />
          <circle cx="40" cy="28" r="10" fill="#ffe08a" stroke={INK} strokeWidth="3" />
          <circle cx="32" cy="42" r="10" fill="#b7ead4" stroke={INK} strokeWidth="3" />
        </g>
      )}
      {id === "hearthwarden" && (
        <g>
          <circle cx="32" cy="32" r="20" fill="#f7c6b0" stroke={INK} strokeWidth="3" />
          <path d="M32 44c8-6 12-10 12-16a6 6 0 0 0-12 0 6 6 0 0 0-12 0c0 6 4 10 12 16z" fill="#e07a8a" stroke={INK} strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
