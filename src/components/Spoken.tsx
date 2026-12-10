import { useSyncExternalStore, type JSX } from "react";
import { getSpeechStatus, subscribeSpeech, wordsOf } from "../speech";

function samePassage(shown: string, spoken: string) {
  return shown.trim().replace(/\s+/g, " ") === spoken.trim().replace(/\s+/g, " ");
}

/** Renders text with only the word currently being spoken in bold. */
export function Spoken({ text, as: Tag = "span" }: { text: string; as?: keyof JSX.IntrinsicElements }) {
  const status = useSyncExternalStore(subscribeSpeech, getSpeechStatus, getSpeechStatus);
  const words = wordsOf(text);
  const active = status.cursor && samePassage(text, status.cursor.text) ? status.cursor.index : -1;
  return (
    <Tag>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className={index === active ? "spoken-word on" : "spoken-word"} data-spoken={index === active ? "active" : "idle"}>
          {word}{index < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
