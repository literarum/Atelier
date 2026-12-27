/** Связь с приложением-оболочкой для iPhone и iPad (папка ios): оно умеет то, чего браузер не даёт сайтам. */
const handler = () => globalThis.webkit?.messageHandlers?.atelier;

/** @returns {{lidar: boolean} | null} null — страница открыта в обычном браузере */
export const shellInfo = () => (handler() ? { lidar: globalThis.atelierShell?.lidar === true } : null);
export const startLidar = () => handler().postMessage({ action: "scan" });
/** @param onScan получает {json} — текст скана RoomPlan или {error} — причину отказа */
export const onLidar = (onScan) => globalThis.addEventListener("atelier:scan", ({ detail }) => onScan(detail ?? {}));
