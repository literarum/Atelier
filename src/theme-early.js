/** Обычный скрипт в <head>: тема применяется до первой отрисовки, иначе тёмный экран моргнул бы белым. */
try {
  const { theme } = JSON.parse(localStorage.getItem("atelier8_preferences_v1")) ?? {};
  if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme;
} catch {
  // Без доступа к хранилищу действует тема системы.
}
