import { deep } from "../core/utils.js";
import { INITIAL } from "../data/initial-project.js";
import { projectValid } from "./validation.js";

export class ProjectStore {
 static key="atelier8_project_reference_v4";
 static legacyKey="atelier8_project_reference_v2";
 static oldestKey="atelier8_project_v2";
 static hasLegacy(){try{return!!(localStorage.getItem(this.legacyKey)||localStorage.getItem("atelier8_project_reference_v1")||localStorage.getItem(this.oldestKey))}catch(e){return false}}
 static loadLegacy(){
  const candidates=[this.legacyKey,"atelier8_project_reference_v1",this.oldestKey],errors=[];
  for(const key of candidates){
   try{const raw=localStorage.getItem(key);if(raw)return projectValid(JSON.parse(raw))}
   catch(e){errors.push(key+": "+e.message)}
  }
  throw Error(errors.join("; ")||"Прежний проект не найден");
 }
 static load(){let raw=null;try{raw=localStorage.getItem(this.key);return raw?projectValid(JSON.parse(raw)):deep(INITIAL)}catch(e){this.invalidRaw=raw;console.warn("Autoload skipped:",e);return deep(INITIAL)}}
 static save(data){try{if(this.invalidRaw!==null&&this.invalidRaw!==undefined){const recovery=this.key+"_recovery_"+Date.now();localStorage.setItem(recovery,this.invalidRaw);this.invalidRaw=null}localStorage.setItem(this.key,JSON.stringify(data));return true}catch(e){console.warn("Autosave unavailable:",e);return false}}
 static download(name,content,mime){const blob=new Blob([content],{type:mime});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
}
