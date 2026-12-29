// A small React page for react.spec.mjs. The tests change it through window.set.
import { StrictMode, useRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { Boing } from "boing-type";
import { BoingText } from "boing-type/react";

function App() {
  const [{ show = true, text = "Hello", ...props }, set] = useState({ start: "open" });
  const ref = useRef(null);
  window.set = next => set(old => ({ ...old, ...next }));
  window.word = ref;
  return <h1>{show && <BoingText ref={ref} {...props}>{text}</BoingText>}</h1>;
}
window.Boing = Boing;
const root = document.getElementById("root"), app = <StrictMode><App /></StrictMode>;
const onRecoverableError = e => { throw e; };      // a server and browser mismatch
root.hasChildNodes() ? hydrateRoot(root, app, { onRecoverableError }) : createRoot(root).render(app);
