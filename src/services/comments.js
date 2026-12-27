/** Замечания на плане: метка в точке, текст, ответы и отметка «решено». Хранятся в проекте и переживают передачу файлом. */
import { finite, round, uid } from "../core/utils.js";

export const COMMENT_TEXT = 600;
export const NAME_LENGTH = 40;
const MAX_REPLIES = 60;

const clean = (text, max) => String(text).trim().slice(0, max);
const stamp = (author) => ({ author: clean(author, NAME_LENGTH), at: new Date().toISOString() });
export const newComment = ([x, y], author) => ({ id: uid(), x: round(x, 3), y: round(y, 3), text: "", ...stamp(author) });

/** Правка замечания: text — сам текст, reply — новый ответ, done — отметка, x и y — место. */
export function editComment(project, id, field, value, author) {
  const item = project.comments.find((c) => c.id === id);
  if (field === "text") item.text = clean(value, COMMENT_TEXT);
  else if (field === "reply" && clean(value, COMMENT_TEXT)) {
    if ((item.replies?.length ?? 0) >= MAX_REPLIES) throw Error("В одном обсуждении не больше 60 ответов");
    item.replies = [...(item.replies ?? []), { id: uid(), text: clean(value, COMMENT_TEXT), ...stamp(author) }];
  } else if (field === "done") {
    if (value) item.done = true;
    else delete item.done;
  }
}

const text = (value, max) => typeof value === "string" && value.length <= max;
const signed = (c) => c && typeof c.id === "string" && text(c.text, COMMENT_TEXT) && text(c.author, NAME_LENGTH) && !Number.isNaN(Date.parse(c.at));
export const commentValid = (c) => signed(c) && finite(c.x) && finite(c.y) && Math.abs(c.x) <= 260 && Math.abs(c.y) <= 260 && (c.done === undefined || c.done === true) &&
  (c.replies === undefined || (Array.isArray(c.replies) && c.replies.length <= MAX_REPLIES && c.replies.every(signed)));
