import { ZONES } from '../data/zones.js';

export class ZoneManager {
  constructor({ bus, state, world, renderer, camera }) {
    this.bus = bus;
    this.state = state;
    this.world = world;
    this.renderer = renderer;
    this.camera = camera;
    this.loading = false;
    this.cooldown = 0;
  }

  init() {
    this.bus.on('zone:travel', (payload) => this.travelTo(payload));
  }

  update(dt) {
    if (this.cooldown > 0) {
      this.cooldown -= dt;
    }
  }

  async travelTo({ targetZone, targetSpawn = null, instant = false }) {
    if (this.loading) return;
    const zone = ZONES[targetZone];
    if (!zone) return;

    // Jika instant (saat bootstrap / load save) langsung muat tanpa layar transisi
    if (instant) {
      this._applyZone(zone, targetSpawn);
      return;
    }

    this.loading = true;
    this.bus.emit('modal:close');
    this.bus.emit('zone:loading:start', { zone });

    // Tunggu sebentar agar layar loading tampil halus & pengguna sempat membaca info zona
    await new Promise((r) => window.setTimeout(r, 260));
    this._applyZone(zone, targetSpawn);
    await new Promise((r) => window.setTimeout(r, 340));

    this.bus.emit('zone:loading:end', { zone });
    this.loading = false;
    this.cooldown = 1.0;
    this.bus.emit('toast:show', {
      text: `Tiba di ${zone.name}`,
      tone: 'success',
    });
  }

  _applyZone(zone, spawn) {
    this.state.data.currentZone = zone.id;
    this.world.loadZone(zone.id);
    this.renderer.loadZone(zone);

    const sp = spawn || zone.defaultSpawn;
    this.state.data.player.x = sp.x;
    this.state.data.player.z = sp.z;
    this.state.data.player.facing = sp.facing || 'down';
    this.state.data.player.moving = false;

    if (this.camera && typeof this.camera.snapTo === 'function') {
      this.camera.snapTo(sp.x, sp.z);
    }
    this.bus.emit('hud:update');
  }
}
