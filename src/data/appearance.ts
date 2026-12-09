import type { AvatarStyle } from "../types";

export const AVATAR_STYLES: { id: AvatarStyle; name: string; blurb: string }[] = [
  { id: "windswept", name: "Windswept", blurb: "Short hair swept aside by ridge wind." },
  { id: "braided", name: "Braided", blurb: "A long braid bound with a study ribbon." },
  { id: "scholar", name: "Glass Scholar", blurb: "A neat cut and round reading lenses." },
  { id: "hooded", name: "Hooded", blurb: "A travel hood with bangs peeking out." },
  { id: "curly", name: "Cloud Curls", blurb: "A halo of curls and a bright grin." },
  { id: "tufted", name: "Cowlick", blurb: "A stubborn tuft, freckles, and ink on one cheek." },
];

export const SKINS = ["#f6e2d3", "#f0c9a0", "#d59a6a", "#a86b3c", "#6d4228", "#3f291c"];
export const HAIRS = ["#1c1a19", "#4a3428", "#a15c2e", "#e0b15c", "#8d3030", "#d9d3cc", "#24356b", "#6d3f66"];
export const ROBES = ["#1e3a5f", "#6e3142", "#1d4a38", "#4a3b74", "#8a5a2b", "#1c4e58", "#7a3030", "#34312e"];
export const ACCENTS = ["#e3c27a", "#d4534a", "#3aa0c8", "#6fbf73", "#c9ccd6", "#e07ad4"];

export const DEFAULT_APPEARANCE = {
  style: "scholar" as const,
  skin: SKINS[1],
  hair: HAIRS[2],
  robe: ROBES[0],
  accent: ACCENTS[0],
};
