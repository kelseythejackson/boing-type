/* Night mode for the landing page and the guide. Loaded in <head>, so the class is set before the first paint. */
(() => {
  const root = document.documentElement;
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const saved = () => { try { return localStorage.getItem("boing-night"); } catch { return null; } };
  let control = null;      // a checkbox, or a button with role="switch"

  function set(on) {
    root.classList.toggle("night", on);
    if (control?.type === "checkbox") control.checked = on;
    else control?.setAttribute("aria-checked", on);
  }
  // Follow the device until the visitor picks something else
  const follow = () => set(saved() ? saved() === "on" : dark.matches);
  follow();
  dark.addEventListener("change", follow);
  addEventListener("pageshow", follow);      // the back button can restore a page from before the choice changed

  addEventListener("DOMContentLoaded", () => {
    control = document.getElementById("night");
    follow();
    control.addEventListener("click", () => {
      const on = !root.classList.contains("night");
      set(on);
      try {      // choosing what the device already uses goes back to following it
        on === dark.matches ? localStorage.removeItem("boing-night") : localStorage.setItem("boing-night", on ? "on" : "off");
      } catch {}
    });
  });
})();
