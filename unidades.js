(() => {
  const STORAGE_KEY = 'ven911_pct_units_board_v1';
  const THEME_KEY = 'ven911_pct_theme_v1';

  const DEFAULT_UNITS = [
    {
      id: '1',
      name: 'ALFA 18',
      icon: 'alfa',
      location: 'Realiza desplazamiento a la central desde la gran Avenida España',
      status: 'DESPLAZAMIENTO / RETORNO'
    },
    {
      id: '2',
      name: 'MÓVIL 66',
      icon: 'movil',
      location: 'POV Cotatur',
      status: 'PREVENCIÓN'
    },
    {
      id: '3',
      name: 'ALFA 36',
      icon: 'alfa',
      location: 'Realiza desplazamiento a la prevención Batidos de Tigre',
      status: 'DESPLAZAMIENTO / PREVENCIÓN'
    },
    {
      id: '4',
      name: 'MÓVIL 61',
      icon: 'movil',
      location: 'Barrio Rómulo Gallegos procedimiento de poda y tala árbol que cae en vía pública',
      status: 'PROCEDIMIENTO / EN SERVICIO'
    }
  ];

  const STATUS_PRESETS = [
    'DESPLAZAMIENTO / RETORNO',
    'PREVENCIÓN',
    'DESPLAZAMIENTO / PREVENCIÓN',
    'PROCEDIMIENTO / EN SERVICIO',
    'DISPONIBLE / EN CENTRAL',
    'EN COORDINACIÓN',
    'FUERA DE SERVICIO'
  ];

  // DOM Elements
  const boardTitleInput = document.getElementById('board-title');
  const boardSubtitleInput = document.getElementById('board-subtitle');
  const boardDateInput = document.getElementById('board-date');
  const boardBadgeInput = document.getElementById('board-badge');
  const btnTodayDate = document.getElementById('btn-today-date');
  const btnAddUnit = document.getElementById('btn-add-unit');
  const btnResetUnits = document.getElementById('btn-reset-units');
  const unitsEditorList = document.getElementById('units-editor-list');

  const canvas = document.getElementById('units-canvas');
  const ctx = canvas.getContext('2d');
  const canvasDimsEl = document.getElementById('canvas-dims');
  const btnDownloadPng = document.getElementById('btn-download-png');
  const btnShareImg = document.getElementById('btn-share-img');
  const statusEl = document.getElementById('units-status');
  const btnThemeToggle = document.getElementById('btn-theme-toggle');

  let units = structuredClone(DEFAULT_UNITS);
  const logoImg = new Image();
  let logoLoaded = false;
  logoImg.onload = () => {
    logoLoaded = true;
    renderCanvas();
  };
  logoImg.src = 'assets/logo-pc-tachira.jpg';

  const pad2 = (n) => String(n).padStart(2, '0');

  const setTodayDate = () => {
    const now = new Date();
    boardDateInput.value = `${pad2(now.getDate())} / ${pad2(now.getMonth() + 1)}`;
  };

  const showStatus = (msg, isError = false) => {
    statusEl.textContent = msg;
    statusEl.classList.toggle('is-error', isError);
    if (msg) {
      setTimeout(() => {
        if (statusEl.textContent === msg) statusEl.textContent = '';
      }, 4000);
    }
  };

  // =========================================================================
  // Persistence
  // =========================================================================
  const saveState = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          title: boardTitleInput.value,
          subtitle: boardSubtitleInput.value,
          date: boardDateInput.value,
          badge: boardBadgeInput.value,
          units
        })
      );
    } catch {
      // Ignore storage errors
    }
  };

  const loadState = () => {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        btnThemeToggle.setAttribute('aria-pressed', 'true');
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        setTodayDate();
        return;
      }
      const data = JSON.parse(raw);
      if (data.title) boardTitleInput.value = data.title;
      if (data.subtitle) boardSubtitleInput.value = data.subtitle;
      if (data.date) boardDateInput.value = data.date;
      else setTodayDate();
      if (data.badge) boardBadgeInput.value = data.badge;
      if (Array.isArray(data.units) && data.units.length > 0) {
        units = data.units;
      }
    } catch {
      setTodayDate();
    }
  };

  // =========================================================================
  // Editor UI
  // =========================================================================
  const renderEditor = () => {
    unitsEditorList.innerHTML = '';

    units.forEach((unit, idx) => {
      const card = document.createElement('div');
      card.className = 'unit-editor-card';

      const head = document.createElement('div');
      head.className = 'unit-editor-head';

      const title = document.createElement('span');
      title.className = 'unit-editor-title';
      title.textContent = `Unidad #${idx + 1}`;

      const headBtns = document.createElement('div');
      headBtns.className = 'history-actions';

      if (idx > 0) {
        const btnUp = document.createElement('button');
        btnUp.type = 'button';
        btnUp.className = 'btn btn-secondary btn-sm';
        btnUp.textContent = '↑';
        btnUp.title = 'Subir';
        btnUp.addEventListener('click', () => {
          [units[idx - 1], units[idx]] = [units[idx], units[idx - 1]];
          saveState();
          renderEditor();
          renderCanvas();
        });
        headBtns.append(btnUp);
      }

      if (idx < units.length - 1) {
        const btnDown = document.createElement('button');
        btnDown.type = 'button';
        btnDown.className = 'btn btn-secondary btn-sm';
        btnDown.textContent = '↓';
        btnDown.title = 'Bajar';
        btnDown.addEventListener('click', () => {
          [units[idx + 1], units[idx]] = [units[idx], units[idx + 1]];
          saveState();
          renderEditor();
          renderCanvas();
        });
        headBtns.append(btnDown);
      }

      if (units.length > 1) {
        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'btn btn-danger-outline btn-sm';
        btnDel.textContent = 'Eliminar';
        btnDel.addEventListener('click', () => {
          units = units.filter((u) => u.id !== unit.id);
          saveState();
          renderEditor();
          renderCanvas();
        });
        headBtns.append(btnDel);
      }

      head.append(title, headBtns);

      // Row 1: Name + Icon
      const row1 = document.createElement('div');
      row1.className = 'grid-2';

      const nameField = document.createElement('div');
      nameField.className = 'field';
      const nameLabel = document.createElement('label');
      nameLabel.textContent = 'Nombre de Unidad';
      const nameId = `unit-name-${unit.id}`;
      nameLabel.setAttribute('for', nameId);
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.id = nameId;
      nameInput.value = unit.name;
      nameInput.placeholder = 'Ej: ALFA 18, MÓVIL 66';
      nameInput.addEventListener('input', () => {
        unit.name = nameInput.value;
        saveState();
        renderCanvas();
      });
      nameField.append(nameLabel, nameInput);

      const iconField = document.createElement('div');
      iconField.className = 'field';
      const iconLabel = document.createElement('label');
      iconLabel.textContent = 'Ícono';
      const iconId = `unit-icon-${unit.id}`;
      iconLabel.setAttribute('for', iconId);
      const iconSelect = document.createElement('select');
      iconSelect.id = iconId;
      [
        ['alfa', '🚑 Ambulancia (Alfa)'],
        ['movil', '🚓 Móvil / Patrulla'],
        ['moto', '🏍️ Moto / Motorizada'],
        ['rescate', '🚒 Rescate / Camión']
      ].forEach(([val, label]) => {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = label;
        if (unit.icon === val) opt.selected = true;
        iconSelect.append(opt);
      });
      iconSelect.addEventListener('change', () => {
        unit.icon = iconSelect.value;
        saveState();
        renderCanvas();
      });
      iconField.append(iconLabel, iconSelect);
      row1.append(nameField, iconField);

      // Row 2: Location
      const locField = document.createElement('div');
      locField.className = 'field';
      const locLabel = document.createElement('label');
      locLabel.textContent = 'Lugar / Servicio en Curso';
      const locId = `unit-loc-${unit.id}`;
      locLabel.setAttribute('for', locId);
      const locInput = document.createElement('textarea');
      locInput.id = locId;
      locInput.rows = 2;
      locInput.value = unit.location;
      locInput.placeholder = 'Dónde está ubicada o qué servicio realiza';
      locInput.addEventListener('input', () => {
        unit.location = locInput.value;
        saveState();
        renderCanvas();
      });
      locField.append(locLabel, locInput);

      // Row 3: Status (input with datalist for presets + custom)
      const statusField = document.createElement('div');
      statusField.className = 'field';
      statusField.style.marginBlockEnd = '0';
      const statusLabel = document.createElement('label');
      statusLabel.textContent = 'Estado (ej. PREVENCIÓN, EN SERVICIO)';
      const statusId = `unit-status-${unit.id}`;
      statusLabel.setAttribute('for', statusId);
      const statusInput = document.createElement('input');
      statusInput.type = 'text';
      statusInput.id = statusId;
      statusInput.setAttribute('list', 'status-presets-list');
      statusInput.value = unit.status;
      statusInput.addEventListener('input', () => {
        unit.status = statusInput.value;
        saveState();
        renderCanvas();
      });
      statusField.append(statusLabel, statusInput);

      card.append(head, row1, locField, statusField);
      unitsEditorList.append(card);
    });

    if (!document.getElementById('status-presets-list')) {
      const dl = document.createElement('datalist');
      dl.id = 'status-presets-list';
      STATUS_PRESETS.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s;
        dl.append(opt);
      });
      document.body.append(dl);
    }
  };

  // =========================================================================
  // Canvas Drawing Helpers
  // =========================================================================
  const roundRectPath = (x, y, w, h, r) => {
    const rad = typeof r === 'number' ? { tl: r, tr: r, br: r, bl: r } : r;
    ctx.beginPath();
    ctx.moveTo(x + rad.tl, y);
    ctx.lineTo(x + w - rad.tr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad.tr);
    ctx.lineTo(x + w, y + h - rad.br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad.br, y + h);
    ctx.lineTo(x + rad.bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad.bl);
    ctx.lineTo(x, y + rad.tl);
    ctx.quadraticCurveTo(x, y, x + rad.tl, y);
    ctx.closePath();
  };

  const wrapText = (text, maxWidth, font) => {
    ctx.font = font;
    const words = String(text || '').split(/\s+/).filter(Boolean);
    if (words.length === 0) return [''];
    const lines = [];
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  };

  const drawUnitIcon = (type, x, y) => {
    ctx.save();
    ctx.translate(x, y);

    if (type === 'alfa' || type === 'rescate') {
      // Ambulance / Rescue van
      ctx.fillStyle = '#ffffff';
      roundRectPath(0, 8, 62, 30, 6);
      ctx.fill();
      // Windshield
      ctx.fillStyle = '#0c2a52';
      ctx.beginPath();
      ctx.moveTo(43, 12);
      ctx.lineTo(54, 12);
      ctx.lineTo(58, 22);
      ctx.lineTo(43, 22);
      ctx.closePath();
      ctx.fill();
      // Red stripe
      ctx.fillStyle = type === 'rescate' ? '#f97316' : '#dc2626';
      ctx.fillRect(2, 24, 58, 5);
      // Cross
      ctx.fillStyle = '#0c2a52';
      ctx.fillRect(16, 13, 4, 10);
      ctx.fillRect(13, 16, 10, 4);
      // Lightbar
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(22, 3, 12, 5);
      // Wheels
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(14, 38, 6.5, 0, Math.PI * 2);
      ctx.arc(48, 38, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(14, 38, 2.5, 0, Math.PI * 2);
      ctx.arc(48, 38, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'moto') {
      // Motorcycle
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(14, 34, 8, 0, Math.PI * 2);
      ctx.arc(48, 34, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(14, 30);
      ctx.lineTo(28, 16);
      ctx.lineTo(42, 16);
      ctx.lineTo(48, 30);
      ctx.lineTo(36, 30);
      ctx.lineTo(24, 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(24, 19, 14, 4);
    } else {
      // Móvil / Patrol car
      ctx.fillStyle = '#ffffff';
      roundRectPath(2, 18, 58, 18, 6);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(13, 18);
      ctx.lineTo(21, 8);
      ctx.lineTo(42, 8);
      ctx.lineTo(50, 18);
      ctx.closePath();
      ctx.fill();
      // Windows
      ctx.fillStyle = '#0c2a52';
      ctx.beginPath();
      ctx.moveTo(17, 17);
      ctx.lineTo(22, 10);
      ctx.lineTo(31, 10);
      ctx.lineTo(31, 17);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(34, 10);
      ctx.lineTo(41, 10);
      ctx.lineTo(46, 17);
      ctx.lineTo(34, 17);
      ctx.closePath();
      ctx.fill();
      // Red/Blue lightbar
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(25, 3, 7, 5);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(32, 3, 7, 5);
      // Stripe
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(4, 24, 54, 4);
      // Wheels
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(15, 36, 6.5, 0, Math.PI * 2);
      ctx.arc(47, 36, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(15, 36, 2.5, 0, Math.PI * 2);
      ctx.arc(47, 36, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  // =========================================================================
  // Main Canvas Render
  // =========================================================================
  const renderCanvas = () => {
    const W = 1080;
    const cardMarginX = 28;
    const cardMarginY = 26;
    const innerPadX = 34;

    const locFont = '500 28px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    const statusFont = '800 22px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

    // Measure each unit card height dynamically
    const cardLayouts = units.map((u) => {
      const locLines = wrapText(u.location || 'Sin novedad', 550, locFont);
      const statusText = (u.status || 'EN SERVICIO').toUpperCase();
      // Split status by '/' if present for clean 2-line pill
      let statusLines;
      if (statusText.includes('/')) {
        const parts = statusText.split('/').map((s) => s.trim()).filter(Boolean);
        statusLines = parts.length > 1 ? [parts[0], `/ ${parts.slice(1).join(' / ')}`] : [statusText];
      } else {
        statusLines = wrapText(statusText, 240, statusFont);
      }

      const locHeight = Math.max(1, locLines.length) * 36;
      const statusHeight = Math.max(1, statusLines.length) * 28 + 28;
      const bodyHeight = Math.max(112, locHeight + 44, statusHeight + 32);

      return { unit: u, locLines, statusLines, bodyHeight };
    });

    const headerHeight = 295;
    const unitsTotalHeight = cardLayouts.reduce((acc, c) => acc + c.bodyHeight + 64, 0);
    const H = Math.max(920, headerHeight + unitsTotalHeight + 54);

    canvas.width = W;
    canvas.height = H;
    canvasDimsEl.textContent = `${W} × ${H} px`;

    // 1. Outer Navy Background + Corner Stripes
    ctx.fillStyle = '#0b2240';
    ctx.fillRect(0, 0, W, H);

    // Top-right corner stripes
    ctx.save();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(W - 220, 0);
    ctx.lineTo(W - 120, 0);
    ctx.lineTo(W, 120);
    ctx.lineTo(W, 220);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(W - 110, 0);
    ctx.lineTo(W - 40, 0);
    ctx.lineTo(W, 40);
    ctx.lineTo(W, 110);
    ctx.closePath();
    ctx.fill();

    // Left middle red/orange accent
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.lineTo(40, 170);
    ctx.lineTo(40, 250);
    ctx.lineTo(0, 290);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(W - 40, 130);
    ctx.lineTo(W, 90);
    ctx.lineTo(W, 210);
    ctx.lineTo(W - 40, 250);
    ctx.closePath();
    ctx.fill();

    // Bottom stripes
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(150, H);
    ctx.lineTo(310, H);
    ctx.lineTo(390, H - 55);
    ctx.lineTo(230, H - 55);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(W - 340, H);
    ctx.lineTo(W - 140, H);
    ctx.lineTo(W - 60, H - 55);
    ctx.lineTo(W - 260, H - 55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Main White Card
    const cardW = W - cardMarginX * 2;
    const cardH = H - cardMarginY * 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ffffff';
    roundRectPath(cardMarginX, cardMarginY, cardW, cardH, 28);
    ctx.fill();
    ctx.restore();

    // 3. Top Header: Logo + Title
    const logoX = cardMarginX + 34;
    const logoY = cardMarginY + 22;
    const logoSize = 122;
    if (logoLoaded) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
      ctx.restore();
    } else {
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    const titleText = (boardTitleInput.value || 'DIRECCIÓN DE UNIDADES').toUpperCase();
    ctx.fillStyle = '#0c2a52';
    ctx.font = '900 54px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(titleText, logoX + logoSize + 24, logoY + logoSize / 2 + 2, cardW - logoSize - 90);

    // Thin accent divider line + slanted parallelograms
    const lineY = logoY + logoSize + 14;
    ctx.fillStyle = '#f97316';
    ctx.fillRect(cardMarginX, lineY, cardW, 4);

    const drawSlant = (sx, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(sx, lineY + 14);
      ctx.lineTo(sx + 48, lineY + 14);
      ctx.lineTo(sx + 62, lineY - 4);
      ctx.lineTo(sx + 14, lineY - 4);
      ctx.closePath();
      ctx.fill();
    };
    drawSlant(cardMarginX + 340, '#1d4ed8');
    drawSlant(cardMarginX + 402, '#dc2626');
    drawSlant(cardMarginX + 464, '#fbbf24');

    // 4. Navy Subheader Bar
    const barY = lineY + 14;
    const barH = 56;
    ctx.fillStyle = '#0c2a52';
    ctx.fillRect(cardMarginX, barY, cardW, barH);

    const subtitleText = (boardSubtitleInput.value || 'ESTADO DE UNIDADES Y SERVICIOS EN CURSO').toUpperCase();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subtitleText, W / 2, barY + barH / 2 + 1, cardW - 40);

    // 5. Date & Badge Pill Row
    const badgeY = barY + barH;
    const badgeH = 44;
    ctx.fillStyle = '#0c2a52';
    ctx.fillRect(cardMarginX + 490, badgeY, 220, badgeH);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(cardMarginX + 710, badgeY);
    ctx.lineTo(cardMarginX + 945, badgeY);
    ctx.lineTo(cardMarginX + 925, badgeY + badgeH);
    ctx.lineTo(cardMarginX + 690, badgeY + badgeH);
    ctx.closePath();
    ctx.fill();

    // Date text
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`📅 ${boardDateInput.value || '-- / --'}`, cardMarginX + 595, badgeY + badgeH / 2 + 1);

    // Right badge text
    const badgeText = (boardBadgeInput.value || 'EN TIEMPO REAL').toUpperCase();
    ctx.font = '800 23px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(badgeText, cardMarginX + 820, badgeY + badgeH / 2 + 1, 200);

    // 6. Draw Each Unit Card
    let curY = badgeY + badgeH + 34;
    const boxX = cardMarginX + innerPadX;
    const boxW = cardW - innerPadX * 2;

    for (const item of cardLayouts) {
      const tabY = curY;
      const tabH = 54;
      const boxY = tabY + 34;

      // White card body with shadow + border
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#ffffff';
      roundRectPath(boxX, boxY, boxW, item.bodyHeight, 14);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#0c2a52';
      ctx.lineWidth = 2;
      roundRectPath(boxX, boxY, boxW, item.bodyHeight, 14);
      ctx.stroke();

      // Folded orange corner under ribbon
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(boxX - 10, tabY + tabH);
      ctx.lineTo(boxX, tabY + tabH);
      ctx.lineTo(boxX, tabY + tabH + 14);
      ctx.closePath();
      ctx.fill();

      // Navy Ribbon Tab
      const tabX = boxX - 10;
      const tabW = 335;
      ctx.fillStyle = '#0c2a52';
      ctx.beginPath();
      ctx.moveTo(tabX + 10, tabY);
      ctx.lineTo(tabX + tabW, tabY);
      ctx.lineTo(tabX + tabW - 22, tabY + tabH);
      ctx.lineTo(tabX, tabY + tabH);
      ctx.lineTo(tabX, tabY + 10);
      ctx.closePath();
      ctx.fill();

      // Slanted orange stripe on right of ribbon
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(tabX + tabW + 8, tabY);
      ctx.lineTo(tabX + tabW + 20, tabY);
      ctx.lineTo(tabX + tabW - 2, tabY + tabH);
      ctx.lineTo(tabX + tabW - 14, tabY + tabH);
      ctx.closePath();
      ctx.fill();

      // Unit Icon & Name
      drawUnitIcon(item.unit.icon, tabX + 14, tabY + 6);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 34px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText((item.unit.name || 'UNIDAD').toUpperCase(), tabX + 92, tabY + tabH / 2 + 2, tabW - 115);

      // Location Text (Left inside box)
      ctx.fillStyle = '#111827';
      ctx.font = locFont;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const contentTop = boxY + 26;
      const contentH = item.bodyHeight - 26;
      const totalLocTextH = item.locLines.length * 36;
      let textY = contentTop + (contentH - totalLocTextH) / 2 + 18;
      for (const line of item.locLines) {
        ctx.fillText(line, boxX + 26, textY);
        textY += 36;
      }

      // Status Pill Box (Right inside box)
      const pillW = 272;
      const pillH = Math.max(68, item.statusLines.length * 28 + 26);
      const pillX = boxX + boxW - pillW - 22;
      const pillY = contentTop + (contentH - pillH) / 2;

      ctx.fillStyle = '#ffffff';
      roundRectPath(pillX, pillY, pillW, pillH, 12);
      ctx.fill();
      ctx.strokeStyle = '#0c2a52';
      ctx.lineWidth = 2.2;
      roundRectPath(pillX, pillY, pillW, pillH, 12);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = statusFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const totalStatH = item.statusLines.length * 28;
      let statY = pillY + (pillH - totalStatH) / 2 + 14;
      for (const sLine of item.statusLines) {
        ctx.fillText(sLine, pillX + pillW / 2, statY, pillW - 16);
        statY += 28;
      }

      curY = boxY + item.bodyHeight + 24;
    }
  };

  // =========================================================================
  // Actions & Listeners
  // =========================================================================
  [boardTitleInput, boardSubtitleInput, boardDateInput, boardBadgeInput].forEach((el) => {
    el.addEventListener('input', () => {
      saveState();
      renderCanvas();
    });
  });

  btnTodayDate.addEventListener('click', () => {
    setTodayDate();
    saveState();
    renderCanvas();
  });

  btnAddUnit.addEventListener('click', () => {
    units.push({
      id: String(Date.now()),
      name: `ALFA ${units.length + 1}`,
      icon: 'alfa',
      location: 'En desplazamiento / Servicio',
      status: 'PROCEDIMIENTO / EN SERVICIO'
    });
    saveState();
    renderEditor();
    renderCanvas();
    showStatus('Unidad agregada.');
  });

  btnResetUnits.addEventListener('click', () => {
    if (window.confirm('¿Restaurar las 4 unidades de ejemplo?')) {
      units = structuredClone(DEFAULT_UNITS);
      setTodayDate();
      saveState();
      renderEditor();
      renderCanvas();
      showStatus('Plantilla de unidades restaurada.');
    }
  });

  btnDownloadPng.addEventListener('click', () => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const today = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Direccion_Unidades_PCT_${today}.png`;
      document.body.append(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showStatus('✅ Imagen PNG descargada.');
    }, 'image/png');
  });

  btnShareImg.addEventListener('click', () => {
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const today = new Date().toISOString().slice(0, 10);
      const file = new File([blob], `Direccion_Unidades_PCT_${today}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'Dirección de Unidades - PC Táchira',
            text: 'Estado de unidades y servicios en curso.'
          });
          showStatus('📲 Imagen compartida.');
          return;
        } catch {
          // User cancelled or share failed; fall back silently
          return;
        }
      }
      // Fallback for desktop browsers: download PNG
      btnDownloadPng.click();
      showStatus('⬇️ En computadora se descargó el PNG para adjuntarlo en WhatsApp.');
    }, 'image/png');
  });

  btnThemeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      btnThemeToggle.setAttribute('aria-pressed', 'false');
      localStorage.setItem(THEME_KEY, 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      btnThemeToggle.setAttribute('aria-pressed', 'true');
      localStorage.setItem(THEME_KEY, 'dark');
    }
  });

  // Init
  loadState();
  renderEditor();
  renderCanvas();
})();
