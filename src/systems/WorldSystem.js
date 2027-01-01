import { ZONES } from '../data/zones.js';

export class WorldSystem {
  constructor() {
    this.zoneId = 'rumah';
    this.zone = ZONES.rumah;
    this.tiles = [];
    this.width = 0;
    this.height = 0;
    this.blocked = new Set();
    this.interactables = new Map();
    this.portals = new Map();
    this.loadZone('rumah');
  }

  loadZone(zoneId) {
    const zone = ZONES[zoneId] || ZONES.rumah;
    this.zoneId = zone.id;
    this.zone = zone;
    this.tiles = zone.rows.map((r) => r.split(''));
    this.height = this.tiles.length;
    this.width = this.tiles[0]?.length || 0;
    this.blocked.clear();
    this.interactables.clear();
    this.portals.clear();

    for (const obj of zone.objects || []) {
      if (obj.collider) {
        for (let z = obj.collider.minZ; z <= obj.collider.maxZ; z++) {
          for (let x = obj.collider.minX; x <= obj.collider.maxX; x++) {
            this.blocked.add(`${x},${z}`);
          }
        }
      }
      if (obj.interact) {
        for (const tile of obj.interact.tiles) {
          this.interactables.set(`${tile.x},${tile.z}`, obj.interact);
        }
      }
    }

    for (const portal of zone.portals || []) {
      for (const tile of portal.tiles) {
        this.portals.set(`${tile.x},${tile.z}`, portal);
      }
    }
    return zone;
  }

  getTileCode(tx, tz) {
    if (tx < 0 || tz < 0 || tx >= this.width || tz >= this.height) return null;
    return this.tiles[tz][tx];
  }

  isFarmable(tx, tz) {
    if (!this.zone.isFarmZone) return false;
    const code = this.getTileCode(tx, tz);
    return code === 'f' && !this.blocked.has(`${tx},${tz}`);
  }

  isTileBlocked(tx, tz) {
    const code = this.getTileCode(tx, tz);
    if (!code) return true;
    if (code === 'w' || code === 'o' || code === 'a') return true;
    return this.blocked.has(`${tx},${tz}`);
  }

  isWalkable(wx, wz, radius = 0.28) {
    const samples = [
      [wx - radius, wz - radius * 0.6],
      [wx + radius, wz - radius * 0.6],
      [wx - radius, wz + radius * 0.5],
      [wx + radius, wz + radius * 0.5],
    ];
    for (const [sx, sz] of samples) {
      if (sx < 0.35 || sz < 0.35 || sx > this.width - 0.35 || sz > this.height - 0.35) {
        return false;
      }
      if (this.isTileBlocked(Math.floor(sx), Math.floor(sz))) {
        return false;
      }
    }
    return true;
  }

  getPortalAt(tx, tz) {
    return this.portals.get(`${tx},${tz}`) || null;
  }

  getInteractable(tx, tz) {
    return this.interactables.get(`${tx},${tz}`) || null;
  }

  findNearbyInteractable(px, pz, targetTile) {
    if (targetTile) {
      const direct = this.getInteractable(targetTile.x, targetTile.z);
      if (direct) return direct;
      const portal = this.getPortalAt(targetTile.x, targetTile.z);
      if (portal) return { kind: 'portal', portal, label: portal.label };
    }
    const ptx = Math.floor(px);
    const ptz = Math.floor(pz);
    const offsets = [
      [0, 0],
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ];
    for (const [ox, oz] of offsets) {
      const found = this.getInteractable(ptx + ox, ptz + oz);
      if (found) return found;
      const pFound = this.getPortalAt(ptx + ox, ptz + oz);
      if (pFound) return { kind: 'portal', portal: pFound, label: pFound.label };
    }
    return null;
  }
}
