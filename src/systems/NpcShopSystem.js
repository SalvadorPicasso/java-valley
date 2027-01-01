import { ITEMS } from '../data/items.js';
import { formatRupiah } from '../core/GameState.js';

export class NpcShopSystem {
  constructor({ bus, state }) {
    this.bus = bus;
    this.state = state;
  }

  buyItem(itemId, qty = 1) {
    const item = ITEMS[itemId];
    if (!item || !item.buyPrice) return false;
    const total = item.buyPrice * qty;
    if (this.state.data.money < total) {
      this.bus.emit('toast:show', { text: 'Uang tidak cukup!', tone: 'warn' });
      return false;
    }
    this.state.data.money -= total;
    this.state.data.inventory[itemId] = (this.state.data.inventory[itemId] || 0) + qty;
    this.bus.emit('sound:play', { id: 'buy' });
    this.bus.emit('toast:show', {
      text: `Beli ${qty} ${item.name} (-${formatRupiah(total)})`,
      tone: 'success',
    });
    this.bus.emit('hud:update');
    return true;
  }

  sellItem(itemId, qty = 1) {
    const item = ITEMS[itemId];
    if (!item || !item.sellPrice) return false;
    const owned = this.state.data.inventory[itemId] || 0;
    const sellQty = Math.min(owned, qty);
    if (sellQty <= 0) return false;

    const total = item.sellPrice * sellQty;
    this.state.data.inventory[itemId] = owned - sellQty;
    this.state.data.money += total;
    this.state.data.stats.earned += total;
    this.bus.emit('sound:play', { id: 'coin' });
    this.bus.emit('toast:show', {
      text: `Terjual ${sellQty} ${item.name} (+${formatRupiah(total)})`,
      tone: 'success',
    });
    this.bus.emit('hud:update');
    return true;
  }

  sellAllCrops(cropIds) {
    let earned = 0;
    let soldCount = 0;
    for (const id of cropIds) {
      const item = ITEMS[id];
      const owned = this.state.data.inventory[id] || 0;
      if (item?.sellPrice && owned > 0) {
        earned += item.sellPrice * owned;
        soldCount += owned;
        this.state.data.inventory[id] = 0;
      }
    }
    if (soldCount === 0) {
      this.bus.emit('toast:show', { text: 'Belum ada hasil panen untuk dijual.', tone: 'warn' });
      return false;
    }
    this.state.data.money += earned;
    this.state.data.stats.earned += earned;
    this.bus.emit('sound:play', { id: 'coin' });
    this.bus.emit('toast:show', {
      text: `Semua panen (${soldCount}) terjual +${formatRupiah(earned)}!`,
      tone: 'success',
    });
    this.bus.emit('hud:update');
    return true;
  }
}
