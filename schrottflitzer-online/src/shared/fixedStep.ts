import { CONFIG } from './config.ts';

/** Gleicher Scheduler in Browser und Node; kein Timer oder globale Uhr. */
export class FixedStepper {
  private accumulator = 0;
  advance(frameSeconds: number, step: () => void): { alpha: number; steps: number } {
    const { dt, maxFrameTime, maxCatchUpSteps } = CONFIG.simulation;
    this.accumulator += Math.max(0, Math.min(Number.isFinite(frameSeconds) ? frameSeconds : 0, maxFrameTime));
    let steps = 0;
    // Rundungsfehler bei z.B. 144 Hz dürfen keinen ganzen Tick verschlucken.
    while (this.accumulator + Number.EPSILON * 16 >= dt && steps < maxCatchUpSteps) {
      step();
      this.accumulator = Math.max(0, this.accumulator - dt);
      steps++;
    }
    if (this.accumulator >= dt) this.accumulator %= dt;
    return { alpha: this.accumulator / dt, steps };
  }
  reset(): void { this.accumulator = 0; }
}
