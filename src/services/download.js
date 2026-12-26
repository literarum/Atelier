/** Сохранение файла на устройство пользователя. */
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
