/** Файлы пользователя: сохранение на устройство и чтение с него. */
const REVOKE_DELAY_MS = 1500;

export function downloadBlob(name, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Safari начинает загрузку асинхронно, поэтому адрес нельзя отзывать сразу.
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}
export const downloadText = (name, text, type) => downloadBlob(name, new Blob([text], { type }));
/** Читает файл и сообщает долю прочитанного. */
export const readText = (file, onProgress) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.addEventListener("progress", ({ loaded, total }) => onProgress?.(total ? loaded / total : 0));
  reader.addEventListener("load", () => resolve(reader.result));
  reader.addEventListener("error", () => reject(reader.error));
  reader.readAsText(file);
});
