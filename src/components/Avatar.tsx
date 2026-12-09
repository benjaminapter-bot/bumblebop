import { useId } from "react";
import type { Appearance, ItemLook } from "../types";

interface Props {
  appearance: Appearance;
  headLook?: ItemLook;
  robeTint?: string;
  size?: number;
}

export function Avatar({ appearance, headLook, robeTint, size = 180 }: Props) {
  const rawId = useId().replace(/:/g, "");
  const robe = robeTint || appearance.robe;
  const { style, skin, hair, accent } = appearance;
  const hooded = style === "hooded" || headLook === "hood";
  return (
    <svg className="avatar" viewBox="0 0 200 250" width={size} height={Math.round(size * 1.25)} role="img" aria-label="Scholar portrait">
      <defs>
        <linearGradient id={`${rawId}-robe`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={robe} />
          <stop offset="1" stopColor="#120c09" />
        </linearGradient>
        <radialGradient id={`${rawId}-skin`} cx="40%" cy="35%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.4" stopColor={skin} />
          <stop offset="1" stopColor={skin} />
        </radialGradient>
      </defs>
      <path d={appearance.body === "girl" ? "M30 168c20 10 120 10 140 0l18 82H18z" : "M18 214c28-62 136-62 164 0v36H18z"} fill={`url(#${rawId}-robe)`} />
      {(style === "pigtails" || style === "ponytail" || style === "long" || style === "bun" || style === "spiky") && (
        <g fill={hair} stroke={hair}>
          {style === "pigtails" && <><circle cx="48" cy="96" r="16" /><circle cx="152" cy="96" r="16" /></>}
          {style === "ponytail" && <path d="M118 70c20 10 28 40 18 78" strokeWidth="12" fill="none" strokeLinecap="round" />}
          {style === "long" && <path d="M58 90c-8 40 4 80 16 100M142 90c8 40-4 80-16 100" strokeWidth="14" fill="none" />}
          {style === "bun" && <circle cx="100" cy="40" r="16" />}
          {style === "spiky" && <path d="M70 60l10 24M100 36l0 28M130 60l-10 24" strokeWidth="8" fill="none" strokeLinecap="round" />}
        </g>
      )}
      <path d="M48 196c18-28 86-28 104 0" fill="none" stroke={accent} strokeWidth="5" />
      <circle cx="100" cy="78" r="8" fill={accent} />
      <path d="M92 150h16v28h-16z" fill={skin} />
      {!hooded && style === "braided" && <path d="M126 96c18 20 16 70 8 96" stroke={hair} strokeWidth="14" fill="none" strokeLinecap="round" />}
      {!hooded && style === "curly" && (
        <g fill={hair}>
          {[[58, 78], [70, 48], [100, 36], [132, 48], [146, 78], [150, 108], [48, 108]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="16" />
          ))}
        </g>
      )}
      <ellipse cx="54" cy="108" rx="8" ry="12" fill={skin} />
      <ellipse cx="146" cy="108" rx="8" ry="12" fill={skin} />
      <ellipse cx="100" cy="104" rx="48" ry="54" fill={`url(#${rawId}-skin)`} />
      {style === "tufted" && (
        <g fill="#c47b55">
          <circle cx="78" cy="124" r="2" />
          <circle cx="88" cy="132" r="1.6" />
          <circle cx="118" cy="126" r="2" />
          <circle cx="126" cy="136" r="1.5" />
        </g>
      )}
      <ellipse cx="82" cy="104" rx="5" ry="6" fill="#1b140f" />
      <ellipse cx="118" cy="104" rx="5" ry="6" fill="#1b140f" />
      <circle cx="84" cy="102" r="1.6" fill="#fff" />
      <circle cx="120" cy="102" r="1.6" fill="#fff" />
      <path d="M72 90c8-6 16-6 22 0" stroke={hair} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M106 90c8-6 16-6 22 0" stroke={hair} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M100 108c4 8 4 14-1 18" stroke="#8a5a48" strokeWidth="2" fill="none" />
      <path d="M84 132c10 10 22 10 32 0" stroke="#7a3b3b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {style === "windswept" && <path d="M52 96c20-48 78-52 104-18c-18-8-30-4-40 6c-20-28-48-22-64 12z" fill={hair} />}
      {style === "braided" && <path d="M50 100c8-52 92-58 112-8c-28-18-70-14-96 10c-6 8-12 6-16-2z" fill={hair} />}
      {style === "scholar" && <path d="M54 96c10-40 82-44 100-6c-18-16-70-18-90 2c-8 6-12 6-10 4z" fill={hair} />}
      {style === "tufted" && (
        <g fill={hair}>
          <path d="M56 100c12-36 78-40 96-4c-20-18-64-16-84 6z" />
          <path d="M96 48c8-18 18-8 10 8z" />
        </g>
      )}
      {style === "curly" && <path d="M62 108c6-20 70-24 84-2" fill={hair} />}
      {hooded && (
        <path d="M42 120c4-70 112-74 122 4c8 40-8 78-22 90H64c-16-16-28-48-22-94z" fill={robe} />
      )}
      {hooded && <path d="M62 92c12-28 64-30 80-2" fill={hair} />}
      {hooded && <path d="M48 118c18 20 86 20 108 0" fill="none" stroke={accent} strokeWidth="4" />}
      {style === "scholar" && (
        <g fill="none" stroke="#d9e2ea" strokeWidth="3">
          <circle cx="82" cy="104" r="14" />
          <circle cx="118" cy="104" r="14" />
          <path d="M96 104h8" />
        </g>
      )}
      {headLook === "goggles" && (
        <g fill="none" stroke={accent} strokeWidth="3">
          <circle cx="82" cy="104" r="16" fill="#16324a" fillOpacity="0.35" />
          <circle cx="118" cy="104" r="16" fill="#16324a" fillOpacity="0.35" />
          <path d="M98 104h6" />
          <path d="M66 100h-8M134 100h8" />
        </g>
      )}
      {headLook === "circlet" && <path d="M58 78c14-18 70-18 84 0" stroke={accent} strokeWidth="4" fill="none" />}
      {headLook === "circlet" && <circle cx="100" cy="64" r="5" fill={accent} />}
      {headLook === "laurel" && (
        <path d="M46 96c20-46 88-46 108 0" stroke="#6fbf73" strokeWidth="6" fill="none" />
      )}
      {headLook === "ribbon" && <path d="M78 70c16 16 28 16 44 0" stroke="#d4534a" strokeWidth="5" fill="none" />}
      {headLook === "helm" && <path d="M52 100c6-48 90-48 96 0v8H52z" fill="#8d97a5" stroke={accent} />}
      {headLook === "book" && <rect x="150" y="168" width="28" height="36" rx="2" fill="#6b2d3c" stroke={accent} />}
    </svg>
  );
}
