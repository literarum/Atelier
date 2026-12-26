/** Точка входа: запуск редактора и сообщение о сбое, если запуск не удался. */
import { Studio } from "./pages/studio.js";

function start() {
  try {
    return new Studio();
  } catch (error) {
    console.error("Не удалось запустить редактор:", error);
    const message = document.getElementById("startupError");
    message.hidden = false;
    message.querySelector("code").textContent = error.message;
    return null;
  }
}

/** Экспорт нужен автотестам; на странице глобальных переменных нет. */
export const studio = start();
