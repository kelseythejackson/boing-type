const el = document.getElementById("word");
el.parentNode.style.setProperty("--fit", Boing.width("HOSTING"));
const word = new Boing(el, "HOSTING");
word.idle = true;

const motion = document.getElementById("motion");
const chooseMotion = watchMotion(on => {
  motion.setAttribute("aria-checked", on);
  document.documentElement.classList.toggle("still", !on);
  word.still = !on;
});
motion.onclick = () => chooseMotion(word.still);

// Without this script every host's instructions stay visible
const host = document.getElementById("host");
const show = () => document.querySelectorAll("[data-host]").forEach(d => d.hidden = d.dataset.host !== host.value);
host.onchange = show;
show();

document.querySelectorAll("[data-snippet]").forEach(code => {
  const button = document.createElement("button");
  const name = code.closest("figure").querySelector("figcaption").textContent;
  button.className = "copy";
  button.innerHTML = withIcon("copy", "Copy");
  button.setAttribute("aria-label", `Copy: ${name}`);
  let back;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.innerHTML = withIcon("done", "Copied");
      document.getElementById("status").textContent = `Copied: ${name}`;
    } catch {
      getSelection().selectAllChildren(code);   // no clipboard access: select it for a manual copy
      button.innerHTML = withIcon("copy", "Selected");
    }
    clearTimeout(back); back = setTimeout(() => button.innerHTML = withIcon("copy", "Copy"), 1600);
  };
  code.closest("figure").append(button);
});

// Long code scrolls sideways, so the keyboard can reach it too
document.querySelectorAll("figure pre").forEach(pre => { if (pre.scrollWidth > pre.clientWidth) pre.tabIndex = 0; });
