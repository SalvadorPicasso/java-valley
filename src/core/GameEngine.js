export class GameEngine {
  constructor({ bus, state, renderer, systems = [] }) {
    this.bus = bus;
    this.state = state;
    this.renderer = renderer;
    this.systems = systems;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this._onResize = () => this.renderer.resize();
    this._tick = (now) => this.loop(now);
  }

  init() {
    for (const system of this.systems) {
      if (typeof system.init === 'function') {
        system.init();
      }
    }
    window.addEventListener('resize', this._onResize);
    this.renderer.resize();
    this.renderer.render(0);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this._onResize);
  }

  loop(now) {
    if (!this.running) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    const active = this.state.data.started && !this.state.data.paused && !this.state.data.modalOpen;
    for (const system of this.systems) {
      if (typeof system.update === 'function') {
        system.update(dt, { active, started: this.state.data.started });
      }
    }

    this.renderer.update(dt, active);
    this.renderer.render(dt);

    this.rafId = requestAnimationFrame(this._tick);
  }
}
