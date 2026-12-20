// A small stage for tests of sheets and buttons in a static render. react-native-web draws a Modal in a portal, which a
// static render cannot see: here a Modal shows its children in place and keeps its props. Every Pressable with a testID
// keeps its props too, so a test can press it, or read whether it is off.
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const RN = require("react-native-web");
const RealPressable = RN.Pressable;
const RealModal = RN.Modal;
const RealTextInput = RN.TextInput;

export function stage(element: React.ReactElement) {
  const pressables = new Map<string, any>();
  const inputs = new Map<string, any>();
  let modal: any = null;
  RN.Modal = (p: any) => { modal = p; return React.createElement(React.Fragment, null, p.children); };
  RN.Pressable = (p: any) => { if (p.testID) pressables.set(p.testID, p); return React.createElement(RealPressable, p); };
  RN.TextInput = React.forwardRef((p: any, ref) => { if (p.testID) inputs.set(p.testID, p); return React.createElement(RealTextInput, { ...p, ref }); });
  try {
    const html = renderToStaticMarkup(element);
    return {
      html,
      modal: () => modal,
      press: (id: string) => { const p = pressables.get(id); if (!p) throw new Error(`no button ${id}`); p.onPress?.(); },
      off: (id: string) => Boolean(pressables.get(id)?.disabled),
      props: (id: string) => pressables.get(id),
      input: (id: string) => inputs.get(id),
      order: () => [...pressables.keys()],
    };
  } finally {
    RN.Modal = RealModal;
    RN.Pressable = RealPressable;
    RN.TextInput = RealTextInput;
  }
}
