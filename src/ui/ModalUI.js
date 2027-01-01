import { ALL_TOOL_IDS, buildBagGrid, DEFAULT_EQUIPPED_TOOLS, HOTBAR_SIZE, ITEMS } from '../data/items.js';
import { NPCS, NPC_LIST, pickGreeting } from '../data/npcs.js';
import { ZONES, ZONE_ORDER } from '../data/zones.js';
import { MAX_HEARTS, formatRupiah } from '../core/GameState.js';

export class ModalUI {
  constructor({ root, bus, state, atlas, shop }) {
    this.root = root;
    this.bus = bus;
    this.state = state;
    this.atlas = atlas;
    this.shop = shop;

    this.titleOverlay = null;
    this.modalBackdrop = null;
    this.curtainEl = null;
    this.shopTab = 'buy';

    this._bindEvents();
  }

  _bindEvents() {
    this.bus.on('modal:open', (payload) => this.open(payload));
    this.bus.on('modal:close', () => this.close());
    this.bus.on('curtain:show', (payload) => this.showCurtain(payload));
    this.bus.on('curtain:hide', () => this.hideCurtain());
    this.bus.on('zone:loading:start', ({ zone }) => this.showZoneLoading(zone));
    this.bus.on('zone:loading:end', () => this.hideCurtain());
    this.bus.on('hud:update', () => {
      if (this.state.data.modalOpen?.type === 'shop') {
        this._renderShopContent(this.state.data.modalOpen.npcId);
      }
    });
  }

  _buildTitleScreen() {
    const overlay = document.createElement('div');
    overlay.className = 'title-overlay';
    const hasSave = this.state.hasSave();
    overlay.innerHTML = `
      <div class="title-card pixel-panel">
        <h1 class="title-logo">JAVA VALLEY</h1>
        <p class="title-subtitle">
          Bangun sawah impian di pedesaan Nusantara.<br/>
          Cangkul, tanam padi & cabai, dan rawat desamu!
        </p>
        <div class="title-actions">
          ${hasSave ? '<button type="button" class="pixel-btn" data-action="continue">Lanjutkan</button>' : ''}
          <button type="button" class="pixel-btn ${hasSave ? 'secondary' : ''}" data-action="new-game">
            ${hasSave ? 'Mulai Baru' : 'Mulai Bermain'}
          </button>
        </div>
        <div class="title-hint">
          Grafis 8-Bit 2.5D • HTML5 + Three.js • Konten mudah diperluas
        </div>
      </div>
    `;
    this.titleOverlay = overlay;
    this.root.appendChild(overlay);

    const contBtn = overlay.querySelector('[data-action="continue"]');
    if (contBtn) {
      contBtn.addEventListener('click', () => {
        this.state.load();
        this.startGame(true);
      });
    }
    overlay.querySelector('[data-action="new-game"]').addEventListener('click', () => {
      this.state.reset({ clearSave: hasSave });
      this.startGame(false);
    });
  }

  startGame(loaded) {
    this.state.data.started = true;
    this.titleOverlay.classList.add('hidden');
    this.bus.emit('farm:refreshAll');
    this.bus.emit('game:started', { loaded });
    this.bus.emit('toast:show', {
      text: loaded ? 'Save permainan dimuat!' : 'Selamat datang di Java Valley!',
      tone: 'success',
    });
  }

  open(payload) {
    this.close();
    this.state.data.modalOpen = payload;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.close();
    });

    const box = document.createElement('div');
    box.className = 'modal-box pixel-panel';
    backdrop.appendChild(box);
    this.modalBackdrop = backdrop;
    this.modalBox = box;
    this.root.appendChild(backdrop);

    if (payload.type === 'shop') {
      this.shopTab = 'buy';
      this._grantTalkFriendship(payload.npcId || 'bu_sari');
      this._renderShopContent(payload.npcId || 'bu_sari');
    } else if (payload.type === 'npc') {
      this._grantTalkFriendship(payload.npcId);
      this._renderNpcContent(payload.npcId);
    } else if (payload.type === 'social') {
      this._renderSocialContent();
    } else if (payload.type === 'toolbox') {
      this._renderToolboxContent();
    } else if (payload.type === 'inventory') {
      this.selectedBagIndex = null;
      box.className = 'modal-box inv-frame';
      this._renderInventoryContent();
    } else if (payload.type === 'sleep') {
      this._renderSleepContent();
    } else if (payload.type === 'pause') {
      this._renderPauseContent();
    } else if (payload.type === 'map') {
      box.classList.add('map-modal');
      this._renderMapContent();
    }
  }

  _grantTalkFriendship(npcId) {
    const npc = NPCS[npcId];
    if (!npc) return;
    const res = this.state.talkToNpc(npcId);
    if (res.gained > 0) {
      this.bus.emit('toast:show', {
        text: `♥ +Persahabatan dengan ${npc.name}!`,
        tone: 'success',
      });
    }
  }

  _renderHeartsHtml(npcId) {
    const filled = this.state.getNpcHearts(npcId);
    const empty = MAX_HEARTS - filled;
    return `<span class="hearts-row" title="${filled}/${MAX_HEARTS} hati">${'♥'.repeat(filled)}<span class="hearts-empty">${'♡'.repeat(empty)}</span></span>`;
  }

  close() {
    if (this.modalBackdrop) {
      this.modalBackdrop.remove();
      this.modalBackdrop = null;
      this.modalBox = null;
    }
    this.state.data.modalOpen = null;
  }

  _renderShopContent(npcId) {
    const npc = NPCS[npcId] || NPCS.bu_sari;
    const greeting = pickGreeting(npc.id, this.state.data);
    const box = this.modalBox;
    if (!box) return;

    const buyRows = npc.buyIds
      .map((id) => {
        const item = ITEMS[id];
        const owned = this.state.data.inventory[id] || 0;
        const canAfford = this.state.data.money >= item.buyPrice;
        return `
          <div class="shop-item">
            <div class="shop-item-left">
              <img src="${this.atlas.getDataUrl(item.icon)}" alt="${item.name}" />
              <div class="shop-item-info">
                <div class="shop-item-name">${item.name} <span style="font-size:8px;color:#6b4b2a;">(Punya: ${owned})</span></div>
                <div class="shop-item-desc">${item.description}</div>
              </div>
            </div>
            <div class="shop-item-actions">
              <span class="price-tag">${formatRupiah(item.buyPrice)}</span>
              <button type="button" class="pixel-btn small" data-buy="${id}" ${canAfford ? '' : 'disabled'}>Beli 1</button>
            </div>
          </div>
        `;
      })
      .join('');

    const sellRows = npc.sellIds
      .map((id) => {
        const item = ITEMS[id];
        const owned = this.state.data.inventory[id] || 0;
        return `
          <div class="shop-item">
            <div class="shop-item-left">
              <img src="${this.atlas.getDataUrl(item.icon)}" alt="${item.name}" />
              <div class="shop-item-info">
                <div class="shop-item-name">${item.name} <span style="font-size:8px;color:#6b4b2a;">(Stok: ${owned})</span></div>
                <div class="shop-item-desc">${item.description}</div>
              </div>
            </div>
            <div class="shop-item-actions">
              <span class="price-tag">${formatRupiah(item.sellPrice)}</span>
              <button type="button" class="pixel-btn small secondary" data-sell="${id}" ${owned > 0 ? '' : 'disabled'}>Jual 1</button>
            </div>
          </div>
        `;
      })
      .join('');

    box.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">${npc.title}</h2>
        <span class="price-tag" style="font-size:10px;">${formatRupiah(this.state.data.money)}</span>
      </div>
      <div class="npc-dialogue-box">
        <img class="npc-portrait" src="${this.atlas.getDataUrl(npc.portrait)}" alt="${npc.name}" />
        <div style="display:flex;flex-direction:column;gap:5px;">
          <div>${this._renderHeartsHtml(npc.id)}</div>
          <p class="npc-dialogue-text"><strong>${npc.name}:</strong> "${greeting}"</p>
          <div class="npc-meta">${npc.role} • Suka: ${npc.favorites}</div>
        </div>
      </div>
      <div class="modal-tabs">
        <button type="button" class="pixel-btn small ${this.shopTab === 'buy' ? '' : 'secondary'}" data-tab="buy">Beli Bibit</button>
        <button type="button" class="pixel-btn small ${this.shopTab === 'sell' ? '' : 'secondary'}" data-tab="sell">Jual Panen</button>
      </div>
      <div class="shop-list">
        ${this.shopTab === 'buy' ? buyRows : sellRows}
      </div>
      <div class="modal-footer">
        ${this.shopTab === 'sell' ? '<button type="button" class="pixel-btn small" data-action="sell-all">Jual Semua Panen</button>' : ''}
        <button type="button" class="pixel-btn small secondary" data-action="close">Tutup</button>
      </div>
    `;

    for (const tabBtn of box.querySelectorAll('[data-tab]')) {
      tabBtn.addEventListener('click', () => {
        this.shopTab = tabBtn.dataset.tab;
        this._renderShopContent(npc.id);
      });
    }
    for (const btn of box.querySelectorAll('[data-buy]')) {
      btn.addEventListener('click', () => this.shop.buyItem(btn.dataset.buy, 1));
    }
    for (const btn of box.querySelectorAll('[data-sell]')) {
      btn.addEventListener('click', () => this.shop.sellItem(btn.dataset.sell, 1));
    }
    const sellAll = box.querySelector('[data-action="sell-all"]');
    if (sellAll) {
      sellAll.addEventListener('click', () => this.shop.sellAllCrops(npc.sellIds));
    }
    box.querySelector('[data-action="close"]').addEventListener('click', () => this.close());
  }

  _renderSleepContent() {
    const d = this.state.data;
    this.modalBox.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">Rumah Joglo</h2>
      </div>
      <p class="npc-dialogue-text">
        Mau istirahat tidur sekarang untuk masuk ke <strong>Hari ${d.day + 1}</strong>?<br/><br/>
        • Tanaman yang sudah disiram akan tumbuh saat fajar.<br/>
        • Permainan otomatis disimpan ke perangkat ini.
      </p>
      <div class="modal-footer">
        <button type="button" class="pixel-btn small secondary" data-action="close">Batal</button>
        <button type="button" class="pixel-btn small" data-action="sleep">Tidur & Simpan</button>
      </div>
    `;
    this.modalBox.querySelector('[data-action="close"]').addEventListener('click', () => this.close());
    this.modalBox.querySelector('[data-action="sleep"]').addEventListener('click', () => {
      this.close();
      this.bus.emit('day:sleep');
    });
  }

  _renderPauseContent() {
    const s = this.state.data.stats;
    this.modalBox.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">Menu Desa</h2>
      </div>
      <div class="npc-dialogue-box" style="flex-direction:column;align-items:flex-start;gap:6px;">
        <p class="npc-dialogue-text"><strong>Hari:</strong> ${this.state.data.day} (${this.state.season})</p>
        <p class="npc-dialogue-text"><strong>Uang:</strong> ${formatRupiah(this.state.data.money)}</p>
        <p class="npc-dialogue-text"><strong>Statistik:</strong> ${s.planted} ditanam • ${s.harvested} dipanen</p>
        <p class="npc-dialogue-text" style="color:#6b4b2a;">
          Kontrol: WASD/Panah gerak • E/Space/Klik aksi • 1-6 pilih alat • Esc tutup menu
        </p>
      </div>
      <div class="modal-footer">
        <button type="button" class="pixel-btn small warn" data-action="reset">Reset Save</button>
        <button type="button" class="pixel-btn small secondary" data-action="edit-char">Ubah Karakter</button>
        <button type="button" class="pixel-btn small secondary" data-action="logout">Keluar Akun</button>
        <button type="button" class="pixel-btn small secondary" data-action="save">Simpan</button>
        <button type="button" class="pixel-btn small" data-action="close">Lanjutkan</button>
      </div>
    `;
    this.modalBox.querySelector('[data-action="close"]').addEventListener('click', () => this.close());
    this.modalBox.querySelector('[data-action="edit-char"]').addEventListener('click', () => {
      this.close();
      this.bus.emit('auth:editCharacter');
    });
    this.modalBox.querySelector('[data-action="logout"]').addEventListener('click', () => {
      this.close();
      this.bus.emit('auth:logout');
    });
    this.modalBox.querySelector('[data-action="save"]').addEventListener('click', () => {
      this.bus.emit('game:save');
    });
    this.modalBox.querySelector('[data-action="reset"]').addEventListener('click', () => {
      this.state.reset({ clearSave: true });
      this.close();
      this.state.data.started = true;
      this.bus.emit('farm:refreshAll');
      this.bus.emit('hud:update');
      this.bus.emit('toast:show', { text: 'Permainan direset ke Hari 1.', tone: 'warn' });
    });
  }

  _renderNpcContent(npcId) {
    const npc = NPCS[npcId];
    if (!npc) return;
    const greeting = pickGreeting(npc.id, this.state.data);
    this.modalBox.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">${npc.name}</h2>
        <span class="npc-meta">${npc.location}</span>
      </div>
      <div class="npc-dialogue-box">
        <img class="npc-portrait" src="${this.atlas.getDataUrl(npc.portrait)}" alt="${npc.name}" style="object-fit:contain;" />
        <div style="display:flex;flex-direction:column;gap:6px;">
          <div>${this._renderHeartsHtml(npc.id)}</div>
          <p class="npc-dialogue-text">"${greeting}"</p>
          <div class="npc-meta">${npc.role} • Favorit: ${npc.favorites}</div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="pixel-btn small" data-action="close">Sampai Jumpa</button>
      </div>
    `;
    this.modalBox.querySelector('[data-action="close"]').addEventListener('click', () => this.close());
  }

  _renderInventoryContent() {
    const d = this.state.data;
    const grid = buildBagGrid(d);
    const selIdx = this.selectedBagIndex;
    const selId = selIdx !== null ? grid[selIdx] : null;
    const selItem = selId ? ITEMS[selId] : null;

    const slotsHtml = grid
      .map((itemId, idx) => {
        const item = itemId ? ITEMS[itemId] : null;
        const count =
          item && (item.category === 'seed' || item.category === 'crop')
            ? d.inventory[itemId] || 0
            : null;
        return `
          <button
            type="button"
            class="inv-slot ${idx < HOTBAR_SIZE ? 'hotbar-row' : ''} ${selIdx === idx ? 'selected' : ''}"
            data-bag-idx="${idx}"
            title="${item ? item.name : `Slot ${idx + 1}`}"
          >
            ${item ? `<img src="${this.atlas.getDataUrl(item.icon)}" alt="${item.name}" />` : ''}
            ${
              itemId === 'watering_can'
                ? `<div class="slot-water-bar"><div class="slot-water-fill" style="width:${Math.round((d.water / d.maxWater) * 100)}%"></div></div>`
                : count !== null
                  ? `<span class="slot-count">${count}</span>`
                  : ''
            }
          </button>
        `;
      })
      .join('');

    const tooltipHtml = selItem
      ? `<strong>${selItem.name}</strong>${selItem.category === 'seed' || selItem.category === 'crop' ? ` (x${d.inventory[selId] || 0})` : ''}<br/>${selItem.description}<br/><span style="color:#7b4d22;">Klik slot lain untuk memindahkan/menukar posisi.</span>`
      : 'Klik item di dalam tas untuk melihat detail atau memindahkannya ke baris 1 (Hotbar).';

    this.modalBox.innerHTML = `
      <span class="wood-rivet tl"></span>
      <span class="wood-rivet tr"></span>
      <span class="wood-rivet bl"></span>
      <span class="wood-rivet br"></span>
      <div class="inv-plaque">TAS PENYIMPANAN</div>
      <button type="button" class="inv-close-x" data-action="close" aria-label="Tutup">X</button>
      <div class="inv-parchment">
        <div class="inv-grid">${slotsHtml}</div>
        <div class="inv-footer">
          <div class="inv-profile">
            <div class="inv-portrait-box">
              <img src="${this.atlas.getDataUrl('player_down_0')}" alt="${d.playerName || 'Petani'}" />
            </div>
            <div class="inv-name-plaque">
              <div class="inv-player-name">${d.playerName || 'Petani'}</div>
              <div class="inv-player-level">Level ${d.level || 1}</div>
            </div>
          </div>
          <div class="inv-tooltip">${tooltipHtml}</div>
          <div class="inv-gold-display">
            <span class="gold-coin"></span>
            <span>${formatRupiah(d.money)}</span>
          </div>
        </div>
      </div>
    `;

    this.modalBox.querySelector('[data-action="close"]').addEventListener('click', () => this.close());
    for (const btn of this.modalBox.querySelectorAll('[data-bag-idx]')) {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.bagIdx);
        if (this.selectedBagIndex === null) {
          if (grid[idx]) {
            this.selectedBagIndex = idx;
          }
        } else if (this.selectedBagIndex === idx) {
          this.selectedBagIndex = null;
        } else {
          // Tukar posisi kedua slot (swap) — baris pertama langsung sinkron ke Hotbar 12 slot & Box Alat!
          const a = this.selectedBagIndex;
          const tmp = grid[a];
          grid[a] = grid[idx];
          grid[idx] = tmp;
          this.state.data.bagSlots = grid;
          this.state.data.equippedTools = ALL_TOOL_IDS.filter((toolId) =>
            grid.slice(0, HOTBAR_SIZE).includes(toolId),
          );
          this.selectedBagIndex = null;
          this.bus.emit('hud:update');
          this.bus.emit('game:save', { silent: true });
        }
        this._renderInventoryContent();
      });
    }
  }

  _renderToolboxContent() {
    const equipped = new Set(this.state.data.equippedTools || []);
    const cards = ALL_TOOL_IDS.map((toolId) => {
      const item = ITEMS[toolId];
      const isEquipped = equipped.has(toolId);
      return `
        <div class="toolbox-item ${isEquipped ? 'equipped' : ''}">
          <div class="toolbox-icon-wrap">
            <img src="${this.atlas.getDataUrl(item.icon)}" alt="${item.name}" />
          </div>
          <div class="toolbox-info">
            <div class="shop-item-name">${item.name}</div>
            <div class="shop-item-desc">${item.description}</div>
            <div class="toolbox-status ${isEquipped ? 'on' : 'off'}">
              ${isEquipped ? 'Dibawa di Hotbar' : 'Tersimpan di Box'}
            </div>
          </div>
          <button
            type="button"
            class="pixel-btn small ${isEquipped ? 'secondary' : ''}"
            data-toggle-tool="${toolId}"
          >${isEquipped ? 'Simpan' : 'Bawa'}</button>
        </div>
      `;
    }).join('');

    this.modalBox.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">Box Alat (${equipped.size}/${ALL_TOOL_IDS.length} Dibawa)</h2>
        <button type="button" class="pixel-btn small warn" data-action="close">Tutup</button>
      </div>
      <div class="toolbox-grid">${cards}</div>
      <div class="modal-footer">
        <button type="button" class="pixel-btn small secondary" data-action="preset-farm">Preset Bertani</button>
        <button type="button" class="pixel-btn small" data-action="equip-all">Bawa Semua</button>
      </div>
    `;

    this.modalBox.querySelector('[data-action="close"]').addEventListener('click', () => this.close());
    this.modalBox.querySelector('[data-action="preset-farm"]').addEventListener('click', () => {
      this.state.data.equippedTools = [...DEFAULT_EQUIPPED_TOOLS];
      this.state.data.bagSlots = null;
      this.state.data.selectedSlot = 0;
      this.bus.emit('hud:update');
      this.bus.emit('game:save', { silent: true });
      this._renderToolboxContent();
    });
    this.modalBox.querySelector('[data-action="equip-all"]').addEventListener('click', () => {
      this.state.data.equippedTools = [...ALL_TOOL_IDS];
      this.state.data.bagSlots = null;
      this.bus.emit('hud:update');
      this.bus.emit('game:save', { silent: true });
      this._renderToolboxContent();
    });
    for (const btn of this.modalBox.querySelectorAll('[data-toggle-tool]')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleTool;
        const list = [...(this.state.data.equippedTools || [])];
        const idx = list.indexOf(id);
        if (idx >= 0) {
          list.splice(idx, 1);
        } else {
          list.push(id);
        }
        // Urutkan sesuai daftar standar alat agar hotbar rapi
        this.state.data.equippedTools = ALL_TOOL_IDS.filter((t) => list.includes(t));
        this.state.data.bagSlots = null;
        this.bus.emit('hud:update');
        this.bus.emit('game:save', { silent: true });
        this._renderToolboxContent();
      });
    }
  }

  _renderSocialContent() {
    const rows = NPC_LIST.map((npc) => {
      const rel = this.state.getRelationship(npc.id);
      const hearts = this.state.getNpcHearts(npc.id);
      return `
        <div class="shop-item">
          <div class="shop-item-left">
            <img src="${this.atlas.getDataUrl(npc.portrait)}" alt="${npc.name}" style="object-fit:contain;background:#e6d4ab;border:2px solid #3b2314;" />
            <div class="shop-item-info">
              <div class="shop-item-name">${npc.name} <span class="npc-meta">• ${npc.role}</span></div>
              <div>${this._renderHeartsHtml(npc.id)} <span class="npc-meta">(${hearts}/${MAX_HEARTS} • ${rel.points} poin)</span></div>
              <div class="npc-meta">Wilayah: ${npc.location} • Suka: ${npc.favorites}</div>
            </div>
          </div>
          <div class="shop-item-actions">
            <span class="npc-meta">${rel.talkedToday ? 'Sudah disapa' : 'Belum disapa'}</span>
          </div>
        </div>
      `;
    }).join('');

    this.modalBox.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">Warga Nusantara (${NPC_LIST.length})</h2>
        <button type="button" class="pixel-btn small warn" data-action="close">Tutup</button>
      </div>
      <div class="shop-list">${rows}</div>
      <p class="npc-meta" style="text-align:center;">
        Sapa warga setiap hari untuk meningkatkan hati persahabatan (gaya Stardew Valley).
      </p>
    `;
    this.modalBox.querySelector('[data-action="close"]').addEventListener('click', () => this.close());
  }

  _renderMapContent() {
    const currentId = this.state.data.currentZone || 'rumah';
    const pins = ZONE_ORDER.map((id) => {
      const z = ZONES[id];
      const isHere = id === currentId;
      return `
        <button
          type="button"
          class="map-zone-pin ${isHere ? 'current' : ''}"
          style="left:${z.mapPos.x}%;top:${z.mapPos.y}%;"
          data-zone="${z.id}"
          title="${z.name} — ${z.subtitle}"
        >
          <span>${z.shortName}</span>
          ${isHere ? '<span class="map-pin-badge">Lokasi Kamu</span>' : ''}
        </button>
      `;
    }).join('');

    this.modalBox.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">Peta Kepulauan Nusantara</h2>
        <button type="button" class="pixel-btn small warn" data-action="close">Tutup (X)</button>
      </div>
      <div class="world-map-stage">
        <img class="world-map-img" src="./assets/world_map.jpg" alt="Peta Kepulauan Nusantara" />
        ${pins}
      </div>
      <p class="npc-dialogue-text" style="text-align:center;">
        Klik salah satu wilayah di atas untuk berpindah cepat (tiap wilayah dimuat terpisah agar game tetap ringan).
      </p>
    `;

    this.modalBox.querySelector('[data-action="close"]').addEventListener('click', () => this.close());
    for (const btn of this.modalBox.querySelectorAll('[data-zone]')) {
      btn.addEventListener('click', () => {
        const targetZone = btn.dataset.zone;
        if (targetZone === currentId) {
          this.close();
          return;
        }
        this.bus.emit('zone:travel', { targetZone });
      });
    }
  }

  showZoneLoading(zone) {
    this.hideCurtain();
    const el = document.createElement('div');
    el.className = 'day-curtain';
    el.innerHTML = `
      <p style="color:#d9bc7a;font-size:9px;">MEMUAT WILAYAH</p>
      <h2>${zone.shortName}</h2>
      <p>${zone.loadingTip}</p>
      <div class="zone-progress-bar">
        <div class="zone-progress-fill"></div>
      </div>
    `;
    this.curtainEl = el;
    this.root.appendChild(el);
  }

  showCurtain({ day, season, weather, auto }) {
    this.hideCurtain();
    const el = document.createElement('div');
    el.className = 'day-curtain';
    el.innerHTML = `
      <h2>Hari ${day}</h2>
      <p>Musim ${season} • Cuaca: ${weather === 'rain' ? 'Hujan (Lahan tersiram otomatis!)' : 'Cerah'}</p>
      ${auto ? '<p style="color:#ffd166;">Kamu tertidur karena sudah larut malam.</p>' : ''}
    `;
    this.curtainEl = el;
    this.root.appendChild(el);
  }

  hideCurtain() {
    if (this.curtainEl) {
      this.curtainEl.remove();
      this.curtainEl = null;
    }
  }
}
