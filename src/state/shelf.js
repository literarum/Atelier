/** Избранное и недавнее каталога и материалов. Хранится на устройстве и к проекту не относится. */
const RECENT = 12;
const FAVOURITES = 200;
const clean = (list, limit) => (Array.isArray(list) ? list.filter((v) => typeof v === "string").slice(0, limit) : []);

export class Shelf {
  /** @param known есть ли такая запись в базе @param save(value) сохранить */
  constructor(saved, known, save) {
    this.favourites = clean(saved?.favourites, FAVOURITES).filter(known);
    this.recent = clean(saved?.recent, RECENT).filter(known);
    this.save = save;
  }
  has(id) {
    return this.favourites.includes(id);
  }
  toggle(id) {
    this.favourites = this.has(id) ? this.favourites.filter((v) => v !== id) : [id, ...this.favourites].slice(0, FAVOURITES);
    this.#store();
  }
  touch(id) {
    if (this.recent[0] === id) return;
    this.recent = [id, ...this.recent.filter((v) => v !== id)].slice(0, RECENT);
    this.#store();
  }
  #store() {
    this.save({ favourites: this.favourites, recent: this.recent });
  }
}
