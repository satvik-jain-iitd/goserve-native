export * from "./tokens";
export * from "./typography";
export * from "./ink";   // web's tokens, generated (docs/parity/scripts/gen_ink.py)
export * from "./inkFonts";   // web's fonts as files, generated (docs/parity/scripts/fonts.py)


// Web builds only: a tapped field shows it by its own border in the brand colour, never by the browser's blue ring
// (owner's design rule: no ring, the field keeps its size). One place for every field of every app. Phones have no such ring.
import { Palette as _Palette } from "./tokens";
if (typeof document !== "undefined" && !document.getElementById("gs-field-focus")) {
  const style = document.createElement("style");
  style.id = "gs-field-focus";
  style.textContent = `input:focus, textarea:focus { outline: none !important; border-color: ${_Palette.forestGreen} !important; }`;
  document.head.appendChild(style);
}
