export const zoneKey=(r)=>r.zone||r.id;
export const indoorArea=(rooms)=>rooms.filter(r=>r.kind!=="balcony").reduce((a,r)=>a+r.w*r.d,0);
export const uniqueZones=(rooms)=>new Set(rooms.map(zoneKey)).size;
export function zoneRows(data){const groups=new Map();for(const r of data.rooms){const k=zoneKey(r);if(!groups.has(k))groups.set(k,{key:k,name:r.name,kind:r.kind||"indoor",area:0,parts:0});const g=groups.get(k);if(r.label!==false)g.name=r.name;g.area+=r.w*r.d;g.parts++}return [...groups.values()]}
