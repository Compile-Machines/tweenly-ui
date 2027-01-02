import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { wakeQuietly } from "../lib/site";
import Landing from "./Landing";

wakeQuietly();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Landing />
  </StrictMode>,
);
