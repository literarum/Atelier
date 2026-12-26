export const COLORS={
 wall:"#e0ded7",floor:"#d8e2db",living:"#ebeee5",bedroom:"#eee7e4",kitchen:"#ede7dc",
 hall:"#e2eae8",bath:"#e5e8ed",sofa:"#76969b",bed:"#c2a6a0",wood:"#b58c69",
 cabinet:"#a5aaa0",rug:"#b5b9ab",glass:"#78b4c2",selected:"#f0ae55"
};
export const CATALOG=[
 {type:"sofa",name:"Диван",group:"Гостиная",icon:"▰",w:2.0,d:.85,h:.76,color:"#7c999a"},
 {type:"table",name:"Журнальный стол",group:"Гостиная",icon:"▤",w:1.1,d:.6,h:.42,color:"#ac8568"},
 {type:"rug",name:"Ковёр",group:"Гостиная",icon:"▥",w:2.0,d:1.4,h:.025,color:"#c9b5a1"},
 {type:"plant",name:"Комнатное растение",group:"Гостиная",icon:"♧",w:.45,d:.45,h:1.15,color:"#5b8c76"},
 {type:"bed",name:"Кровать двуспальная",group:"Спальня",icon:"▣",w:1.6,d:2.0,h:.62,color:"#c1a29e"},
 {type:"wardrobe",name:"Шкаф",group:"Спальня",icon:"▥",w:1.6,d:.6,h:2.25,color:"#b1afa5"},
 {type:"desk",name:"Рабочий стол",group:"Спальня",icon:"▤",w:1.2,d:.6,h:.75,color:"#aa896e"},
 {type:"chair",name:"Стул",group:"Спальня",icon:"♧",w:.48,d:.48,h:.82,color:"#a07e62"},
 {type:"kitchen",name:"Кухонный гарнитур",group:"Кухня",icon:"▦",w:2.25,d:.6,h:.9,color:"#c2aa8c"},
 {type:"fridge",name:"Холодильник",group:"Кухня",icon:"▯",w:.65,d:.64,h:1.9,color:"#bcc7c5"},
 {type:"stove",name:"Плита (условно)",group:"Кухня",icon:"⊞",w:.6,d:.6,h:.86,color:"#a3a9a8"},
 {type:"sink",name:"Раковина",group:"Санузел",icon:"◡",w:.55,d:.45,h:.85,color:"#e5e9e5"},
 {type:"bathtub",name:"Ванна",group:"Санузел",icon:"▭",w:1.5,d:.75,h:.58,color:"#d7e2e1"},
 {type:"toilet",name:"Унитаз",group:"Санузел",icon:"◉",w:.42,d:.66,h:.72,color:"#e0e5e4"},
 {type:"lamp",name:"Торшер",group:"Освещение",icon:"☀",w:.34,d:.34,h:1.65,color:"#d4ad78"},
 {type:"shelf",name:"Стеллаж",group:"Хранение",icon:"▤",w:.85,d:.35,h:1.8,color:"#b59a7d"}
];
export const CATALOG_MAP=new Map(CATALOG.map(x=>[x.type,x]));
export const DOOR_PRESETS=Object.freeze([
 {id:"compact",label:"Узкая · полотно 600 мм",leaf:.60,opening:.71},
 {id:"interior",label:"Межкомнатная · полотно 700 мм",leaf:.70,opening:.81},
 {id:"entry",label:"Входная · полотно 800 мм",leaf:.80,opening:.91}
]);
