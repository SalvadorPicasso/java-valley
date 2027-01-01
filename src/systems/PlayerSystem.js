const MOVE_SPEED = 4.6;

export class PlayerSystem {
  constructor({ bus, state, input, world, zoneManager }) {
    this.bus = bus;
    this.state = state;
    this.input = input;
    this.world = world;
    this.zoneManager = zoneManager;
  }

  update(dt, { active }) {
    const player = this.state.data.player;
    if (!active || this.zoneManager?.loading) {
      player.moving = false;
      return;
    }

    const move = this.input.getMoveVector();
    if (move.x !== 0 || move.z !== 0) {
      player.moving = true;
      player.animTime += dt;

      if (Math.abs(move.x) > Math.abs(move.z)) {
        player.facing = move.x > 0 ? 'right' : 'left';
      } else {
        player.facing = move.z > 0 ? 'down' : 'up';
      }

      const nextX = player.x + move.x * MOVE_SPEED * dt;
      if (this.world.isWalkable(nextX, player.z)) {
        player.x = nextX;
      }
      const nextZ = player.z + move.z * MOVE_SPEED * dt;
      if (this.world.isWalkable(player.x, nextZ)) {
        player.z = nextZ;
      }

      // Cek otomatis apakah pemain menginjak portal pindah zona di tepi peta
      if (this.zoneManager && this.zoneManager.cooldown <= 0) {
        const portal = this.world.getPortalAt(Math.floor(player.x), Math.floor(player.z));
        if (portal) {
          this.bus.emit('zone:travel', {
            targetZone: portal.targetZone,
            targetSpawn: portal.targetSpawn,
          });
          return;
        }
      }
    } else {
      player.moving = false;
      player.animTime = 0;
    }

    player.targetTile = this.computeTargetTile();
  }

  computeTargetTile() {
    const player = this.state.data.player;
    const baseTx = Math.floor(player.x);
    const baseTz = Math.floor(player.z);
    if (player.facing === 'up') return { x: baseTx, z: baseTz - 1 };
    if (player.facing === 'down') return { x: baseTx, z: baseTz + 1 };
    if (player.facing === 'left') return { x: baseTx - 1, z: baseTz };
    return { x: baseTx + 1, z: baseTz };
  }
}
