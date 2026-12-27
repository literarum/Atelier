/** Положение солнца по широте, месяцу и истинному солнечному времени (в полдень солнце точно на юге). */
const DEGREE = Math.PI / 180;

/**
 * @param north угол направления на север на плане, градусы по часовой стрелке от «вверх»
 * @returns {{direction: [x, y, z], altitude, azimuth}} единичный вектор на солнце; y — вверх, z — вниз по плану
 */
export function sunPosition({ latitude = 54, month = 6, hour = 12, north = 0 }) {
  const day = 30.4 * (month - 1) + 21;
  const declination = 23.44 * DEGREE * Math.sin((2 * Math.PI * (284 + day)) / 365);
  const phi = latitude * DEGREE;
  const h = (hour - 12) * 15 * DEGREE;
  const sinAltitude = Math.sin(phi) * Math.sin(declination) + Math.cos(phi) * Math.cos(declination) * Math.cos(h);
  const altitude = Math.asin(sinAltitude);
  // Азимут от севера по часовой стрелке.
  const azimuth = Math.atan2(-Math.cos(declination) * Math.sin(h), Math.cos(phi) * Math.sin(declination) - Math.sin(phi) * Math.cos(declination) * Math.cos(h));
  const onPlan = azimuth + north * DEGREE;
  const flat = Math.cos(altitude);
  return { direction: [flat * Math.sin(onPlan), sinAltitude, -flat * Math.cos(onPlan)], altitude: altitude / DEGREE, azimuth: ((azimuth / DEGREE) + 360) % 360 };
}

/** Погода и время суток за окном: ровный свет без теней, ясно, пасмурно, ночь. */
export const SKIES = Object.freeze([["even", "Ровно"], ["clear", "Ясно"], ["cloudy", "Пасмурно"], ["night", "Ночь"]]);
/** Проекты прежних версий знали только «солнце включено». */
export const skyOf = ({ sky, sun }) => sky ?? (sun ? "clear" : "even");
/**
 * Что за окном на самом деле.
 * @param real прогулка или включённый свет: ровного света фотостудии внутри квартиры не бывает
 */
export function weatherOf({ sky, sun, lamps }, { real = true } = {}) {
  const chosen = skyOf({ sky, sun });
  if (chosen !== "even" || !real) return chosen;
  return lamps ? "night" : "cloudy";
}
