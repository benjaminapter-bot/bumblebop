import type { AvatarStyle } from "../types";

export const AVATAR_STYLES: { id: AvatarStyle; name: string; blurb: string }[] = [
  { id: "long", name: "Long", blurb: "Hair past the shoulders." },
  { id: "ponytail", name: "Ponytail", blurb: "Tied up high." },
  { id: "pigtails", name: "Pigtails", blurb: "Two bunches." },
  { id: "braided", name: "Braids", blurb: "A long braid." },
  { id: "bun", name: "Bun", blurb: "A round bun." },
  { id: "curly", name: "Curly", blurb: "A cloud of curls." },
  { id: "windswept", name: "Short", blurb: "A short cut." },
  { id: "spiky", name: "Spiky", blurb: "Hair that sticks up." },
  { id: "scholar", name: "Neat", blurb: "A tidy short cut." },
  { id: "tufted", name: "Cowlick", blurb: "One stubborn tuft." },
  { id: "hooded", name: "Hood", blurb: "A soft hood." },
];

export const SKINS = ["#f6e2d3", "#f0c9a0", "#d59a6a", "#a86b3c", "#6d4228", "#3f291c"];
export const HAIRS = ["#1c1a19", "#4a3428", "#a15c2e", "#e0b15c", "#8d3030", "#d9d3cc", "#24356b", "#6d3f66"];
export const ROBES = ["#f3b6d0", "#e7c6f5", "#b7ead4", "#ffe08a", "#f7c6b0", "#c9dff8", "#1e3a5f", "#6e3142"];
export const ACCENTS = ["#e3c27a", "#d4534a", "#3aa0c8", "#6fbf73", "#c9ccd6", "#e07ad4"];

export const DEFAULT_APPEARANCE = {
  style: "long" as const,
  body: "girl" as const,
  skin: SKINS[1],
  hair: HAIRS[2],
  robe: ROBES[0],
  accent: ACCENTS[5],
  worn: {},
};
