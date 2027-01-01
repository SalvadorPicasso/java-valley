import { HOTBAR_SIZE } from '../data/items.js';

export class InputSystem {
  constructor({ bus, state, renderer }) {
    this.bus = bus;
    this.state = state;
    this.renderer = renderer;
    this.keys = new Set();
    this.touchDir = { x: 0, z: 0 };

    this._onKeyDown = (e) => this.handleKeyDown(e);
    this._onKeyUp = (e) => this.handleKeyUp(e);
    this._onWheel = (e) => this.handleWheel(e);
    this._onCanvasClick = (e) => this.handleCanvasClick(e);
  }

  init() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('wheel', this._onWheel, { passive: true });
    this.renderer.renderer.domElement.addEventListener('click', this._onCanvasClick);
  }

  getMoveVector() {
    let x = this.touchDir.x;
    let z = this.touchDir.z;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;
    if (x !== 0 && z !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      z *= inv;
    }
    return { x, z };
  }

  setTouchDirection(dx, dz) {
    this.touchDir.x = dx;
    this.touchDir.z = dz;
  }

  handleKeyDown(e) {
    // Jangan bajak tombol keyboard ketika pemain sedang mengetik di input form (login / nama karakter)
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      return;
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === 'Escape') {
      if (this.state.data.modalOpen) {
        this.bus.emit('modal:close');
      } else if (this.state.data.started) {
        this.bus.emit('modal:open', { type: 'pause' });
      }
      return;
    }

    if (e.code === 'KeyM' && this.state.data.started) {
      if (this.state.data.modalOpen?.type === 'map') {
        this.bus.emit('modal:close');
      } else if (!this.state.data.modalOpen) {
        this.bus.emit('modal:open', { type: 'map' });
      }
      return;
    }

    if (e.code === 'KeyN' && this.state.data.started) {
      if (this.state.data.modalOpen?.type === 'social') {
        this.bus.emit('modal:close');
      } else if (!this.state.data.modalOpen) {
        this.bus.emit('modal:open', { type: 'social' });
      }
      return;
    }

    if ((e.code === 'KeyI' || e.code === 'KeyB' || e.code === 'Tab') && this.state.data.started) {
      e.preventDefault();
      if (this.state.data.modalOpen?.type === 'inventory') {
        this.bus.emit('modal:close');
      } else if (!this.state.data.modalOpen) {
        this.bus.emit('modal:open', { type: 'inventory' });
      }
      return;
    }

    if (!this.state.data.started || this.state.data.modalOpen) {
      return;
    }

    this.keys.add(e.code);

    if (e.code === 'Space' || e.code === 'KeyE') {
      if (!e.repeat) {
        this.bus.emit('action:interact');
      }
    }

    // Pilih slot hotbar 1..12 (1-9, 0=10, -=11, ==12)
    if (e.code.startsWith('Digit')) {
      const rawNum = Number(e.code.replace('Digit', ''));
      const idx = rawNum === 0 ? 9 : rawNum - 1;
      if (idx >= 0 && idx < HOTBAR_SIZE) {
        this.state.data.selectedSlot = idx;
        this.bus.emit('hud:update');
      }
    } else if (e.code === 'Minus') {
      this.state.data.selectedSlot = 10;
      this.bus.emit('hud:update');
    } else if (e.code === 'Equal') {
      this.state.data.selectedSlot = 11;
      this.bus.emit('hud:update');
    }

    if (e.code === 'KeyP' || e.code === 'F5') {
      if (e.code === 'F5') e.preventDefault();
      this.bus.emit('game:save');
    }
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  handleWheel(e) {
    if (!this.state.data.started || this.state.data.modalOpen) return;
    const len = HOTBAR_SIZE;
    const dir = e.deltaY > 0 ? 1 : -1;
    this.state.data.selectedSlot = (this.state.data.selectedSlot + dir + len) % len;
    this.bus.emit('hud:update');
  }

  handleCanvasClick(e) {
    if (!this.state.data.started || this.state.data.modalOpen) return;
    const clicked = this.renderer.screenToTile(e.clientX, e.clientY);
    if (!clicked) return;

    const px = this.state.data.player.x;
    const pz = this.state.data.player.z;
    const dx = clicked.x + 0.5 - px;
    const dz = clicked.z + 0.5 - pz;
    const dist = Math.hypot(dx, dz);

    // Putar arah hadap pemain ke arah tile yang diklik
    if (Math.abs(dx) > Math.abs(dz)) {
      this.state.data.player.facing = dx >= 0 ? 'right' : 'left';
    } else {
      this.state.data.player.facing = dz >= 0 ? 'down' : 'up';
    }

    if (dist <= 2.2) {
      this.bus.emit('action:interact', { overrideTile: clicked });
    }
  }

  clear() {
    this.keys.clear();
    this.touchDir.x = 0;
    this.touchDir.z = 0;
  }
}
