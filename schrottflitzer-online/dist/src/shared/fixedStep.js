"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FixedStepper = void 0;
const config_ts_1 = require("./config.js");
/** Gleicher Scheduler in Browser und Node; kein Timer oder globale Uhr. */
class FixedStepper {
    accumulator = 0;
    advance(frameSeconds, step) {
        const { dt, maxFrameTime, maxCatchUpSteps } = config_ts_1.CONFIG.simulation;
        this.accumulator += Math.max(0, Math.min(Number.isFinite(frameSeconds) ? frameSeconds : 0, maxFrameTime));
        let steps = 0;
        // Rundungsfehler bei z.B. 144 Hz dürfen keinen ganzen Tick verschlucken.
        while (this.accumulator + Number.EPSILON * 16 >= dt && steps < maxCatchUpSteps) {
            step();
            this.accumulator = Math.max(0, this.accumulator - dt);
            steps++;
        }
        if (this.accumulator >= dt)
            this.accumulator %= dt;
        return { alpha: this.accumulator / dt, steps };
    }
    reset() { this.accumulator = 0; }
}
exports.FixedStepper = FixedStepper;
