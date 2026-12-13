/** Injectable time source so time-locks can be tested without waiting. */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

/** Test clock that only moves when told to. */
export class ManualClock implements Clock {
  #t: number;
  constructor(start: Date | string = '2026-12-13T09:00:00Z') {
    this.#t = new Date(start).getTime();
  }
  now() {
    return new Date(this.#t);
  }
  advance(ms: number) {
    this.#t += ms;
  }
  set(t: Date | string) {
    this.#t = new Date(t).getTime();
  }
}

export const iso = (d: Date) => d.toISOString();
export const unix = (d: Date) => Math.floor(d.getTime() / 1000);
