/** AR и обмер телефоном: модель в комнате, скан лидаром, обмер камерой. */
import { html, icon } from "../../core/html.js";
import { fmt } from "../../core/utils.js";
import { act, select } from "./form-parts.js";

const AR_SCALES = Object.freeze([["0.02", "Макет на столе, 1 : 50"], ["0.04", "Большой макет, 1 : 25"], ["1", "В натуральную величину"]]);

/**
 * @param o {{item: string | null, support: {quickLook, webxr, shell: {lidar} | null}, state(): {what, scale, busy, ready, error}, set(patch), prepare(), save(), place(), measure(), lidar(), pick()}}
 * what — "item" или "flat"; ready — {href, size, triangles, bytes} подготовленной модели
 */
export function arDialog(o) {
  const body = () => {
    const { what, scale, busy, ready, error } = o.state();
    const { quickLook, webxr, shell } = o.support;
    return html`<section><h3 class="label">Посмотреть в своей комнате</h3>
        <div class="field-pair">${select("arWhat", "Что показать", [...(o.item ? [["item", o.item]] : []), ["flat", "Вся квартира"]], what)}
          ${what === "flat" ? select("arScale", "Размер", AR_SCALES, scale) : html`<p class="hint">Предмет встанет в настоящем размере.</p>`}</div>
        ${!o.item && html`<p class="hint">Чтобы примерить один предмет, выберите его на плане и откройте это окно снова.</p>`}
        ${ready
          ? html`<div class="ar-ready"><p>${icon("check")}<span>Модель готова: ${ready.size.map((v) => fmt(v)).join(" × ")} м, ${fmt(ready.bytes / 1e6, 1)} МБ</span></p>
            ${quickLook && html`<a class="btn btn--primary" rel="ar" href="${ready.href}"><img src="assets/images/icon-192.png" alt="" width="20" height="20"><span>Открыть в AR</span></a>`}
            ${webxr && act("place", "camera", "Поставить через камеру", { modifier: "btn--primary" })}
            ${shell ? act("save", "camera", "Открыть в AR", { modifier: "btn--primary" }) : act("save", "download", "Сохранить файл USDZ")}</div>
            ${quickLook && html`<p class="hint">Если просмотр не открылся, сохраните файл и нажмите на него в приложении «Файлы»: откроется тот же просмотр в AR.</p>`}`
          : html`<div class="stack">${act("prepare", "box", busy ? "Готовлю модель…" : "Подготовить модель", { disabled: busy })}</div>`}
        ${error && html`<p class="notice notice--warning" role="alert">${icon("warning")}<span>${error}</span></p>`}
        ${!quickLook && !webxr && !shell && html`<p class="hint">Этот браузер не умеет показывать AR. Откройте проект на iPhone или iPad в Safari либо на Android в Chrome — или перенесите туда файл USDZ.</p>`}</section>
      <section><h3 class="label">Обмерить лидаром</h3>
        ${shell?.lidar
          ? html`<p>Обойдите квартиру комната за комнатой, не закрывая сканер. План появится здесь сам: помещения, двери, окна и крупная мебель.</p>
            <div class="stack">${act("lidar", "camera", "Сканировать лидаром", { modifier: "btn--primary" })}${act("pick", "upload", "Выбрать готовый файл скана")}</div>`
          : html`<p>Лидар есть в iPhone Pro, начиная с 12-й серии, и в iPad Pro с 2020 года.
              ${shell ? "На этом устройстве его нет, но можно открыть готовый скан." : "Safari не даёт сайтам доступ к нему, поэтому комнату снимает приложение, а план строится здесь."}</p>
            <ol class="steps"><li>Поставьте оболочку ATELIER 8 для iPhone и iPad из <a href="https://github.com/literarum/Atelier/tree/main/ios/Atelier8.swiftpm" target="_blank" rel="noopener">папки ios</a>:
                она сканирует и сразу открывает план. Подойдёт и любое приложение со сканером RoomPlan, которое сохраняет JSON или DXF.</li>
              <li>Обойдите квартиру. Файл из стороннего приложения передайте на это устройство.</li><li>Выберите его здесь: появятся помещения, двери, окна и крупная мебель.</li></ol>
            <div class="stack">${act("pick", "upload", "Выбрать файл скана")}</div>`}
        <p class="hint">JSON точнее: в нём есть высота, проёмы и мебель. Из DXF берутся только стены и разрывы под двери.<br>
          Лидар ошибается на 1–5 см на стену. Самую длинную стену измерьте дальномером и впишите в «Масштаб», размеры под встроенную мебель снимите отдельно.</p></section>
      <section><h3 class="label">Обмерить камерой</h3>
        ${webxr
          ? html`<p>Наведите камеру на пол и касайтесь экрана в каждом углу комнаты по порядку. Нажмите рядом с первой точкой, чтобы замкнуть контур.</p>
            <p class="hint">Камера без лидара ошибается на 5–10 см: для прикидки хватит, для заказа мебели — нет.</p>
            <div class="stack">${act("measure", "ruler", "Начать обмер")}</div>`
          : html`<p class="hint">Работает в Chrome на Android с поддержкой ARCore. На этом устройстве недоступно.</p>`}</section>`;
  };
  return {
    title: "AR и обмер телефоном",
    wide: true,
    body: body(),
    refresh: body,
    onAct: ({ act: name }) => o[name](),
    onChange: ({ id, value }) => o.set(id === "arWhat" ? { what: value } : { scale: value }),
  };
}

/** Кнопки поверх камеры. */
export const arHud = ({ measuring, placed, points, length }) => {
  const step = points === 0 ? "Коснитесь экрана в первом углу" : points < 3 ? "Идите по углам по порядку" : "Вернитесь к первой точке или нажмите «Готово»";
  const text = measuring ? step : placed ? "Коснитесь пола, чтобы переставить" : "Наведите на пол и коснитесь экрана";
  return html`<p class="ar-hud__text" role="status">${text}${measuring && length > 0 && html`<strong>${fmt(length)} м</strong>`}</p>
    <div class="ar-hud__bar">${measuring
      ? html`${act("undo", "undo", "Точку назад", { disabled: !points })}${act("close", "check", "Готово", { modifier: "btn--primary", disabled: points < 3 })}`
      : placed && html`${act("left", "undo", "Повернуть влево")}${act("right", "redo", "Вправо")}`}
      ${act("stop", "close", "Выйти")}</div>`;
};
