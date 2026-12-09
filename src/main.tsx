import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/600.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/literata/400.css";
import "@fontsource/literata/700.css";
import { App } from "./App";
import { GAME_NAME } from "./brand";
import "./styles.css";

document.title = GAME_NAME;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
