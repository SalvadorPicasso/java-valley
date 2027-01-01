import { formatClock, formatRupiah } from '../core/GameState.js';
import { getDisplayHotbar, HOTBAR_SIZE, ITEMS } from '../data/items.js';
import { CROPS, isCropMature } from '../data/crops.js';
import { ZONES } from '../data/zones.js';

export class HudUI {
  constructor({ root, bus, state, atlas, renderer, world, input }) {
    this.root = root;
    this.bus = bus;
    this.state = state;
    this.atlas = atlas;
    this.renderer = renderer;
    this.world = world;
    this.input = input;

    this.el = null;
    this.toastLayer = null;
    this.floatingLayer = null;
    this.promptEl = null;
    this.lastPromptText = '';

    this._build();
    this._bindEvents();
  }

  _build() {
    this.toastLayer = document.createElement('div');
    this.toastLayer.className = 'toast-container';
    this.root.appendChild(this.toastLayer);

    this.floatingLayer = document.createElement('div');
    this.floatingLayer.className = 'floating-layer';
    this.root.appendChild(this.floatingLayer);

    const wrap = document.createElement('div');
    wrap.className = 'hud-root hidden';
    wrap.innerHTML = `
      <div class="hud-left">
        <div class="pixel-panel-dark">
          <div class="hud-location" data-role="location">Rumah Kamu</div>
          <div class="npc-meta" data-role="player-name" style="color:#d9bc7a;margin-top:2px;"></div>
          <div class="hud-controls">
            WASD/Panah: Gerak • E/Klik: Aksi<br/>
            M: Peta • N: Warga • I: Tas<br/>
            Esc: Menu
          </div>
          <div class="hud-actions-mini" style="margin-top:6px;flex-wrap:wrap;">
            <button type="button" class="pixel-btn small" data-action="bag">Tas (I)</button>
            <button type="button" class="pixel-btn small secondary" data-action="map">Peta (M)</button>
            <button type="button" class="pixel-btn small secondary" data-action="social">Warga (N)</button>
          </div>
        </div>
        <div class="hud-context-prompt hidden" data-role="prompt"></div>
      </div>

      <div class="hud-status pixel-panel-dark">
        <div class="hud-row">
          <span class="hud-day" data-role="day">Hari 1</span>
          <span class="hud-clock" data-role="clock">06:00</span>
        </div>
        <div class="hud-row">
          <span data-role="season">Kemarau</span>
          <span class="hud-weather" data-role="weather">Cerah</span>
        </div>
        <div class="hud-row">
          <span class="hud-money" data-role="money">Rp 50.000</span>
        </div>
        <div class="hud-actions-mini">
          <button type="button" class="pixel-btn small secondary" data-action="save">Simpan</button>
          <button type="button" class="pixel-btn small secondary" data-action="pause">Menu</button>
        </div>
      </div>

      <div class="hud-hotbar-wrap">
        <div class="hud-selected-label pixel-panel-dark" data-role="selected-label">Cangkul</div>
        <div class="hud-hotbar wood-bar" data-role="hotbar"></div>
      </div>

      <div class="touch-controls">
        <div class="dpad">
          <div></div>
          <button type="button" class="touch-btn" data-dir="0,-1">▲</button>
          <div></div>
          <button type="button" class="touch-btn" data-dir="-1,0">◀</button>
          <div></div>
          <button type="button" class="touch-btn" data-dir="1,0">▶</button>
          <div></div>
          <button type="button" class="touch-btn" data-dir="0,1">▼</button>
          <div></div>
        </div>
        <button type="button" class="touch-btn action-btn" data-action="interact">AKSI</button>
      </div>
    `;

    this.el = wrap;
    this.root.appendChild(wrap);

    this.locationEl = wrap.querySelector('[data-role="location"]');
    this.playerNameEl = wrap.querySelector('[data-role="player-name"]');
    this.dayEl = wrap.querySelector('[data-role="day"]');
    this.clockEl = wrap.querySelector('[data-role="clock"]');
    this.seasonEl = wrap.querySelector('[data-role="season"]');
    this.weatherEl = wrap.querySelector('[data-role="weather"]');
    this.moneyEl = wrap.querySelector('[data-role="money"]');
    this.labelEl = wrap.querySelector('[data-role="selected-label"]');
    this.hotbarEl = wrap.querySelector('[data-role="hotbar"]');
    this.promptEl = wrap.querySelector('[data-role="prompt"]');

    this._buildHotbarSlots();

    wrap.querySelector('[data-action="bag"]').addEventListener('click', () => {
      this.bus.emit('modal:open', { type: 'inventory' });
    });
    wrap.querySelector('[data-action="map"]').addEventListener('click', () => {
      this.bus.emit('modal:open', { type: 'map' });
    });
    wrap.querySelector('[data-action="social"]').addEventListener('click', () => {
      this.bus.emit('modal:open', { type: 'social' });
    });
    wrap.querySelector('[data-action="save"]').addEventListener('click', () => {
      this.bus.emit('game:save');
    });
    wrap.querySelector('[data-action="pause"]').addEventListener('click', () => {
      this.bus.emit('modal:open', { type: 'pause' });
    });
    wrap.querySelector('[data-action="interact"]').addEventListener('click', () => {
      this.bus.emit('action:interact');
    });

    for (const btn of wrap.querySelectorAll('[data-dir]')) {
      const [dx, dz] = btn.dataset.dir.split(',').map(Number);
      const start = (e) => {
        e.preventDefault();
        this.input.setTouchDirection(dx, dz);
      };
      const stop = () => this.input.setTouchDirection(0, 0);
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
    }
  }

  _buildHotbarSlots() {
    const slots = getDisplayHotbar(this.state.data);
    this.lastSlotKey = slots.map((id) => id || '_').join(',');
    this.hotbarEl.innerHTML = `
      <span class="wood-rivet tl"></span>
      <span class="wood-rivet tr"></span>
      <span class="wood-rivet bl"></span>
      <span class="wood-rivet br"></span>
    `;
    this.slotEls = Array.from({ length: HOTBAR_SIZE }, (_, index) => {
      const itemId = slots[index];
      const item = itemId ? ITEMS[itemId] : null;
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'hotbar-slot';
      slot.title = item ? `${item.name} (${index + 1})` : `Slot ${index + 1}`;
      slot.innerHTML = `
        <span class="slot-key">${index + 1}</span>
        ${item ? `<img src="${this.atlas.getDataUrl(item.icon)}" alt="${item.name}" />` : ''}
        ${
          itemId === 'watering_can'
            ? '<div class="slot-water-bar"><div class="slot-water-fill" data-role="water-fill"></div></div>'
            : item && (item.category === 'seed' || item.category === 'crop')
              ? '<span class="slot-count" data-role="count">0</span>'
              : ''
        }
      `;
      slot.addEventListener('click', () => {
        this.state.data.selectedSlot = index;
        this.update();
      });
      this.hotbarEl.appendChild(slot);
      return slot;
    });
  }

  _bindEvents() {
    this.bus.on('hud:update', () => this.update());
    this.bus.on('game:started', () => {
      this.el.classList.remove('hidden');
      this.update();
    });
    this.bus.on('toast:show', ({ text, tone = 'info' }) => this.showToast(text, tone));
    this.bus.on('floating:show', (payload) => this.showFloating(payload));
  }

  update() {
    const d = this.state.data;
    this.el.classList.toggle('hidden', !d.started);

    const activeZone = ZONES[d.currentZone] || ZONES.rumah;
    this.locationEl.textContent = activeZone.shortName;
    this.playerNameEl.textContent = d.playerName ? `Petani: ${d.playerName}` : '';
    this.dayEl.textContent = `Hari ${d.day}`;
    this.clockEl.textContent = formatClock(d.minute);
    this.seasonEl.textContent = this.state.season;
    this.weatherEl.textContent = d.weather === 'rain' ? 'Hujan' : 'Cerah';
    this.moneyEl.textContent = formatRupiah(d.money);

    const slots = getDisplayHotbar(d);
    const slotKey = slots.map((id) => id || '_').join(',');
    if (slotKey !== this.lastSlotKey) {
      this._buildHotbarSlots();
    }
    if (d.selectedSlot >= HOTBAR_SIZE) {
      d.selectedSlot = 0;
    }

    const activeId = slots[d.selectedSlot];
    const activeItem = activeId ? ITEMS[activeId] : null;
    if (activeItem) {
      if (activeId === 'watering_can') {
        this.labelEl.textContent = `${activeItem.name} (${d.water}/${d.maxWater})`;
      } else if (activeItem.category === 'seed' || activeItem.category === 'crop') {
        this.labelEl.textContent = `${activeItem.name} (x${d.inventory[activeId] || 0})`;
      } else {
        this.labelEl.textContent = activeItem.name;
      }
    } else {
      this.labelEl.textContent = `Slot ${d.selectedSlot + 1} (Kosong)`;
    }

    this.slotEls.forEach((slot, index) => {
      slot.classList.toggle('active', index === d.selectedSlot);
      const id = slots[index];
      if (!id) return;
      if (id === 'watering_can') {
        const fill = slot.querySelector('[data-role="water-fill"]');
        if (fill) {
          fill.style.width = `${Math.round((d.water / d.maxWater) * 100)}%`;
        }
      } else {
        const countEl = slot.querySelector('[data-role="count"]');
        if (countEl) {
          countEl.textContent = String(d.inventory[id] || 0);
        }
      }
    });
  }

  updateContextPrompt() {
    if (!this.state.data.started || this.state.data.modalOpen) {
      if (this.lastPromptText !== '') {
        this.lastPromptText = '';
        this.promptEl.classList.add('hidden');
      }
      return;
    }

    const { player } = this.state.data;
    const target = player.targetTile;
    let prompt = '';

    const near = this.world.findNearbyInteractable(player.x, player.z, target);
    if (near) {
      prompt = `[E] ${near.label}`;
    } else if (target) {
      const farm = this.state.getFarmTile(target.x, target.z);
      if (farm?.crop && isCropMature(farm.crop)) {
        prompt = `[E] Panen ${CROPS[farm.crop.id].name}`;
      }
    }

    if (prompt !== this.lastPromptText) {
      this.lastPromptText = prompt;
      if (prompt) {
        this.promptEl.textContent = prompt;
        this.promptEl.classList.remove('hidden');
      } else {
        this.promptEl.classList.add('hidden');
      }
    }
  }

  showToast(text, tone = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${tone}`;
    toast.textContent = text;
    this.toastLayer.appendChild(toast);
    window.setTimeout(() => {
      toast.remove();
    }, 2600);
  }

  showFloating({ x, y, z, text, tone = '' }) {
    const pos = this.renderer.worldToScreen(x, y, z);
    const el = document.createElement('div');
    el.className = `floating-text ${tone}`;
    el.textContent = text;
    el.style.left = `${pos.x}px`;
    el.style.top = `${pos.y}px`;
    this.floatingLayer.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 1050);
  }
}
