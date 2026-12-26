/** Плавный переезд отметки: подложка переключателя и черта вкладки едут к новой кнопке, а не вспыхивают на ней. */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const GROUPS = [[".segment", "aria-pressed", "::before"], [".tabs, .pill-tabs", "aria-selected", "::after"]];
const TIME = { duration: 320, easing: "cubic-bezier(0.3, 1.25, 0.4, 1)" };

function slide(from, to, pseudoElement) {
  const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
  if (!a.width || !b.width || Math.abs(a.top - b.top) > 2) return;
  // Начало координат отметки — её середина, поэтому сдвиг считается между серединами кнопок.
  const shift = a.left + a.width / 2 - b.left - b.width / 2;
  to.animate([{ transform: `translateX(${shift}px) scaleX(${a.width / b.width})`, opacity: 1 }, { transform: "none", opacity: 1 }], { ...TIME, pseudoElement });
}

export function watchMotion(root = document.body) {
  new MutationObserver((records) => {
    if (calm.matches) return;
    for (const [group, name, pseudoElement] of GROUPS) {
      const changed = records.filter((r) => r.attributeName === name && r.oldValue !== r.target.getAttribute(name));
      for (const { target } of changed.filter((r) => r.target.getAttribute(name) === "true")) {
        const box = target.closest(group);
        const from = box && changed.find((r) => r.oldValue === "true" && r.target !== target && box.contains(r.target))?.target;
        if (from) slide(from, target, pseudoElement);
      }
    }
  }).observe(root, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: GROUPS.map(([, name]) => name) });
}
