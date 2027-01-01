import { EventBus } from './core/EventBus.js';
import { AuthSystem } from './core/AuthSystem.js';
import { GameState } from './core/GameState.js';
import { GameEngine } from './core/GameEngine.js';
import { SpriteAtlas } from './assets/spriteAtlas.js';
import { SceneRenderer } from './renderer/SceneRenderer.js';
import { InputSystem } from './systems/InputSystem.js';
import { WorldSystem } from './systems/WorldSystem.js';
import { PlayerSystem } from './systems/PlayerSystem.js';
import { FarmingSystem } from './systems/FarmingSystem.js';
import { TimeWeatherSystem } from './systems/TimeWeatherSystem.js';
import { NpcShopSystem } from './systems/NpcShopSystem.js';
import { CameraSystem } from './systems/CameraSystem.js';
import { ZoneManager } from './systems/ZoneManager.js';
import { HudUI } from './ui/HudUI.js';
import { ModalUI } from './ui/ModalUI.js';
import { AuthCharacterUI } from './ui/AuthCharacterUI.js';

async function bootstrap() {
  const gameRoot = document.getElementById('game-root');
  const uiRoot = document.getElementById('ui-root');

  const bus = new EventBus();
  const auth = new AuthSystem();
  const state = new GameState();
  const atlas = new SpriteAtlas();

  // Muat seluruh sprite 16-bit cozy high-detail SEBELUM membangun scene & HUD
  await atlas.loadHighDetailSprites();

  const renderer = new SceneRenderer({ container: gameRoot, bus, state, atlas });

  const world = new WorldSystem();
  const input = new InputSystem({ bus, state, renderer });
  const camera = new CameraSystem({ state, renderer, world });
  const zoneManager = new ZoneManager({ bus, state, world, renderer, camera });
  const player = new PlayerSystem({ bus, state, input, world, zoneManager });
  const farming = new FarmingSystem({ bus, state, world });
  const timeWeather = new TimeWeatherSystem({ bus, state });
  const shop = new NpcShopSystem({ bus, state });

  // Muat zona awal ('rumah') sebagai latar belakang hidup saat login
  zoneManager.travelTo({ targetZone: state.data.currentZone || 'rumah', instant: true });

  const hud = new HudUI({ root: uiRoot, bus, state, atlas, renderer, world, input });
  const modal = new ModalUI({ root: uiRoot, bus, state, atlas, shop });

  const authUI = new AuthCharacterUI({
    root: uiRoot,
    auth,
    atlas,
    bus,
    onEnterGame: ({ user, appearance, isEdit }) => {
      atlas.applyPlayerAppearance(appearance);
      if (renderer.playerMesh) {
        renderer.playerMesh.material.map = atlas.getTexture('player_down_0');
        renderer.playerMesh.material.needsUpdate = true;
      }
      if (isEdit) {
        state.data.playerName = appearance.name;
        state.save();
        bus.emit('hud:update');
        bus.emit('toast:show', {
          text: `Karakter ${appearance.name} diperbarui!`,
          tone: 'success',
        });
        return;
      }

      // Muat save khusus akun tersebut (jika ada)
      state.setAccount(user.username);
      const loaded = state.load();
      if (!loaded) {
        state.reset({ clearSave: false });
      }
      state.data.playerName = appearance.name;
      state.data.started = true;
      zoneManager.travelTo({
        targetZone: state.data.currentZone || 'rumah',
        targetSpawn: loaded ? state.data.player : null,
        instant: true,
      });
      bus.emit('game:started', { loaded });
      bus.emit('hud:update');
      bus.emit('toast:show', {
        text: loaded
          ? `Selamat datang kembali, ${appearance.name}!`
          : `Selamat datang di Java Valley, ${appearance.name}!`,
        tone: 'success',
      });
    },
  });

  // Saat "Lanjutkan" memuat save lama, pindah ke zona yang tersimpan
  bus.on('game:started', ({ loaded }) => {
    if (loaded) {
      zoneManager.travelTo({
        targetZone: state.data.currentZone || 'rumah',
        targetSpawn: state.data.player,
        instant: true,
      });
    } else {
      zoneManager.travelTo({
        targetZone: 'rumah',
        instant: true,
      });
    }
  });

  bus.on('auth:editCharacter', () => {
    const user = auth.getCurrentUser();
    if (user) {
      state.data.modalOpen = { type: 'customizer' };
      authUI.showCharacterScreen({ user, isEdit: true });
    }
  });

  bus.on('auth:logout', () => {
    state.save();
    state.data.started = false;
    auth.logout();
    hud.update();
    authUI.showAuthScreen();
  });

  // Simpan permainan lewat EventBus
  bus.on('game:save', ({ silent = false } = {}) => {
    const ok = state.save();
    if (!silent) {
      bus.emit('toast:show', {
        text: ok ? 'Permainan tersimpan!' : 'Gagal menyimpan permainan.',
        tone: ok ? 'success' : 'warn',
      });
    }
  });

  // Hook stub untuk audio chiptune gamelan/SFX pada iterasi berikutnya
  bus.on('sound:play', () => {});

  const promptUpdater = {
    update: () => hud.updateContextPrompt(),
  };

  const engine = new GameEngine({
    bus,
    state,
    renderer,
    systems: [input, zoneManager, player, farming, timeWeather, camera, promptUpdater],
  });

  engine.init();
  engine.start();

  // Skenario awal: cek sesi login -> jika belum login tampilkan Login/Registrasi;
  // jika sudah login langsung buka Tab Karakter untuk kustomisasi / konfirmasi nama!
  const currentUser = auth.getCurrentUser();
  if (currentUser) {
    authUI.showCharacterScreen({ user: currentUser, isEdit: false });
  } else {
    authUI.showAuthScreen();
  }

  // Referensi ringan untuk inspeksi/ekspansi di browser console
  window.__JAVA_VALLEY__ = { bus, auth, authUI, state, world, zoneManager, farming, shop, timeWeather, renderer, modal, atlas };
}

bootstrap();
