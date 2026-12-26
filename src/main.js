import { $ } from "./core/utils.js";
import { InteriorApp } from "./pages/studio.js";

try{new InteriorApp()}catch(e){
 console.error("Fatal startup error:",e);
 $("engineStatus").textContent="Ошибка запуска";
 $("inspectBody").textContent="Не удалось инициализировать проект: "+(e.message||String(e));
}
