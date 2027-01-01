import { SEASONS } from '../core/GameState.js';

const GAME_MINUTES_PER_REAL_SECOND = 1.4; // ~1,5-2 menit per hari (18 jam aktif)
const DAYS_PER_SEASON = 14;

export class TimeWeatherSystem {
  constructor({ bus, state }) {
    this.bus = bus;
    this.state = state;
    this.lastDisplayTenMin = -1;
    this.sleeping = false;
  }

  init() {
    this.bus.on('day:sleep', () => this.sleep());
  }

  update(dt, { active }) {
    if (!active || this.sleeping) return;
    this.state.data.minute += dt * GAME_MINUTES_PER_REAL_SECOND;

    const bucket = Math.floor(this.state.data.minute / 10);
    if (bucket !== this.lastDisplayTenMin) {
      this.lastDisplayTenMin = bucket;
      this.bus.emit('hud:update');
    }

    // Lewat pukul 24:00 -> otomatis istirahat & ganti hari
    if (this.state.data.minute >= 24 * 60) {
      this.sleep({ auto: true });
    }
  }

  sleep({ auto = false } = {}) {
    if (this.sleeping) return;
    this.sleeping = true;

    const prevDay = this.state.data.day;
    const nextDay = prevDay + 1;
    const seasonIndex = Math.floor((nextDay - 1) / DAYS_PER_SEASON) % SEASONS.length;
    const rainChance = SEASONS[seasonIndex] === 'Hujan' ? 0.58 : 0.24;
    const nextWeather = Math.random() < rainChance ? 'rain' : 'sunny';

    this.state.data.day = nextDay;
    this.state.data.seasonIndex = seasonIndex;
    this.state.data.minute = 6 * 60;
    this.state.data.weather = nextWeather;
    this.state.data.currentZone = 'rumah';
    // Posisikan pemain di depan pintu Joglo saat bangun pagi
    this.state.data.player.x = 6.2;
    this.state.data.player.z = 4.9;
    this.state.data.player.facing = 'down';
    this.lastDisplayTenMin = -1;

    this.bus.emit('zone:travel', {
      targetZone: 'rumah',
      targetSpawn: { x: 6.2, z: 4.9, facing: 'down' },
      instant: true,
    });
    this.bus.emit('day:advance', { day: nextDay, weather: nextWeather, auto });
    this.bus.emit('game:save', { silent: true });
    this.bus.emit('curtain:show', {
      day: nextDay,
      season: SEASONS[seasonIndex],
      weather: nextWeather,
      auto,
    });
    this.bus.emit('hud:update');

    window.setTimeout(() => {
      this.sleeping = false;
      this.bus.emit('curtain:hide');
    }, 1850);
  }
}
