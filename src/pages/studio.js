import { $, round, clamp, deep, uid, fmt, esc, finite } from "../core/utils.js";
import { CATALOG, CATALOG_MAP, DOOR_PRESETS } from "../core/constants.js";
import { REFERENCE_IMAGE } from "../data/reference-image.js";
import { INITIAL } from "../data/initial-project.js";
import { bounds, insideUnion, obbOverlap } from "../services/geometry.js";
import { zoneKey, indoorArea, uniqueZones, zoneRows } from "../services/zones.js";
import { generateWalls, wallAtPoint, wallCollision, clearFloor } from "../services/walls.js";
import { doorPreset, doorLeaf, checkOpening, conflictsDoor } from "../services/openings.js";
import { projectValid, normalizeProject } from "../services/validation.js";
import { findPlacement } from "../services/placement.js";
import { calibratedData, shiftBoundary } from "../services/calibration.js";
import { ProjectStore } from "../services/storage.js";
import { History } from "../state/history.js";
import { PlanRenderer } from "../components/plan/plan-renderer.js";
import { SceneRenderer } from "../components/scene/scene-renderer.js";

export class InteriorApp{
 constructor(){
  this.data=normalizeProject(ProjectStore.load());if(ProjectStore.invalidRaw)$("saveStatus").textContent="Сохранение повреждено — открыт исходный план";try{void localStorage.length}catch(e){$("saveStatus").textContent="Автосохранение недоступно — экспортируйте JSON"}this.history=new History();this.selection=null;this.tool="select";this.view="split";this.toastTimer=0;this.saveTimer=0;
  this.plan=new PlanRenderer(this,$("planCanvas"));
  this.scene=new SceneRenderer(this,$("sceneCanvas"));
  this.connect();this.renderCatalog();this.renderLayers();this.refresh({persist:false});this.configureView(matchMedia("(max-width:950px) and (max-height:650px), (max-width:650px)").matches?"plan":"split");this.plan.fit();this.scene.fit();
  $("restoreLegacyBtn").hidden=!ProjectStore.hasLegacy();
  window.__atelierApp=this; // Exposes controlled local test hook; no remote actions.
 }
 notify(message){const t=$("toast");t.textContent=message;t.classList.add("show");clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>t.classList.remove("show"),3100)}
 confirm(title,html,onConfirm,{danger=false,action="Продолжить"}={}){
  if($("modal").hidden)this.focusBeforeModal=document.activeElement;$("modalTitle").textContent=title;$("modalContent").innerHTML=html;$("modalConfirm").textContent=action;
  $("modalConfirm").classList.toggle("danger",danger);$("modal").hidden=false;
  $("modalConfirm").onclick=()=>{const result=onConfirm();if(result!==false)this.closeModal()};
  $("modalCancel").onclick=()=>this.closeModal();$("modalCancel").focus();
 }
 closeModal(){$("modal").hidden=true;$("modalConfirm").onclick=null;if(this.focusBeforeModal?.isConnected)this.focusBeforeModal.focus()}
 saveSoon(){
  $("saveStatus").textContent="Сохранение…";clearTimeout(this.saveTimer);
  this.saveTimer=setTimeout(()=>{this.saveTimer=0;$("saveStatus").textContent=ProjectStore.save(this.plan.drag?.before||this.data)?"Сохранено в браузере":"Автосохранение недоступно — экспортируйте JSON"},220);
 }
 refresh({inspector=true,persist=true}={}){
  const area=indoorArea(this.data.rooms);
  $("quickReference").classList.toggle("active",!!this.data.settings.reference);$("quickReference").setAttribute("aria-pressed",!!this.data.settings.reference);$("quickCutaway").classList.toggle("active",this.data.settings.cutaway!==false);$("quickCutaway").setAttribute("aria-pressed",this.data.settings.cutaway!==false);
  $("areaNum").textContent=fmt(area,1);$("roomNum").textContent=uniqueZones(this.data.rooms);$("itemNum").textContent=this.data.objects.length;
  this.plan.draw();if(inspector){if(this.sceneFrame)cancelAnimationFrame(this.sceneFrame);this.sceneFrame=0;this.scene.rebuild()}else if(!this.sceneFrame)this.sceneFrame=requestAnimationFrame(()=>{this.sceneFrame=0;this.scene.rebuild()});
  if(inspector){this.renderInspector();this.renderLayers()}
  $("undoBtn").disabled=this.history.undoStack.length===0;$("redoBtn").disabled=this.history.redoStack.length===0;$("sideUndo").disabled=$("undoBtn").disabled;$("sideRedo").disabled=$("redoBtn").disabled;
  if(persist)this.saveSoon();
 }
 mutate(fn,{silent=false}={}){
  if(this.plan.drag)this.plan.cancel();const before=deep(this.data);
  try{
   fn();
   projectValid(this.data);
   if(JSON.stringify(this.data)===JSON.stringify(before))return false;
   this.history.record(before);this.refresh();return true;
  }catch(e){this.data=before;this.refresh();if(!silent)this.notify(e.message||"Изменение отклонено");return false}
 }
 select(sel){
  if(sel?.kind==="room"){
   const hit=this.data.rooms.find(r=>r.id===sel.id);
   if(hit?.label===false){const main=this.data.rooms.find(r=>zoneKey(r)===zoneKey(hit)&&r.label!==false);if(main)sel={kind:"room",id:main.id}}
  }
  this.selection=sel;this.refreshSelection();
  if(matchMedia("(max-width:1300px)").matches&&sel){$("library").classList.remove("open");$("inspector").classList.add("open")}
 }
 refreshSelection(){this.plan.draw();this.scene.rebuild();this.renderInspector()}
 setTool(tool){
  if(this.plan.drag)this.plan.cancel();this.tool=tool;this.plan.draft=null;this.plan.hover=null;this.plan.drag=null;
  document.querySelectorAll("[data-tool]").forEach(b=>{b.classList.toggle("active",b.dataset.tool===tool);b.setAttribute("aria-pressed",b.dataset.tool===tool)});
  const map={select:"Выбор объектов",room:"Нарисуйте прямоугольник",door:"Нажмите на стену",window:"Нажмите на стену",measure:"Две точки измерения",pan:"Перетаскивайте план"};
  $("toolStatus").textContent="Инструмент: "+map[tool];this.plan.draw();
  if(tool==="door"||tool==="window")this.notify("Наведите курсор на стену и нажмите для установки "+(tool==="door"?"двери":"окна"));
 }
 configureView(mode){
  this.view=mode;const stage=$("stage"),p=$("vp2d"),s=$("vp3d");stage.style.flexDirection=mode==="split"?(matchMedia("(max-width:940px) and (min-height:651px)").matches?"column":"row"):"row";
  p.classList.toggle("hidden",mode==="three");s.classList.toggle("hidden",mode==="plan");
  document.querySelectorAll("[data-view]").forEach(b=>{b.classList.toggle("active",b.dataset.view===mode);b.setAttribute("aria-pressed",b.dataset.view===mode)});
  requestAnimationFrame(()=>{
   this.plan.resize();this.scene.resize();
   // Split/fullscreen changes canvas width substantially: keep the entire plan in view.
   if(mode!=="three")this.plan.fit();if(mode!=="plan")this.scene.fit();
  });
 }
 addObject(type){
  const preset=CATALOG_MAP.get(type);if(!preset)return;
  const selected=this.selection?.kind==="room"?this.data.rooms.find(r=>r.id===this.selection.id):null;
  const target=selected??this.data.rooms.find(r=>r.name===({sofa:"Гостиная",bed:"Спальня",kitchen:"Кухня",bathtub:"С/У",sink:"С/У",toilet:"С/У",fridge:"Кухня",stove:"Кухня",wardrobe:"Спальня",table:"Гостиная",desk:"Спальня"}[type]))??this.data.rooms[0];
  if(!target){this.notify("Сначала создайте помещение");return}
  const offset=0;
  const o={id:uid(),type,x:round(target.x+target.w/2+offset),y:round(target.y+target.d/2+offset),w:preset.w,d:preset.d,h:preset.h,rotation:0,color:preset.color,locked:false};
  if(!findPlacement(o,target,this.data)){this.notify("Нет свободной позиции подходящего размера; предмет не добавлен");return}
  if(this.mutate(()=>this.data.objects.push(o))){this.select({kind:"object",id:o.id});this.notify(`${preset.name} добавлен. Перетащите его на плане или задайте координаты справа.`)}
 }
 createRoom(rect){
  const r={id:uid(),name:"Новое помещение",x:round(rect.x,6),y:round(rect.y,6),w:round(rect.w,6),d:round(rect.d,6),color:"#e7eee7"};
  if(this.mutate(()=>this.data.rooms.push(r))){this.select({kind:"room",id:r.id});this.setTool("select")}
 }
 openingCandidate(kind,x,y){
  const walls=generateWalls(this.data.rooms),wall=wallAtPoint(x,y,walls.filter(w=>!w.balconyExterior));
  if(!wall||wall.dist>.30)return{opening:null,error:"Нажмите ближе к стене (не к ограждению)"};
  const width=kind==="door"?.81:1.2,min=wall.start+width/2+.08,max=wall.end-width/2-.08;
  if(min>max)return{opening:null,error:"Этот участок стены слишком короткий"};
  const o={id:null,kind,axis:wall.axis,coord:wall.coord,at:clamp(this.plan.snap(wall.at),min,max),width,height:kind==="door"?2.07:1.25,sill:kind==="door"?0:.9,flip:false,confidence:"estimated"};
  if(kind==="door"){o.hinge="start";o.leafWidth=.70}
  const error=checkOpening(o,walls,this.data.openings)|| (o.sill+o.height>this.data.settings.wallHeight?"Проём выше стены":"");return{opening:error?null:o,error};
 }
 placeOpening(kind,x,y){const {opening,error}=this.openingCandidate(kind,x,y);if(!opening){this.notify(error);return}opening.id=uid();if(this.mutate(()=>this.data.openings.push(opening))){this.select({kind:"opening",id:opening.id});this.notify("Проём установлен")}}
 addMeasurement(a){
  if(Math.hypot(a.x2-a.x1,a.y2-a.y1)<.01){this.notify("Нужно выбрать две разные точки");return}
  const id=uid();if(this.mutate(()=>this.data.annotations.push({id,x1:a.x1,y1:a.y1,x2:a.x2,y2:a.y2}))){this.setTool("select");this.select({kind:"annotation",id})}
 }
 finalizeDrag(before){
  if(JSON.stringify(before)===JSON.stringify(this.data)){this.renderInspector();return}
  try{projectValid(this.data);this.history.record(before);this.refresh()}
  catch(e){this.data=before;this.refresh();this.notify(e.message)}
 }
 selectionStillExists(){
  if(!this.selection)return false;
  const a=this.selection.kind==="room"?this.data.rooms:this.selection.kind==="object"?this.data.objects:this.selection.kind==="opening"?this.data.openings:this.data.annotations;
  return a.some(o=>o.id===this.selection.id);
 }
 doUndo(){if(this.plan.drag)this.plan.cancel();const prev=this.history.undo(this.data);if(prev){this.data=prev;if(!this.selectionStillExists())this.selection=null;this.refresh();this.notify("Действие отменено")}}
 doRedo(){if(this.plan.drag)this.plan.cancel();const next=this.history.redo(this.data);if(next){this.data=next;if(!this.selectionStillExists())this.selection=null;this.refresh();this.notify("Действие повторено")}}
 removeSelection(){
  const sel=this.selection;if(!sel){this.notify("Нечего удалять");return}
  let name="",message="";
  if(sel.kind==="room"){const r=this.data.rooms.find(x=>x.id===sel.id);if(!r)return;name=r.name;message="<p>Все участки помещения, мебель внутри них и проёмы, потерявшие стену, будут удалены. Действие можно отменить.</p>"}
  else if(sel.kind==="object")name=CATALOG_MAP.get(this.data.objects.find(x=>x.id===sel.id)?.type)?.name||"Мебель";
  else name=sel.kind==="annotation"?"Размерная линия":"Проём";
  this.confirm(`Удалить: ${name}?`,message||"<p>Элемент будет удалён из проекта. Действие можно отменить.</p>",()=>{
   this.mutate(()=>{
    if(sel.kind==="room"){
     const room=this.data.rooms.find(x=>x.id===sel.id);
     const parts=this.data.rooms.filter(x=>zoneKey(x)===zoneKey(room));
     this.data.rooms=this.data.rooms.filter(x=>zoneKey(x)!==zoneKey(room));
     this.data.objects=this.data.objects.filter(o=>!parts.some(part=>o.x>=part.x&&o.x<=part.x+part.w&&o.y>=part.y&&o.y<=part.y+part.d));
     const walls=generateWalls(this.data.rooms);
     this.data.openings=this.data.openings.filter(p=>!checkOpening(p,walls,this.data.openings.filter(x=>x.id!==p.id)));
    }else if(sel.kind==="object")this.data.objects=this.data.objects.filter(x=>x.id!==sel.id);
    else if(sel.kind==="annotation")this.data.annotations=this.data.annotations.filter(x=>x.id!==sel.id);else this.data.openings=this.data.openings.filter(x=>x.id!==sel.id);
   });
   this.select(null);
  },{danger:true,action:"Удалить"});
 }
 duplicate(){
  const sel=this.selection;if(!sel||sel.kind!=="object")return;
  const o=this.data.objects.find(x=>x.id===sel.id);if(!o)return;
  const copy={...deep(o),id:uid(),x:round(o.x+.35),y:round(o.y+.35),locked:false};
  const target=this.data.rooms.find(r=>o.x>=r.x&&o.x<=r.x+r.w&&o.y>=r.y&&o.y<=r.y+r.d);if(!target||!findPlacement(copy,target,this.data)){this.notify("Нет свободной позиции для копии");return}
  if(this.mutate(()=>this.data.objects.push(copy)))this.select({kind:"object",id:copy.id});
 }
 exportJSON(){ProjectStore.download("atelier8-project.json",JSON.stringify(this.plan.drag?.before||this.data,null,2),"application/json;charset=utf-8");this.notify("Проект сохранён в JSON")}
 exportPNG(which){
  const c=which==="3d"?(this.scene.softCanvas||$("sceneCanvas")):$("planCanvas");if(!c.clientWidth||!c.clientHeight){this.configureView(which==="3d"?"three":"plan");this.notify("Открыт нужный вид для экспорта");requestAnimationFrame(()=>requestAnimationFrame(()=>this.exportPNG(which)));return}
  if(which==="3d"&&!this.scene.ready){this.notify("3D‑изображение недоступно");return}
  try{c.toBlob(blob=>{if(!blob){this.notify("Не удалось создать снимок");return}const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`atelier8-${which}.png`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);this.notify("Изображение экспортировано")},"image/png")}
  catch(e){this.notify("Экспорт изображения не удался")}
 }
 async importJSON(file){
  if(!file)return;
  if(file.size>2*1024*1024){this.notify("JSON больше 2 МБ — импорт отклонён");return}
  try{
   const raw=JSON.parse(await file.text()),data=normalizeProject(projectValid(raw));
   this.confirm("Заменить текущий проект?","<p>Текущая версия хранится в истории текущей сессии, но импорт заменит её. Рекомендуем предварительно экспортировать JSON.</p>",()=>{
    const before=deep(this.data);this.data=deep(data);this.selection=null;this.history.record(before);this.refresh();this.plan.fit();this.scene.fit();this.notify("Проект импортирован");
   },{action:"Импортировать"});
  }catch(e){this.notify("Импорт отклонён: "+(e.message||"ошибка формата"))}
 }
 showOpeningSchedule(){
  const rows=this.data.openings.map((o,i)=>{
   const status=o.confidence==="measured"?"обмер":"эскиз";
   const span=o.axis==="h"?"X":"Y";
   const leaf=o.kind==="door"?`${Math.round(doorLeaf(o)*1000)} мм`:"—";
   const hinge=o.kind==="door"?(o.hinge==="end"?"в конце":"в начале"):"—";
   return `<tr><td>${i+1}</td><td>${o.kind==="door"?"Дверь":"Окно"}</td><td>${span} ${fmt(o.at)} м</td><td>${Math.round(o.width*1000)} мм</td><td>${leaf}</td><td>${hinge}</td><td>${status}</td></tr>`;
  }).join("");
  this.confirm("Ведомость дверей и окон",`<p>Рабочая ведомость по <strong>условной модели</strong>; ширина проёма отличается от ширины полотна. <strong>Статус «обмер» означает пользовательскую отметку в импортированном проекте, а не независимую проверку.</strong></p>
   <div style="overflow:auto;max-height:56vh"><table class="opening-schedule">
    <thead><tr><th>№</th><th>Тип</th><th>Центр</th><th>Проём</th><th>Полотно</th><th>Петли</th><th>Источник</th></tr></thead>
    <tbody>${rows}</tbody></table></div>
   <p class="muted" style="margin-top:12px">Ориентиры 710/810/910 мм: историческое приложение Б ГОСТ 475‑2016, заменённого ГОСТ 475‑2026 с 01.10.2026. Отдельные квартиры дома, упомянутые в досье, не устанавливают размеры квартиры № 8.</p>`,()=>{},{action:"Закрыть"});
 }
 showDossier(){
  this.confirm("Досье и границы достоверности",`<div style="max-height:55vh;overflow:auto">
   <p><strong>Объект:</strong> Ульяновск, квартира № 8. Информационный срез: 29 октября 2026 г.</p>
   <p><strong>По адресным источникам из предоставленного досье:</strong> 1967 год; пятиэтажный крупнопанельный дом; 4 подъезда, 80 квартир. Указывается семейство 1‑464, но точная модификация не установлена.</p>
   <p><strong>Условный вывод:</strong> при последовательной нумерации квартира № 8 находилась бы на втором этаже первого подъезда. Схема нумерации не подтверждена поэтажным планом.</p>
   <p><strong>Сведения о других квартирах:</strong> два объявления 2026 г. приводят 46,0 и 45,72 м², жилую площадь 31 м², кухни 6,5 и 6,4 м², высоту потолков около 2,5 м. Их номера не установлены; эти цифры нельзя присваивать квартире № 8.</p>
   <p><strong>Проектный аналог:</strong> в чертеже ряда секций 1‑464 встречаются комнаты 19,02 и 11,52 м² и кухни 5,6–5,8 м². Это не измерение рассматриваемой квартиры. Нынешняя схема построена по предоставленному вами изображению (спальня, кладовая, гостиная, кухня, санузел, прихожая, балкон). Геометрические размеры приближённые и не являются обмерами квартиры № 8.</p>
   <p><strong>Инженерные сети:</strong> по карточкам дома — централизованные отопление, вода и канализация. Данные о газоснабжении конфликтуют. Расположение стояков, несущих панелей, радиаторов, окон и электропроводки квартиры № 8 неизвестно.</p>
   <p><strong>Двери:</strong> исходное изображение позволяет приблизительно определить расположение и сторону открывания, но не ширину. В проекте применены условные полотна 600/700/800 мм и номинальные проёмы 710/810/910 мм из исторического приложения Б ГОСТ 475‑2016. С 01.10.2026 действует ГОСТ 475‑2026 (приказ Росстандарта № 472-ст от 13.05.2026); это не основание считать размеры существующих дверей измеренными. Указанные 80 см входной двери и 70–79 см межкомнатных относятся к другому адресу-квартире в объявлении, не к подтверждённому обмеру № 8. Петли/направление также требуют проверки на месте.</p>
    <p><strong>Чтобы заменить концепт фактической моделью:</strong> получите поэтажный план и экспликацию БТИ, технический план, данные о согласованных перепланировках и проведите обмер с проверкой инженерных сетей. При работах с конструкциями требуется профильное обследование.</p>
   <p><strong>Релевантные источники из досье:</strong> <a target="_blank" rel="noopener noreferrer" href="https://protect.gost.ru/gost/details/2bf7f4c0-72ba-4abf-a9c2-264c9d51ed16">Росстандарт: ГОСТ 475-2026</a>, <a target="_blank" rel="noopener noreferrer" href="https://gko73.ru/">БТИГКО</a>,
   <a target="_blank" rel="noopener noreferrer" href="https://dom.gosuslugi.ru/">ГИС ЖКХ</a>,
   <a target="_blank" rel="noopener noreferrer" href="https://meganorm.ru/Data2/1/4294816/4294816195.pdf">СП 35‑114‑2003</a>.</p>
   </div>`,()=>{},{action:"Закрыть"});
 }
 diagnose(){
  const d=this.data,findings=[];
  try{projectValid(d)}catch(e){findings.push({severity:"Ошибка модели",text:e.message})}
  for(const o of d.objects){
   if(o.type==="rug")continue;
   const contained=insideUnion(o,d.rooms);
   if(!contained)findings.push({severity:"Проверить",text:`${CATALOG_MAP.get(o.type).name}: габариты выходят за пределы комнаты`});
  }
  for(let i=0;i<d.objects.length;i++)for(let j=i+1;j<d.objects.length;j++){
   const a=d.objects[i],b=d.objects[j];
   if(a.type==="rug"||b.type==="rug")continue;
   if(obbOverlap(a,b,.015))findings.push({severity:"Проверить",text:`Возможное пересечение: ${CATALOG_MAP.get(a.type).name} и ${CATALOG_MAP.get(b.type).name}`});
  }
  const walls=generateWalls(d.rooms);for(const o of d.objects.filter(o=>o.type!=="rug")){if(walls.some(w=>!w.balconyExterior&&wallCollision(o,w,d)))findings.push({severity:"Проверить",text:`${CATALOG_MAP.get(o.type).name}: пересечение с условной толщиной стены`})}
  for(const o of d.objects.filter(o=>o.type!=="rug")){if(conflictsDoor(o,d).length)findings.push({severity:"Проверить",text:`${CATALOG_MAP.get(o.type).name}: пересечение с сектором открывания двери`})}
  for(const g of zoneRows(d).filter(g=>g.parts>1)){const parts=d.rooms.filter(r=>zoneKey(r)===g.key);if(parts.length>1){const seen=new Set([parts[0].id]);let changed=true;while(changed){changed=false;for(const a of parts.filter(r=>seen.has(r.id)))for(const b of parts.filter(r=>!seen.has(r.id))){const x=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),y=Math.min(a.y+a.d,b.y+b.d)-Math.max(a.y,b.y);if((Math.abs(x)<.001&&y>.001)||(Math.abs(y)<.001&&x>.001)){seen.add(b.id);changed=true}}}if(seen.size!==parts.length)findings.push({severity:"Проверить",text:`${g.name}: части зоны не соединены`})}}
  if(!d.rooms.length)findings.push({severity:"Внимание",text:"План пока не содержит помещений"});
  for(const r of d.rooms.filter(r=>r.label===false)){
   if(!d.rooms.some(a=>a.id!==r.id&&zoneKey(a)===zoneKey(r)&&a.label!==false))
    findings.push({severity:"Проверить",text:`Участок «${r.name}» потерял основную часть составного помещения`});
  }
  const report=findings.length?findings.map(f=>`<li><strong>${esc(f.severity)}:</strong> ${esc(f.text)}</li>`).join(""):"";
  this.confirm("Диагностика концепции",`<p><strong>${findings.length?"Найдено замечаний: "+findings.length:"Структурных ошибок и явных пересечений не обнаружено."}</strong></p>
  ${report?`<ul style="max-height:260px;overflow:auto;padding-left:18px">${report}</ul>`:""}
  <p>Проверка геометрии не подтверждает безопасность перепланировки, достаточность проходов, нагрузки, расположение сетей или соответствие фактической квартире.</p>`,()=>{},{action:"Закрыть"});
 }
 restoreReference(){
  this.confirm("Восстановить план с изображения?","<p>Текущая модель заменится исходной реконструкцией. Можно отменить действие в этой сессии; для долгосрочного хранения рекомендуем экспортировать JSON.</p>",()=>{
   this.mutate(()=>{this.data=deep(INITIAL)});this.select(null);this.plan.fit();this.scene.fit();this.notify("План с изображения восстановлен");
  },{action:"Восстановить"});
 }
 restoreLegacy(){
  let old;try{old=ProjectStore.loadLegacy()}catch(e){this.notify("Прежний проект недоступен или повреждён");return}
  this.confirm("Открыть прежний проект?","<p>Прежняя версия проекта будет загружена вместо текущей. Исходное локальное сохранение не удаляется. Рекомендуем экспортировать текущую работу.</p>",()=>{
   this.mutate(()=>{this.data=normalizeProject(deep(old))});this.select(null);this.plan.fit();this.scene.fit();this.notify("Прежний проект загружен");
  },{action:"Открыть"});
 }
 showReference(){
  this.confirm("Исходный чертёж",`<div style="max-height:67vh;overflow:auto">
  <p>Изображение предоставлено пользователем; размеры и масштаб на нём не подписаны.</p>
  <img src="${REFERENCE_IMAGE}" alt="Исходный план со спальней, кладовой, гостиной, кухней, санузлом, прихожей и балконом" style="display:block;width:100%;height:auto;border-radius:10px;border:1px solid #dbe2de">
  <p>Сравнивайте размещение помещений и проёмов; расстояния в редакторе остаются приблизительными.</p></div>`,()=>{},{action:"Закрыть"});
 }
 reset(){
  this.confirm("Создать пустую планировку?","<p>Комнаты, мебель, двери, окна и размерные линии будут очищены. История позволит отменить этот шаг до перезагрузки.</p>",()=>{
   this.mutate(()=>{this.data.rooms=[];this.data.objects=[];this.data.openings=[];this.data.annotations=[];delete this.data.meta?.calibration});this.select(null);this.plan.fit();this.scene.fit();
  },{danger:true,action:"Очистить"});
 }
 v4Overview(){const d=this.data,b=bounds(d.rooms),cal=d.meta?.calibration;return `<div class="hr"></div><div class="section-label">Точность и модель</div><div class="v4-notice">${cal?`Масштаб откалиброван пользователем · X ×${fmt(cal.factorX??cal.factor,4)} / Y ×${fmt(cal.factorY??cal.factor,4)}. Это не полный обмер.`:"Масштаб по изображению, не обмер."} ${d.rooms.length?`Габарит по осям ${fmt(b.w,3)} × ${fmt(b.d,3)} м (включая балкон).`:""}</div><div class="v4-actions"><button class="btn small" id="calibrateBtn">↔ Калибровать масштаб</button><button class="btn small" id="boundaryBtn">↔ Скорректировать общую границу</button><button class="btn small" id="referenceToggle">${d.settings.reference?"Скрыть":"Показать"} подложку</button><button class="btn small" id="cutawayToggle">${d.settings.cutaway===false?"Открыть разрез":"Показать все стены"}</button><button class="btn small" id="reportBtn">↓ Экспликация CSV</button></div><div class="section-label">Объекты и проёмы</div><div class="v4-list">${d.objects.map(o=>`<button class="catalog-item" data-select-object="${esc(o.id)}">${esc(CATALOG_MAP.get(o.type).name)} · ${fmt(o.w,3)} × ${fmt(o.d,3)} м</button>`).join("")}${d.openings.map((o,i)=>`<button class="catalog-item" data-select-opening="${esc(o.id)}">${o.kind==="door"?"Дверь":"Окно"} ${i+1} · ${Math.round(o.width*1000)} мм</button>`).join("")}${d.annotations.map((a,i)=>`<button class="catalog-item" data-select-annotation="${esc(a.id)}">Размер ${i+1} · ${fmt(Math.hypot(a.x2-a.x1,a.y2-a.y1),3)} м</button>`).join("")}</div>`}
 showCalibration(){if(!this.data.rooms.length){this.notify("Сначала создайте помещение");return}const b=bounds(this.data.rooms);this.confirm("Калибровка по известному расстоянию",`<p>Для равномерной калибровки укажите одинаковый отрезок в модели и фактическом обмере. Если известны два осевых размера, включите раздельную коррекцию X/Y. Изменяются горизонтальная геометрия комнат, координаты проёмов и измерений. Габариты мебели, высоты и толщина стен сохраняются. Ширины дверей могут стать нестандартными. Калибровка не заменяет обмер всей квартиры.</p><div class="fieldrow"><div class="field"><label for="calModel">Длина в модели, м</label><input id="calModel" type="number" min="0.01" step="0.001" value="${round(b.w)}"></div><div class="field"><label for="calActual">Та же длина по обмеру, м</label><input id="calActual" type="number" min="0.01" step="0.001" placeholder="Введите обмер"></div></div><label class="layer-row"><input id="calSeparate" type="checkbox"><span>Раздельная калибровка по X и Y (верхние поля относятся к X)</span></label><div class="fieldrow"><div class="field"><label for="calModelY">Y в модели, м</label><input id="calModelY" type="number" min="0.01" step="0.001" value="${round(b.d)}"></div><div class="field"><label for="calActualY">Y по обмеру, м</label><input id="calActualY" type="number" min="0.01" step="0.001" placeholder="Для раздельной калибровки"></div></div><div id="calError" class="warn" role="alert"></div>`,()=>{const m=Number($("calModel").value),a=Number($("calActual").value);try{if(m<=0||a<=0)throw Error("Нужны две положительные длины");const separate=$("calSeparate").checked,my=separate?Number($("calModelY").value):m,ay=separate?Number($("calActualY").value):a;if(my<=0||ay<=0)throw Error("Нужны положительные длины по Y");const next=calibratedData(this.data,a,m,ay,my);if(this.mutate(()=>{this.data=next})){this.select(null);this.plan.fit();this.scene.fit();this.notify("Масштаб откалиброван. Можно отменить.")}return true}catch(e){$("calError").textContent=e.message;return false}},{action:"Применить"})}
 showBoundary(){const data=this.data,axes={x:[...new Set(data.rooms.flatMap(r=>[round(r.x,6),round(r.x+r.w,6)]))].sort((a,b)=>a-b),y:[...new Set(data.rooms.flatMap(r=>[round(r.y,6),round(r.y+r.d,6)]))].sort((a,b)=>a-b)};if(!data.rooms.length){this.notify("Сначала создайте помещение");return}const options=a=>axes[a].map(x=>`<option value="${x}">${fmt(x,3)} м</option>`).join("");this.confirm("Сдвиг общей границы",`<p>Одновременно меняет все совпадающие края помещений на выбранной координате и переносит прикреплённые проёмы. Мебель остаётся на месте. Если возникнет пересечение или проём потеряет стену, операция будет отклонена. Подложка не деформируется локально.</p><div class="field"><label for="axisEdit">Ось</label><select id="axisEdit"><option value="x">X — вертикальная граница</option><option value="y">Y — горизонтальная граница</option></select></div><div class="fieldrow"><div class="field"><label for="fromEdit">Текущая координата</label><select id="fromEdit">${options('x')}</select></div><div class="field"><label for="toEdit">Новая координата, м</label><input id="toEdit" type="number" step="0.001" value="${axes.x[0]}"></div></div><div id="boundaryError" class="warn" role="alert"></div>`,()=>{try{if(!$("toEdit").value.trim())throw Error("Введите новую координату");const next=shiftBoundary(this.data,$("axisEdit").value,Number($("fromEdit").value),Number($("toEdit").value));this.mutate(()=>{this.data=next});this.select(null);this.plan.fit();this.scene.fit();return true}catch(e){$("boundaryError").textContent=e.message;return false}},{action:"Применить"});$("axisEdit").onchange=()=>{$("fromEdit").innerHTML=options($("axisEdit").value);$("toEdit").value=$("fromEdit").value};$("fromEdit").onchange=()=>$("toEdit").value=$("fromEdit").value}
 exportSchedule(){const csvCell=v=>{let s=String(v??"");if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const rows=[["ATELIER 8","Условная модель, не БТИ"],["Зона","Тип","Площадь м²","Части"],...zoneRows(this.data).map(g=>[g.name,g.kind==="balcony"?"балкон":"внутренняя",round(g.area,4),g.parts]),["Итого внутренних зон","",round(indoorArea(this.data.rooms),4)],["Модельная чистая площадь пола","",round(clearFloor(this.data),4)],["Проём","Ось","Координата стены м","Центр м","Ширина мм","Полотно мм","Высота мм","Низ мм","Источник"],...this.data.openings.map(o=>[o.kind,o.axis,o.coord,o.at,Math.round(o.width*1000),o.kind==="door"?Math.round(doorLeaf(o)*1000):"",Math.round(o.height*1000),Math.round(o.sill*1000),o.confidence||"estimated"])];ProjectStore.download("atelier8-explication.csv","\ufeff"+rows.map(r=>r.map(csvCell).join(";")).join("\r\n"),"text/csv;charset=utf-8");this.notify("Экспликация экспортирована")}
 renderCatalog(){
  const q=$("catalogSearch").value.trim().toLocaleLowerCase("ru");
  const list=$("catalogList");list.replaceChildren();
  let group="";
  for(const item of CATALOG.filter(i=>(i.name+" "+i.group).toLocaleLowerCase("ru").includes(q))){
   if(item.group!==group){group=item.group;const h=document.createElement("div");h.className="group-title";h.textContent=group;list.append(h)}
   const b=document.createElement("button");b.className="catalog-item";b.title="Добавить "+item.name;
   b.innerHTML=`<span class="item-icon">${item.icon}</span><span style="flex:1"><strong>${esc(item.name)}</strong><small>${fmt(item.w)} × ${fmt(item.d)} м</small></span><span class="add">+</span>`;
   b.addEventListener("click",()=>this.addObject(item.type));list.append(b);
  }
  if(!list.children.length)list.textContent="Ничего не найдено";
 }
 renderLayers(){
  const labels={walls:"Стены",openings:"Двери и окна",furniture:"Мебель",dimensions:"Размеры помещений",labels:"Подписи помещений",ceiling:"Потолок в 3D",notes:"Размерные линии",reference:"Подложка чертежа",cutaway:"Разрез передних стен 3D"};
  $("layerList").innerHTML=Object.entries(labels).map(([k,t])=>`<label class="layer-row"><input type="checkbox" data-setting="${k}" ${this.data.settings[k]?"checked":""}><span>${t}</span></label>`).join("");
  const grid=$("gridStep");for(const opt of [...grid.options])if(opt.dataset.custom)opt.remove();if(![...grid.options].some(o=>Number(o.value)===this.data.settings.grid)){const opt=new Option(fmt(this.data.settings.grid,3)+" м",this.data.settings.grid);opt.dataset.custom="1";grid.add(opt)}grid.value=String(this.data.settings.grid);$("snapCheck").checked=!!this.data.settings.snap;
 }
 input(label,field,value,{min,max,step=".001",kind="number"}={}){
  return `<div class="field"><label for="field-${field}">${label}</label><input id="field-${field}" data-field="${field}" type="${kind}" ${kind==="number"?`required step="${step}" min="${min??-200}" max="${max??200}"`:""} value="${esc(value)}"></div>`
 }
 renderInspector(){
  const sel=this.selection,title=$("inspectTitle"),desc=$("inspectDescription"),body=$("inspectBody");
  if(!sel){
   title.textContent="Обзор проекта";desc.textContent="Реконструкция с изображения · приблизительные размеры";
   const area=indoorArea(this.data.rooms),net=clearFloor(this.data);const balcony=this.data.rooms.filter(r=>r.kind==="balcony").reduce((s,r)=>s+r.w*r.d,0);
   body.innerHTML=`
    <div class="section-label">Показатели модели</div><div class="subbox"><strong>${fmt(area)} м²</strong> — условная площадь внутренних зон без вычета стен; балкон отдельно: <strong>${fmt(balcony)} м²</strong>. Пропорции сняты с изображения. После вычета условных стен: <strong>${fmt(net)} м²</strong> (с проходами на уровне пола). <strong>Не площадь по БТИ. Проёмы 710/810/910 мм — проектные ориентиры, не обмер.</strong></div>
    <div class="section-label">Геометрия стен</div>
    ${this.input("Высота стен, м","wallHeight",this.data.settings.wallHeight,{min:2,max:4})}
    ${this.input("Толщина стен, м","wallThickness",this.data.settings.wallThickness,{min:.05,max:.6})}
    <div class="hr"></div><div class="section-label">Помещения</div>
    <div id="roomList">${this.data.rooms.filter(r=>r.label!==false).map(r=>`<button class="catalog-item" data-select-room="${esc(r.id)}"><span class="item-icon" style="background:${esc(r.color)}">⌑</span><span style="flex:1"><strong>${esc(r.name)}</strong><small>${fmt(this.data.rooms.filter(p=>zoneKey(p)===zoneKey(r)).reduce((a,p)=>a+p.w*p.d,0))} м² · ${r.zone?"составная зона":`${fmt(r.w)} × ${fmt(r.d)} м`}</small></span><span class="add">›</span></button>`).join("")||"<p>Нет помещений. Выберите инструмент «Помещение».</p>"}</div>
    ${this.v4Overview()}<div class="hr"></div><div class="section-label">Проверка и экспорт</div>
    <button class="btn small" id="diagnoseBtn">✓ Проверить геометрию и пересечения</button>
     <button class="btn small" id="openingSchedule">◱ Ведомость ${this.data.openings.filter(o=>o.kind==="door").length} дверей · ${this.data.openings.filter(o=>o.kind==="window").length} окон</button>
    <div class="prop-actions"><button class="btn small" data-export-image="2d">↓ PNG плана</button><button class="btn small" data-export-image="3d">↓ PNG 3D</button></div>
    <div class="tip"><strong>Документы для проверки:</strong> поэтажный план БТИ, экспликация № 8, обмеры, положение несущих конструкций, инженерных сетей и окон. Проектные аналоги серии 1‑464 не заменяют их.</div>`;
   return;
  }
  let o,kind=sel.kind;
  if(kind==="room")o=this.data.rooms.find(x=>x.id===sel.id);
  if(kind==="object")o=this.data.objects.find(x=>x.id===sel.id);
  if(kind==="opening")o=this.data.openings.find(x=>x.id===sel.id);
  if(kind==="annotation"){o=this.data.annotations.find(x=>x.id===sel.id);if(o){title.textContent="Размерная линия";desc.textContent="Расстояние между точками модели";body.innerHTML=`<div class="subbox"><strong>${fmt(Math.hypot(o.x2-o.x1,o.y2-o.y1),3)} м</strong> · ориентир</div><div class="fieldrow">${this.input("X1, м","x1",o.x1)}${this.input("Y1, м","y1",o.y1)}</div><div class="fieldrow">${this.input("X2, м","x2",o.x2)}${this.input("Y2, м","y2",o.y2)}</div><button class="btn danger small" id="deleteSelected">Удалить размер</button>`;return}}
  if(!o){this.selection=null;this.renderInspector();return}
  const name=kind==="room"?o.name:kind==="opening"?(o.kind==="door"?"Дверь":"Окно"):CATALOG_MAP.get(o.type)?.name;
  title.textContent=name;desc.textContent={room:"Помещение · геометрия приблизительна",object:"Предмет · редактируемые габариты",opening:"Проём · эскизное положение, не обмер"}[kind];
  if(kind==="room"){
   body.innerHTML=`
   <div class="section-label">Основное</div>${this.input("Название","name",o.name,{kind:"text"})}
   <div class="fieldrow">${this.input("X, м","x",o.x)}${this.input("Y, м","y",o.y)}</div>
   <div class="section-label">Размеры помещения</div><div class="fieldrow">${this.input("Ширина, м","w",o.w,{min:.5,max:60})}${this.input("Глубина, м","d",o.d,{min:.5,max:60})}</div>
   ${o.zone?`<div class="section-label">Части зоны</div><div class="v4-actions">${this.data.rooms.filter(r=>zoneKey(r)===zoneKey(o)).map(r=>`<button class="btn small" data-select-part="${esc(r.id)}" ${r.id===o.id?"disabled":""}>${esc(r.name)} · ${fmt(r.w,3)} × ${fmt(r.d,3)}</button>`).join("")}</div>`:""}<div class="subbox">Площадь участка: <strong>${fmt(o.w*o.d)} м²</strong>. ${o.zone?"Это составная зона: её части не разделены стенами. Редактирование одного участка изменит только его.":""}<br>Размеры ориентировочные; пересечение помещений запрещено.</div>
   ${this.input("Цвет покрытия","color",o.color,{kind:"color"})}
   <div class="swatches">${["#ebeee5","#eee7e4","#ede7dc","#e2eae8","#e5e8ed","#d5dcd2","#dcd6c9"].map(c=>`<button class="swatch ${o.color===c?"active":""}" style="background:${c}" title="Цвет ${c}" data-color-choice="${c}"></button>`).join("")}</div>
   <div class="prop-actions"><button class="btn danger small" id="deleteSelected">⌫ Удалить помещение</button></div>`;
  }else if(kind==="object"){
   body.innerHTML=`
   <div class="section-label">Расположение / центр предмета</div><div class="fieldrow">${this.input("X, м","x",o.x)}${this.input("Y, м","y",o.y)}</div>
   <div class="section-label">Габариты</div><div class="fieldrow">${this.input("Ширина, м","w",o.w,{min:.1,max:15})}${this.input("Глубина, м","d",o.d,{min:.1,max:15})}</div>
   <div class="fieldrow">${this.input("Высота, м","h",o.h,{min:.01,max:15})}${this.input("Поворот, °","rotation",o.rotation,{min:-3600,max:3600,step:"5"})}</div>
   ${this.input("Цвет / материал","color",o.color,{kind:"color"})}
   <div class="swatches">${["#7c999a","#c5aaa0","#ae886e","#b5afa3","#dce7e1","#b5c5a3","#5e8e79","#d4ad78"].map(c=>`<button class="swatch ${o.color===c?"active":""}" style="background:${c}" title="Цвет ${c}" data-color-choice="${c}"></button>`).join("")}</div>
   <label class="layer-row"><input type="checkbox" data-lock ${o.locked?"checked":""}><span>Закрепить положение</span></label>
   <div id="objectWarning"></div>
   <div class="prop-actions"><button class="btn small" id="duplicateSelected">⧉ Дублировать</button><button class="btn danger small" id="deleteSelected">⌫ Удалить</button></div>`;
   const inside=insideUnion(o,this.data.rooms);
   const warnings=[];if(!inside)warnings.push("Габарит выходит за границы пола");if(generateWalls(this.data.rooms).some(w=>wallCollision(o,w,this.data)))warnings.push("Пересечение с условной толщиной стены");if(o.type!=="rug"&&conflictsDoor(o,this.data).length)warnings.push("Пересечение с сектором открывания двери");if(o.type!=="rug"&&this.data.objects.some(a=>a.id!==o.id&&a.type!=="rug"&&obbOverlap(a,o,.015)))warnings.push("Пересечение с другим предметом");if(warnings.length)body.querySelector("#objectWarning").innerHTML='<div class="tip">⚠ '+warnings.map(esc).join("<br>")+"</div>";
  }else{
   body.innerHTML=`
    <div class="section-label">Привязка к стене</div>
    <div class="subbox"><strong>${o.axis==="h"?"Горизонтальная":"Вертикальная"}</strong> стена · координата ${fmt(o.coord)} м. Чтобы перенести проём на другую стену, удалите его и установите новый.</div>
     <div class="fieldrow">${this.input("Центр вдоль стены, м","at",o.at)}${this.input("Ширина проёма, м","width",o.width,{min:.35,max:3})}</div>
     ${o.kind==="door"?`
      <div class="field"><label for="doorPreset">Типоразмер двери (проектный ориентир)</label>
       <select id="doorPreset" data-door-preset>
        <option value="custom" ${!doorPreset(o)?"selected":""}>Нестандартный — вручную</option>
        ${DOOR_PRESETS.map(p=>`<option value="${p.id}" ${doorPreset(o)?.id===p.id?"selected":""}>${p.label} · проём ${Math.round(p.opening*1000)} мм</option>`).join("")}
       </select></div>
      ${this.input("Ширина полотна, м","leafWidth",doorLeaf(o),{min:.35,max:2.95})}
      <div class="field"><label for="doorHinge">Расположение петель вдоль стены</label>
       <select id="doorHinge" data-hinge>
        <option value="start" ${(o.hinge??"start")==="start"?"selected":""}>${o.axis==="h"?"Слева (меньше X)":"Сверху (меньше Y)"}</option>
        <option value="end" ${o.hinge==="end"?"selected":""}>${o.axis==="h"?"Справа (больше X)":"Снизу (больше Y)"}</option>
       </select></div>
      <label class="layer-row"><input type="checkbox" data-flip ${o.flip?"checked":""}><span>Открывать на другую сторону стены</span></label>
     `:""}
     <div class="fieldrow">${this.input("Высота, м","height",o.height,{min:.5,max:3.6})}${o.kind==="window"?this.input("Низ над полом, м","sill",o.sill,{min:0,max:3}):'<div class="field"><label>Порог двери</label><div class="subbox">0 м · уровень пола</div></div>'}</div>
     <div class="subbox">Ширина проёма — расстояние в стене; ширина полотна меньше. Типоразмеры 710/810/910 мм — исторические эскизные ориентиры (приложение Б ГОСТ 475‑2016). С 01.10.2026 действует ГОСТ 475‑2026; размеры изделия уточняются по проекту и документации производителя. <strong>Не обмер квартиры № 8.</strong> Петли, открывание и положение уточняются на месте. Проём вырезается в 3D.</div>
     <label class="layer-row"><input type="checkbox" data-measured ${o.confidence==="measured"?"checked":""}><span>Размеры и положение проёма сверены мной на месте</span></label><p class="note-line">Отметка пользователя, не независимая проверка. Изменение геометрии снимает отметку.</p><div class="subbox">Координата вдоль стены: <strong>${o.axis==="h"?"X":"Y"}</strong>. Проём можно перетаскивать по этой стене на плане.</div>
    <div class="prop-actions"><button class="btn danger small" id="deleteSelected">⌫ Удалить проём</button></div>`;
  }
 }
 changeField(field,value){
  const sel=this.selection;
  if(field!=="name"&&field!=="color"&&String(value).trim()===""){this.notify("Введите числовое значение");this.renderInspector();return}
  if(!sel&&["wallHeight","wallThickness"].includes(field)){
   const n=Number(value);if(!finite(n)){this.notify("Укажите число");return this.renderInspector()}
   this.mutate(()=>{this.data.settings[field]=n; if(field==="wallHeight"&&this.data.openings.some(o=>o.sill+o.height>n)){throw Error("Высота стены меньше существующего проёма")}});return;
  }
  if(!sel)return;
  const a=sel.kind==="room"?this.data.rooms:sel.kind==="object"?this.data.objects:sel.kind==="annotation"?this.data.annotations:this.data.openings;
  const id=sel.id;const val=field==="name"?String(value).trim().slice(0,80):field==="color"?String(value):Number(value);
  if(field==="name"&&!val){this.notify("Название не может быть пустым");this.renderInspector();return}
  if(field!=="name"&&field!=="color"&&!finite(val)){this.notify("Некорректное числовое значение");this.renderInspector();return}
  this.mutate(()=>{
   const o=a.find(x=>x.id===id);if(!o)return false;
   if(sel.kind==="object"&&o.locked&&["x","y","rotation"].includes(field))throw Error("Сначала снимите закрепление");
   o[field]=field==="rotation"?round(((val%360)+360)%360):val;
   if(sel.kind==="room"&&["name","color"].includes(field)&&o.zone)for(const r of this.data.rooms.filter(r=>zoneKey(r)===zoneKey(o)&&r.id!==o.id)){if(field==="color")r.color=val}
   if(sel.kind==="opening"&&field==="width"&&o.kind==="door"&&doorLeaf(o)>o.width-.04)o.leafWidth=round(o.width-.11);
   if(field==="color"&&!/^#[0-9a-f]{6}$/i.test(o.color))throw Error("Некорректный цвет");
   if(sel.kind==="opening"){
    o.confidence="estimated";delete o.measurementDate;const err=checkOpening(o,generateWalls(this.data.rooms),this.data.openings);if(err)throw Error(err);
    if(o.sill+o.height>this.data.settings.wallHeight)throw Error("Проём выше стены");
   }
  });this.renderInspector();
 }
 connect(){
  new ResizeObserver(()=>{this.plan.resize();this.scene.resize()}).observe($("stage"));
  new ResizeObserver(()=>this.plan.resize()).observe($("vp2d"));
  new ResizeObserver(()=>this.scene.resize()).observe($("vp3d"));
  document.querySelectorAll("[data-view]").forEach(el=>el.onclick=()=>this.configureView(el.dataset.view));
  document.querySelectorAll("[data-tool]").forEach(el=>el.onclick=()=>this.setTool(el.dataset.tool));
  $("fitBtn").onclick=()=>{this.plan.fit();this.scene.fit()};$("quickReference").onclick=()=>this.mutate(()=>{this.data.settings.reference=!this.data.settings.reference});$("quickCutaway").onclick=()=>this.mutate(()=>{this.data.settings.cutaway=this.data.settings.cutaway===false});
  $("zoomIn").onclick=()=>this.plan.zoom(1.18);$("zoomOut").onclick=()=>this.plan.zoom(1/1.18);
  $("zoom3dIn").onclick=()=>{this.scene.dist=clamp(this.scene.dist*.84,3,650);this.scene.render()};
  $("zoom3dOut").onclick=()=>{this.scene.dist=clamp(this.scene.dist*1.19,3,650);this.scene.render()};
  $("resetCamera").onclick=()=>this.scene.fit();
  $("clearSelection").onclick=()=>this.select(null);
  $("sideUndo").onclick=()=>this.doUndo();$("sideRedo").onclick=()=>this.doRedo();$("sideImport").onclick=()=>$("fileInput").click();
  $("undoBtn").onclick=()=>this.doUndo();$("redoBtn").onclick=()=>this.doRedo();
  $("exportBtn").onclick=()=>this.exportJSON();$("importBtn").onclick=()=>$("fileInput").click();
  $("fileInput").onchange=e=>{this.importJSON(e.target.files?.[0]);e.target.value=""};
  $("catalogSearch").oninput=()=>this.renderCatalog();
  for(const k of ["catalog","layers"])$(k+"Tab").onclick=()=>{
   const active=k==="catalog";$("catalogPane").hidden=!active;$("layersPane").hidden=active;
   $("catalogTab").classList.toggle("active",active);$("layersTab").classList.toggle("active",!active);
   $("catalogTab").setAttribute("aria-selected",active);$("layersTab").setAttribute("aria-selected",!active);
  };
  $("layerList").addEventListener("change",e=>{const key=e.target.dataset.setting;if(!key)return;const checked=e.target.checked;this.mutate(()=>{this.data.settings[key]=checked})});
  $("gridStep").onchange=e=>{const grid=Number(e.target.value);this.mutate(()=>{this.data.settings.grid=grid})};
  $("snapCheck").onchange=e=>{const snap=e.target.checked;this.mutate(()=>{this.data.settings.snap=snap})};
  $("resetBtn").onclick=()=>this.reset();
  $("restoreReferenceBtn").onclick=()=>this.restoreReference();
  $("restoreLegacyBtn").onclick=()=>this.restoreLegacy();
  $("referenceBtn").onclick=()=>this.showReference();
  $("inspector").addEventListener("change",e=>{
   if(e.target.matches("[data-door-preset]")){
    const preset=DOOR_PRESETS.find(p=>p.id===e.target.value),id=this.selection?.id;
    if(preset&&this.selection?.kind==="opening")this.mutate(()=>{
     const o=this.data.openings.find(o=>o.id===id);
     if(o?.kind==="door"){
      o.width=preset.opening;o.leafWidth=preset.leaf;o.confidence="estimated";delete o.measurementDate;
      const choices=generateWalls(this.data.rooms).filter(w=>w.axis===o.axis&&Math.abs(w.coord-o.coord)<.001&&w.end-w.start>=o.width+.16);
      const nearest=choices.sort((a,b)=>Math.abs(clamp(o.at,a.start,a.end)-o.at)-Math.abs(clamp(o.at,b.start,b.end)-o.at))[0];
      if(nearest)o.at=round(clamp(o.at,nearest.start+.08+o.width/2,nearest.end-.08-o.width/2),3);
     }
    });
    this.renderInspector();return;
   }
   if(e.target.matches("[data-measured]")){const id=this.selection?.id,measured=e.target.checked;this.mutate(()=>{const o=this.data.openings.find(p=>p.id===id);if(o){o.confidence=measured?"measured":"estimated";if(measured)o.measurementDate=new Date().toISOString();else delete o.measurementDate}});return}
   if(e.target.matches("[data-hinge]")){
    const id=this.selection?.id,hinge=e.target.value;
    if(this.selection?.kind==="opening")this.mutate(()=>{
     const o=this.data.openings.find(o=>o.id===id);if(o?.kind==="door"){o.hinge=hinge;o.confidence="estimated";delete o.measurementDate}
    });return;
   }
   if(e.target.matches("[data-field]"))this.changeField(e.target.dataset.field,e.target.value);
   if(e.target.matches("[data-lock]")){const o=this.data.objects.find(x=>x.id===this.selection?.id);if(o)this.mutate(()=>{o.locked=e.target.checked})}
   if(e.target.matches("[data-flip]")){const o=this.data.openings.find(x=>x.id===this.selection?.id);if(o)this.mutate(()=>{o.flip=e.target.checked;o.confidence="estimated";delete o.measurementDate})}
  });
  $("inspector").addEventListener("click",e=>{
   const t=e.target.closest("button");if(!t)return;
   if(t.id==="deleteSelected")this.removeSelection();
   if(t.id==="diagnoseBtn")this.diagnose();
   if(t.id==="calibrateBtn")this.showCalibration();if(t.id==="boundaryBtn")this.showBoundary();if(t.id==="reportBtn")this.exportSchedule();if(t.id==="referenceToggle")this.mutate(()=>{this.data.settings.reference=!this.data.settings.reference});if(t.id==="cutawayToggle")this.mutate(()=>{this.data.settings.cutaway=this.data.settings.cutaway===false});if(t.id==="partSelect")return;
   if(t.dataset.selectPart){this.selection={kind:"room",id:t.dataset.selectPart};this.refreshSelection()}if(t.dataset.selectObject)this.select({kind:"object",id:t.dataset.selectObject});if(t.dataset.selectOpening)this.select({kind:"opening",id:t.dataset.selectOpening});if(t.dataset.selectAnnotation)this.select({kind:"annotation",id:t.dataset.selectAnnotation});
   if(t.id==="openingSchedule")this.showOpeningSchedule();
   if(t.id==="duplicateSelected")this.duplicate();
   if(t.dataset.selectRoom)this.select({kind:"room",id:t.dataset.selectRoom});
   if(t.dataset.exportImage)this.exportPNG(t.dataset.exportImage);
   if(t.dataset.colorChoice)this.changeField("color",t.dataset.colorChoice);
  });
  $("toggleLibrary").onclick=()=>{$("library").classList.toggle("open");$("inspector").classList.remove("open")};
  $("toggleInspector").onclick=()=>{$("inspector").classList.toggle("open");$("library").classList.remove("open")};
  $("dossierBtn").onclick=()=>this.showDossier();
  $("helpBtn").onclick=()=>this.confirm("Управление и ограничения",`
   <p><strong>План 2D:</strong> V — выделение; R — прямоугольное помещение (протянуть мышью);
   D — дверь; W — окно; M — размерная линия (два нажатия); H — сдвиг.
   Колесо мыши масштабирует план. Клик по каталогу добавляет объект, его можно перетаскивать.</p>
   <p><strong>3D:</strong> перетаскивание поворачивает камеру, правая кнопка или Shift + перетаскивание сдвигает; колесо меняет масштаб. Клик выделяет мебель или комнату.</p>
   <p><strong>Операции:</strong> Ctrl+Z / Ctrl+Shift+Z — история; Delete — удаление; Ctrl+S — скачать JSON; Esc — сброс инструмента. PNG — в инспекторе без выделения.</p>
   <p><strong>Ограничения:</strong> концептуальная прямоугольная геометрия, не БТИ; без инженерного расчёта, импорта CAD/BIM, фотометрии, реалистичного рендера и автоматической оценки стоимости. Доступность несущих стен и положение коммуникаций неизвестны.</p>`,()=>{}, {action:"Понятно"});
  $("modal").addEventListener("click",e=>{if(e.target===$("modal"))this.closeModal()});
  document.addEventListener("keydown",e=>{
   if(!$("modal").hidden){
    if(e.key==="Escape")this.closeModal();
    if(e.key==="Tab"){const nodes=[...$("modal").querySelectorAll('button,input,select,a[href],[tabindex="0"]')].filter(n=>!n.disabled&&n.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}}
    return
   }
   const input=e.target.closest("input,textarea,select,[contenteditable]");
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();this.exportJSON();return}
   if(input)return;
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();e.shiftKey?this.doRedo():this.doUndo();return}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="y"){e.preventDefault();this.doRedo();return}
   if(e.key==="Delete"||e.key==="Backspace"){e.preventDefault();this.removeSelection();return}
   if(e.key==="Escape"){if(this.plan.drag)this.plan.cancel();this.plan.draft=null;this.select(null);this.setTool("select");$("inspector").classList.remove("open");$("library").classList.remove("open");return}
   if(e.code==="Space"&&!e.target.closest("button,a")){e.preventDefault();this.plan.spaceHeld=true;return}
   if(!e.ctrlKey&&!e.metaKey&&!e.altKey){
    const map={v:"select",r:"room",d:"door",w:"window",m:"measure",h:"pan"};
    if(map[e.key.toLowerCase()])this.setTool(map[e.key.toLowerCase()]);
    if(e.key.toLowerCase()==="f"){this.plan.fit();this.scene.fit()}
   }
  });
  document.addEventListener("keyup",e=>{if(e.code==="Space")this.plan.spaceHeld=false});
  window.addEventListener("blur",()=>{this.plan.spaceHeld=false;if(this.plan.drag)this.plan.cancel()});
   window.addEventListener("pagehide",()=>{if(this.saveTimer&&!this.plan.drag)ProjectStore.save(this.data)});
  window.addEventListener("resize",()=>{if(this.view==="split")this.configureView("split")});
 }
}
