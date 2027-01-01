import * as THREE from 'three';
import { getCropStage, isCropMature } from '../data/crops.js';

const CAMERA_TILT = -0.62;
const CAM_OFFSET_Y = 12.2;
const CAM_OFFSET_Z = 15.8;

export class SceneRenderer {
  constructor({ container, bus, state, atlas }) {
    this.container = container;
    this.bus = bus;
    this.state = state;
    this.atlas = atlas;

    this.zone = null;
    this.zoneWidth = 24;
    this.zoneHeight = 18;
    this.zoneGroup = new THREE.Group();

    this.tileMeshes = new Map();
    this.cropMeshes = new Map();
    this.animalEntries = [];
    this.waterTiles = [];
    this.oceanTiles = [];
    this.onsenTiles = [];
    this.torchSprites = [];
    this.torchLights = [];
    this.portalMarkers = [];
    this.animatedProps = [];
    this.splashDrops = [];
    this.rainPoints = null;

    this.animClock = 0;
    this.waterFrame = 0;
    this.torchFrame = 0;
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.frustumSize = 14.2;
    this._initScene();
    this._bindEvents();
  }

  _initScene() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7bc9f0');
    this.scene.fog = new THREE.FogExp2('#8fd0f2', 0.004);

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.camera = new THREE.OrthographicCamera(
      (-this.frustumSize * aspect) / 2,
      (this.frustumSize * aspect) / 2,
      this.frustumSize / 2,
      -this.frustumSize / 2,
      0.1,
      100,
    );
    this.camTarget = new THREE.Vector3(this.state.data.player.x, 0, this.state.data.player.z);
    this._applyCameraPosition();

    this.hemiLight = new THREE.HemisphereLight('#fffbf0', '#5b8a42', 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff6dc', 1.05);
    this.sunLight.position.set(14, 22, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = -22;
    this.sunLight.shadow.camera.right = 22;
    this.sunLight.shadow.camera.top = 22;
    this.sunLight.shadow.camera.bottom = -22;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 60;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.scene.add(this.zoneGroup);
    this._buildPlayer();
    this._buildTargetCursor();
    this._buildRain();
  }

  _bindEvents() {
    this.bus.on('tile:changed', ({ x, z }) => this.refreshFarmTile(x, z));
    this.bus.on('farm:refreshAll', () => this.refreshAllFarmTiles());
    this.bus.on('day:advance', () => this.refreshAllFarmTiles());
    this.bus.on('floating:show', (p) => {
      if (p.text === 'Disiram!' || p.text === 'Air Penuh!') {
        this.spawnWaterSplash(p.x, p.z);
      }
    });
  }

  // Bersihkan seluruh mesh, geometry, & material zona sebelumnya agar RAM/GPU tetap ringan
  clearZone() {
    this.zoneGroup.traverse((child) => {
      if (child.isMesh || child.isLine || child.isPoints) {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      }
    });
    while (this.zoneGroup.children.length > 0) {
      this.zoneGroup.remove(this.zoneGroup.children[0]);
    }
    this.tileMeshes.clear();
    this.cropMeshes.clear();
    this.animalEntries = [];
    this.waterTiles = [];
    this.oceanTiles = [];
    this.onsenTiles = [];
    this.torchSprites = [];
    this.torchLights = [];
    this.portalMarkers = [];
    this.animatedProps = [];
  }

  loadZone(zone) {
    this.clearZone();
    this.zone = zone;
    const rows = zone.rows.map((r) => r.split(''));
    this.zoneHeight = rows.length;
    this.zoneWidth = rows[0]?.length || 0;
    this.sunLight.target.position.set(this.zoneWidth / 2, 0, this.zoneHeight / 2);

    this._buildTerrain(rows, zone);
    if (zone.isFarmZone) {
      this._buildFarmCobbleBorder();
    }
    this._buildWorldObjects(zone.objects || []);
    this._buildPortalMarkers(zone.portals || []);
    this._buildAmbientAnimals(zone.animals || []);
    if (zone.isFarmZone) {
      this.refreshAllFarmTiles();
    }
  }

  _getSpriteAspect(texName) {
    const tex = this.atlas.getTexture(texName);
    const img = tex?.image;
    if (img && img.width > 0 && img.height > 0) {
      return img.width / img.height;
    }
    return 1;
  }

  _createBillboard(texture, width, height) {
    const geo = new THREE.PlaneGeometry(width, height);
    geo.translate(0, height / 2, 0);
    const mat = new THREE.MeshStandardMaterial({
      map: texture,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.96,
      metalness: 0.0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = CAMERA_TILT;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    return mesh;
  }

  _createGroundShadow(radiusX, radiusZ = radiusX * 0.55) {
    const geo = new THREE.CircleGeometry(1, 16);
    geo.rotateX(-Math.PI / 2);
    geo.scale(radiusX, 1, radiusZ);
    const mat = new THREE.MeshBasicMaterial({
      color: '#25190c',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(geo, mat);
    shadow.position.y = 0.015;
    return shadow;
  }

  _fitMeshToHeight(mesh, targetHeight, texName) {
    const aspect = this._getSpriteAspect(texName);
    const w = targetHeight * aspect;
    mesh.geometry.dispose();
    const geo = new THREE.PlaneGeometry(w, targetHeight);
    geo.translate(0, targetHeight / 2, 0);
    mesh.geometry = geo;
  }

  _buildTerrain(rows, zone) {
    const borderGeo = new THREE.PlaneGeometry(this.zoneWidth + 34, this.zoneHeight + 34);
    borderGeo.rotateX(-Math.PI / 2);
    const borderMat = new THREE.MeshStandardMaterial({
      color: zone.theme?.ground || '#529633',
      roughness: 1,
      metalness: 0,
    });
    const border = new THREE.Mesh(borderGeo, borderMat);
    border.position.set(this.zoneWidth / 2, -0.05, this.zoneHeight / 2);
    border.receiveShadow = true;
    this.zoneGroup.add(border);

    const tileMap = {
      f: 'tile_farm_grass',
      p: 'tile_path',
      q: 'tile_cobble',
      '~': 'tile_bank',
      w: 'tile_water_0',
      b: 'tile_bridge',
      s: 'tile_sand',
      o: 'tile_ocean_0',
      k: 'tile_dock',
      v: 'tile_volcanic',
      c: 'tile_candi',
      a: 'tile_onsen_0',
      h: 'tile_rail',
    };

    for (let z = 0; z < this.zoneHeight; z++) {
      for (let x = 0; x < this.zoneWidth; x++) {
        const code = rows[z][x];
        const texName = tileMap[code] || `tile_grass_${(x * 3 + z * 5) % 3}`;
        const isLiquid = code === 'w' || code === 'o' || code === 'a';

        const geo = new THREE.PlaneGeometry(1.004, 1.004);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshStandardMaterial({
          map: this.atlas.getTexture(texName),
          roughness: isLiquid ? 0.35 : 0.98,
          metalness: isLiquid ? 0.08 : 0.0,
        });
        const mesh = new THREE.Mesh(geo, mat);
        const yPos = isLiquid ? -0.05 : code === 'b' || code === 'k' ? 0.035 : 0;
        mesh.position.set(x + 0.5, yPos, z + 0.5);
        mesh.receiveShadow = true;
        this.zoneGroup.add(mesh);

        this.tileMeshes.set(`${x},${z}`, { mesh, baseTex: texName, code });
        if (code === 'w') this.waterTiles.push(mesh);
        else if (code === 'o') this.oceanTiles.push(mesh);
        else if (code === 'a') this.onsenTiles.push(mesh);
      }
    }
  }

  _buildFarmCobbleBorder() {
    const pebbleMatA = new THREE.MeshStandardMaterial({ color: '#9ca5ab', roughness: 0.9 });
    const pebbleMatB = new THREE.MeshStandardMaterial({ color: '#b5bdc2', roughness: 0.9 });
    const addStone = (x, z, idx) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.07, 0.22),
        idx % 2 === 0 ? pebbleMatA : pebbleMatB,
      );
      m.position.set(x, 0.035, z);
      m.rotation.y = (idx % 3 - 1) * 0.14;
      m.receiveShadow = true;
      this.zoneGroup.add(m);
    };

    let idx = 0;
    for (const [minX, maxX] of [[4, 9.7], [12.1, 17.8]]) {
      for (let x = minX; x <= maxX; x += 0.48) {
        addStone(x, 5.95, idx++);
        addStone(x, 11.05, idx++);
      }
    }
    for (let z = 6.2; z <= 10.8; z += 0.48) {
      addStone(3.95, z, idx++);
      addStone(18.05, z, idx++);
    }
  }

  _buildPortalMarkers(portals) {
    for (const portal of portals) {
      let cx = 0;
      let cz = 0;
      for (const t of portal.tiles) {
        cx += t.x + 0.5;
        cz += t.z + 0.5;
      }
      cx /= portal.tiles.length;
      cz /= portal.tiles.length;

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.62, 16),
        new THREE.MeshBasicMaterial({
          color: '#ffe373',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(cx, 0.055, cz);
      this.zoneGroup.add(ring);
      this.portalMarkers.push(ring);
    }
  }

  _buildCustomLandmark(obj) {
    const g = new THREE.Group();
    g.position.set(obj.x, 0, obj.z);

    if (obj.type === 'sign') {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.62, 0.14),
        new THREE.MeshStandardMaterial({ color: '#5c3618' }),
      );
      post.position.y = 0.31;
      post.castShadow = true;
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.36, 0.1),
        new THREE.MeshStandardMaterial({ color: '#b57c45' }),
      );
      board.position.y = 0.66;
      board.castShadow = true;
      g.add(post, board);
      this.zoneGroup.add(g);
      return true;
    }

    if (obj.type === 'candi') {
      // Reruntuhan candi batu Jawa kuno bertingkat
      const stoneA = new THREE.MeshStandardMaterial({ color: '#7a8082', roughness: 0.95 });
      const stoneB = new THREE.MeshStandardMaterial({ color: '#595f61', roughness: 0.95 });
      const moss = new THREE.MeshStandardMaterial({ color: '#4d7c37', roughness: 1 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 2.4), stoneA);
      base.position.y = 0.3; base.castShadow = true; base.receiveShadow = true;
      const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.0, 0.65), stoneB);
      pillarL.position.set(-1.05, 1.3, 0.1); pillarL.castShadow = true;
      const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.0, 0.65), stoneB);
      pillarR.position.set(1.05, 1.3, 0.1); pillarR.castShadow = true;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.48, 0.85), stoneA);
      lintel.position.set(0, 2.35, 0.1); lintel.castShadow = true;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.52, 0.8), stoneB);
      crown.position.set(0, 2.8, 0.1); crown.castShadow = true;
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.16, 0.45), moss);
      m1.position.set(-0.7, 2.6, 0.3);
      g.add(base, pillarL, pillarR, lintel, crown, m1);
      this.zoneGroup.add(g);
      return true;
    }

    if (obj.type === 'waterfall') {
      // Tebing & air terjun Hutan Hujan
      const cliff = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 3.2, 2.4),
        new THREE.MeshStandardMaterial({ color: '#616769', roughness: 0.96 }),
      );
      cliff.position.set(0, 1.6, -0.4);
      cliff.castShadow = true;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(5.8, 0.45, 2.6),
        new THREE.MeshStandardMaterial({ color: '#3f732d', roughness: 1 }),
      );
      cap.position.set(0, 3.25, -0.4);
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 3.1, 0.3),
        new THREE.MeshStandardMaterial({ color: '#65d1ea', transparent: true, opacity: 0.88, roughness: 0.2 }),
      );
      water.position.set(0, 1.5, 0.72);
      const foam = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.25, 0.7),
        new THREE.MeshBasicMaterial({ color: '#e6fcff', transparent: true, opacity: 0.82 }),
      );
      foam.position.set(0, 0.12, 0.95);
      g.add(cliff, cap, water, foam);
      this.zoneGroup.add(g);
      this.animatedProps.push({ kind: 'waterfall', mesh: water, foam });
      return true;
    }

    if (obj.type === 'boat') {
      // Perahu cadik tradisional Nusantara di Pantai Nelayan
      const wood = new THREE.MeshStandardMaterial({ color: '#9c5a30', roughness: 0.85 });
      const bamboo = new THREE.MeshStandardMaterial({ color: '#d8b76a', roughness: 0.9 });
      const stripe = new THREE.MeshStandardMaterial({ color: '#2b709c', roughness: 0.8 });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.38, 0.72), wood);
      hull.position.y = 0.2; hull.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.78), stripe);
      trim.position.y = 0.32;
      const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 1.55), bamboo);
      arm1.position.set(-0.45, 0.28, 0);
      const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 1.55), bamboo);
      arm2.position.set(0.45, 0.28, 0);
      const float = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.14), bamboo);
      float.position.set(0, 0.08, 0.75);
      g.add(hull, trim, arm1, arm2, float);
      this.zoneGroup.add(g);
      this.animatedProps.push({ kind: 'boat', mesh: g, baseY: 0, phase: Math.random() * 6 });
      return true;
    }

    if (obj.type === 'volcano') {
      // Puncak kerucut Gunung Merapi dengan kawah hangat (pas di viewport)
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(3.8, 3.2, 8),
        new THREE.MeshStandardMaterial({ color: '#61534b', roughness: 0.98 }),
      );
      cone.position.y = 1.6; cone.castShadow = true;
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.25, 0.45, 8),
        new THREE.MeshStandardMaterial({ color: '#423630', roughness: 1 }),
      );
      rim.position.y = 3.1;
      const lava = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 0.2, 8),
        new THREE.MeshBasicMaterial({ color: '#ff6f28' }),
      );
      lava.position.y = 3.3;
      const glow = new THREE.PointLight('#ff6f28', 2.4, 12, 1.5);
      glow.position.set(0, 3.8, 0.5);
      g.add(cone, rim, lava, glow);
      this.zoneGroup.add(g);
      this.animatedProps.push({ kind: 'lava', mesh: lava, light: glow });
      return true;
    }

    if (obj.type === 'mine') {
      // Mulut gua tambang Gunung Merapi dengan kayu penyangga & lori tambang
      const rock = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 2.5, 1.8),
        new THREE.MeshStandardMaterial({ color: '#544a44', roughness: 0.96 }),
      );
      rock.position.set(0, 1.25, -0.3); rock.castShadow = true;
      const hole = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.65, 0.3),
        new THREE.MeshBasicMaterial({ color: '#1b1614' }),
      );
      hole.position.set(0, 0.82, 0.55);
      const beamMat = new THREE.MeshStandardMaterial({ color: '#7a4b24' });
      const bL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 0.28), beamMat);
      bL.position.set(-0.85, 0.92, 0.62);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 0.28), beamMat);
      bR.position.set(0.85, 0.92, 0.62);
      const bT = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.26, 0.34), beamMat);
      bT.position.set(0, 1.85, 0.62);
      // Lori tambang kecil di depan gua
      const cart = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.45, 0.58),
        new THREE.MeshStandardMaterial({ color: '#454a4f', roughness: 0.6 }),
      );
      cart.position.set(1.2, 0.34, 1.05); cart.castShadow = true;
      g.add(rock, hole, bL, bR, bT, cart);
      this.zoneGroup.add(g);
      return true;
    }

    return false;
  }

  _buildWorldObjects(objects) {
    for (const obj of objects) {
      if (this._buildCustomLandmark(obj)) continue;

      const spriteName = obj.type === 'torch' ? 'prop_torch_0' : obj.sprite;
      const aspect = this._getSpriteAspect(spriteName);
      const mesh = this._createBillboard(
        this.atlas.getTexture(spriteName),
        obj.height * aspect,
        obj.height,
      );
      mesh.position.set(obj.x, 0.01, obj.z);
      this.zoneGroup.add(mesh);

      if (obj.shadowRadius) {
        const sh = this._createGroundShadow(obj.shadowRadius);
        sh.position.set(obj.x, 0.012, obj.z - 0.05);
        this.zoneGroup.add(sh);
      }

      if (obj.type === 'torch') {
        this.torchSprites.push(mesh);
        const light = new THREE.PointLight('#ffab40', 0, 6.8, 1.8);
        light.position.set(obj.x, 1.15, obj.z + 0.25);
        this.zoneGroup.add(light);
        this.torchLights.push(light);
      }

      if (obj.type === 'building') {
        const lamp = new THREE.PointLight('#ffbd63', 0, 9.0, 1.5);
        lamp.position.set(obj.x, 1.8, obj.z + 1.0);
        this.zoneGroup.add(lamp);
        this.torchLights.push(lamp);
      }
    }
  }

  _buildAmbientAnimals(animals) {
    for (const a of animals) {
      const group = new THREE.Group();
      const shadow = this._createGroundShadow(a.width * 0.42, a.width * 0.24);
      group.add(shadow);

      const aspect = this._getSpriteAspect(a.sprite);
      const mesh = this._createBillboard(
        this.atlas.getTexture(a.sprite),
        a.height * aspect,
        a.height,
      );
      mesh.position.y = 0.02;
      group.add(mesh);
      group.position.set(a.x, 0, a.z);
      this.zoneGroup.add(group);

      this.animalEntries.push({
        def: a,
        group,
        mesh,
        x: a.x,
        z: a.z,
        targetX: a.x,
        targetZ: a.z,
        waitTimer: Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  _buildPlayer() {
    const group = new THREE.Group();
    const shadow = this._createGroundShadow(0.42, 0.24);
    group.add(shadow);

    this.playerHeight = 1.48;
    const aspect = this._getSpriteAspect('player_down_0');
    this.playerMesh = this._createBillboard(
      this.atlas.getTexture('player_down_0'),
      this.playerHeight * aspect,
      this.playerHeight,
    );
    this.playerMesh.position.y = 0.02;
    group.add(this.playerMesh);

    group.position.set(this.state.data.player.x, 0, this.state.data.player.z);
    this.playerGroup = group;
    this.scene.add(group);
  }

  _buildTargetCursor() {
    this.cursorMesh = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.46, 0.05, -0.46),
        new THREE.Vector3(0.46, 0.05, -0.46),
        new THREE.Vector3(0.46, 0.05, 0.46),
        new THREE.Vector3(-0.46, 0.05, 0.46),
      ]),
      new THREE.LineBasicMaterial({
        color: '#ffe066',
        transparent: true,
        opacity: 0.92,
      }),
    );
    this.scene.add(this.cursorMesh);
  }

  _buildRain() {
    const count = 420;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = Math.random() * 26;
      positions[i * 3 + 1] = Math.random() * 14;
      positions[i * 3 + 2] = Math.random() * 20;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#bfe8ff',
      size: 0.17,
      transparent: true,
      opacity: 0.78,
    });
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  spawnWaterSplash(wx, wz) {
    const geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    const mat = new THREE.MeshBasicMaterial({ color: '#9ee8ff' });
    for (let i = 0; i < 10; i++) {
      const drop = new THREE.Mesh(geo, mat);
      drop.position.set(
        wx + (Math.random() - 0.5) * 0.35,
        0.45 + Math.random() * 0.25,
        wz + (Math.random() - 0.5) * 0.35,
      );
      this.scene.add(drop);
      this.splashDrops.push({
        mesh: drop,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.8 + Math.random() * 1.2,
        vz: (Math.random() - 0.5) * 1.4,
        life: 0.45 + Math.random() * 0.2,
      });
    }
  }

  refreshFarmTile(x, z) {
    if (!this.zone?.isFarmZone) return;
    const key = `${x},${z}`;
    const entry = this.tileMeshes.get(key);
    if (!entry) return;
    const farm = this.state.getFarmTile(x, z);

    if (farm && farm.tilled) {
      const texName = farm.watered ? 'tile_soil_wet' : 'tile_soil_dry';
      entry.mesh.material.map = this.atlas.getTexture(texName);
    } else {
      entry.mesh.material.map = this.atlas.getTexture(entry.baseTex);
    }
    entry.mesh.material.needsUpdate = true;

    const existing = this.cropMeshes.get(key);
    if (farm && farm.crop) {
      const stage = getCropStage(farm.crop);
      const cropTexName = `crop_${farm.crop.id}_${stage}`;
      const targetH = stage === 3 ? (farm.crop.id === 'jagung' ? 1.4 : 1.05) : 0.82;
      if (existing) {
        existing.material.map = this.atlas.getTexture(cropTexName);
        existing.material.needsUpdate = true;
        this._fitMeshToHeight(existing, targetH, cropTexName);
        existing.userData.mature = isCropMature(farm.crop);
      } else {
        const aspect = this._getSpriteAspect(cropTexName);
        const mesh = this._createBillboard(
          this.atlas.getTexture(cropTexName),
          targetH * aspect,
          targetH,
        );
        mesh.position.set(x + 0.5, 0.02, z + 0.56);
        mesh.userData.mature = isCropMature(farm.crop);
        this.zoneGroup.add(mesh);
        this.cropMeshes.set(key, mesh);
      }
    } else if (existing) {
      this.zoneGroup.remove(existing);
      existing.geometry.dispose();
      existing.material.dispose();
      this.cropMeshes.delete(key);
    }
  }

  refreshAllFarmTiles() {
    if (!this.zone?.isFarmZone) return;
    for (const [key] of this.tileMeshes) {
      const [x, z] = key.split(',').map(Number);
      this.refreshFarmTile(x, z);
    }
  }

  screenToTile(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      return null;
    }
    const tx = Math.floor(hit.x);
    const tz = Math.floor(hit.z);
    if (tx < 0 || tz < 0 || tx >= this.zoneWidth || tz >= this.zoneHeight) return null;
    return { x: tx, z: tz };
  }

  worldToScreen(wx, wy, wz) {
    const v = new THREE.Vector3(wx, wy, wz);
    v.project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return {
      x: rect.left + ((v.x + 1) / 2) * rect.width,
      y: rect.top + ((-v.y + 1) / 2) * rect.height,
    };
  }

  _applyCameraPosition() {
    this.camera.position.set(
      this.camTarget.x,
      this.camTarget.y + CAM_OFFSET_Y,
      this.camTarget.z + CAM_OFFSET_Z,
    );
    this.camera.lookAt(this.camTarget.x, this.camTarget.y, this.camTarget.z);
  }

  setCameraTarget(x, z) {
    this.camTarget.set(x, 0, z);
    this._applyCameraPosition();
  }

  _updateLighting() {
    const { minute, weather } = this.state.data;
    const hour = minute / 60;
    const isRain = weather === 'rain';
    const baseSky = this.zone?.theme?.sky || '#7bc9f0';
    const baseSun = this.zone?.theme?.sunTint || '#fff9e5';

    let sky = new THREE.Color(baseSky);
    let sunColor = new THREE.Color(baseSun);
    let sunIntensity = 1.08;
    let hemiSky = new THREE.Color('#fffdf4');
    let hemiGround = new THREE.Color('#5c8b43');
    let hemiIntensity = 1.12;
    let torchStrength = 0;

    if (hour < 8) {
      const t = Math.max(0, (hour - 6) / 2);
      sky.lerpColors(new THREE.Color('#f5b384'), new THREE.Color(baseSky), t);
      sunColor.lerpColors(new THREE.Color('#ffd3a8'), new THREE.Color(baseSun), t);
      sunIntensity = 0.85 + 0.23 * t;
      hemiIntensity = 0.95 + 0.17 * t;
      torchStrength = (1 - t) * 1.4;
    } else if (hour >= 16.5 && hour < 19.5) {
      const t = (hour - 16.5) / 3;
      sky.lerpColors(new THREE.Color(baseSky), new THREE.Color('#e08053'), t);
      sunColor.lerpColors(new THREE.Color(baseSun), new THREE.Color('#ff9b4f'), t);
      sunIntensity = 1.08 - 0.5 * t;
      hemiSky.lerpColors(new THREE.Color('#fffdf4'), new THREE.Color('#e3a78c'), t);
      hemiIntensity = 1.12 - 0.42 * t;
      torchStrength = t * 2.8;
    } else if (hour >= 19.5) {
      const t = Math.min(1, (hour - 19.5) / 1.5);
      sky.lerpColors(new THREE.Color('#e08053'), new THREE.Color('#1d2a4a'), t);
      sunColor.lerpColors(new THREE.Color('#ff9b4f'), new THREE.Color('#89a4ed'), t);
      sunIntensity = 0.58 - 0.24 * t;
      hemiSky.lerpColors(new THREE.Color('#e3a78c'), new THREE.Color('#42598a'), t);
      hemiGround.set('#223320');
      hemiIntensity = 0.7 - 0.2 * t;
      torchStrength = 2.8 + 1.8 * t;
    }

    if (isRain) {
      sky.lerp(new THREE.Color('#5a7487'), 0.55);
      sunIntensity *= 0.68;
      hemiIntensity *= 0.86;
      torchStrength = Math.max(torchStrength, 0.9);
    }

    this.scene.background.copy(sky);
    this.scene.fog.color.copy(sky);
    this.scene.fog.density = this.zone?.theme?.fogDensity ?? 0.004;
    this.sunLight.color.copy(sunColor);
    this.sunLight.intensity = sunIntensity;
    this.hemiLight.color.copy(hemiSky);
    this.hemiLight.groundColor.copy(hemiGround);
    this.hemiLight.intensity = hemiIntensity;

    const sunProgress = Math.min(1, Math.max(0, (hour - 6) / 14));
    const sunAngle = (sunProgress - 0.5) * Math.PI * 0.8;
    this.sunLight.position.set(
      this.zoneWidth / 2 + Math.sin(sunAngle) * 20,
      Math.max(10, Math.cos(sunAngle) * 22),
      this.zoneHeight / 2 + 12,
    );

    const flicker = Math.sin(this.animClock * 11) * 0.14;
    for (const light of this.torchLights) {
      light.intensity = Math.max(0, torchStrength + (torchStrength > 0 ? flicker : 0));
    }
  }

  _updateAmbientAnimals(dt) {
    for (const a of this.animalEntries) {
      a.waitTimer -= dt;
      const dx = a.targetX - a.x;
      const dz = a.targetZ - a.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.08) {
        const speed = a.def.sprite === 'animal_chick' ? 0.65 : 0.45;
        a.x += (dx / dist) * speed * dt;
        a.z += (dz / dist) * speed * dt;
        a.mesh.position.y = 0.02 + Math.abs(Math.sin(this.animClock * 10 + a.phase)) * 0.06;
        if (Math.abs(dx) > 0.02) {
          const baseRight = a.def.sprite !== 'animal_chicken_brown';
          const wantRight = dx > 0;
          a.mesh.scale.x = baseRight === wantRight ? 1 : -1;
        }
      } else {
        a.mesh.position.y = 0.02;
        if (a.waitTimer <= 0) {
          const angle = Math.random() * Math.PI * 2;
          const rad = Math.random() * a.def.radius;
          a.targetX = a.def.homeX + Math.cos(angle) * rad;
          a.targetZ = a.def.homeZ + Math.sin(angle) * rad;
          a.waitTimer = 2.0 + Math.random() * 3.2;
        }
      }
      a.group.position.set(a.x, 0, a.z);
    }
  }

  _updateWaterSplashes(dt) {
    for (let i = this.splashDrops.length - 1; i >= 0; i--) {
      const d = this.splashDrops[i];
      d.life -= dt;
      d.vy -= 9.5 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      if (d.life <= 0 || d.mesh.position.y < 0.02) {
        this.scene.remove(d.mesh);
        this.splashDrops.splice(i, 1);
      }
    }
  }

  update(dt) {
    this.animClock += dt;

    // Animasi air sungai, ombak laut, kolam air panas & obor
    const newWaterFrame = Math.floor(this.animClock * 2.2) % 2;
    if (newWaterFrame !== this.waterFrame) {
      this.waterFrame = newWaterFrame;
      const wTex = this.atlas.getTexture(`tile_water_${this.waterFrame}`);
      const oTex = this.atlas.getTexture(`tile_ocean_${this.waterFrame}`);
      const aTex = this.atlas.getTexture(`tile_onsen_${this.waterFrame}`);
      for (const m of this.waterTiles) m.material.map = wTex;
      for (const m of this.oceanTiles) m.material.map = oTex;
      for (const m of this.onsenTiles) m.material.map = aTex;
    }

    const newTorchFrame = Math.floor(this.animClock * 6) % 2;
    if (newTorchFrame !== this.torchFrame) {
      this.torchFrame = newTorchFrame;
      const tex = this.atlas.getTexture(`prop_torch_${this.torchFrame}`);
      for (const s of this.torchSprites) s.material.map = tex;
    }

    // Animasi landmark khusus zona
    for (const p of this.animatedProps) {
      if (p.kind === 'boat') {
        p.mesh.position.y = p.baseY + Math.sin(this.animClock * 1.8 + p.phase) * 0.08;
        p.mesh.rotation.z = Math.sin(this.animClock * 1.4 + p.phase) * 0.03;
      } else if (p.kind === 'waterfall') {
        p.foam.scale.x = 0.94 + Math.sin(this.animClock * 7) * 0.08;
      } else if (p.kind === 'lava') {
        p.light.intensity = 2.0 + Math.sin(this.animClock * 4.5) * 0.6;
      }
    }

    // Denyut ringan penanda portal keluar antar zona
    for (const ring of this.portalMarkers) {
      const s = 0.95 + Math.sin(this.animClock * 4) * 0.1;
      ring.scale.set(s, s, 1);
      ring.material.opacity = 0.55 + Math.sin(this.animClock * 4) * 0.25;
    }

    // Sinkronisasi sprite pemain (4 arah + 4 frame jalan menyamping asli!)
    const { player } = this.state.data;
    this.playerGroup.position.set(player.x, 0, player.z);
    let texKey;
    if (player.facing === 'left' || player.facing === 'right') {
      const sideFrame = player.moving ? Math.floor(player.animTime * 8) % 4 : 0;
      texKey = `player_${player.facing}_${sideFrame}`;
    } else {
      const fbFrame = player.moving ? Math.floor(player.animTime * 7) % 2 : 0;
      texKey = `player_${player.facing}_${fbFrame}`;
    }
    const playerTex = this.atlas.getTexture(texKey);
    if (this.playerMesh.material.map !== playerTex) {
      this.playerMesh.material.map = playerTex;
      this.playerMesh.material.needsUpdate = true;
    }
    if (player.moving) {
      const bob = Math.abs(Math.sin(player.animTime * 11));
      this.playerMesh.position.y = 0.02 + bob * 0.04;
      this.playerMesh.scale.set(1, 1, 1);
      this.playerMesh.rotation.z = 0;
    } else {
      const breathe = Math.sin(this.animClock * 3) * 0.012;
      this.playerMesh.position.y = 0.02;
      this.playerMesh.scale.set(1 - breathe * 0.4, 1 + breathe, 1);
      this.playerMesh.rotation.z = 0;
    }

    for (const mesh of this.cropMeshes.values()) {
      if (mesh.userData.mature) {
        const s = 1 + Math.sin(this.animClock * 4.2 + mesh.position.x) * 0.032;
        mesh.scale.set(s, s, 1);
      } else {
        mesh.scale.set(1, 1, 1);
      }
    }

    this._updateAmbientAnimals(dt);
    this._updateWaterSplashes(dt);

    const t = player.targetTile;
    if (t && this.state.data.started && this.zone?.isFarmZone) {
      this.cursorMesh.visible = true;
      this.cursorMesh.position.set(t.x + 0.5, 0.035, t.z + 0.5);
      this.cursorMesh.material.opacity = 0.65 + Math.sin(this.animClock * 5) * 0.3;
    } else {
      this.cursorMesh.visible = false;
    }

    const isRain = this.state.data.weather === 'rain';
    this.rainPoints.visible = isRain;
    if (isRain) {
      const pos = this.rainPoints.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i) - dt * 1.6;
        let y = pos.getY(i) - dt * 13.5;
        if (y < 0) {
          y = 13 + Math.random() * 2;
          x = Math.random() * this.zoneWidth;
        }
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    }

    this._updateLighting();
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = width / height;
    this.camera.left = (-this.frustumSize * aspect) / 2;
    this.camera.right = (this.frustumSize * aspect) / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
}
