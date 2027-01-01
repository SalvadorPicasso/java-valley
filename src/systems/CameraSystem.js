export class CameraSystem {
  constructor({ state, renderer, world }) {
    this.state = state;
    this.renderer = renderer;
    this.world = world;
    this.x = state.data.player.x;
    this.z = state.data.player.z;
  }

  snapTo(x, z) {
    const cx = this._clampX(x);
    const cz = this._clampZ(z);
    this.x = cx;
    this.z = cz;
    this.renderer.setCameraTarget(cx, cz);
  }

  _clampX(x) {
    const margin = 5.5;
    if (this.world.width <= margin * 2) return this.world.width / 2;
    return Math.max(margin, Math.min(this.world.width - margin, x));
  }

  _clampZ(z) {
    const margin = 4.8;
    if (this.world.height <= margin * 2) return this.world.height / 2;
    return Math.max(margin, Math.min(this.world.height - margin, z));
  }

  update(dt, { started }) {
    const targetX = started ? this.state.data.player.x : this.world.width / 2;
    const targetZ = started ? this.state.data.player.z : this.world.height * 0.45;
    const clampedX = this._clampX(targetX);
    const clampedZ = this._clampZ(targetZ);

    const smooth = 1 - Math.exp(-dt * 7.5);
    this.x += (clampedX - this.x) * smooth;
    this.z += (clampedZ - this.z) * smooth;
    this.renderer.setCameraTarget(this.x, this.z);
  }
}
