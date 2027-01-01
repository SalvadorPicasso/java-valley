import {
  EYE_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  PANTS_COLORS,
  SHIRT_COLORS,
} from '../assets/playerCustomizer.js';
import { DEFAULT_APPEARANCE } from '../core/AuthSystem.js';
import { validatePlayerName } from '../utils/profanityFilter.js';

export class AuthCharacterUI {
  constructor({ root, auth, atlas, bus, onEnterGame }) {
    this.root = root;
    this.auth = auth;
    this.atlas = atlas;
    this.bus = bus;
    this.onEnterGame = onEnterGame;

    this.overlay = null;
    this.authTab = 'login'; // 'login' | 'register'
    this.draft = { ...DEFAULT_APPEARANCE };
    this.previewDir = 'down';
    this.editMode = false;
  }

  hide() {
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
  }

  _ensureOverlay() {
    this.hide();
    const el = document.createElement('div');
    el.className = 'auth-overlay';
    this.overlay = el;
    this.root.appendChild(el);
    return el;
  }

  showAuthScreen({ message = '' } = {}) {
    this.editMode = false;
    const el = this._ensureOverlay();
    const isLogin = this.authTab === 'login';

    el.innerHTML = `
      <div class="auth-card pixel-panel">
        <div class="auth-brand">
          <h1 class="title-logo" style="font-size:24px;">JAVA VALLEY</h1>
          <p class="auth-subtitle">Silakan masuk atau daftar akun untuk mulai bertani & menyimpan karaktermu.</p>
        </div>

        <div class="modal-tabs" style="justify-content:center;">
          <button type="button" class="pixel-btn small ${isLogin ? '' : 'secondary'}" data-tab="login">Login</button>
          <button type="button" class="pixel-btn small ${!isLogin ? '' : 'secondary'}" data-tab="register">Registrasi</button>
        </div>

        <form class="auth-form" data-role="auth-form" autocomplete="off">
          <div class="form-field">
            <label for="jv-username">Username</label>
            <input id="jv-username" name="username" class="pixel-input" type="text" maxlength="16" placeholder="cth: budi_tani" required />
          </div>
          <div class="form-field">
            <label for="jv-password">Kata Sandi</label>
            <input id="jv-password" name="password" class="pixel-input" type="password" maxlength="32" placeholder="Minimal 4 karakter" required />
          </div>
          ${
            !isLogin
              ? `
            <div class="form-field">
              <label for="jv-confirm">Ulangi Kata Sandi</label>
              <input id="jv-confirm" name="confirmPassword" class="pixel-input" type="password" maxlength="32" placeholder="Ketik ulang kata sandi" required />
            </div>
          `
              : ''
          }
          <div class="form-error ${message ? '' : 'hidden'}" data-role="error">${message}</div>
          <button type="submit" class="pixel-btn" style="width:100%;">
            ${isLogin ? 'Masuk & Buka Karakter' : 'Daftar & Buat Karakter'}
          </button>
        </form>

        <p class="auth-note">
          Akun disimpan lokal di browser ini (kata sandi di-hash SHA-256).<br/>
          Setelah login, kamu bisa mengatur tampilan & nama karaktermu.
        </p>
      </div>
    `;

    for (const btn of el.querySelectorAll('[data-tab]')) {
      btn.addEventListener('click', () => {
        this.authTab = btn.dataset.tab;
        this.showAuthScreen();
      });
    }

    const form = el.querySelector('[data-role="auth-form"]');
    const errEl = el.querySelector('[data-role="error"]');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const username = fd.get('username');
      const password = fd.get('password');
      const confirmPassword = fd.get('confirmPassword');

      const res = isLogin
        ? await this.auth.login({ username, password })
        : await this.auth.register({ username, password, confirmPassword });

      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
        return;
      }

      // Sesuai skenario user: setelah login / registrasi langsung buka tab Kustomisasi Karakter!
      this.bus.emit('toast:show', {
        text: isLogin ? `Selamat datang kembali, ${res.user.username}!` : `Akun ${res.user.username} berhasil dibuat!`,
        tone: 'success',
      });
      this.showCharacterScreen({ user: res.user, isEdit: false });
    });
  }

  showCharacterScreen({ user, isEdit = false }) {
    this.editMode = isEdit;
    const base = user?.appearance || DEFAULT_APPEARANCE;
    this.draft = { ...DEFAULT_APPEARANCE, ...base };
    if (!this.draft.name && user?.username) {
      this.draft.name = '';
    }

    const el = this._ensureOverlay();
    const renderSwatches = (list, key) =>
      list
        .map(
          (item) => `
        <button
          type="button"
          class="color-swatch ${this.draft[key] === item.id ? 'active' : ''}"
          style="background:${item.id};"
          data-pick="${key}"
          data-val="${item.id}"
          title="${item.label}"
          aria-label="${item.label}"
        ></button>
      `,
        )
        .join('');

    const renderStyles = () =>
      HAIR_STYLES.map(
        (s) => `
        <button
          type="button"
          class="pixel-btn small ${this.draft.hairStyle === s.id ? '' : 'secondary'}"
          data-pick="hairStyle"
          data-val="${s.id}"
        >${s.label}</button>
      `,
      ).join('');

    el.innerHTML = `
      <div class="customizer-card pixel-panel">
        <div class="modal-header">
          <h2 class="modal-title">${isEdit ? 'Ubah Karakter' : 'Tab Karakter Kamu'} (${user.username})</h2>
          <button type="button" class="pixel-btn small secondary" data-action="${isEdit ? 'cancel' : 'logout'}">
            ${isEdit ? 'Batal' : 'Ganti Akun'}
          </button>
        </div>

        <div class="customizer-body">
          <div class="customizer-preview-col">
            <div class="preview-stage">
              <canvas data-role="preview" width="63" height="96"></canvas>
            </div>
            <div class="preview-name-tag" data-role="name-preview">${this.draft.name || 'Tanpa Nama'}</div>
            <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:4px;max-width:240px;">
              <button type="button" class="pixel-btn small ${this.previewDir === 'down' ? '' : 'secondary'}" style="font-size:7px;padding:5px 7px;" data-dir-preview="down">Depan</button>
              <button type="button" class="pixel-btn small ${this.previewDir === 'right' ? '' : 'secondary'}" style="font-size:7px;padding:5px 7px;" data-dir-preview="right">Samping</button>
              <button type="button" class="pixel-btn small ${this.previewDir === 'up' ? '' : 'secondary'}" style="font-size:7px;padding:5px 7px;" data-dir-preview="up">Belakang</button>
            </div>
            <button type="button" class="pixel-btn small secondary" data-action="random">Acak Gaya</button>
          </div>

          <div class="customizer-controls-col">
            <div class="form-field">
              <label for="jv-char-name">Nama Karakter (Wajib, tanpa kata kasar)</label>
              <input
                id="jv-char-name"
                data-role="name-input"
                class="pixel-input"
                type="text"
                maxlength="16"
                placeholder="Masukkan nama karakter..."
                value="${this._escapeAttr(this.draft.name)}"
              />
              <div class="name-feedback" data-role="name-feedback"></div>
            </div>

            <div class="custom-group">
              <div class="custom-label">Gaya Rambut / Topi</div>
              <div class="style-grid">${renderStyles()}</div>
            </div>

            <div class="custom-group">
              <div class="custom-label">Warna Rambut / Pita</div>
              <div class="swatch-row">${renderSwatches(HAIR_COLORS, 'hairColor')}</div>
            </div>

            <div class="custom-group">
              <div class="custom-label">Warna Mata</div>
              <div class="swatch-row">${renderSwatches(EYE_COLORS, 'eyeColor')}</div>
            </div>

            <div class="custom-group">
              <div class="custom-label">Warna Baju</div>
              <div class="swatch-row">${renderSwatches(SHIRT_COLORS, 'shirtColor')}</div>
            </div>

            <div class="custom-group">
              <div class="custom-label">Warna Celana / Overall</div>
              <div class="swatch-row">${renderSwatches(PANTS_COLORS, 'pantsColor')}</div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <div class="form-error hidden" data-role="submit-error" style="margin-right:auto;"></div>
          <button type="button" class="pixel-btn" data-action="confirm">
            ${isEdit ? 'Simpan Karakter' : 'Mulai Bermain'}
          </button>
        </div>
      </div>
    `;

    this._refreshPreviewCanvas(el);
    this._updateNameFeedback(el);

    const nameInput = el.querySelector('[data-role="name-input"]');
    const submitErrEl = el.querySelector('[data-role="submit-error"]');
    nameInput.addEventListener('input', () => {
      this.draft.name = nameInput.value;
      el.querySelector('[data-role="name-preview"]').textContent = nameInput.value.trim() || 'Tanpa Nama';
      submitErrEl?.classList.add('hidden');
      this._updateNameFeedback(el);
    });

    for (const btn of el.querySelectorAll('[data-pick]')) {
      btn.addEventListener('click', () => {
        const key = btn.dataset.pick;
        const val = btn.dataset.val;
        this.draft[key] = val;

        for (const sibling of el.querySelectorAll(`[data-pick="${key}"]`)) {
          if (key === 'hairStyle') {
            sibling.classList.toggle('secondary', sibling.dataset.val !== val);
          } else {
            sibling.classList.toggle('active', sibling.dataset.val === val);
          }
        }
        this._refreshPreviewCanvas(el);
      });
    }

    for (const dirBtn of el.querySelectorAll('[data-dir-preview]')) {
      dirBtn.addEventListener('click', () => {
        this.previewDir = dirBtn.dataset.dirPreview;
        for (const s of el.querySelectorAll('[data-dir-preview]')) {
          s.classList.toggle('secondary', s.dataset.dirPreview !== this.previewDir);
        }
        this._refreshPreviewCanvas(el);
      });
    }

    el.querySelector('[data-action="random"]').addEventListener('click', () => {
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)].id;
      this.draft.hairStyle = pick(HAIR_STYLES);
      this.draft.hairColor = pick(HAIR_COLORS);
      this.draft.eyeColor = pick(EYE_COLORS);
      this.draft.shirtColor = pick(SHIRT_COLORS);
      this.draft.pantsColor = pick(PANTS_COLORS);
      this.showCharacterScreen({ user: { ...user, appearance: this.draft }, isEdit });
    });

    const exitBtn = el.querySelector(`[data-action="${isEdit ? 'cancel' : 'logout'}"]`);
    exitBtn.addEventListener('click', () => {
      if (isEdit) {
        this.hide();
        this.bus.emit('modal:close');
      } else {
        this.auth.logout();
        this.showAuthScreen();
      }
    });

    el.querySelector('[data-action="confirm"]').addEventListener('click', () => {
      const errEl = el.querySelector('[data-role="submit-error"]');
      const res = this.auth.updateAppearance(this.draft);
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
        return;
      }
      errEl.classList.add('hidden');
      this.hide();
      if (isEdit) {
        this.bus.emit('modal:close');
      }
      this.onEnterGame({
        user: this.auth.getCurrentUser(),
        appearance: res.appearance,
        isEdit,
      });
    });
  }

  _refreshPreviewCanvas(el) {
    const preview = el.querySelector('[data-role="preview"]');
    if (!preview) return;
    const customCanvas = this.atlas.getCustomPlayerCanvas(this.draft, this.previewDir, 1);
    if (!customCanvas) return;
    preview.width = customCanvas.width;
    preview.height = customCanvas.height;
    const ctx = preview.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, preview.width, preview.height);
    ctx.drawImage(customCanvas, 0, 0);
  }

  _updateNameFeedback(el) {
    const fb = el.querySelector('[data-role="name-feedback"]');
    if (!fb) return;
    if (!this.draft.name.trim()) {
      fb.textContent = 'Wajib diisi (2–16 huruf/angka).';
      fb.className = 'name-feedback muted';
      return;
    }
    const res = validatePlayerName(this.draft.name);
    if (res.valid) {
      fb.textContent = 'Nama aman dan siap dipakai!';
      fb.className = 'name-feedback ok';
    } else {
      fb.textContent = res.error;
      fb.className = 'name-feedback bad';
    }
  }

  _escapeAttr(str) {
    return String(str || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }
}
