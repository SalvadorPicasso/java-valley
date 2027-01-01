import { CROPS, isCropMature } from '../data/crops.js';
import { getDisplayHotbar, ITEMS } from '../data/items.js';

export class FarmingSystem {
  constructor({ bus, state, world }) {
    this.bus = bus;
    this.state = state;
    this.world = world;
  }

  init() {
    this.bus.on('action:interact', (payload) => this.handleInteract(payload));
    this.bus.on('day:advance', ({ weather }) => this.advanceDay(weather));
  }

  getSelectedItemId() {
    const slots = getDisplayHotbar(this.state.data);
    return slots[this.state.data.selectedSlot] || null;
  }

  handleInteract({ overrideTile } = {}) {
    const player = this.state.data.player;
    const target = overrideTile || player.targetTile;
    if (!target) return;

    // 1. Cek interaksi objek desa (Joglo, Warung Bu Sari, Sumur)
    const interactable =
      this.world.getInteractable(target.x, target.z) ||
      this.world.findNearbyInteractable(player.x, player.z, target);

    if (interactable) {
      if (interactable.kind === 'portal' && interactable.portal) {
        this.bus.emit('zone:travel', {
          targetZone: interactable.portal.targetZone,
          targetSpawn: interactable.portal.targetSpawn,
        });
        return;
      }
      if (interactable.kind === 'info') {
        this.bus.emit('toast:show', {
          text: interactable.message || interactable.label,
          tone: 'info',
        });
        return;
      }
      if (interactable.kind === 'joglo_door') {
        this.bus.emit('modal:open', { type: 'sleep' });
        return;
      }
      if (interactable.kind === 'shop') {
        this.bus.emit('modal:open', { type: 'shop', npcId: interactable.npcId });
        return;
      }
      if (interactable.kind === 'npc') {
        this.bus.emit('modal:open', { type: 'npc', npcId: interactable.npcId });
        return;
      }
      if (interactable.kind === 'toolbox') {
        this.bus.emit('modal:open', { type: 'toolbox' });
        return;
      }
      if (interactable.kind === 'well') {
        this.refillWater(target);
        return;
      }
    }

    // 2. Cek panen langsung jika menghadap tanaman matang
    const tileState = this.state.getFarmTile(target.x, target.z);
    if (tileState?.crop && isCropMature(tileState.crop)) {
      this.harvest(target.x, target.z, tileState);
      return;
    }

    // 3. Jalankan alat / bibit yang sedang aktif di hotbar
    const selectedId = this.getSelectedItemId();
    const item = ITEMS[selectedId];
    if (!item) return;

    if (selectedId === 'hoe') {
      this.useHoe(target.x, target.z, tileState);
    } else if (selectedId === 'watering_can') {
      this.useWateringCan(target.x, target.z, tileState);
    } else if (selectedId === 'scythe') {
      this.useScythe(target.x, target.z, tileState);
    } else if (selectedId === 'axe') {
      this.bus.emit('floating:show', {
        x: target.x + 0.5,
        y: 0.95,
        z: target.z + 0.5,
        text: 'Kapak siap!',
      });
      this.bus.emit('toast:show', {
        text: 'Kapak siap digunakan untuk menebang kayu saat fitur Hutan dibuka.',
        tone: 'info',
      });
    } else if (selectedId === 'pickaxe') {
      this.bus.emit('floating:show', {
        x: target.x + 0.5,
        y: 0.95,
        z: target.z + 0.5,
        text: 'Beliung siap!',
      });
      this.bus.emit('toast:show', {
        text: 'Bawa Beliung ke Gua Gunung Merapi untuk menambang bijih!',
        tone: 'info',
      });
    } else if (selectedId === 'fishing_rod') {
      const code = this.world.getTileCode(target.x, target.z);
      if (code === 'w' || code === 'o') {
        this.bus.emit('floating:show', {
          x: target.x + 0.5,
          y: 0.95,
          z: target.z + 0.5,
          text: 'Melempar kail...',
        });
        this.bus.emit('toast:show', {
          text: 'Air tenang! Sistem minigame memancing ikan bisa ditambahkan di sini.',
          tone: 'success',
        });
      } else {
        this.bus.emit('toast:show', {
          text: 'Arahkan Pancingan ke sungai atau Dermaga Pantai Nelayan.',
          tone: 'warn',
        });
      }
    } else if (item.category === 'seed') {
      this.plantSeed(target.x, target.z, tileState, item);
    }
  }

  useScythe(tx, tz, tileState) {
    if (tileState?.crop && isCropMature(tileState.crop)) {
      this.harvest(tx, tz, tileState);
      return;
    }
    this.bus.emit('floating:show', {
      x: tx + 0.5,
      y: 0.9,
      z: tz + 0.5,
      text: 'Sabet arit!',
    });
  }

  refillWater(target) {
    this.state.data.water = this.state.data.maxWater;
    this.bus.emit('sound:play', { id: 'water_refill' });
    this.bus.emit('floating:show', {
      x: target.x + 0.5,
      y: 1.4,
      z: target.z + 0.5,
      text: 'Air Penuh!',
    });
    this.bus.emit('toast:show', { text: 'Gembor air diisi penuh dari Sumur Batu.', tone: 'success' });
    this.bus.emit('hud:update');
  }

  useHoe(tx, tz, tileState) {
    if (!this.world.isFarmable(tx, tz)) {
      this.bus.emit('floating:show', {
        x: tx + 0.5,
        y: 0.9,
        z: tz + 0.5,
        text: 'Bukan lahan sawah',
        tone: 'warn',
      });
      return;
    }
    if (tileState?.tilled) {
      return;
    }
    const isRain = this.state.data.weather === 'rain';
    this.state.setFarmTile(tx, tz, {
      tilled: true,
      watered: isRain,
      crop: null,
    });
    this.bus.emit('tile:changed', { x: tx, z: tz });
    this.bus.emit('sound:play', { id: 'hoe' });
    this.bus.emit('floating:show', {
      x: tx + 0.5,
      y: 0.85,
      z: tz + 0.5,
      text: isRain ? 'Dicangkul (Basah)' : 'Dicangkul!',
    });
  }

  useWateringCan(tx, tz, tileState) {
    // Izinkan isi air langsung dari tepi sungai juga
    const code = this.world.getTileCode(tx, tz);
    if (code === 'w' || code === '~') {
      this.refillWater({ x: tx, z: tz });
      return;
    }
    if (!tileState?.tilled) {
      this.bus.emit('floating:show', {
        x: tx + 0.5,
        y: 0.9,
        z: tz + 0.5,
        text: 'Cangkul dulu',
        tone: 'warn',
      });
      return;
    }
    if (this.state.data.water <= 0) {
      this.bus.emit('toast:show', {
        text: 'Air habis! Isi ulang di Sumur Batu sebelah kanan kebun.',
        tone: 'warn',
      });
      return;
    }
    if (tileState.watered) return;

    tileState.watered = true;
    this.state.data.water -= 1;
    this.bus.emit('tile:changed', { x: tx, z: tz });
    this.bus.emit('sound:play', { id: 'water' });
    this.bus.emit('floating:show', {
      x: tx + 0.5,
      y: 0.9,
      z: tz + 0.5,
      text: 'Disiram!',
    });
    this.bus.emit('hud:update');
  }

  plantSeed(tx, tz, tileState, seedItem) {
    if (!tileState?.tilled) {
      this.bus.emit('floating:show', {
        x: tx + 0.5,
        y: 0.9,
        z: tz + 0.5,
        text: 'Cangkul tanah dulu!',
        tone: 'warn',
      });
      return;
    }
    if (tileState.crop) {
      return;
    }
    const count = this.state.data.inventory[seedItem.id] || 0;
    if (count <= 0) {
      this.bus.emit('toast:show', {
        text: `${seedItem.name} habis. Beli lagi di Warung Bu Sari.`,
        tone: 'warn',
      });
      return;
    }

    this.state.data.inventory[seedItem.id] = count - 1;
    tileState.crop = {
      id: seedItem.cropId,
      daysGrown: 0,
    };
    this.state.data.stats.planted += 1;
    const lvl = this.state.addXp(10);
    if (lvl.leveledUp) {
      this.bus.emit('toast:show', { text: `Naik Level! Petani Level ${lvl.level}!`, tone: 'success' });
    }
    this.bus.emit('tile:changed', { x: tx, z: tz });
    this.bus.emit('sound:play', { id: 'plant' });
    this.bus.emit('floating:show', {
      x: tx + 0.5,
      y: 0.95,
      z: tz + 0.5,
      text: `Tanam ${CROPS[seedItem.cropId].name}`,
    });
    this.bus.emit('hud:update');
  }

  harvest(tx, tz, tileState) {
    const cropDef = CROPS[tileState.crop.id];
    if (!cropDef) return;
    this.state.data.inventory[cropDef.harvestId] =
      (this.state.data.inventory[cropDef.harvestId] || 0) + 1;
    this.state.data.stats.harvested += 1;
    const lvl = this.state.addXp(20);
    if (lvl.leveledUp) {
      this.bus.emit('toast:show', { text: `Naik Level! Petani Level ${lvl.level}!`, tone: 'success' });
    }
    tileState.crop = null;
    this.bus.emit('tile:changed', { x: tx, z: tz });
    this.bus.emit('sound:play', { id: 'harvest' });
    this.bus.emit('floating:show', {
      x: tx + 0.5,
      y: 1.05,
      z: tz + 0.5,
      text: `+1 ${cropDef.name}`,
      tone: 'money',
    });
    this.bus.emit('toast:show', {
      text: `Panen ${cropDef.name}! Jual ke Warung Bu Sari.`,
      tone: 'success',
    });
    this.bus.emit('hud:update');
  }

  advanceDay(newWeather) {
    this.state.resetDailySocial();
    for (const tile of Object.values(this.state.data.farmTiles)) {
      if (tile.crop && tile.watered) {
        const def = CROPS[tile.crop.id];
        if (def && tile.crop.daysGrown < def.daysToGrow) {
          tile.crop.daysGrown += 1;
        }
      }
      if (tile.tilled) {
        tile.watered = newWeather === 'rain';
      }
    }
    this.bus.emit('farm:refreshAll');
  }
}
