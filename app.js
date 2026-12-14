document.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'mariopass_vault_v2';
  const OLD_KEY = 'mariopass_vault_data'; // versión anterior (un solo usuario)
  const MAX_USERS = 9;
  const MAX_BLOCKS = 9;

  // Un personaje por cada hueco de usuario (1-9)
  const SPRITES = [
    null,
    'sprites/mario.png',
    'sprites/luigi.png',
    'sprites/pink_mario.png',
    'sprites/yoshi.png',
    'sprites/princess.png',
    'sprites/green_mushroom.png',
    'sprites/star.png',
    'sprites/goomba.png',
    'sprites/monster.png'
  ];

  const $ = (id) => document.getElementById(id);

  // Pantallas
  const userScreen = $('user-screen');
  const gameScreen = $('game-screen');
  const userGrid = $('user-grid');
  const createForm = $('create-form');
  const newUserName = $('new-user-name');
  const createUserBtn = $('create-user-btn');
  const cancelUserBtn = $('cancel-user-btn');
  const userHelp = $('user-help');
  const switchUserBtn = $('switch-user-btn');
  const deleteUserBtn = $('delete-user-btn');

  // Exportar / importar
  const exportBtn = $('export-btn');
  const exportModal = $('export-modal');
  const closeExportBtn = $('close-export');
  const exportPassword = $('export-password');
  const exportStatus = $('export-status');
  const exportCopyBtn = $('export-copy-btn');
  const exportGoBtn = $('export-go-btn');
  const importBtn = $('import-btn');
  const importFile = $('import-file');
  const importModal = $('import-modal');
  const closeImportBtn = $('close-import');
  const importFileName = $('import-file-name');
  const importPassword = $('import-password');
  const importStatus = $('import-status');
  const importGoBtn = $('import-go-btn');

  // Juego
  const usernameDisplay = $('username-display');
  const totalCountDisplay = $('total-count');
  const lastModifiedDisplay = $('last-modified');
  const bricksContainer = $('bricks-container');
  const hoverTooltip = $('hover-tooltip');
  const mario = $('mario');
  const world = $('game-world');

  const newProgramInput = $('new-program');
  const newPasswordInput = $('new-password');
  const addBtn = $('add-btn');

  // Modal y edición
  const modal = $('password-modal');
  const closeModalBtn = $('close-modal');
  const editProgramInput = $('edit-program');
  const editPasswordInput = $('edit-password');
  const autosaveStatus = $('autosave-status');
  const copyBtn = $('copy-btn');
  const deleteBtn = $('delete-btn');

  let currentSlot = null;      // usuario activo (1-9) o null si estamos en la selección
  let pendingSlot = null;      // hueco para el que se está creando un usuario
  let activePasswordId = null;

  // ===== Almacenamiento =====
  // { users: { "1": { name, lastModified, passwords: [{id, program, password}] }, ... } }
  function loadVault() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const v = JSON.parse(raw);
        if (v && v.users) return v;
      } catch (e) { /* datos corruptos: se recrea abajo */ }
    }
    const vault = { users: {} };

    // Migración: los bloques de la versión de un solo usuario pasan al usuario 1
    const old = localStorage.getItem(OLD_KEY);
    if (old) {
      try {
        const o = JSON.parse(old);
        vault.users[1] = {
          name: 'Mario',
          lastModified: o.lastModified || null,
          passwords: o.passwords || []
        };
      } catch (e) { /* ignorar */ }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vault));
    return vault;
  }

  function saveVault(vault, touchSlot = null) {
    if (touchSlot && vault.users[touchSlot]) {
      const now = new Date();
      vault.users[touchSlot].lastModified =
        now.toLocaleDateString('es-ES') + ' ' +
        now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vault));
    if (currentSlot && vault.users[currentSlot]) renderHUD(vault.users[currentSlot]);
  }

  // ===== Pantalla de selección de usuario =====
  function renderUserScreen() {
    const vault = loadVault();
    userGrid.innerHTML = '';

    for (let slot = 1; slot <= MAX_USERS; slot++) {
      const user = vault.users[slot];
      const tile = document.createElement('button');
      tile.className = 'user-tile' + (user ? '' : ' empty');

      const num = document.createElement('span');
      num.className = 'tile-num';
      num.textContent = slot;
      tile.appendChild(num);

      if (user) {
        const img = document.createElement('img');
        img.src = SPRITES[slot];
        img.alt = '';
        img.draggable = false;
        tile.appendChild(img);

        const name = document.createElement('span');
        name.className = 'tile-name';
        name.textContent = user.name;
        tile.appendChild(name);
      } else {
        tile.textContent = '';
        tile.appendChild(num);
        const plus = document.createElement('span');
        plus.textContent = '+ NUEVO';
        tile.appendChild(plus);
      }

      tile.addEventListener('click', () => selectSlot(slot));
      userGrid.appendChild(tile);
    }
  }

  function selectSlot(slot) {
    const vault = loadVault();
    if (vault.users[slot]) enterUser(slot);
    else openCreateForm(slot);
  }

  function openCreateForm(slot) {
    pendingSlot = slot;
    userHelp.textContent = `Nuevo usuario en el hueco ${slot} · ENTER crear · ESC cancelar`;
    createForm.classList.remove('hidden');
    newUserName.value = '';
    newUserName.focus();
  }

  function cancelCreate() {
    pendingSlot = null;
    createForm.classList.add('hidden');
    newUserName.blur();
    userHelp.textContent = 'Pulsa un número (1-9) o haz click · máx. 9 usuarios sin contraseña';
  }

  function createUser() {
    const name = newUserName.value.trim();
    if (!name) { newUserName.focus(); return; }
    const slot = pendingSlot;
    const vault = loadVault();
    if (!slot || vault.users[slot]) return;
    vault.users[slot] = { name, lastModified: null, passwords: [] };
    saveVault(vault);
    cancelCreate();
    enterUser(slot);
  }

  createUserBtn.addEventListener('click', createUser);
  cancelUserBtn.addEventListener('click', cancelCreate);
  newUserName.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') createUser();
  });

  // ===== Entrar / salir de un usuario =====
  function enterUser(slot) {
    currentSlot = slot;
    mario.src = SPRITES[slot];
    mario.classList.remove('flip');
    resetMario();
    disarmDeleteUser();
    userScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    renderBricks();
  }

  function exitToUsers() {
    closeModal();
    currentSlot = null;
    resetMario();
    disarmDeleteUser();
    gameScreen.classList.add('hidden');
    userScreen.classList.remove('hidden');
    renderUserScreen();
  }

  switchUserBtn.addEventListener('click', exitToUsers);

  // Eliminar usuario: requiere dos clicks seguidos
  let deleteTimer = null;
  function disarmDeleteUser() {
    clearTimeout(deleteTimer);
    delete deleteUserBtn.dataset.armed;
    deleteUserBtn.textContent = 'Eliminar usuario';
  }

  deleteUserBtn.addEventListener('click', () => {
    if (!currentSlot) return;
    if (!deleteUserBtn.dataset.armed) {
      deleteUserBtn.dataset.armed = '1';
      deleteUserBtn.textContent = '¿Seguro? Click otra vez';
      deleteTimer = setTimeout(disarmDeleteUser, 3000);
      return;
    }
    const vault = loadVault();
    delete vault.users[currentSlot];
    saveVault(vault);
    exitToUsers();
  });

  // ===== Datos del usuario activo =====
  function currentUser(vault) {
    return vault.users[currentSlot];
  }

  function renderHUD(user) {
    usernameDisplay.textContent = user.name;
    totalCountDisplay.textContent = `${user.passwords.length}/${MAX_BLOCKS}`;
    lastModifiedDisplay.textContent = user.lastModified || 'Ninguno aún';
  }

  // Dibujar los ladrillos en el escenario
  function renderBricks() {
    if (!currentSlot) return;
    const user = currentUser(loadVault());
    if (!user) return;
    renderHUD(user);
    bricksContainer.innerHTML = '';

    user.passwords.forEach((item, i) => {
      const brick = document.createElement('div');
      brick.className = 'brick';
      brick.textContent = '?';
      brick.dataset.id = item.id;
      brick.dataset.num = i + 1;

      // Hover: Mostrar el programa al que apunta la contraseña
      brick.addEventListener('mouseenter', () => {
        hoverTooltip.textContent = `Programa: ${item.program}`;
        hoverTooltip.classList.remove('hidden');
      });
      brick.addEventListener('mouseleave', () => {
        hoverTooltip.classList.add('hidden');
      });

      // Click: el personaje corre hacia el bloque, salta y lo golpea
      brick.addEventListener('click', () => triggerMarioJump(brick));

      bricksContainer.appendChild(brick);
    });
  }

  // ===== Movimiento del personaje (teclado + física) =====
  const GROUND = 36;        // altura del suelo (px)
  const SPEED = 3;          // px por frame (a 60fps)
  const GRAVITY = 0.6;
  const JUMP_FORCE = 12.5;

  const keys = { left: false, right: false };
  let marioX = 40;
  let marioY = GROUND;      // distancia desde la base del escenario
  let velY = 0;
  let autoTarget = null;    // { x } cuando se elige un bloque (click o número)
  let pendingJump = false;  // saltar al llegar al bloque
  let locked = false;       // true mientras el modal está abierto
  let lastTime = 0;

  function resetMario() {
    marioX = 40;
    marioY = GROUND;
    velY = 0;
    autoTarget = null;
    pendingJump = false;
    locked = false;
    keys.left = keys.right = false;
  }

  function isTyping(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
  }

  function onGround() {
    return marioY <= GROUND;
  }

  function jump() {
    if (onGround() && !locked) velY = JUMP_FORCE;
  }

  document.addEventListener('keydown', (e) => {
    // ESC: cierra el bloque (sigues en la extensión) / cancela / vuelve a usuarios
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!exportModal.classList.contains('hidden')) closeExportModal();
      else if (!importModal.classList.contains('hidden')) closeImportModal();
      else if (!modal.classList.contains('hidden')) closeModal();
      else if (pendingSlot !== null) cancelCreate();
      else if (currentSlot !== null) exitToUsers();
      return;
    }

    if (isTyping(e) || overlayOpen()) return;

    // Selección de usuario con los números
    if (currentSlot === null) {
      if (pendingSlot === null && /^[1-9]$/.test(e.key)) {
        e.preventDefault();
        selectSlot(Number(e.key));
      }
      return;
    }

    if (locked) return;

    if (/^[1-9]$/.test(e.key)) {
      e.preventDefault();
      goToBlock(Number(e.key));
    } else if (e.code === 'ArrowLeft') {
      keys.left = true; autoTarget = null; e.preventDefault();
    } else if (e.code === 'ArrowRight') {
      keys.right = true; autoTarget = null; e.preventDefault();
    } else if (e.code === 'Space') {
      jump(); e.preventDefault();
    }
  });

  document.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft') keys.left = false;
    else if (e.code === 'ArrowRight') keys.right = false;
  });

  window.addEventListener('blur', () => { keys.left = keys.right = false; });

  // Quitar el foco de los botones tras pulsarlos para que ESPACIO no los reactive
  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('button');
    if (btn) btn.blur();
  });

  // Tecla numérica: ir al bloque n
  function goToBlock(n) {
    const brick = bricksContainer.children[n - 1];
    if (brick) triggerMarioJump(brick);
  }

  // Corre hasta el bloque y salta para golpearlo
  function triggerMarioJump(brickElement) {
    if (locked) return;
    const brickRect = brickElement.getBoundingClientRect();
    const worldRect = world.getBoundingClientRect();
    const w = mario.offsetWidth;
    autoTarget = { x: brickRect.left - worldRect.left + brickRect.width / 2 - w / 2 };
  }

  function hitBrick(brick) {
    locked = true;
    keys.left = keys.right = false;
    autoTarget = null;
    pendingJump = false;
    brick.classList.remove('hit');
    void brick.offsetWidth;
    brick.classList.add('hit');
    brick.textContent = '!';
    setTimeout(() => openPasswordModal(brick.dataset.id), 250);
  }

  // Colisión de la cabeza del personaje con un ladrillo al subir
  function checkBrickCollision(prevTop, w, h) {
    const worldRect = world.getBoundingClientRect();
    const inset = 6;
    const mLeft = marioX + inset;
    const mRight = marioX + w - inset;
    let best = null;
    let bestOverlap = 0;

    bricksContainer.querySelectorAll('.brick').forEach((brick) => {
      const r = brick.getBoundingClientRect();
      const bLeft = r.left - worldRect.left;
      const bRight = r.right - worldRect.left;
      const bBottom = worldRect.bottom - r.bottom;
      const bTop = worldRect.bottom - r.top;
      const overlap = Math.min(mRight, bRight) - Math.max(mLeft, bLeft);
      const newTop = marioY + h;
      if (overlap > 0 && prevTop <= bBottom + 1 && newTop > bBottom && marioY < bTop) {
        if (overlap > bestOverlap) { best = { brick, bBottom }; bestOverlap = overlap; }
      }
    });

    if (best) {
      marioY = best.bBottom - h;
      velY = 0;
      hitBrick(best.brick);
    }
  }

  function gameLoop(time) {
    requestAnimationFrame(gameLoop);
    const dt = Math.min((time - (lastTime || time)) / 16.67, 2);
    lastTime = time;
    if (currentSlot === null) return;

    const w = mario.offsetWidth;
    const h = mario.offsetHeight;
    const maxX = world.clientWidth - w;

    // Movimiento horizontal
    if (!locked) {
      let dir = 0;
      if (keys.left) dir -= 1;
      if (keys.right) dir += 1;

      if (autoTarget) {
        const dx = autoTarget.x - marioX;
        if (Math.abs(dx) <= SPEED * dt) {
          marioX = autoTarget.x;
          autoTarget = null;
          pendingJump = true;
        } else {
          dir = Math.sign(dx);
        }
      }

      if (dir !== 0) {
        marioX += dir * SPEED * dt;
        mario.classList.toggle('flip', dir < 0);
      }
      marioX = Math.max(0, Math.min(marioX, maxX));

      if (pendingJump && onGround()) {
        pendingJump = false;
        velY = JUMP_FORCE;
      }
    }

    // Movimiento vertical (salto / gravedad)
    const prevTop = marioY + h;
    if (!onGround() || velY > 0) {
      marioY += velY * dt;
      velY -= GRAVITY * dt;
      if (marioY <= GROUND) { marioY = GROUND; velY = 0; }
      else if (velY > 0 && !locked) checkBrickCollision(prevTop, w, h);
    }

    mario.style.left = `${marioX}px`;
    mario.style.bottom = `${marioY}px`;
  }

  // ===== Añadir / editar / borrar bloques =====
  function addBlock() {
    const program = newProgramInput.value.trim();
    const password = newPasswordInput.value.trim();

    if (!program || !password) {
      alert('Por favor, rellena el nombre del programa y la contraseña.');
      return;
    }

    const vault = loadVault();
    const user = currentUser(vault);
    if (user.passwords.length >= MAX_BLOCKS) {
      alert(`Cada usuario puede tener como máximo ${MAX_BLOCKS} bloques.`);
      return;
    }

    user.passwords.push({
      id: Date.now().toString(),
      program: program,
      password: password
    });

    saveVault(vault, currentSlot);
    newProgramInput.value = '';
    newPasswordInput.value = '';
    newProgramInput.blur();
    newPasswordInput.blur();
    renderBricks();
  }

  addBtn.addEventListener('click', addBlock);
  newPasswordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addBlock();
  });

  // Abrir vista de detalle/edición
  function openPasswordModal(id) {
    if (!currentSlot) return;
    const user = currentUser(loadVault());
    const entry = user && user.passwords.find(p => p.id === id);
    if (!entry) { locked = false; return; }

    activePasswordId = id;
    editProgramInput.value = entry.program;
    editPasswordInput.value = entry.password;
    autosaveStatus.textContent = 'Listo (edita cualquier campo para auto-guardar)';
    modal.classList.remove('hidden');
  }

  // Guardado automático al editar cualquiera de los dos campos
  function handleAutoSave() {
    if (!activePasswordId) return;
    const vault = loadVault();
    const user = currentUser(vault);
    const index = user.passwords.findIndex(p => p.id === activePasswordId);

    if (index !== -1) {
      user.passwords[index].program = editProgramInput.value;
      user.passwords[index].password = editPasswordInput.value;
      saveVault(vault, currentSlot);
      autosaveStatus.textContent = '✓ Guardado automáticamente';
      renderBricks();
    }
  }

  editProgramInput.addEventListener('input', handleAutoSave);
  editPasswordInput.addEventListener('input', handleAutoSave);

  // Eliminar ladrillo / contraseña
  deleteBtn.addEventListener('click', () => {
    if (!activePasswordId) return;
    const vault = loadVault();
    const user = currentUser(vault);
    user.passwords = user.passwords.filter(p => p.id !== activePasswordId);
    saveVault(vault, currentSlot);
    closeModal();
    renderBricks();
  });

  // Copiar contraseña al portapapeles local
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(editPasswordInput.value);
    autosaveStatus.textContent = '¡Contraseña copiada al portapapeles!';
  });

  function closeModal() {
    if (modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    activePasswordId = null;
    locked = false;
    if (document.activeElement) document.activeElement.blur();
  }

  closeModalBtn.addEventListener('click', closeModal);

  // ===== Cifrado, exportación e importación =====
  // <crypto>
  const BACKUP_APP = 'MarioPass';
  const KDF_ITERATIONS = 600000;
  const PASSWORD_CLASSES = [
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    'abcdefghijklmnopqrstuvwxyz',
    '0123456789',
    '!@#$%^&*()-_=+[]{};:,.<>?/~'
  ];

  function toB64(bytes) {
    let bin = '';
    bytes = new Uint8Array(bytes);
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  function fromB64(str) {
    const bin = atob(str);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Entero aleatorio uniforme en [0, max) sin sesgo
  function randInt(max) {
    const limit = Math.floor(0x100000000 / max) * max;
    const a = new Uint32Array(1);
    do { crypto.getRandomValues(a); } while (a[0] >= limit);
    return a[0] % max;
  }

  // Contraseña aleatoria: mayúsculas, minúsculas, números y símbolos (al menos uno de cada)
  function generatePassword(len = 24) {
    const all = PASSWORD_CLASSES.join('');
    const chars = PASSWORD_CLASSES.map(c => c[randInt(c.length)]);
    while (chars.length < len) chars.push(all[randInt(all.length)]);
    for (let i = chars.length - 1; i > 0; i--) {
      const k = randInt(i + 1);
      [chars[i], chars[k]] = [chars[k], chars[i]];
    }
    return chars.join('');
  }

  async function deriveKey(password, salt, iterations) {
    const base = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  async function encryptJSON(obj, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt, KDF_ITERATIONS);
    const data = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
    return {
      app: BACKUP_APP,
      version: 1,
      cipher: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: KDF_ITERATIONS,
      salt: toB64(salt),
      iv: toB64(iv),
      data: toB64(data)
    };
  }

  async function decryptJSON(file, password) {
    const key = await deriveKey(password, fromB64(file.salt), file.iterations);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromB64(file.iv) }, key, fromB64(file.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  function isValidBackupFile(f) {
    return !!f && f.app === BACKUP_APP && f.version === 1 &&
      typeof f.salt === 'string' && typeof f.iv === 'string' && typeof f.data === 'string' &&
      Number.isInteger(f.iterations) && f.iterations >= 100000 && f.iterations <= 2000000;
  }
  // </crypto>

  function overlayOpen() {
    return !modal.classList.contains('hidden') ||
           !exportModal.classList.contains('hidden') ||
           !importModal.classList.contains('hidden');
  }

  function downloadJSON(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  // --- Exportar ---
  let exportPass = null; // solo existe en memoria mientras la ventana está abierta

  function setExportStatus(text, isError) {
    exportStatus.textContent = text;
    exportStatus.classList.toggle('err', !!isError);
  }

  function openExportModal() {
    if (!currentSlot || locked) return;
    const user = currentUser(loadVault());
    if (!user || user.passwords.length === 0) {
      alert('Este usuario no tiene bloques para exportar.');
      return;
    }
    locked = true;
    keys.left = keys.right = false;
    autoTarget = null;
    pendingJump = false;

    exportPass = generatePassword(24);
    exportPassword.value = exportPass;
    exportGoBtn.disabled = true;
    setExportStatus('Copia la contraseña para habilitar "Exportar JSON".');
    exportModal.classList.remove('hidden');
  }

  function closeExportModal() {
    if (exportModal.classList.contains('hidden')) return;
    exportPass = null;
    exportPassword.value = '';
    exportModal.classList.add('hidden');
    locked = false;
    if (document.activeElement) document.activeElement.blur();
  }

  exportBtn.addEventListener('click', openExportModal);
  closeExportBtn.addEventListener('click', closeExportModal);

  exportCopyBtn.addEventListener('click', async () => {
    if (!exportPass) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(exportPass);
      ok = true;
    } catch (err) {
      try {
        exportPassword.focus();
        exportPassword.select();
        ok = document.execCommand('copy');
      } catch (err2) { /* sin portapapeles */ }
    }
    if (ok) {
      exportGoBtn.disabled = false;
      setExportStatus('✓ Contraseña copiada. Guárdala antes de exportar.');
    } else {
      setExportStatus('No se pudo copiar. Selecciona la contraseña y cópiala a mano; no se habilita hasta que el copiado funcione.', true);
    }
  });

  exportGoBtn.addEventListener('click', async () => {
    if (exportGoBtn.disabled || !exportPass) return;
    exportGoBtn.disabled = true;
    setExportStatus('Cifrando...');
    try {
      const user = currentUser(loadVault());
      const file = await encryptJSON({
        slot: currentSlot,
        name: user.name,
        lastModified: user.lastModified,
        exportedAt: new Date().toISOString(),
        passwords: user.passwords
      }, exportPass);

      const safeName = user.name.replace(/[^\w-]+/g, '_');
      const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      downloadJSON(file, `mariopass-${safeName}-${day}.json`);
      closeExportModal();
    } catch (err) {
      setExportStatus('Error al exportar. Inténtalo de nuevo.', true);
      exportGoBtn.disabled = false;
    }
  });

  // --- Importar ---
  let importData = null;

  function setImportStatus(text, isError) {
    importStatus.textContent = text;
    importStatus.classList.toggle('err', !!isError);
  }

  function openImportModal(fileName) {
    importFileName.textContent = `Archivo: ${fileName}`;
    importPassword.value = '';
    setImportStatus('');
    importGoBtn.disabled = false;
    importModal.classList.remove('hidden');
    importPassword.focus();
  }

  function closeImportModal() {
    if (importModal.classList.contains('hidden')) return;
    importData = null;
    importPassword.value = '';
    importModal.classList.add('hidden');
  }

  importBtn.addEventListener('click', () => importFile.click());
  closeImportBtn.addEventListener('click', closeImportModal);

  importFile.addEventListener('change', async () => {
    const f = importFile.files[0];
    importFile.value = '';
    if (!f) return;
    try {
      if (f.size > 2 * 1024 * 1024) throw new Error('size');
      const parsed = JSON.parse(await f.text());
      if (!isValidBackupFile(parsed)) throw new Error('format');
      importData = parsed;
      openImportModal(f.name);
    } catch (err) {
      userHelp.textContent = 'El archivo no es un respaldo válido de MarioPass.';
    }
  });

  async function runImport() {
    if (!importData) return;
    const pass = importPassword.value.trim();
    if (!pass) { setImportStatus('Escribe la contraseña del archivo.', true); return; }

    importGoBtn.disabled = true;
    setImportStatus('Descifrando...');

    let payload;
    try {
      payload = await decryptJSON(importData, pass);
    } catch (err) {
      setImportStatus('Contraseña incorrecta o archivo dañado.', true);
      importGoBtn.disabled = false;
      return;
    }

    const validList = payload && typeof payload.name === 'string' && Array.isArray(payload.passwords) &&
      payload.passwords.every(p => p && typeof p.program === 'string' && typeof p.password === 'string');
    if (!validList) {
      setImportStatus('El contenido del archivo no es válido.', true);
      importGoBtn.disabled = false;
      return;
    }

    const vault = loadVault();
    let slot = (Number.isInteger(payload.slot) && payload.slot >= 1 && payload.slot <= MAX_USERS &&
                !vault.users[payload.slot]) ? payload.slot : null;
    for (let i = 1; !slot && i <= MAX_USERS; i++) if (!vault.users[i]) slot = i;
    if (!slot) {
      setImportStatus('No hay huecos libres (máx. 9 usuarios). Elimina uno primero.', true);
      importGoBtn.disabled = false;
      return;
    }

    vault.users[slot] = {
      name: payload.name.slice(0, 16) || 'Importado',
      lastModified: payload.lastModified || null,
      passwords: payload.passwords.map((p, i) => ({
        id: String(p.id || `${Date.now()}${i}`),
        program: p.program,
        password: p.password
      }))
    };
    saveVault(vault);
    closeImportModal();
    renderUserScreen();
    userHelp.textContent = `✓ "${vault.users[slot].name}" restaurado en el hueco ${slot}.`;
  }

  importGoBtn.addEventListener('click', runImport);
  importPassword.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') runImport();
  });

  // Carga inicial: empezamos en la selección de usuario
  renderUserScreen();
  requestAnimationFrame(gameLoop);
});
