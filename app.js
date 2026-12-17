(() => {
  const STORAGE_KEYS = {
    MINUTA: 'ven911_pct_minuta_v1',
    SETTINGS: 'ven911_pct_settings_v1',
    THEME: 'ven911_pct_theme_v1'
  };

  // DOM Elements - Individual Procedure (Priority)
  const procForm = document.getElementById('proc-form');
  const procCategory = document.getElementById('proc-category');
  const customCategoryWrap = document.getElementById('custom-category-wrap');
  const customCategoryInput = document.getElementById('custom-category');
  const minutaNumberInput = document.getElementById('minuta-number');
  const passTimeInput = document.getElementById('pass-time');
  const pcMunicipalSelect = document.getElementById('pc-municipal');
  const unitInput = document.getElementById('unit-dispatched');
  const eventDetailInput = document.getElementById('event-detail');
  const addressInput = document.getElementById('address');
  const callerInput = document.getElementById('caller-info');
  const receiverInput = document.getElementById('pct-receiver');
  const phoneInput = document.getElementById('whatsapp-phone');

  const procPreviewTextEl = document.getElementById('proc-preview-text');
  const procPreviewTimeEl = document.getElementById('proc-preview-time');
  const procCharCountEl = document.getElementById('proc-char-count');
  const statusBannerEl = document.getElementById('status-banner');

  const btnNow = document.getElementById('btn-now');
  const btnClearProc = document.getElementById('btn-clear-proc');
  const btnSaveOnly = document.getElementById('btn-save-only');
  const btnCopyProc = document.getElementById('btn-copy-proc');
  const btnOpenWaProc = document.getElementById('btn-open-wa-proc');

  // DOM Elements - End of Shift (Bottom of Page)
  const shiftForm = document.getElementById('shift-form');
  const dispatcherInput = document.getElementById('dispatcher-name');
  const shiftHoursInput = document.getElementById('shift-hours');
  const countPctEl = document.getElementById('count-pct');
  const countBomberosEl = document.getElementById('count-bomberos');
  const minutaListEl = document.getElementById('minuta-items-list');

  const shiftPreviewTextEl = document.getElementById('shift-preview-text');
  const shiftPreviewTimeEl = document.getElementById('shift-preview-time');
  const shiftCharCountEl = document.getElementById('shift-char-count');
  const shiftStatusBannerEl = document.getElementById('shift-status-banner');

  const btnNewShift = document.getElementById('btn-new-shift');
  const btnExportExcel = document.getElementById('btn-export-excel');
  const btnCopyShift = document.getElementById('btn-copy-shift');
  const btnOpenWaShift = document.getElementById('btn-open-wa-shift');
  const btnThemeToggle = document.getElementById('btn-theme-toggle');

  let editingId = null;
  let minutaItems = [];
  let unitAutoFilled = false;

  // =========================================================================
  // 1. Accessible ARIA & :user-invalid Sync (Modern Web Guidance)
  // =========================================================================
  const linkError = (el, shown) => {
    const errorId = el.dataset?.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);
  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute('aria-label')}: `);
    });
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const flagged = new WeakSet();
  const announced = new WeakSet();

  const syncAria = (el, announce = false) => {
    if (!el.matches?.('input, select, textarea')) return;
    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : el.classList.contains('user-invalid-fallback');

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  const initAriaSync = () => {
    document.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el));
    document.addEventListener('blur', (e) => syncAria(e.target, true), true);
    document.addEventListener('input', (e) => {
      if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
    });
    document.addEventListener('change', (e) => syncAria(e.target, true), true);
    document.addEventListener(
      'invalid',
      (e) => {
        announced.add(e.target);
        if (!CSS.supports('selector(:user-invalid)')) {
          e.target.classList.add('user-invalid-fallback');
        }
        syncAria(e.target);
      },
      true
    );
    document.addEventListener(
      'reset',
      (e) => {
        setTimeout(() => {
          [...e.target.elements].forEach((el) => {
            el.classList?.remove('user-invalid-fallback');
            syncAria(el);
          });
        });
      },
      true
    );
  };

  // =========================================================================
  // 2. Helpers & Formatting
  // =========================================================================
  const pad2 = (n) => String(Math.max(0, Number(n) || 0)).padStart(2, '0');

  const escapeHtml = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const setCurrentTime = () => {
    const now = new Date();
    const hh = pad2(now.getHours());
    const mm = pad2(now.getMinutes());
    passTimeInput.value = `${hh}:${mm}`;
    procPreviewTimeEl.textContent = `${hh}:${mm}`;
    shiftPreviewTimeEl.textContent = `${hh}:${mm}`;
  };

  const showBanner = (el, msg, isError = false) => {
    el.textContent = msg;
    el.classList.toggle('is-error', isError);
    if (msg) {
      setTimeout(() => {
        if (el.textContent === msg) el.textContent = '';
      }, 4500);
    }
  };

  const getSelectedRadio = (form, name) => {
    const checked = form.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : '';
  };

  const getCategoryValue = () => {
    if (procCategory.value === 'Otro') {
      return customCategoryInput.value.trim() || 'Otro Procedimiento';
    }
    return procCategory.value;
  };

  // =========================================================================
  // 3. Report Text Generators (Exact VEN 9-1-1 Táchira Formats)
  // =========================================================================
  const formatSingleProcedureMessage = (item) => {
    const dispatcher = dispatcherInput.value.trim() || 'Despachador de Guardia';
    const lines = [
      'SISTEMA NACIONAL DE GESTIÓN DEL RIESGO',
      'PROTECCIÓN CIVIL ADMINISTRACIÓN DE DESASTRES TÁCHIRA',
      'MÓDULO VEN 9-1-1 TÁCHIRA',
      '',
      `DESPACHADOR DE GUARDIA: ${dispatcher}`,
      `HORA DE PASE DE INFORMACIÓN A LA CENTRAL: ${item.time || '--:--'}`,
      '',
      `TIPO DE EVENTO: ${item.eventDetail || ''}`
    ];
    if (item.address && item.address.trim()) {
      lines.push('', `DIRECCIÓN: ${item.address.trim()}`);
    }
    lines.push(
      '',
      `SOLICITANTE Y TLFN: ${item.caller || ''}`,
      '',
      `QUIEN RECIBE LA INFORMACIÓN EN PCT: ${item.receiver || ''}`,
      '',
      `UNIDAD QUE SE DESPLAZA AL SITIO: ${item.unit || 'En coordinación.'}`
    );
    return lines.join('\n');
  };

  const formatMinutaEntry = (item) => {
    const lines = [
      `${item.number}. HORA DE PASE DE INFORMACIÓN A LA CENTRAL: ${item.time || '--:--'}`,
      `TIPO DE EVENTO: ${item.eventDetail || ''}`
    ];
    if (item.address && item.address.trim()) {
      lines.push(`DIRECCIÓN: ${item.address.trim()}`);
    }
    lines.push(`SOLICITANTE Y TLFN: ${item.caller || ''}`);
    lines.push(`QUIEN RECIBE LA INFORMACIÓN EN PCT: ${item.receiver || ''}`);
    lines.push(`UNIDAD QUE SE DESPLAZA AL SITIO: ${item.unit || 'En coordinación.'}`);
    return lines.join('\n');
  };

  const getCurrentFormItem = () => ({
    id: editingId || String(Date.now()),
    number: Number(minutaNumberInput.value) || minutaItems.length + 1,
    agency: getSelectedRadio(procForm, 'agency') || 'PCT',
    category: getCategoryValue() || 'Sin categoría',
    time: passTimeInput.value || '--:--',
    eventDetail: eventDetailInput.value.trim(),
    address: addressInput.value.trim(),
    caller: callerInput.value.trim(),
    receiver: receiverInput.value.trim(),
    unit: unitInput.value.trim() || 'En coordinación.'
  });

  const tallyByCategory = (items) => {
    const counts = new Map();
    for (const item of items) {
      const key = item.category || 'Otro';
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  };

  const formatConsolidatedReport = () => {
    const dispatcher = dispatcherInput.value.trim() || 'Despachador de Guardia';
    const hours = shiftHoursInput.value.trim() || '17 HORAS';
    const scope = getSelectedRadio(shiftForm, 'summary_scope') || 'full';

    const pctItems = minutaItems.filter((i) => i.agency === 'PCT');
    const bomberosItems = minutaItems.filter((i) => i.agency === 'BOMBEROS');

    const lines = [
      'SISTEMA NACIONAL DE GESTIÓN DEL RIESGO',
      'PROTECCIÓN CIVIL ADMINISTRACIÓN DE DESASTRES TÁCHIRA',
      'MÓDULO VEN 9-1-1 TÁCHIRA',
      '',
      `DESPACHADOR DE GUARDIA (${hours}): ${dispatcher}`,
      '',
      `TOTAL DE PROCEDIMIENTOS VEN 9-1-1 ATENDIDOS POR PCT: ${pad2(pctItems.length)}`,
      '',
      'TIPOS DE PROCEDIMIENTOS:'
    ];

    if (pctItems.length === 0) {
      lines.push('* Sin procedimientos registrados: 00');
    } else {
      for (const [cat, count] of tallyByCategory(pctItems)) {
        lines.push(`* ${cat}: ${pad2(count)}`);
      }
    }

    lines.push(
      '',
      `PROCEDIMIENTOS ATENDIDOS POR BOMBEROS SC: ${pad2(bomberosItems.length)}`,
      '',
      'TIPOS DE PROCEDIMIENTOS:'
    );
    if (bomberosItems.length === 0) {
      lines.push('* Sin procedimientos registrados: 00');
    } else {
      for (const [cat, count] of tallyByCategory(bomberosItems)) {
        lines.push(`* ${cat}: ${pad2(count)}`);
      }
    }

    if (scope === 'full') {
      lines.push('', 'MINUTA DEL DÍA:', '');
      if (pctItems.length === 0) {
        lines.push('Sin novedades de PC registradas en la minuta.');
      } else {
        const sortedPct = [...pctItems].sort((a, b) => a.number - b.number);
        sortedPct.forEach((item, idx) => {
          lines.push(formatMinutaEntry({ ...item, number: idx + 1 }));
        });
      }
    }

    return lines.join('\n');
  };

  const updatePreviews = () => {
    const procText = formatSingleProcedureMessage(getCurrentFormItem());
    procPreviewTextEl.textContent = procText;
    procCharCountEl.textContent = `${procText.length} caracteres`;

    const shiftText = formatConsolidatedReport();
    shiftPreviewTextEl.textContent = shiftText;
    shiftCharCountEl.textContent = `${shiftText.length} caracteres`;

    const now = new Date();
    const timeStr = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    procPreviewTimeEl.textContent = timeStr;
    shiftPreviewTimeEl.textContent = timeStr;
  };

  // =========================================================================
  // 4. Persistence & Minuta List Rendering
  // =========================================================================
  const saveMinuta = () => {
    try {
      localStorage.setItem(STORAGE_KEYS.MINUTA, JSON.stringify(minutaItems));
    } catch {
      // Ignore storage quota errors
    }
  };

  const saveSettings = () => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.SETTINGS,
        JSON.stringify({
          dispatcher: dispatcherInput.value,
          hours: shiftHoursInput.value,
          receiver: receiverInput.value,
          phone: phoneInput.value
        })
      );
    } catch {
      // Ignore storage errors
    }
  };

  const loadState = () => {
    try {
      const savedMinuta = localStorage.getItem(STORAGE_KEYS.MINUTA);
      if (savedMinuta) {
        const parsed = JSON.parse(savedMinuta);
        if (Array.isArray(parsed)) minutaItems = parsed;
      }
      const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (savedSettings) {
        const s = JSON.parse(savedSettings);
        if (s.dispatcher) dispatcherInput.value = s.dispatcher;
        if (s.hours) shiftHoursInput.value = s.hours;
        if (s.receiver) receiverInput.value = s.receiver;
        if (s.phone) phoneInput.value = s.phone;
      }
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        btnThemeToggle.setAttribute('aria-pressed', 'true');
      }
    } catch {
      // Ignore parse errors
    }
  };

  const updateCountersAndList = () => {
    const pctCount = minutaItems.filter((i) => i.agency === 'PCT').length;
    const bombCount = minutaItems.filter((i) => i.agency === 'BOMBEROS').length;
    countPctEl.textContent = pad2(pctCount);
    countBomberosEl.textContent = pad2(bombCount);

    if (!editingId) {
      const maxNum = minutaItems.reduce((max, i) => Math.max(max, Number(i.number) || 0), 0);
      minutaNumberInput.value = String(maxNum + 1);
    }

    minutaListEl.innerHTML = '';
    if (minutaItems.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'history-empty';
      emptyLi.textContent = 'No hay procedimientos registrados en este turno todavía.';
      minutaListEl.append(emptyLi);
      return;
    }

    const sorted = [...minutaItems].sort((a, b) => a.number - b.number);
    for (const item of sorted) {
      const li = document.createElement('li');
      li.className = 'history-item';

      const meta = document.createElement('div');
      meta.className = 'history-meta';

      const title = document.createElement('span');
      title.className = 'history-title';
      const tag = document.createElement('span');
      tag.className = `agency-tag ${item.agency === 'BOMBEROS' ? 'bomberos' : 'pct'}`;
      tag.textContent = item.agency === 'BOMBEROS' ? 'BOMBEROS' : 'PCT';
      title.append(tag, `${item.number}. ${item.category} (${item.time})`);

      const sub = document.createElement('span');
      sub.className = 'history-sub';
      sub.textContent = `${item.eventDetail.slice(0, 75)}${item.eventDetail.length > 75 ? '…' : ''}`;

      meta.append(title, sub);

      const actions = document.createElement('div');
      actions.className = 'history-actions';

      const btnEdit = document.createElement('button');
      btnEdit.type = 'button';
      btnEdit.className = 'btn btn-secondary btn-sm';
      btnEdit.textContent = 'Editar';
      btnEdit.addEventListener('click', () => loadItemForEdit(item.id));

      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'btn btn-danger-outline btn-sm';
      btnDel.textContent = '✕';
      btnDel.title = `Eliminar procedimiento ${item.number}`;
      btnDel.addEventListener('click', () => deleteItem(item.id));

      actions.append(btnEdit, btnDel);
      li.append(meta, actions);
      minutaListEl.append(li);
    }
  };

  const loadItemForEdit = (id) => {
    const item = minutaItems.find((i) => i.id === id);
    if (!item) return;
    editingId = item.id;

    const agencyRadio = procForm.querySelector(`input[name="agency"][value="${item.agency}"]`);
    if (agencyRadio) agencyRadio.checked = true;

    const matchingOption = [...procCategory.options].find((o) => o.value === item.category);
    if (matchingOption) {
      procCategory.value = item.category;
      customCategoryWrap.hidden = true;
      customCategoryInput.required = false;
    } else {
      procCategory.value = 'Otro';
      customCategoryWrap.hidden = false;
      customCategoryInput.required = true;
      customCategoryInput.value = item.category;
    }

    minutaNumberInput.value = String(item.number);
    passTimeInput.value = item.time;
    eventDetailInput.value = item.eventDetail;
    addressInput.value = item.address || '';
    callerInput.value = item.caller;
    receiverInput.value = item.receiver;
    unitInput.value = item.unit;

    window.scrollTo({ top: 0, behavior: 'smooth' });
    updatePreviews();
    showBanner(statusBannerEl, `Editando procedimiento N.° ${item.number}.`);
  };

  const deleteItem = (id) => {
    minutaItems = minutaItems.filter((i) => i.id !== id);
    if (editingId === id) editingId = null;
    saveMinuta();
    updateCountersAndList();
    updatePreviews();
    showBanner(shiftStatusBannerEl, 'Procedimiento eliminado de la minuta.');
  };

  // =========================================================================
  // 5. Actions: Save, Copy, WhatsApp Send, Theme
  // =========================================================================
  const validateAndSaveCurrentProcedure = () => {
    if (!procForm.checkValidity()) {
      const firstInvalid = procForm.querySelector(':invalid');
      procForm.querySelectorAll(':invalid').forEach((el) => {
        el.dispatchEvent(new Event('invalid', { cancelable: true }));
      });
      if (firstInvalid) firstInvalid.focus();
      showBanner(statusBannerEl, 'Complete los campos obligatorios antes de guardar o enviar.', true);
      return null;
    }

    const item = getCurrentFormItem();
    if (editingId) {
      const idx = minutaItems.findIndex((i) => i.id === editingId);
      if (idx !== -1) minutaItems[idx] = item;
      else minutaItems.push(item);
      editingId = null;
    } else {
      minutaItems.push(item);
    }

    saveMinuta();
    saveSettings();
    updateCountersAndList();
    updatePreviews();
    return item;
  };

  const resetProcFields = (keepReceiver = true) => {
    const savedReceiver = receiverInput.value;
    editingId = null;
    unitAutoFilled = false;
    procForm.reset();
    customCategoryWrap.hidden = true;
    customCategoryInput.required = false;
    setCurrentTime();
    unitInput.value = 'En coordinación.';
    if (keepReceiver && savedReceiver) {
      receiverInput.value = savedReceiver;
    }
    updateCountersAndList();
    updatePreviews();
  };

  const copyTextToClipboard = async (text, bannerEl) => {
    try {
      await navigator.clipboard.writeText(text);
      showBanner(bannerEl, '✅ Reporte copiado al portapapeles.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showBanner(bannerEl, '✅ Reporte copiado al portapapeles.');
    }
  };

  const openInWhatsApp = (text, bannerEl) => {
    if (phoneInput.value.trim() && !phoneInput.checkValidity()) {
      phoneInput.dispatchEvent(new Event('invalid', { cancelable: true }));
      phoneInput.focus();
      showBanner(bannerEl, 'Verifique el número de WhatsApp destino.', true);
      return;
    }
    saveSettings();
    const rawPhone = phoneInput.value.replace(/[^\d]/g, '');
    const encoded = encodeURIComponent(text);
    const url = rawPhone
      ? `https://wa.me/${rawPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    showBanner(bannerEl, '📲 Abriendo WhatsApp con el reporte listo…');
  };

  const exportToExcel = () => {
    if (minutaItems.length === 0) {
      showBanner(shiftStatusBannerEl, 'No hay procedimientos registrados para exportar.', true);
      return;
    }

    const dispatcher = escapeHtml(dispatcherInput.value.trim() || 'Despachador de Guardia');
    const hours = escapeHtml(shiftHoursInput.value.trim() || '17 HORAS');
    const pctItems = minutaItems.filter((i) => i.agency === 'PCT');
    const bomberosItems = minutaItems.filter((i) => i.agency === 'BOMBEROS');
    const sorted = [...minutaItems].sort((a, b) => a.number - b.number);

    const summaryRowsPct = [...tallyByCategory(pctItems)]
      .map(
        ([cat, count]) =>
          `<tr><td>PCT / PC Municipal</td><td>${escapeHtml(cat)}</td><td align="center">${pad2(count)}</td></tr>`
      )
      .join('');

    const summaryRowsBomb = [...tallyByCategory(bomberosItems)]
      .map(
        ([cat, count]) =>
          `<tr><td>Bomberos SC</td><td>${escapeHtml(cat)}</td><td align="center">${pad2(count)}</td></tr>`
      )
      .join('');

    const detailRows = sorted
      .map(
        (item) => `
      <tr>
        <td align="center">${escapeHtml(item.number)}</td>
        <td>${item.agency === 'BOMBEROS' ? 'Bomberos SC' : 'PCT / PC Municipal'}</td>
        <td>${escapeHtml(item.category)}</td>
        <td align="center">${escapeHtml(item.time)}</td>
        <td>${escapeHtml(item.eventDetail)}</td>
        <td>${escapeHtml(item.address || '')}</td>
        <td>${escapeHtml(item.caller)}</td>
        <td>${escapeHtml(item.receiver)}</td>
        <td>${escapeHtml(item.unit)}</td>
      </tr>`
      )
      .join('');

    const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
    table { border-collapse: collapse; width: 100%; margin-bottom: 16px; }
    th, td { border: 1px solid #94a3b8; padding: 6px 8px; vertical-align: top; }
    th { background-color: #0f4c81; color: #ffffff; font-weight: bold; }
    .title { font-size: 13pt; font-weight: bold; background-color: #e2e8f0; }
    .subtitle { font-weight: bold; background-color: #f1f5f9; }
  </style>
</head>
<body>
  <table>
    <tr><td colspan="9" class="title">SISTEMA NACIONAL DE GESTIÓN DEL RIESGO - PROTECCIÓN CIVIL TÁCHIRA - MÓDULO VEN 9-1-1 TÁCHIRA</td></tr>
    <tr><td colspan="9" class="subtitle">DESPACHADOR DE GUARDIA (${hours}): ${dispatcher}</td></tr>
    <tr><td colspan="3"><strong>TOTAL PCT / PC MUNICIPALES:</strong> ${pad2(pctItems.length)}</td><td colspan="6"><strong>TOTAL BOMBEROS SC:</strong> ${pad2(bomberosItems.length)}</td></tr>
  </table>

  <table>
    <thead>
      <tr>
        <th>Organismo</th>
        <th>Tipo de Procedimiento</th>
        <th>Cantidad</th>
      </tr>
    </thead>
    <tbody>
      ${summaryRowsPct || '<tr><td>PCT / PC Municipal</td><td>Sin procedimientos</td><td align="center">00</td></tr>'}
      ${summaryRowsBomb || '<tr><td>Bomberos SC</td><td>Sin procedimientos</td><td align="center">00</td></tr>'}
    </tbody>
  </table>

  <table>
    <thead>
      <tr>
        <th>N°</th>
        <th>Organismo</th>
        <th>Categoría</th>
        <th>Hora de Pase</th>
        <th>Tipo de Evento</th>
        <th>Dirección</th>
        <th>Solicitante y Tlfn</th>
        <th>Quien Recibe en PCT</th>
        <th>Unidad que se Desplaza</th>
      </tr>
    </thead>
    <tbody>
      ${detailRows}
    </tbody>
  </table>
</body>
</html>`;

    const blob = new Blob(['\uFEFF', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Reporte_VEN911_PCT_${today}.xls`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showBanner(shiftStatusBannerEl, '📊 Archivo Excel descargado.');
  };

  // =========================================================================
  // 6. Event Listeners
  // =========================================================================
  procCategory.addEventListener('change', () => {
    const isOther = procCategory.value === 'Otro';
    customCategoryWrap.hidden = !isOther;
    customCategoryInput.required = isOther;
    if (!isOther) {
      customCategoryInput.value = '';
      syncAria(customCategoryInput);
    }
    updatePreviews();
  });

  btnNow.addEventListener('click', () => {
    setCurrentTime();
    updatePreviews();
  });

  pcMunicipalSelect.addEventListener('change', () => {
    const selected = pcMunicipalSelect.value;
    const currentVal = unitInput.value.trim();
    if (selected) {
      if (!currentVal || currentVal === 'En coordinación.' || unitAutoFilled) {
        unitInput.value = `Alfa 1 ${selected}`;
        unitAutoFilled = true;
        syncAria(unitInput);
      }
    } else if (unitAutoFilled) {
      unitInput.value = 'En coordinación.';
      unitAutoFilled = false;
    }
    updatePreviews();
  });

  unitInput.addEventListener('input', () => {
    unitAutoFilled = false;
  });

  procForm.addEventListener('input', updatePreviews);
  procForm.addEventListener('change', updatePreviews);
  shiftForm.addEventListener('input', () => {
    saveSettings();
    updatePreviews();
  });
  shiftForm.addEventListener('change', () => {
    saveSettings();
    updatePreviews();
  });
  phoneInput.addEventListener('input', saveSettings);

  btnSaveOnly.addEventListener('click', () => {
    const saved = validateAndSaveCurrentProcedure();
    if (saved) {
      showBanner(statusBannerEl, `✅ Procedimiento N.° ${saved.number} guardado en el reporte del día.`);
      resetProcFields(true);
    }
  });

  procForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const saved = validateAndSaveCurrentProcedure();
    if (saved) {
      openInWhatsApp(formatSingleProcedureMessage(saved), statusBannerEl);
      resetProcFields(true);
    }
  });

  btnOpenWaProc.addEventListener('click', () => {
    const saved = validateAndSaveCurrentProcedure();
    if (saved) {
      openInWhatsApp(formatSingleProcedureMessage(saved), statusBannerEl);
      resetProcFields(true);
    }
  });

  btnCopyProc.addEventListener('click', () => {
    copyTextToClipboard(formatSingleProcedureMessage(getCurrentFormItem()), statusBannerEl);
  });

  btnClearProc.addEventListener('click', () => {
    resetProcFields(true);
    showBanner(statusBannerEl, 'Campos limpiados para un nuevo procedimiento.');
  });

  btnCopyShift.addEventListener('click', () => {
    copyTextToClipboard(formatConsolidatedReport(), shiftStatusBannerEl);
  });

  btnExportExcel.addEventListener('click', exportToExcel);

  btnOpenWaShift.addEventListener('click', () => {
    if (!shiftForm.checkValidity()) {
      const firstInvalid = shiftForm.querySelector(':invalid');
      shiftForm.querySelectorAll(':invalid').forEach((el) => {
        el.dispatchEvent(new Event('invalid', { cancelable: true }));
      });
      if (firstInvalid) firstInvalid.focus();
      showBanner(shiftStatusBannerEl, 'Ingrese el nombre del despachador de guardia.', true);
      return;
    }
    openInWhatsApp(formatConsolidatedReport(), shiftStatusBannerEl);
  });

  btnNewShift.addEventListener('click', () => {
    if (minutaItems.length === 0) {
      showBanner(shiftStatusBannerEl, 'La minuta del día ya está vacía.');
      return;
    }
    if (window.confirm('¿Desea iniciar un nuevo turno? Se borrarán los procedimientos del día actual.')) {
      minutaItems = [];
      editingId = null;
      saveMinuta();
      updateCountersAndList();
      updatePreviews();
      showBanner(shiftStatusBannerEl, 'Nuevo turno iniciado. Contadores reiniciados a 00.');
    }
  });

  btnThemeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      btnThemeToggle.setAttribute('aria-pressed', 'false');
      localStorage.setItem(STORAGE_KEYS.THEME, 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      btnThemeToggle.setAttribute('aria-pressed', 'true');
      localStorage.setItem(STORAGE_KEYS.THEME, 'dark');
    }
  });

  // =========================================================================
  // 7. Init
  // =========================================================================
  loadState();
  setCurrentTime();
  initAriaSync();
  updateCountersAndList();
  updatePreviews();
})();
