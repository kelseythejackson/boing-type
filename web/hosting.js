const el = document.getElementById("word");
el.parentNode.style.setProperty("--fit", Boing.width("HOSTING"));
const word = new Boing(el, "HOSTING");
word.idle = true;

const motion = document.getElementById("motion");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const setMotion = on => { motion.checked = on; word.still = !on; };
setMotion(!reduce.matches);
reduce.onchange = () => setMotion(!reduce.matches);
motion.onchange = () => setMotion(motion.checked);

// Without this script every host's instructions stay visible
const host = document.getElementById("host");
const show = () => document.querySelectorAll("[data-host]").forEach(d => d.hidden = d.dataset.host !== host.value);
host.onchange = show;
show();

document.querySelectorAll("[data-snippet]").forEach(code => {
  const button = document.createElement("button");
  const name = code.closest("figure").querySelector("figcaption").textContent;
  button.className = "copy";
  button.textContent = "Copy";
  button.setAttribute("aria-label", `Copy: ${name}`);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren(code);   // no clipboard access: select it for a manual copy
      button.textContent = "Selected";
    }
    setTimeout(() => button.textContent = "Copy", 1600);
  };
  code.closest("figure").append(button);
});
