import { deep } from "../core/utils.js";

export class History {
 constructor(limit=75){this.undoStack=[];this.redoStack=[];this.limit=limit}
 record(before){this.undoStack.push(deep(before));if(this.undoStack.length>this.limit)this.undoStack.shift();this.redoStack=[]}
 undo(current){if(!this.undoStack.length)return null;this.redoStack.push(deep(current));return this.undoStack.pop()}
 redo(current){if(!this.redoStack.length)return null;this.undoStack.push(deep(current));return this.redoStack.pop()}
 clear(){this.undoStack=[];this.redoStack=[]}
}
