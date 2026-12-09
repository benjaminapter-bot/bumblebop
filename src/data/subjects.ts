import type { SubjectId } from "../types";

export const SUBJECT_LABEL: Record<SubjectId, string> = {
  math: "Mathematics",
  science: "Science",
  history: "History",
  language: "Language Arts",
  economics: "Economics",
  computing: "Computing",
  art: "Art",
  heart: "Heart",
};

export const SUBJECT_COLOR: Record<SubjectId, string> = {
  math: "#8eb7ff",
  science: "#7dcea0",
  history: "#e4c078",
  language: "#f0a0c4",
  economics: "#f2d56a",
  computing: "#8fd4d4",
  art: "#d7a0ff",
  heart: "#f0a0a8",
};

export const TREE_LABEL: Record<SubjectId, string> = {
  math: "Tree of Numbers",
  science: "Tree of Elements",
  history: "Tree of Ages",
  language: "Tree of Tongues",
  economics: "Tree of Coin",
  computing: "Tree of Code",
  art: "Tree of Hues",
  heart: "Tree of Hearts",
};
