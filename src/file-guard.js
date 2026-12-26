/**
 * Обычный (не модульный) скрипт: браузеры блокируют ES-модули на страницах file://,
 * и без него открытие index.html двойным щелчком показало бы пустой интерфейс без объяснений.
 */
if (location.protocol === "file:") {
  const message = document.getElementById("startupError");
  message.hidden = false;
  document.querySelector(".app").hidden = true;
  message.querySelector("p").textContent =
    "Страница открыта как файл, а браузер разрешает модули только по http(s). Запустите «npm start» или откройте автономную версию atelier8-standalone.html (npm run build).";
}
