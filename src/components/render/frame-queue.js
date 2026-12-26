/**
 * Очередь видеокарты. Без предела слабая видеокарта копит недорисованные кадры, и страница отвечает на нажатия,
 * только когда очередь закончится.
 */
const IN_FLIGHT = 2;

export class FrameQueue {
  constructor(gl) {
    Object.assign(this, { gl, marks: [] });
  }
  /** Отмечает конец кадра. */
  push() {
    const mark = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    this.gl.flush();
    if (mark) this.marks.push(mark);
  }
  /** Есть ли в очереди столько кадров, что новый пора отложить. */
  get full() {
    const { gl, marks } = this;
    while (marks.length && gl.clientWaitSync(marks[0], 0, 0) !== gl.TIMEOUT_EXPIRED) gl.deleteSync(marks.shift());
    return marks.length >= IN_FLIGHT;
  }
}
