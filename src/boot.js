/** Обычный скрипт в начале страницы: экран загрузки считает полученные файлы, пока модули ещё не запустились. */
{
  const screen = document.getElementById("boot");
  const bar = document.getElementById("bootBar");
  const percent = document.getElementById("bootPercent");
  const SHARE = 0.4;
  if (location.protocol === "file:" && !document.documentElement.hasAttribute("data-sprite")) screen.hidden = true;
  const links = [...document.querySelectorAll('link[rel="modulepreload"]')].filter((l) => !l.media || matchMedia(l.media).matches).length || 1;
  const show = () => {
    // Дальше ход загрузки ведёт само приложение.
    if (screen.dataset.owner) return watcher.disconnect();
    const got = performance.getEntriesByType("resource").filter((r) => r.name.endsWith(".js")).length;
    const value = Math.min(1, got / links) * SHARE;
    bar.value = value;
    percent.textContent = `${Math.round(value * 100)} %`;
    screen.style.setProperty("--done", String(value));
  };
  const watcher = new PerformanceObserver(show);
  watcher.observe({ type: "resource", buffered: true });
}
