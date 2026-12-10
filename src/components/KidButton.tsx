import { type ButtonHTMLAttributes, type ReactNode } from "react";
import { buttonIcon } from "../game/icons";

function nodeText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (typeof node === "object" && "props" in node) {
    const props = (node as { props?: { children?: ReactNode } }).props;
    return nodeText(props?.children);
  }
  return "";
}

export function Btn({
  className = "",
  children,
  icon,
  tone = "btn",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: string; tone?: "btn" | "nav" }) {
  const label = nodeText(children);
  const face = icon ?? buttonIcon(label);
  const kind = tone === "nav" ? "nav-btn kid-btn" : "btn kid-btn";
  return (
    <button className={`${kind} ${className}`.trim()} {...rest}>
      <span className="btn-icon" aria-hidden="true">{face}</span>
      <span className="btn-label">{children}</span>
    </button>
  );
}
