/* -------------------------------------------------------------
       App Catalog & Categorization Metadata
       ------------------------------------------------------------- */
    let APP_CATALOG = {};

    function formatCategorySlug(slug) {
      if (!slug) return 'Creative App';
      const lower = slug.toLowerCase();
      if (lower === 'cad' || lower === '3d' || lower === '3d & cad') return '3D & CAD';
      if (lower === 'graphics' || lower === 'graphics & photo') return 'Graphics & Photo';
      if (lower === 'vector' || lower === 'vector & design') return 'Vector & Design';
      if (lower === 'documents' || lower === 'docs') return 'Documents';
      if (lower === 'audio' || lower === 'sound') return 'Audio';
      if (/[A-Z\s&]/.test(slug)) return slug;
      return slug
        .replace(/[-_]/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .split(' ')
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }

    /* -------------------------------------------------------------
       App Catalog & Dynamic Metadata Generator
       ------------------------------------------------------------- */
    const dynamicAppMetaCache = new Map();
    let nextDynamicNum = 16;

    const PALETTES = [
      { accent: '#6366f1', grad: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)' }, // Indigo
      { accent: '#ec4899', grad: 'linear-gradient(135deg, #db2777 0%, #ec4899 100%)' }, // Pink
      { accent: '#14b8a6', grad: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)' }, // Teal
      { accent: '#f59e0b', grad: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)' }, // Amber
      { accent: '#8b5cf6', grad: 'linear-gradient(135deg, #7c3aed 0%, #8b5cf6 100%)' }, // Violet
      { accent: '#06b6d4', grad: 'linear-gradient(135deg, #0891b2 0%, #06b6d4 100%)' }, // Cyan
      { accent: '#10b981', grad: 'linear-gradient(135deg, #059669 0%, #10b981 100%)' }, // Emerald
      { accent: '#f43f5e', grad: 'linear-gradient(135deg, #e11d48 0%, #f43f5e 100%)' }, // Rose
    ];

    function getAppMeta(appName) {
      const rawKey = (appName || '').trim().toLowerCase();
      const key = rawKey.replace(/^storytold\//, '');
      const keyNoHyphen = key.replace(/-/g, '');
      const item = APP_CATALOG[key] || APP_CATALOG[keyNoHyphen] || APP_CATALOG[rawKey];

      if (item) {
        const title = item.title || appName;
        const cat = item.category ? formatCategorySlug(item.category) : 'Graphics & Photo';
        const accent = item.accentColor || '#2563eb';
        const monogram = item.monogram || title.replace(/[^a-zA-Z0-9]/g, '').substring(0, 2).toUpperCase() || 'AC';
        const gradient = item.gradient || `linear-gradient(135deg, ${accent} 0%, #0d0f17 100%)`;

        return {
          num: item.num || '00',
          repo: item.repo || `storytold/${key}`,
          title: title,
          category: cat,
          categoryName: cat,
          categoryTag: item.categoryTag || cat.toUpperCase(),
          accentColor: accent,
          tagline: item.tagline || `${title} Creative App`,
          desc: item.desc || `Open-source ${title} creative application.`,
          monogram: monogram,
          gradient: gradient,
          visible: item.visible !== false,
          icon: item.icon !== undefined ? item.icon : undefined,
          preview: item.preview !== undefined ? item.preview : undefined
        };
      }

      if (dynamicAppMetaCache.has(key)) {
        return dynamicAppMetaCache.get(key);
      }

      // Title formatting (supports camelCase, kebab-case, snake_case)
      const cleanTitle = appName
        .replace(/^storytold\//i, '')
        .replace(/[-_]/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .split(' ')
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

      const mono = cleanTitle.replace(/[^a-zA-Z0-9]/g, '').substring(0, 2).toUpperCase() || 'AC';

      // Intelligent category detection from keywords
      let category = 'Graphics & Photo';
      let categoryTag = 'CREATIVE STUDIO';

      if (/audio|sound|music|synth|voice|track/i.test(key)) {
        category = 'Audio';
        categoryTag = 'AUDIO WORKBENCH';
      } else if (/cad|3d|mesh|model|render|shape|texture/i.test(key)) {
        category = '3D & CAD';
        categoryTag = '3D WORKBENCH';
      } else if (/doc|word|pdf|text|sheet|page|note|book|publish/i.test(key)) {
        category = 'Documents';
        categoryTag = 'DOCUMENT STUDIO';
      } else if (/vector|svg|draw|design|fig|ui|ux|layout|canvas/i.test(key)) {
        category = 'Vector & Design';
        categoryTag = 'VECTOR & DESIGN';
      }

      // Deterministic palette selection by hashing app name
      let hash = 0;
      for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) & 0xffffffff;
      const palette = PALETTES[Math.abs(hash) % PALETTES.length];

      const assignedNum = String(nextDynamicNum++).padStart(2, '0');

      const meta = {
        num: assignedNum,
        repo: `storytold/${key}`,
        title: cleanTitle,
        category: category,
        categoryName: category,
        categoryTag: categoryTag,
        accentColor: palette.accent,
        tagline: `${category} Studio App`,
        desc: `High-performance self-hosted ${cleanTitle} creative tool.`,
        monogram: mono,
        gradient: palette.grad,
        visible: true
      };

      dynamicAppMetaCache.set(key, meta);
      return meta;
    }

    /* -------------------------------------------------------------
       Generic Preview Image Placeholder Fallback
       ------------------------------------------------------------- */
    function getAppPreviewSvg(app) {
      const cleanId = escapeHtml(app || 'app').replace(/[^a-zA-Z0-9_-]/g, '');
      return `
        <svg viewBox="0 0 320 160" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
          <rect width="320" height="160" fill="#0d0f17"/>
          <defs>
            <pattern id="placeholder-grid-${cleanId}" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#ffffff" stroke-width="0.5" stroke-opacity="0.03"/>
            </pattern>
          </defs>
          <rect width="320" height="160" fill="url(#placeholder-grid-${cleanId})"/>
          <g transform="translate(144, 64)" stroke="#475569" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.45">
            <rect x="0" y="0" width="32" height="24" rx="3" fill="#141722"/>
            <circle cx="9" cy="8" r="2" fill="#475569"/>
            <path d="M3 21l8-8 6 6"/>
            <path d="M14 17l4-4 11 8"/>
          </g>
        </svg>
      `;
    }

    /* -------------------------------------------------------------
       State Management
       ------------------------------------------------------------- */
    let rawApps = [];
    let currentCategory = 'all';
    let searchQuery = '';
    let isSyncing = false;
    let syncPollTimer = null;
    let pinnedApps = new Set(JSON.parse(localStorage.getItem('artcraft_pinned_apps') || '[]'));

    function savePinnedApps() {
      localStorage.setItem('artcraft_pinned_apps', JSON.stringify([...pinnedApps]));
    }

    function togglePin(appName) {
      const meta = getAppMeta(appName);
      if (pinnedApps.has(appName)) {
        pinnedApps.delete(appName);
        showToast('Unpinned', `Removed ${meta.title} from pinned apps`, 'info');
      } else {
        pinnedApps.add(appName);
        showToast('Pinned to Top', `📌 ${meta.title} is now pinned to the top`, 'success');
      }
      savePinnedApps();
      updateCategoryCounts();
      renderGrid();
    }

    /* Admin Authentication State & Helpers */
    let isAuthenticated = false;
    let isAuthRequired = false;
    let pendingAuthAction = null;

    // Purge any legacy raw credentials from previous versions
    try { sessionStorage.removeItem('artcraft_admin_pw'); } catch (e) {}

    function isSessionAuthenticated() {
      return !isAuthRequired || isAuthenticated;
    }

    function setAuthenticated(val) {
      isAuthenticated = Boolean(val);
      updateAuthUI();
    }

    function updateAuthUI() {
      if (!isAuthRequired) {
        if (btnAdminLock) btnAdminLock.style.display = 'none';
        if (btnEditMode) btnEditMode.style.display = '';
        if (btnSyncAll) btnSyncAll.style.display = '';
        return;
      }

      if (btnAdminLock) {
        btnAdminLock.style.display = 'inline-flex';
        btnAdminLock.classList.toggle('unlocked', isAuthenticated);
        btnAdminLock.title = isAuthenticated ? 'Lock admin session' : 'Unlock admin controls';
        btnAdminLock.setAttribute('aria-label', isAuthenticated ? 'Lock admin session' : 'Unlock admin controls');

        const iconLocked = btnAdminLock.querySelector('.lock-icon-locked');
        const iconUnlocked = btnAdminLock.querySelector('.lock-icon-unlocked');
        if (iconLocked) iconLocked.style.display = isAuthenticated ? 'none' : 'block';
        if (iconUnlocked) iconUnlocked.style.display = isAuthenticated ? 'block' : 'none';

        const label = document.getElementById('btn-admin-lock-label');
        if (label) {
          label.textContent = isAuthenticated ? 'Lock' : 'Unlock';
        }
      }

      if (btnEditMode) {
        btnEditMode.style.display = isAuthenticated ? '' : 'none';
      }
      if (btnSyncAll) {
        btnSyncAll.style.display = isAuthenticated ? '' : 'none';
      }
    }

    function getApiHeaders(extraHeaders = {}) {
      return { 'Content-Type': 'application/json', ...extraHeaders };
    }

    async function checkExistingAuthSession() {
      if (!isAuthRequired) {
        setAuthenticated(true);
        return;
      }
      try {
        const res = await fetch('/api/verify-auth', { method: 'POST' });
        if (res.ok) {
          setAuthenticated(true);
        } else {
          setAuthenticated(false);
        }
      } catch (e) {
        setAuthenticated(false);
      }
    }

    function openAuthModal(onSuccess) {
      pendingAuthAction = onSuccess || null;
      if (authPasswordSlot) {
        authPasswordSlot.innerHTML = `
          <input type="password" id="admin-password-input" class="form-input" 
                 placeholder="Enter admin password..." 
                 autocomplete="off" 
                 data-1p-ignore="true" 
                 data-lpignore="true" 
                 data-bwignore="true" 
                 required>
        `;
      }
      const input = getAuthPasswordInput();
      if (input) input.value = '';
      if (authErrorMsg) authErrorMsg.style.display = 'none';
      if (authModal) {
        authModal.style.display = 'flex';
        setTimeout(() => getAuthPasswordInput()?.focus(), 60);
      }
    }

    function closeAuthModal() {
      if (authModal) authModal.style.display = 'none';
      if (authPasswordSlot) authPasswordSlot.innerHTML = '';
      pendingAuthAction = null;
    }

    async function verifyAndSubmitAuth() {
      const input = getAuthPasswordInput();
      const pw = (input ? input.value : '').trim();
      if (!pw) return;

      if (btnAuthSubmit) btnAuthSubmit.disabled = true;
      try {
        const res = await fetch('/api/verify-auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Admin-Password': pw },
          body: JSON.stringify({ password: pw })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setAuthenticated(true);
          closeAuthModal();
          showToast('Authenticated', 'Admin session unlocked', 'success');
          if (pendingAuthAction) {
            const action = pendingAuthAction;
            pendingAuthAction = null;
            action();
          }
        } else if (res.status === 429) {
          if (authErrorMsg) {
            const retrySec = data.retry_after || 60;
            authErrorMsg.textContent = `Too many failed attempts. Please wait ${retrySec} seconds.`;
            authErrorMsg.style.display = 'block';
          }
        } else {
          if (authErrorMsg) {
            authErrorMsg.textContent = 'Invalid admin password. Please try again.';
            authErrorMsg.style.display = 'block';
          }
          const inp = getAuthPasswordInput();
          if (inp) inp.select();
        }
      } catch (err) {
        if (authErrorMsg) {
          authErrorMsg.textContent = 'Connection error during authentication.';
          authErrorMsg.style.display = 'block';
        }
      } finally {
        if (btnAuthSubmit) btnAuthSubmit.disabled = false;
      }
    }

    async function lockAdminSession() {
      try {
        await fetch('/api/logout', { method: 'POST' });
      } catch (e) {
        // ignore
      }
      setAuthenticated(false);
      if (isEditMode) {
        toggleEditMode(false);
      }
      showToast('Locked', 'Admin session locked', 'info');
    }

    /* DOM references */
    const pinnedSection = document.getElementById('pinned-section');
    const pinnedGrid = document.getElementById('pinned-grid');
    const pinnedBadgeCount = document.getElementById('pinned-badge-count');
    const mainSection = document.getElementById('main-section');
    const mainSectionTitle = document.getElementById('main-section-title');
    const mainBadgeCount = document.getElementById('main-badge-count');
    const appsGrid = document.getElementById('apps-grid');
    const searchInput = document.getElementById('search-input');
    const searchClear = document.getElementById('search-clear');
    const searchShortcut = document.getElementById('search-shortcut');
    const categoryPills = document.getElementById('category-pills');
    const btnSyncAll = document.getElementById('btn-sync-all');
    const btnSyncLabel = document.getElementById('btn-sync-label');
    const gridStatusCount = document.getElementById('grid-status-count');
    const toastContainer = document.getElementById('toast-container');

    /* Discovery Banner & Discovered Apps */
    let discoveredAppsList = [];
    const discoveryBanner = document.getElementById('discovery-banner');
    const discoveryBannerText = document.getElementById('discovery-banner-text');
    const discoveryBannerActions = document.getElementById('discovery-banner-actions');

    /* Rate Limit Warning Banner */
    let isRateLimited = false;
    const rateLimitBanner = document.getElementById('rate-limit-banner');
    const rateLimitBannerText = document.getElementById('rate-limit-banner-text');
    const btnRateLimitDismiss = document.getElementById('btn-rate-limit-dismiss');

    /* Edit Mode & Modal DOM references */
    let isEditMode = false;
    let appToDelete = null;

    const btnEditMode = document.getElementById('btn-edit-mode');
    const btnEditModeLabel = document.getElementById('btn-edit-mode-label');
    const editModeBar = document.getElementById('edit-mode-bar');
    const btnOpenAddModal = document.getElementById('btn-open-add-modal');
    const btnAdminLock = document.getElementById('btn-admin-lock');
    const btnDoneEditing = document.getElementById('btn-done-editing');

    /* Auth Modal DOM references */
    const authModal = document.getElementById('auth-modal');
    const authForm = document.getElementById('auth-form');
    const authPasswordSlot = document.getElementById('auth-password-slot');
    const getAuthPasswordInput = () => document.getElementById('admin-password-input');
    const authErrorMsg = document.getElementById('auth-error-msg');
    const btnAuthClose = document.getElementById('btn-auth-close');
    const btnAuthCancel = document.getElementById('btn-auth-cancel');
    const btnAuthSubmit = document.getElementById('btn-auth-submit');

    const appModal = document.getElementById('app-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalSubtitle = document.getElementById('modal-subtitle');
    const btnModalClose = document.getElementById('btn-modal-close');
    const btnModalCancel = document.getElementById('btn-modal-cancel');
    const appForm = document.getElementById('app-form');
    const formAppKey = document.getElementById('form-app-key');
    const formRepo = document.getElementById('form-repo');
    const btnAutoDetect = document.getElementById('btn-auto-detect');
    const formTitle = document.getElementById('form-title');
    const formCategory = document.getElementById('form-category');
    const categoryDatalist = document.getElementById('category-datalist');
    const formTag = document.getElementById('form-tag');
    const formAccentPicker = document.getElementById('form-accent-picker');
    const formAccent = document.getElementById('form-accent');
    const formTagline = document.getElementById('form-tagline');
    const formDesc = document.getElementById('form-desc');
    const formSyncNow = document.getElementById('form-sync-now');
    const labelSyncNow = document.getElementById('label-sync-now');
    const formVisible = document.getElementById('form-visible');
    const btnModalSave = document.getElementById('btn-modal-save');

    const deleteModal = document.getElementById('delete-modal');
    const btnDeleteCancelX = document.getElementById('btn-delete-cancel-x');
    const btnDeleteCancel = document.getElementById('btn-delete-cancel');
    const btnDeleteConfirm = document.getElementById('btn-delete-confirm');
    const deleteMessage = document.getElementById('delete-message');

    /* -------------------------------------------------------------
       Toast Notification System
       ------------------------------------------------------------- */
    let lastToastText = '';
    let lastToastTime = 0;

    function showToast(title, message, type = 'success') {
      if (!toastContainer) return;

      const now = Date.now();
      const toastKey = `${title}:${message}`;
      if (toastKey === lastToastText && (now - lastToastTime) < 2000) {
        return; // suppress duplicate toast within 2 seconds
      }
      lastToastText = toastKey;
      lastToastTime = now;

      // Keep max 3 toasts visible at a time
      while (toastContainer.children.length >= 3) {
        toastContainer.firstElementChild.remove();
      }

      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;

      const icon = type === 'success' ? '✓' : type === 'info' ? 'ℹ' : '⚠';

      toast.innerHTML = `
        <div class="toast-icon">${icon}</div>
        <div class="toast-content">
          <div class="toast-title">${escapeHtml(title)}</div>
          <div class="toast-message">${escapeHtml(message)}</div>
        </div>
      `;

      toastContainer.appendChild(toast);

      setTimeout(() => {
        toast.style.animation = 'toastIn 0.2s reverse forwards';
        setTimeout(() => toast.remove(), 250);
      }, 3500);
    }

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function formatDate(isoStr) {
      if (!isoStr) return 'Recently';
      try {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return 'Recently';
        return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      } catch (e) {
        return 'Recently';
      }
    }

    /* -------------------------------------------------------------
       Upstream ArtCraft Discovery & Auto-Add Helpers
       ------------------------------------------------------------- */
    async function autoAddDiscoveredApp(app) {
      if (app && app.webReady === false) {
        showToast('Not Web-Ready', `${app.title} currently only has desktop builds upstream. WebAssembly version is in development.`, 'info');
        return;
      }
      showToast('Adding Application', `Registering ${app.title} and starting release download...`, 'info');

      const payload = {
        app: app.app,
        repo: app.repo || `storytold/${app.app}`,
        title: app.title,
        category: app.category || 'Graphics & Photo',
        categoryTag: app.categoryTag || app.category.toUpperCase(),
        accentColor: app.accentColor || '#2563eb',
        tagline: app.tagline || `${app.title} Studio App`,
        desc: app.desc || `Open-source ${app.title} creative application.`,
        visible: true,
        sync_now: true
      };

      try {
        const res = await fetch('/api/catalog', {
          method: 'POST',
          headers: getApiHeaders(),
          body: JSON.stringify(payload)
        });

        if (res.status === 401) {
          setAuthenticated(false);
          openAuthModal(() => autoAddDiscoveredApp(app));
          return;
        }

        const data = await res.json();
        if (data.ok) {
          showToast('App Added!', `🎉 ${app.title} added to ArtCraft Hub!`, 'success');
          discoveredAppsList = discoveredAppsList.filter(a => a.app !== app.app);
          updateDiscoveryBanner();
          await fetchManifest();
          startSyncPolling();
        } else {
          showToast('Failed to Add', data.error || 'Could not add application.', 'error');
        }
      } catch (err) {
        showToast('Network Error', err.message, 'error');
      }
    }

    function dismissDiscoveredApp(appKey) {
      try {
        const dismissed = JSON.parse(sessionStorage.getItem('artcraft_dismissed_discoveries') || '[]');
        if (!dismissed.includes(appKey)) {
          dismissed.push(appKey);
          sessionStorage.setItem('artcraft_dismissed_discoveries', JSON.stringify(dismissed));
        }
      } catch (e) {}
      updateDiscoveryBanner();
    }

    function updateDiscoveryBanner() {
      if (!discoveryBanner || !discoveryBannerText || !discoveryBannerActions) return;

      let dismissed = [];
      try {
        dismissed = JSON.parse(sessionStorage.getItem('artcraft_dismissed_discoveries') || '[]');
      } catch (e) {}

      const pending = discoveredAppsList.filter(a => a && a.app && !APP_CATALOG[a.app] && !dismissed.includes(a.app) && a.webReady !== false);

      if (pending.length === 0) {
        discoveryBanner.style.display = 'none';
        discoveryBanner.classList.remove('active');
        return;
      }

      discoveryBanner.style.display = 'flex';
      discoveryBanner.classList.add('active');

      if (pending.length === 1) {
        const app = pending[0];
        discoveryBannerText.innerHTML = `<strong>${escapeHtml(app.title)}</strong> (${escapeHtml(app.category)}) was published upstream and is ready to add!`;
        discoveryBannerActions.innerHTML = `
          <button type="button" class="btn-discovery-add" id="btn-banner-add-${escapeHtml(app.app)}">
            + Add ${escapeHtml(app.title)}
          </button>
          <button type="button" class="btn-discovery-dismiss" id="btn-banner-dismiss-${escapeHtml(app.app)}" title="Dismiss for this session">
            Dismiss
          </button>
        `;
        const addBtn = document.getElementById(`btn-banner-add-${app.app}`);
        if (addBtn) {
          addBtn.addEventListener('click', () => {
            if (isAuthRequired && !isAuthenticated) {
              openAuthModal(() => autoAddDiscoveredApp(app));
            } else {
              autoAddDiscoveredApp(app);
            }
          });
        }
        const disBtn = document.getElementById(`btn-banner-dismiss-${app.app}`);
        if (disBtn) {
          disBtn.addEventListener('click', () => {
            dismissDiscoveredApp(app.app);
          });
        }
      } else {
        const names = pending.map(a => escapeHtml(a.title)).join(', ');
        discoveryBannerText.innerHTML = `<strong>${pending.length} new ArtCraft apps published:</strong> ${names}`;
        discoveryBannerActions.innerHTML = '';
        pending.forEach(app => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn-discovery-add';
          btn.textContent = `+ Add ${app.title}`;
          btn.addEventListener('click', () => {
            if (isAuthRequired && !isAuthenticated) {
              openAuthModal(() => autoAddDiscoveredApp(app));
            } else {
              autoAddDiscoveredApp(app);
            }
          });
          discoveryBannerActions.appendChild(btn);
        });
        const disBtn = document.createElement('button');
        disBtn.type = 'button';
        disBtn.className = 'btn-discovery-dismiss';
        disBtn.textContent = 'Dismiss All';
        disBtn.addEventListener('click', () => {
          pending.forEach(a => dismissDiscoveredApp(a.app));
        });
        discoveryBannerActions.appendChild(disBtn);
      }
    }

    function updateRateLimitBanner(sys) {
      if (!rateLimitBanner) return;
      isRateLimited = Boolean(sys && (sys.rate_limited || (sys.last_error && /rate limit/i.test(sys.last_error))));
      let dismissed = false;
      try {
        dismissed = sessionStorage.getItem('artcraft_dismissed_rate_limit') === 'true';
      } catch (e) {}

      if (isRateLimited && !dismissed) {
        if (sys && sys.last_error && rateLimitBannerText) {
          rateLimitBannerText.innerHTML = `GitHub API rate limit exceeded (60 requests/hour). Applications cannot be downloaded or installed. Configure <code>GITHUB_TOKEN</code> in your <code>docker-compose.yml</code> to increase the limit to 5,000 requests/hour.`;
        }
        rateLimitBanner.style.display = 'flex';
        rateLimitBanner.classList.add('active');
      } else {
        rateLimitBanner.style.display = 'none';
        rateLimitBanner.classList.remove('active');
      }
    }

    if (btnRateLimitDismiss) {
      btnRateLimitDismiss.addEventListener('click', () => {
        try {
          sessionStorage.setItem('artcraft_dismissed_rate_limit', 'true');
        } catch (e) {}
        if (rateLimitBanner) {
          rateLimitBanner.style.display = 'none';
          rateLimitBanner.classList.remove('active');
        }
      });
    }

    /* -------------------------------------------------------------
       Global Version Menu Helper
       ------------------------------------------------------------- */
    function closeAllVersionMenus() {
      document.querySelectorAll('.version-menu').forEach(m => {
        m.style.display = 'none';
        m.classList.remove('dropup');
      });
      document.querySelectorAll('.active-version-btn').forEach(b => {
        b.classList.remove('open');
        b.setAttribute('aria-expanded', 'false');
      });
      document.querySelectorAll('.app-card').forEach(c => {
        c.classList.remove('has-menu-open');
      });
    }

    /* -------------------------------------------------------------
       Icon & Preview Asset Helpers
       ------------------------------------------------------------- */
    function getAppIconHtml(appInfo, meta) {
      const resolvedIcon = appInfo.icon !== undefined ? appInfo.icon : (meta && meta.icon !== undefined ? meta.icon : undefined);

      if (resolvedIcon === null) {
        return `
          <div class="app-icon-fallback" style="background: ${meta.gradient}; display: flex;">
            ${escapeHtml(meta.monogram)}
          </div>
        `;
      }

      if (typeof resolvedIcon === 'string' && resolvedIcon) {
        return `
          <img src="${escapeHtml(resolvedIcon)}" alt="${escapeHtml(meta.title)} Icon" class="app-icon-img"
               onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
          <div class="app-icon-fallback" style="background: ${meta.gradient}; display: none;">
            ${escapeHtml(meta.monogram)}
          </div>
        `;
      }

      return `
        <img src="/icons/${escapeHtml(appInfo.app)}.webp" alt="${escapeHtml(meta.title)} Icon" class="app-icon-img"
             onerror="if (this.dataset.triedSvg !== 'true') { this.dataset.triedSvg = 'true'; this.src = '/icons/${escapeHtml(appInfo.app)}.svg'; } else { this.style.display='none'; this.nextElementSibling.style.display='flex'; }">
        <div class="app-icon-fallback" style="background: ${meta.gradient}; display: none;">
          ${escapeHtml(meta.monogram)}
        </div>
      `;
    }

    function getAppPreviewHtml(appInfo, meta, previewSvg, isInstalled = true, launchUrl = '#', launchTitle = '') {
      const resolvedPreview = appInfo.preview !== undefined ? appInfo.preview : (meta && meta.preview !== undefined ? meta.preview : undefined);
      const previewSrc = typeof resolvedPreview === 'string' && resolvedPreview ? resolvedPreview : `/previews/${escapeHtml(appInfo.app)}.webp`;

      const innerContent = resolvedPreview === null ? `
        <div class="artcraft-preview-fallback" style="display: block; width: 100%; height: 100%;">
          ${previewSvg}
        </div>
      ` : `
        <img src="${escapeHtml(previewSrc)}" 
             alt="${escapeHtml(meta.title)} Interface Preview" 
             class="artcraft-preview-img" 
             loading="lazy" 
             decoding="async" 
             crossorigin="anonymous"
             onerror="if (this.dataset.triedOnline !== 'true') { this.dataset.triedOnline = 'true'; this.src = 'https://getartcraft.com/images/apps/${escapeHtml(appInfo.app)}/${appInfo.app === 'filmcraft' ? 'color' : 'hero'}.webp'; } else { this.style.display='none'; this.nextElementSibling.style.display='block'; }">
        <div class="artcraft-preview-fallback" style="display: none; width: 100%; height: 100%;">
          ${previewSvg}
        </div>
      `;

      if (isInstalled) {
        return `
          <a href="${launchUrl}" class="artcraft-card-preview app-preview-link" target="_blank" rel="noopener" title="${launchTitle}">
            ${innerContent}
          </a>
        `;
      } else {
        return `
          <div class="artcraft-card-preview is-disabled" title="${launchTitle}">
            ${innerContent}
          </div>
        `;
      }
    }

    /* -------------------------------------------------------------
       Card Builder
       ------------------------------------------------------------- */
    function buildAppCard(appInfo) {
      const meta = getAppMeta(appInfo.app);
      const releases = appInfo.releases || [];
      const hasReleases = releases.length > 0;
      let activeTag = appInfo.active || (hasReleases && releases[0] ? releases[0].tag : '');
      const isInstalled = hasReleases && Boolean(activeTag);
      const isPinned = pinnedApps.has(appInfo.app);
      const isVisible = meta.visible !== false;

      const escapedTitle = escapeHtml(meta.title || appInfo.app);
      const escapedTagline = escapeHtml(meta.tagline || `${escapedTitle} Studio App`);
      const escapedDesc = escapeHtml(meta.desc || '');
      const escapedCategoryName = escapeHtml(meta.categoryName || meta.category || 'Graphics & Photo');
      const escapedCategoryTag = escapeHtml(meta.categoryTag || escapedCategoryName.toUpperCase());
      const escapedNum = escapeHtml(meta.num || '01');
      const safeAccent = (meta.accentColor && /^#[0-9a-fA-F]{6}$/.test(meta.accentColor)) ? meta.accentColor : '#2563eb';

      const launchUrl = isInstalled ? `/${encodeURIComponent(appInfo.app)}/?v=${encodeURIComponent(activeTag)}` : '#';
      const launchTitle = isInstalled ? `Launch ${escapedTitle} (${escapeHtml(activeTag)})` : `${escapedTitle} is not installed yet`;

      // Find release date for active version
      const activeRelease = releases.find(r => r.tag === activeTag) || releases[0] || {};
      const updatedDate = formatDate(activeRelease.downloaded_at);

      const card = document.createElement('div');
      card.className = `app-card ${isPinned ? 'is-pinned' : ''} ${!isVisible ? 'is-hidden' : ''} ${!isInstalled ? 'is-uninstalled' : ''}`;
      card.dataset.app = appInfo.app;
      card.dataset.category = meta.category;

      const editOverlayHtml = isEditMode ? `
        <div class="card-edit-overlay">
          <button type="button" class="card-action-btn btn-vis-toggle ${isVisible ? '' : 'is-hidden-btn'}" title="${isVisible ? 'Hide application' : 'Show application'}" data-app="${appInfo.app}">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              ${isVisible 
                ? '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>' 
                : '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>'}
            </svg>
          </button>
          <button type="button" class="card-action-btn btn-edit-app" title="Edit metadata" data-app="${appInfo.app}">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <button type="button" class="card-action-btn btn-del-app" title="Purge data & hide" data-app="${appInfo.app}">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      ` : '';

      if (currentTheme === 'artcraft') {
        const previewSvg = getAppPreviewSvg(appInfo.app);
        card.innerHTML = `
          <!-- ArtCraft Theme Top Header (Numbered box + Category Tag) -->
          <div class="artcraft-card-topbar">
            <div class="artcraft-topbar-left">
              <div class="artcraft-num-box" style="background: ${safeAccent};">${escapedNum}</div>
              <span class="artcraft-category-tag">${escapedCategoryTag}</span>
              ${!isVisible ? '<span class="hidden-badge">HIDDEN</span>' : ''}
            </div>
            ${editOverlayHtml}
          </div>

          <!-- ArtCraft Theme Preview Graphic -->
          ${getAppPreviewHtml(appInfo, meta, previewSvg, isInstalled, launchUrl, launchTitle)}

          <!-- Card Main Content -->
          <div class="card-inner-content">
            <!-- App Icon overlapping preview -->
            <div class="artcraft-icon-wrapper">
              ${isInstalled ? `
              <a href="${launchUrl}" class="app-icon-link" target="_blank" rel="noopener" title="${launchTitle}">
                <div class="app-icon-slot" style="background: ${safeAccent};">
                  ${getAppIconHtml(appInfo, meta)}
                </div>
              </a>` : `
              <div class="app-icon-link is-disabled" title="${launchTitle}">
                <div class="app-icon-slot" style="background: ${safeAccent};">
                  ${getAppIconHtml(appInfo, meta)}
                </div>
              </div>`}
            </div>

            <!-- Title & Description Block -->
            <div class="card-meta">
              <div class="card-title-row">
                ${isInstalled ? `
                <a href="${launchUrl}" class="app-title-link" target="_blank" rel="noopener" title="${launchTitle}">
                  <h3 class="app-title" title="${escapedTitle}">${escapedTitle}</h3>
                </a>` : `
                <div class="app-title-link is-disabled" title="${launchTitle}">
                  <h3 class="app-title" title="${escapedTitle}">${escapedTitle}</h3>
                </div>`}
                <button class="btn-pin ${isPinned ? 'pinned' : ''}" id="pin-${appInfo.app}" title="${isPinned ? 'Unpin from favorites' : 'Pin to favorites'}">
                  <svg viewBox="0 0 24 24" fill="${isPinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="12" y1="17" x2="12" y2="22"></line>
                    <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"></path>
                  </svg>
                </button>
              </div>
              <p class="app-desc">${escapedDesc}</p>
            </div>

            <!-- Release Badges (Active Release Dropdown & Updated Date) -->
            <div class="artcraft-badges-row">
              <div class="version-dropdown-container">
                ${isInstalled ? `
                <button type="button" class="active-version-btn artcraft-pill-stage ${releases.length > 1 ? 'has-dropdown' : 'single-version'}" id="chip-${appInfo.app}" title="${releases.length > 1 ? `Click to choose version (${releases.length} installed)` : escapeHtml(activeTag)}" aria-haspopup="${releases.length > 1 ? 'true' : 'false'}" aria-expanded="false" style="border-color: ${safeAccent}; color: ${safeAccent};">
                  <span class="version-tag-text" id="tag-text-${appInfo.app}">${escapeHtml(activeTag)}</span>
                  ${releases.length > 1 ? `
                  <svg class="chip-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>` : ''}
                </button>
                <div class="version-menu" id="menu-${appInfo.app}"></div>` : `
                <span class="artcraft-pill-stage single-version is-uninstalled" id="chip-${appInfo.app}" title="${isRateLimited ? 'GitHub API rate limit exceeded. Set GITHUB_TOKEN in docker-compose.yml to download.' : 'Not installed yet. Click \'Sync Releases\' to download.'}" style="border-color: ${isRateLimited ? '#ef4444' : '#64748b'}; color: ${isRateLimited ? '#fca5a5' : '#94a3b8'};">
                  <span class="version-tag-text">${isSyncing ? 'SYNCING...' : (isRateLimited ? 'RATE LIMITED' : 'NOT INSTALLED')}</span>
                </span>`}
              </div>
              <span class="artcraft-date-text" id="date-${appInfo.app}" style="${isRateLimited ? 'color: #ef4444;' : ''}">${isInstalled ? `UPDATED ${updatedDate.toUpperCase()}` : (isRateLimited ? 'RATE LIMITED' : 'PENDING SYNC')}</span>
            </div>

            <!-- ArtCraft Bottom Explore / Launch Action Button -->
            ${isInstalled ? `
            <a href="${launchUrl}" class="artcraft-explore-btn app-launch-btn" target="_blank" rel="noopener">
              <span>EXPLORE ${escapedTitle.toUpperCase()}</span>
              <span class="artcraft-arrow">↗</span>
            </a>` : `
            <button type="button" class="artcraft-explore-btn is-disabled" disabled title="${isRateLimited ? 'GitHub rate limit exceeded — set GITHUB_TOKEN to install' : 'Sync releases to install this application'}">
              <span>${isRateLimited ? 'RATE LIMITED' : 'NOT INSTALLED'}</span>
              <span class="artcraft-arrow">✕</span>
            </button>`}
          </div>
        `;
      } else {
        // Original Glass Theme Card Layout
        card.innerHTML = `
          <div class="card-top">
            ${isInstalled ? `
            <a href="${launchUrl}" class="app-icon-link" target="_blank" rel="noopener" title="${launchTitle}">
              <div class="app-icon-slot" style="background: ${safeAccent};">
                ${getAppIconHtml(appInfo, meta)}
              </div>
            </a>` : `
            <div class="app-icon-link is-disabled" title="${launchTitle}">
              <div class="app-icon-slot" style="background: ${safeAccent};">
                ${getAppIconHtml(appInfo, meta)}
              </div>
            </div>`}
            <div class="card-meta">
              <div class="card-title-row">
                ${isInstalled ? `
                <a href="${launchUrl}" class="app-title-link" target="_blank" rel="noopener" title="${launchTitle}">
                  <h3 class="app-title" title="${escapedTitle}">${escapedTitle}</h3>
                  <svg class="launch-icon-mini" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                </a>` : `
                <div class="app-title-link is-disabled" title="${launchTitle}">
                  <h3 class="app-title" title="${escapedTitle}">${escapedTitle}</h3>
                </div>`}
                <div class="card-badge-actions" style="display: flex; align-items: center; gap: 0.45rem;">
                  ${!isVisible ? '<span class="hidden-badge">HIDDEN</span>' : ''}
                  <span class="app-category-pill">${escapedCategoryName}</span>
                  <button class="btn-pin ${isPinned ? 'pinned' : ''}" id="pin-${appInfo.app}" title="${isPinned ? 'Unpin from favorites' : 'Pin to favorites'}">
                    <svg viewBox="0 0 24 24" fill="${isPinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="12" y1="17" x2="12" y2="22"></line>
                      <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"></path>
                    </svg>
                  </button>
                  ${editOverlayHtml}
                </div>
              </div>
              <div class="app-tagline">${escapedTagline}</div>
              <p class="app-desc">${escapedDesc}</p>
            </div>
          </div>

          <div class="card-details">
            <div class="release-info">
              <div class="active-badge-group">
                <span style="color: var(--text-muted); font-size: 0.7rem;">Active:</span>
                <div class="version-dropdown-container">
                  ${isInstalled ? `
                  <button type="button" class="active-version-btn" id="chip-${appInfo.app}" title="Click to choose version" aria-haspopup="true" aria-expanded="false">
                    <span class="version-tag-text" id="tag-text-${appInfo.app}">${escapeHtml(activeTag)}</span>
                    <svg class="chip-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  <div class="version-menu" id="menu-${appInfo.app}"></div>` : `
                  <span class="artcraft-pill-stage single-version is-uninstalled" id="chip-${appInfo.app}" title="${isRateLimited ? 'GitHub API rate limit exceeded. Set GITHUB_TOKEN in docker-compose.yml to download.' : 'Not installed yet'}" style="border-color: ${isRateLimited ? '#ef4444' : '#64748b'}; color: ${isRateLimited ? '#fca5a5' : '#94a3b8'};">
                    <span class="version-tag-text">${isSyncing ? 'SYNCING...' : (isRateLimited ? 'RATE LIMITED' : 'NOT INSTALLED')}</span>
                  </span>`}
                </div>
              </div>
              <span class="updated-date" id="date-${appInfo.app}" style="${isRateLimited ? 'color: #ef4444;' : ''}">${isInstalled ? `Updated ${updatedDate}` : (isRateLimited ? 'Rate Limited' : 'Pending Sync')}</span>
            </div>
            <span class="releases-count-badge">${releases.length} ${releases.length === 1 ? 'version' : 'versions'}</span>
          </div>
        `;
      }

      // Pin button handler
      const pinBtn = card.querySelector(`#pin-${appInfo.app}`);
      pinBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        togglePin(appInfo.app);
      });

      // Prevent any clicks or navigation on uninstalled app cards
      if (!isInstalled) {
        card.addEventListener('click', (e) => {
          if (e.target.closest('.card-action-btn') || e.target.closest('.btn-pin')) {
            return;
          }
          e.preventDefault();
          e.stopPropagation();
        });
      }

      // Version switcher elements
      const chipBtn = card.querySelector(`#chip-${appInfo.app}`);
      const menuEl = card.querySelector(`#menu-${appInfo.app}`);
      const tagTextEl = card.querySelector(`#tag-text-${appInfo.app}`);
      const dateEl = card.querySelector(`#date-${appInfo.app}`);

      function renderVersionMenu() {
        if (!menuEl) return;
        menuEl.innerHTML = '';
        const header = document.createElement('div');
        header.className = 'version-menu-header';
        header.textContent = 'Installed Versions';
        menuEl.appendChild(header);

        if (releases.length === 0) {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'version-menu-item active';
          item.innerHTML = `<span>${escapeHtml(activeTag)}</span> <span style="color:var(--text-secondary);font-size:0.75rem;">✓</span>`;
          menuEl.appendChild(item);
          return;
        }

        releases.forEach(r => {
          const isCurrent = r.tag === activeTag;
          const item = document.createElement('button');
          item.type = 'button';
          item.className = `version-menu-item ${isCurrent ? 'active' : ''}`;
          item.innerHTML = `
            <span>${escapeHtml(r.tag)}</span>
            ${isCurrent ? '<span style="color:var(--text-secondary);font-size:0.75rem;">✓</span>' : ''}
          `;

          item.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            closeAllVersionMenus();

            if (r.tag === activeTag) return;

            const performSwitch = async () => {
              chipBtn.disabled = true;
              try {
                const res = await fetch(`/api/${appInfo.app}/switch/${encodeURIComponent(r.tag)}`, {
                  method: 'POST',
                  headers: getApiHeaders()
                });

                if (res.status === 401) {
                  setAuthenticated(false);
                  openAuthModal(performSwitch);
                  return;
                }

                const data = await res.json();
                if (data.ok) {
                  activeTag = r.tag;
                  tagTextEl.textContent = activeTag;
                  if (r.downloaded_at && dateEl) {
                    if (currentTheme === 'artcraft') {
                      dateEl.textContent = `UPDATED ${formatDate(r.downloaded_at).toUpperCase()}`;
                    } else {
                      dateEl.textContent = `Updated ${formatDate(r.downloaded_at)}`;
                    }
                  }
                  // Dynamically update launch links with cache-busting version query parameter
                  const updatedLaunchUrl = `/${encodeURIComponent(appInfo.app)}/?v=${encodeURIComponent(activeTag)}`;
                  card.querySelectorAll('a.app-icon-link, a.app-title-link, a.artcraft-explore-btn, a.app-preview-link').forEach(a => {
                    a.href = updatedLaunchUrl;
                    a.title = `Launch ${escapedTitle} (${activeTag})`;
                  });
                  renderVersionMenu();
                  showToast('Version Activated', `${meta.title} switched to ${r.tag}`, 'success');
                } else {
                  showToast('Switch Failed', data.error || 'Could not change active version.', 'error');
                }
              } catch (err) {
                showToast('Network Error', err.message, 'error');
              } finally {
                chipBtn.disabled = false;
              }
            };

            if (isAuthRequired && !isAuthenticated) {
              openAuthModal(performSwitch);
            } else {
              performSwitch();
            }
          });

          menuEl.appendChild(item);
        });
      }

      renderVersionMenu();

      // Toggle version menu
      if (chipBtn && menuEl) {
        chipBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();

          // In ArtCraft theme, do not expand if only one version is installed
          if (currentTheme === 'artcraft' && releases.length <= 1) {
            return;
          }

          const isOpen = menuEl.style.display === 'flex';
          closeAllVersionMenus();

          if (!isOpen) {
            const rect = chipBtn.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            if (spaceBelow < 250 && rect.top > 250) {
              menuEl.classList.add('dropup');
            } else {
              menuEl.classList.remove('dropup');
            }
            menuEl.style.display = 'flex';
            chipBtn.classList.add('open');
            chipBtn.setAttribute('aria-expanded', 'true');
            card.classList.add('has-menu-open');
          }
        });
      }

      // Edit Mode action button handlers
      if (isEditMode) {
        const visBtn = card.querySelector('.btn-vis-toggle');
        const editBtn = card.querySelector('.btn-edit-app');
        const delBtn = card.querySelector('.btn-del-app');

        if (visBtn) {
          visBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleAppVisibility(appInfo.app, !isVisible);
          });
        }
        if (editBtn) {
          editBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openEditAppModal(appInfo.app);
          });
        }
        if (delBtn) {
          delBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openDeleteModal(appInfo.app);
          });
        }
      }

      return card;
    }

    function buildAddAppCard() {
      const card = document.createElement('div');
      card.className = 'app-card add-app-tile';
      card.innerHTML = `
        <div class="add-app-tile-inner">
          <div class="add-app-tile-icon">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </div>
          <h3 class="add-app-tile-title">Add Application</h3>
          <p class="add-app-tile-desc">Register any GitHub WebAssembly creative repository</p>
          <button type="button" class="btn-add-tile-action">+ Add Application</button>
        </div>
      `;
      card.addEventListener('click', (e) => {
        e.preventDefault();
        openAddAppModal();
      });
      return card;
    }

    /* -------------------------------------------------------------
       Rendering & Filtering
       ------------------------------------------------------------- */
    function renderGrid() {
      // Preserve open version menu across re-renders
      const openMenuCard = document.querySelector('.app-card.has-menu-open');
      const openMenuAppKey = openMenuCard ? openMenuCard.dataset.app : null;

      pinnedGrid.innerHTML = '';
      appsGrid.innerHTML = '';

      const query = searchQuery.trim().toLowerCase();

      const filtered = rawApps.filter(app => {
        const meta = getAppMeta(app.app);

        // When not in edit mode, hide apps where visible === false
        if (!isEditMode && meta.visible === false) {
          return false;
        }

        // Category filter
        if (currentCategory === 'pinned') {
          if (!pinnedApps.has(app.app)) return false;
        } else if (currentCategory !== 'all' && meta.category !== currentCategory) {
          return false;
        }

        // Search query filter
        if (query) {
          const matchName = meta.title.toLowerCase().includes(query) || app.app.toLowerCase().includes(query);
          const matchTagline = meta.tagline.toLowerCase().includes(query);
          const matchDesc = meta.desc.toLowerCase().includes(query);
          const matchCategory = meta.categoryName.toLowerCase().includes(query);
          const matchVersions = (app.releases || []).some(r => r.tag.toLowerCase().includes(query));
          return matchName || matchTagline || matchDesc || matchCategory || matchVersions;
        }

        return true;
      });

      // Split into pinned and unpinned lists
      const pinnedList = filtered.filter(app => pinnedApps.has(app.app));
      const unpinnedList = filtered.filter(app => !pinnedApps.has(app.app));

      // Sort both lists (by official ArtCraft lineup number in ArtCraft theme, or alphabetically in Glass theme)
      if (currentTheme === 'artcraft') {
        pinnedList.sort((a, b) => (getAppMeta(a.app).num || '99').localeCompare(getAppMeta(b.app).num || '99', undefined, { numeric: true }));
        unpinnedList.sort((a, b) => (getAppMeta(a.app).num || '99').localeCompare(getAppMeta(b.app).num || '99', undefined, { numeric: true }));
      } else {
        pinnedList.sort((a, b) => getAppMeta(a.app).title.localeCompare(getAppMeta(b.app).title));
        unpinnedList.sort((a, b) => getAppMeta(a.app).title.localeCompare(getAppMeta(b.app).title));
      }

      // Update global count & ArtCraft section headers
      gridStatusCount.textContent = `Showing ${filtered.length} of ${rawApps.length} creative tools`;
      const pinnedMeta = document.getElementById('artcraft-pinned-meta');
      const lineupTitle = document.getElementById('artcraft-lineup-title');

      // 1. Pinned Favorites Section (top)
      if (pinnedList.length > 0) {
        pinnedSection.style.display = 'block';
        pinnedBadgeCount.textContent = pinnedList.length;
        if (pinnedMeta) {
          pinnedMeta.textContent = `${pinnedList.length} ${pinnedList.length === 1 ? 'APP' : 'APPS'} PINNED`;
        }
        if (lineupTitle) {
          lineupTitle.textContent = '02 / THE LINEUP';
        }
        const pinnedFragment = document.createDocumentFragment();
        pinnedList.forEach(app => pinnedFragment.appendChild(buildAppCard(app)));
        pinnedGrid.appendChild(pinnedFragment);
      } else {
        pinnedSection.style.display = 'none';
        if (lineupTitle) {
          lineupTitle.textContent = '01 / THE LINEUP';
        }
      }

      function restoreOpenVersionMenu() {
        if (!openMenuAppKey) return;
        const matchingChip = document.getElementById(`chip-${openMenuAppKey}`);
        if (matchingChip && (matchingChip.classList.contains('has-dropdown') || (matchingChip.classList.contains('active-version-btn') && !matchingChip.classList.contains('single-version')))) {
          matchingChip.click();
        }
      }

      // 2. Main Tools Section (bottom)
      if (currentCategory === 'pinned') {
        // If "Pinned" tab is active, only show pinned section
        mainSection.style.display = 'none';
        if (pinnedList.length === 0) {
          pinnedSection.style.display = 'block';
          if (pinnedMeta) {
            pinnedMeta.textContent = '0 APPS PINNED';
          }
          pinnedGrid.innerHTML = `
            <div class="empty-state">
              <div class="empty-icon">📌</div>
              <h3 class="empty-title">No Pinned Applications</h3>
              <p class="empty-desc">
                Click the pin icon on any tool card to add it to your pinned favorites.
              </p>
              <button class="btn-sync" onclick="clearFilters()">View All Tools</button>
            </div>
          `;
        }
        restoreOpenVersionMenu();
        return;
      }

      mainSection.style.display = 'block';
      mainBadgeCount.textContent = unpinnedList.length;

      if (filtered.length === 0) {
        if (rawApps.length === 0) {
          appsGrid.innerHTML = `
            <div class="empty-state">
              <div class="empty-icon">🎨</div>
              <h3 class="empty-title">No Applications Found</h3>
              <p class="empty-desc">
                No apps have been downloaded yet. Click "Add Tool" or "Sync Releases" to get started.
              </p>
              <button class="btn-sync" onclick="triggerSync()">Sync Now</button>
            </div>
          `;
        } else {
          appsGrid.innerHTML = `
            <div class="empty-state">
              <div class="empty-icon">🔍</div>
              <h3 class="empty-title">No Matching Tools</h3>
              <p class="empty-desc">
                No application matches your current search or category filter.
              </p>
              <button class="btn-sync" onclick="clearFilters()">Reset Filters</button>
            </div>
          `;
        }
        if (isEditMode && currentCategory !== 'pinned') {
          appsGrid.appendChild(buildAddAppCard());
        }
        return;
      }

      const appsFragment = document.createDocumentFragment();
      unpinnedList.forEach(app => {
        appsFragment.appendChild(buildAppCard(app));
      });
      if (isEditMode && currentCategory !== 'pinned') {
        appsFragment.appendChild(buildAddAppCard());
      }
      appsGrid.appendChild(appsFragment);

      restoreOpenVersionMenu();
    }

    function updateCategoryCounts() {
      // 1. Discover all unique categories
      const categories = new Set();
      for (const key in APP_CATALOG) {
        const item = APP_CATALOG[key];
        if (item && item.category) {
          categories.add(formatCategorySlug(item.category));
        }
      }

      rawApps.forEach(app => {
        const meta = getAppMeta(app.app);
        if (meta.category) {
          categories.add(meta.category);
        }
      });

      let totalVisible = 0;
      let pinnedVisible = 0;
      const counts = { all: 0, pinned: 0 };
      categories.forEach(cat => {
        counts[cat] = 0;
      });

      rawApps.forEach(app => {
        const meta = getAppMeta(app.app);
        const shouldCount = isEditMode || meta.visible !== false;
        if (shouldCount) {
          totalVisible++;
          if (meta.category) {
            counts[meta.category] = (counts[meta.category] || 0) + 1;
          }
          if (pinnedApps.has(app.app)) {
            pinnedVisible++;
          }
        }
      });

      counts.all = totalVisible;
      counts.pinned = pinnedVisible;

      renderCategoryPills(categories, counts);

      const footerTotal = document.getElementById('footer-total-apps');
      if (footerTotal) footerTotal.textContent = `${totalVisible} ${totalVisible === 1 ? 'app' : 'apps'} configured`;
    }

    function renderCategoryPills(categories, counts) {
      if (!categoryPills) return;

      let html = `
        <button class="filter-pill ${currentCategory === 'all' ? 'active' : ''}" data-category="all" role="tab" aria-selected="${currentCategory === 'all'}">
          All Tools <span class="pill-count" id="count-all">${counts.all}</span>
        </button>
        <button class="filter-pill ${currentCategory === 'pinned' ? 'active' : ''}" data-category="pinned" role="tab" aria-selected="${currentCategory === 'pinned'}">
          📌 Pinned <span class="pill-count" id="count-pinned">${counts.pinned}</span>
        </button>
      `;

      categories.forEach(cat => {
        const isActive = currentCategory === cat;
        html += `
          <button class="filter-pill ${isActive ? 'active' : ''}" data-category="${escapeHtml(cat)}" role="tab" aria-selected="${isActive}">
            ${escapeHtml(cat)} <span class="pill-count">${counts[cat] || 0}</span>
          </button>
        `;
      });

      categoryPills.innerHTML = html;
    }

    function clearFilters() {
      currentCategory = 'all';
      searchQuery = '';
      searchInput.value = '';
      searchClear.style.display = 'none';
      searchShortcut.style.display = 'block';

      document.querySelectorAll('.filter-pill').forEach(p => {
        p.classList.toggle('active', p.dataset.category === 'all');
      });

      renderGrid();
    }

    /* -------------------------------------------------------------
       API Calls
       ------------------------------------------------------------- */
    let isFetchingManifest = false;
    async function fetchManifest() {
      if (isFetchingManifest) return;
      isFetchingManifest = true;

      try {
        const res = await fetch('/api/manifest', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        if (data.catalog && typeof data.catalog === 'object') {
          APP_CATALOG = data.catalog;
          const catalogCount = Object.keys(APP_CATALOG).length;
          if (catalogCount > 0) {
            nextDynamicNum = Math.max(nextDynamicNum, catalogCount + 1);
          }
        }

        if (data.auth_required !== undefined) {
          isAuthRequired = Boolean(data.auth_required);
        } else if (res.headers.get('X-Auth-Required') !== null) {
          isAuthRequired = res.headers.get('X-Auth-Required') === 'true';
        }

        if (data.authenticated !== undefined) {
          setAuthenticated(Boolean(data.authenticated));
        } else {
          checkExistingAuthSession();
        }
        updateAuthUI();

        if (data.system) {
          updateSystemStatus(data.system);
        }

        rawApps = data.apps || [];
        updateCategoryCounts();
        renderGrid();

        if (data.discovered_apps && Array.isArray(data.discovered_apps)) {
          discoveredAppsList = data.discovered_apps;
          updateDiscoveryBanner();
        }
      } catch (err) {
        console.error('Failed to load manifest:', err);
        if (rawApps.length === 0) {
          appsGrid.innerHTML = `
            <div class="empty-state">
              <div class="empty-icon">⚠️</div>
              <h3 class="empty-title">Unable to Connect to Hub API</h3>
              <p class="empty-desc">
                Could not communicate with the local sidecar API at <code>/api/manifest</code>. Make sure the container is healthy.
              </p>
              <button class="btn-sync" onclick="fetchManifest()">Retry</button>
            </div>
          `;
        }
      } finally {
        isFetchingManifest = false;
      }
    }

    async function checkStatus() {
      if (isSyncing) return;
      try {
        const res = await fetch('/api/status', { cache: 'no-store' });
        if (res.ok) {
          const sys = await res.json();
          updateSystemStatus(sys);
        }
      } catch (e) {
        // quiet ignore on background status check
      }
    }

    function stopSyncPolling() {
      if (syncPollTimer) {
        clearInterval(syncPollTimer);
        syncPollTimer = null;
      }
    }

    function startSyncPolling() {
      stopSyncPolling();
      syncPollTimer = setInterval(pollSyncStatus, 2500);
    }

    function updateSystemStatus(sys) {
      if (!sys) return;
      updateRateLimitBanner(sys);

      const active = Boolean(sys.is_syncing || sys.status === 'syncing');
      isSyncing = active;

      if (active) {
        btnSyncAll.disabled = true;
        btnSyncAll.classList.add('spinning');
        btnSyncLabel.textContent = 'Syncing...';
        if (!syncPollTimer) {
          startSyncPolling();
        }
      } else {
        btnSyncAll.disabled = false;
        btnSyncAll.classList.remove('spinning');
        btnSyncLabel.textContent = 'Sync Releases';
        stopSyncPolling();
      }

      if (sys.last_sync) {
        document.getElementById('footer-last-sync').textContent = `Last checked: ${formatDate(sys.last_sync)}`;
      }
      if (sys.schedule) {
        document.getElementById('footer-cron-schedule').textContent = `Schedule: ${sys.schedule}`;
      }
    }

    async function triggerSync() {
      if (isSyncing) return;

      if (isAuthRequired && !isAuthenticated) {
        openAuthModal(() => triggerSync());
        return;
      }

      try {
        btnSyncAll.disabled = true;
        btnSyncAll.classList.add('spinning');
        btnSyncLabel.textContent = 'Starting...';

        const res = await fetch('/api/sync', {
          method: 'POST',
          headers: getApiHeaders()
        });

        if (res.status === 401) {
          setAuthenticated(false);
          btnSyncAll.disabled = false;
          btnSyncAll.classList.remove('spinning');
          btnSyncLabel.textContent = 'Sync Releases';
          openAuthModal(() => triggerSync());
          return;
        }

        const data = await res.json();

        if (res.ok && data.ok) {
          showToast('Sync Triggered', 'Checking upstream GitHub releases in the background...', 'info');
          isSyncing = true;
          updateSystemStatus({ is_syncing: true });
          startSyncPolling();
          renderGrid();
        } else {
          showToast('Sync Alert', data.error || 'Could not start sync.', 'error');
          isSyncing = false;
          updateSystemStatus({ is_syncing: false });
        }
      } catch (err) {
        showToast('Error', err.message, 'error');
        isSyncing = false;
        updateSystemStatus({ is_syncing: false });
      }
    }

    let isPollingCheck = false;
    async function pollSyncStatus() {
      if (isPollingCheck) return;
      isPollingCheck = true;

      try {
        const res = await fetch('/api/status', { cache: 'no-store' });
        if (res.ok) {
          const sys = await res.json();
          const stillRunning = Boolean(sys.is_syncing || sys.status === 'syncing');

          if (stillRunning) {
            updateSystemStatus(sys);
            const installedCount = rawApps.filter(a => Array.isArray(a.releases) && a.releases.length > 0).length;
            if (typeof sys.apps_count === 'number' && sys.apps_count > installedCount) {
              await fetchManifest();
            }
          } else {
            // Completely finished!
            isSyncing = false;
            stopSyncPolling();
            updateSystemStatus(sys);
            if (sys.rate_limited || (sys.last_error && /rate limit/i.test(sys.last_error))) {
              showToast('GitHub Rate Limit Exceeded', 'GitHub API rate limit exceeded (60 req/hr). Set GITHUB_TOKEN in docker-compose.yml to install apps.', 'error');
            } else if (sys.last_success === false) {
              showToast('Sync Notice', sys.last_error || 'Sync completed with warnings or errors. Check container logs.', 'error');
            } else {
              showToast('Sync Complete', 'Applications updated successfully.', 'success');
            }
            await fetchManifest();
          }
        }
      } catch (e) {
        // silent retry on next interval
      } finally {
        isPollingCheck = false;
      }
    }

    /* -------------------------------------------------------------
       Event Listeners
       ------------------------------------------------------------- */
    // Category pill click
    categoryPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;

      document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');

      currentCategory = btn.dataset.category || 'all';
      renderGrid();
    });

    // Search input
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      if (searchQuery.length > 0) {
        searchClear.style.display = 'block';
        searchShortcut.style.display = 'none';
      } else {
        searchClear.style.display = 'none';
        searchShortcut.style.display = 'block';
      }
      renderGrid();
    });

    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      searchClear.style.display = 'none';
      searchShortcut.style.display = 'block';
      searchInput.focus();
      renderGrid();
    });

    // Close dropdowns on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.version-dropdown-container')) {
        closeAllVersionMenus();
      }
    });

    // Keyboard shortcut '/' to search & Escape to dismiss
    window.addEventListener('keydown', (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      const isInputFocused = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT' || Boolean(document.activeElement?.isContentEditable);
      const isModalOpen = (appModal && appModal.style.display !== 'none') || 
                          (deleteModal && deleteModal.style.display !== 'none') ||
                          (authModal && authModal.style.display !== 'none');

      if (e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey && !isInputFocused && !isModalOpen) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      } else if (e.key === 'Escape') {
        closeAllVersionMenus();
        closeAppModal();
        closeDeleteModal();
        closeAuthModal();
        if (searchInput === document.activeElement) {
          searchInput.blur();
        }
      }
    });

    // Sync button
    btnSyncAll.addEventListener('click', triggerSync);

    /* -------------------------------------------------------------
       Theme Management (ArtCraft Theme & Glass Themes)
       ------------------------------------------------------------- */
    const THEME_KEY = 'artcraft_hub_theme';
    let currentTheme = localStorage.getItem(THEME_KEY) || 'artcraft';

    function applyTheme(theme, notify = false) {
      currentTheme = (theme === 'glass') ? 'glass' : 'artcraft';
      document.documentElement.setAttribute('data-theme', currentTheme);
      localStorage.setItem(THEME_KEY, currentTheme);
      updateThemeButtonUI();
      if (rawApps && rawApps.length > 0) {
        renderGrid();
      }
      if (notify) {
        const name = currentTheme === 'artcraft' ? 'ArtCraft Theme' : 'Glass Theme';
        showToast('Theme Updated', `Switched to ${name}`, 'info');
      }
    }

    function toggleTheme() {
      const nextTheme = currentTheme === 'artcraft' ? 'glass' : 'artcraft';
      applyTheme(nextTheme, true);
    }

    function updateThemeButtonUI() {
      const label = document.getElementById('theme-btn-label');
      const iconArtcraft = document.querySelector('.theme-icon-artcraft');
      const iconGlass = document.querySelector('.theme-icon-glass');
      const btn = document.getElementById('btn-theme-toggle');
      if (!label) return;

      if (currentTheme === 'artcraft') {
        label.textContent = 'ArtCraft Theme';
        if (iconArtcraft) iconArtcraft.style.display = 'block';
        if (iconGlass) iconGlass.style.display = 'none';
        if (btn) btn.title = 'Active: ArtCraft Theme (Click to switch to Glass Theme)';
      } else {
        label.textContent = 'Glass Theme';
        if (iconArtcraft) iconArtcraft.style.display = 'none';
        if (iconGlass) iconGlass.style.display = 'block';
        if (btn) btn.title = 'Active: Glass Theme (Click to switch to ArtCraft Theme)';
      }
    }

    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    if (btnThemeToggle) {
      btnThemeToggle.addEventListener('click', toggleTheme);
    }

    /* -------------------------------------------------------------
       Edit Mode & Application Management System
       ------------------------------------------------------------- */
    function toggleEditMode(force) {
      isEditMode = force !== undefined ? Boolean(force) : !isEditMode;

      if (btnEditMode) {
        btnEditMode.classList.toggle('active', isEditMode);
        if (btnEditModeLabel) {
          btnEditModeLabel.textContent = isEditMode ? 'Done' : 'Edit Suite';
        }
      }

      if (editModeBar) {
        editModeBar.style.display = isEditMode ? 'flex' : 'none';
      }

      document.body.classList.toggle('suite-editing', isEditMode);
      updateCategoryCounts();
      renderGrid();

      if (isEditMode) {
        showToast('Edit Mode Enabled', 'Manage apps, toggle visibility, or add new tools', 'info');
      }
    }

    function populateCategoryDatalist() {
      if (!categoryDatalist) return;
      categoryDatalist.innerHTML = '';
      const cats = new Set();
      for (const k in APP_CATALOG) {
        if (APP_CATALOG[k] && APP_CATALOG[k].category) {
          cats.add(formatCategorySlug(APP_CATALOG[k].category));
        }
      }
      cats.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        categoryDatalist.appendChild(opt);
      });
    }

    function autoDetectRepoInfo(input) {
      if (!input) return null;
      let clean = input.trim()
        .replace(/^https?:\/\/github\.com\//i, '')
        .replace(/\.git$/i, '')
        .replace(/^\/+|\/+$/g, '');

      if (!clean) return null;
      if (!clean.includes('/')) {
        clean = `storytold/${clean}`;
      }

      const parts = clean.split('/');
      const repo = `${parts[0]}/${parts[1]}`;
      const slug = (parts[1] || '').toLowerCase();

      const title = slug
        .replace(/[-_]/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .split(' ')
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

      let category = 'Graphics & Photo';
      let tag = 'CREATIVE STUDIO';

      if (/audio|sound|music|synth|voice|track/i.test(slug)) {
        category = 'Audio';
        tag = 'AUDIO SYNTHESIZER & DAW';
      } else if (/cad|3d|mesh|model|render|shape|texture/i.test(slug)) {
        category = '3D & CAD';
        tag = '3D PARAMETRIC CAD';
      } else if (/doc|word|pdf|text|sheet|page|note|book|publish/i.test(slug)) {
        category = 'Documents';
        tag = 'DOCUMENT STUDIO';
      } else if (/vector|svg|draw|design|fig|ui|ux|layout|canvas|craft-anything/i.test(slug)) {
        category = 'Vector & Design';
        tag = 'VECTOR & DESIGN';
      }

      let hash = 0;
      for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) & 0xffffffff;
      const palette = PALETTES[Math.abs(hash) % PALETTES.length];

      return {
        app: slug,
        repo: repo,
        title: title,
        category: category,
        categoryTag: tag,
        accentColor: palette.accent,
        tagline: `${title} Studio App`,
        desc: `Open-source ${title} creative application.`
      };
    }

    function applyAutoDetectedFields(detected, forceOverwrite = false) {
      if (!detected) return;
      if (forceOverwrite || !formTitle.value || formTitle.dataset.autofilled === 'true') {
        formTitle.value = detected.title;
        formTitle.dataset.autofilled = 'true';
      }
      if (forceOverwrite || !formCategory.value || formCategory.dataset.autofilled === 'true') {
        formCategory.value = detected.category;
        formCategory.dataset.autofilled = 'true';
      }
      if (forceOverwrite || !formTag.value || formTag.dataset.autofilled === 'true') {
        formTag.value = detected.categoryTag;
        formTag.dataset.autofilled = 'true';
      }
      if (forceOverwrite || !formAccent.value || formAccent.dataset.autofilled === 'true') {
        formAccent.value = detected.accentColor;
        formAccentPicker.value = detected.accentColor;
        formAccent.dataset.autofilled = 'true';
      }
      if (forceOverwrite || !formTagline.value || formTagline.dataset.autofilled === 'true') {
        formTagline.value = detected.tagline;
        formTagline.dataset.autofilled = 'true';
      }
      if (forceOverwrite || !formDesc.value || formDesc.dataset.autofilled === 'true') {
        formDesc.value = detected.desc;
        formDesc.dataset.autofilled = 'true';
      }
    }

    function openAddAppModal() {
      if (!appModal) return;
      populateCategoryDatalist();
      formAppKey.value = '';
      formRepo.value = '';
      formRepo.disabled = false;
      formTitle.value = '';
      formTitle.dataset.autofilled = 'false';
      formCategory.value = '';
      formCategory.dataset.autofilled = 'false';
      formTag.value = '';
      formTag.dataset.autofilled = 'false';
      formAccent.value = '#2563eb';
      formAccentPicker.value = '#2563eb';
      formAccent.dataset.autofilled = 'false';
      formTagline.value = '';
      formTagline.dataset.autofilled = 'false';
      formDesc.value = '';
      formDesc.dataset.autofilled = 'false';
      formVisible.checked = true;
      if (formSyncNow) formSyncNow.checked = true;
      if (labelSyncNow) labelSyncNow.style.display = 'flex';

      modalTitle.textContent = 'Add Application';
      modalSubtitle.textContent = 'Register a WebAssembly creative app into ArtCraft Hub';
      btnModalSave.textContent = 'Add & Register App';

      appModal.style.display = 'flex';
      setTimeout(() => formRepo.focus(), 50);
    }

    function openEditAppModal(appName) {
      if (!appModal) return;
      populateCategoryDatalist();
      const meta = getAppMeta(appName);

      formAppKey.value = appName;
      formRepo.value = meta.repo || `storytold/${appName}`;
      formRepo.disabled = false;
      formTitle.value = meta.title || appName;
      formTitle.dataset.autofilled = 'false';
      formCategory.value = meta.category || 'Graphics & Photo';
      formCategory.dataset.autofilled = 'false';
      formTag.value = meta.categoryTag || meta.category.toUpperCase();
      formTag.dataset.autofilled = 'false';
      const accent = meta.accentColor || '#2563eb';
      formAccent.value = accent;
      formAccentPicker.value = accent;
      formAccent.dataset.autofilled = 'false';
      formTagline.value = meta.tagline || '';
      formTagline.dataset.autofilled = 'false';
      formDesc.value = meta.desc || '';
      formDesc.dataset.autofilled = 'false';
      formVisible.checked = meta.visible !== false;
      if (labelSyncNow) labelSyncNow.style.display = 'none';

      modalTitle.textContent = `Edit ${meta.title}`;
      modalSubtitle.textContent = `Update presentation metadata for ${appName}`;
      btnModalSave.textContent = 'Save Changes';

      appModal.style.display = 'flex';
      setTimeout(() => formTitle.focus(), 50);
    }

    function closeAppModal() {
      if (appModal) appModal.style.display = 'none';
    }

    async function saveAppFromModal() {
      const isEdit = Boolean(formAppKey.value);
      let repo = formRepo.value.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '');
      if (!repo.includes('/')) repo = `storytold/${repo}`;

      const title = formTitle.value.trim();
      const category = formCategory.value.trim() || 'Graphics & Photo';
      const categoryTag = formTag.value.trim() || category.toUpperCase();
      const accentColor = formAccent.value.trim() || '#2563eb';
      const tagline = formTagline.value.trim() || `${title} Studio App`;
      const desc = formDesc.value.trim() || `Open-source ${title} creative application.`;
      const visible = formVisible.checked;
      const syncNow = formSyncNow ? formSyncNow.checked : true;

      const appSlug = (isEdit ? formAppKey.value : (repo.split('/')[1] || repo)).trim().toLowerCase();

      if (!repo || !title || !category) {
        showToast('Validation Error', 'Repository, Title, and Category are required.', 'error');
        return;
      }

      btnModalSave.disabled = true;
      btnModalSave.textContent = 'Saving...';

      const payload = {
        app: appSlug,
        repo: repo,
        title: title,
        category: category,
        categoryTag: categoryTag,
        accentColor: accentColor,
        tagline: tagline,
        desc: desc,
        visible: visible,
        sync_now: !isEdit && syncNow
      };

      try {
        const url = isEdit ? `/api/catalog/${encodeURIComponent(appSlug)}` : '/api/catalog';
        const method = isEdit ? 'PUT' : 'POST';
        const res = await fetch(url, {
          method: method,
          headers: getApiHeaders(),
          body: JSON.stringify(payload)
        });

        if (res.status === 401) {
          setAuthenticated(false);
          openAuthModal(() => saveAppFromModal());
          return;
        }

        const data = await res.json();
        if (data.ok) {
          showToast('Application Saved', `${title} has been ${isEdit ? 'updated' : 'added to the suite'}.`, 'success');
          closeAppModal();
          await fetchManifest();
          if (!isEdit && syncNow) {
            showToast('Sync Started', `Downloading latest release for ${title}...`, 'info');
            isSyncing = true;
            updateSystemStatus({ is_syncing: true });
            startSyncPolling();
          }
        } else {
          showToast('Save Failed', data.error || 'Could not save application.', 'error');
        }
      } catch (err) {
        showToast('Network Error', err.message, 'error');
      } finally {
        btnModalSave.disabled = false;
        btnModalSave.textContent = isEdit ? 'Save Changes' : 'Add & Register App';
      }
    }

    function openDeleteModal(appName) {
      if (!deleteModal) return;
      appToDelete = appName;
      const meta = getAppMeta(appName);
      if (deleteMessage) {
        deleteMessage.innerHTML = `Are you sure you want to purge all downloaded data for <strong>${escapeHtml(meta.title)}</strong>?`;
      }
      deleteModal.style.display = 'flex';
    }

    function closeDeleteModal() {
      appToDelete = null;
      if (deleteModal) deleteModal.style.display = 'none';
    }

    async function confirmDeleteApp() {
      if (!appToDelete) return;
      const appKey = appToDelete;
      const meta = getAppMeta(appKey);

      btnDeleteConfirm.disabled = true;
      btnDeleteConfirm.textContent = 'Purging...';

      try {
        const res = await fetch(`/api/catalog/${encodeURIComponent(appKey)}`, {
          method: 'DELETE',
          headers: getApiHeaders()
        });

        if (res.status === 401) {
          setAuthenticated(false);
          openAuthModal(() => confirmDeleteApp());
          return;
        }

        const data = await res.json();
        if (data.ok) {
          showToast('Data Purged', `${meta.title} data was purged and the application was hidden from the dashboard.`, 'info');
          closeDeleteModal();
          await fetchManifest();
        } else {
          showToast('Purge Failed', data.error || 'Could not purge application data.', 'error');
        }
      } catch (err) {
        showToast('Network Error', err.message, 'error');
      } finally {
        btnDeleteConfirm.disabled = false;
        btnDeleteConfirm.textContent = 'Purge Data';
      }
    }

    async function toggleAppVisibility(appName, newVisible) {
      try {
        const res = await fetch(`/api/catalog/${encodeURIComponent(appName)}/visibility`, {
          method: 'PATCH',
          headers: getApiHeaders(),
          body: JSON.stringify({ visible: newVisible })
        });

        if (res.status === 401) {
          setAuthenticated(false);
          openAuthModal(() => toggleAppVisibility(appName, newVisible));
          return;
        }
        const data = await res.json();
        if (data.ok) {
          if (APP_CATALOG[appName]) {
            APP_CATALOG[appName].visible = newVisible;
          }
          const meta = getAppMeta(appName);
          meta.visible = newVisible;
          const statusText = newVisible ? 'is now visible on dashboard' : 'is now hidden from dashboard';
          showToast(newVisible ? 'Visible' : 'Hidden', `${meta.title} ${statusText}.`, newVisible ? 'success' : 'info');
          updateCategoryCounts();
          renderGrid();
        } else {
          showToast('Error', data.error || 'Could not update visibility.', 'error');
        }
      } catch (err) {
        showToast('Network Error', err.message, 'error');
      }
    }

    // Modal & Edit Mode Event Listeners
    if (btnEditMode) {
      btnEditMode.addEventListener('click', () => {
        if (!isEditMode && isAuthRequired && !isAuthenticated) {
          openAuthModal(() => toggleEditMode(true));
        } else {
          toggleEditMode();
        }
      });
    }
    if (btnDoneEditing) {
      btnDoneEditing.addEventListener('click', () => toggleEditMode(false));
    }
    if (btnAdminLock) {
      btnAdminLock.addEventListener('click', () => {
        if (isAuthenticated) {
          lockAdminSession();
        } else {
          openAuthModal();
        }
      });
    }
    if (btnAuthClose) {
      btnAuthClose.addEventListener('click', closeAuthModal);
    }
    if (btnAuthCancel) {
      btnAuthCancel.addEventListener('click', closeAuthModal);
    }
    if (authForm) {
      authForm.addEventListener('submit', (e) => {
        e.preventDefault();
        verifyAndSubmitAuth();
      });
    }
    if (btnOpenAddModal) {
      btnOpenAddModal.addEventListener('click', openAddAppModal);
    }
    if (btnModalClose) {
      btnModalClose.addEventListener('click', closeAppModal);
    }
    if (btnModalCancel) {
      btnModalCancel.addEventListener('click', closeAppModal);
    }
    if (appForm) {
      appForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveAppFromModal();
      });
    }
    if (btnAutoDetect) {
      btnAutoDetect.addEventListener('click', () => {
        const det = autoDetectRepoInfo(formRepo.value);
        if (det) {
          applyAutoDetectedFields(det, true);
          showToast('Auto-Detected', `Derived fields from ${det.repo}`, 'info');
        } else {
          showToast('Auto-Detect', 'Please enter a valid GitHub repository first.', 'error');
        }
      });
    }
    if (formRepo) {
      formRepo.addEventListener('blur', () => {
        if (!formAppKey.value && formRepo.value) {
          const det = autoDetectRepoInfo(formRepo.value);
          if (det) applyAutoDetectedFields(det, false);
        }
      });
    }
    if (formAccentPicker && formAccent) {
      formAccentPicker.addEventListener('input', () => {
        formAccent.value = formAccentPicker.value;
      });
      formAccent.addEventListener('input', () => {
        if (/^#[0-9a-fA-F]{6}$/.test(formAccent.value)) {
          formAccentPicker.value = formAccent.value;
        }
      });
    }
    if (btnDeleteCancelX) {
      btnDeleteCancelX.addEventListener('click', closeDeleteModal);
    }
    if (btnDeleteCancel) {
      btnDeleteCancel.addEventListener('click', closeDeleteModal);
    }
    if (btnDeleteConfirm) {
      btnDeleteConfirm.addEventListener('click', confirmDeleteApp);
    }

    // Backdrop click and Escape key dismissal
    if (appModal) {
      appModal.addEventListener('click', (e) => {
        if (e.target === appModal) closeAppModal();
      });
    }
    if (deleteModal) {
      deleteModal.addEventListener('click', (e) => {
        if (e.target === deleteModal) closeDeleteModal();
      });
    }
    if (authModal) {
      authModal.addEventListener('click', (e) => {
        if (e.target === authModal) closeAuthModal();
      });
    }

    /* -------------------------------------------------------------
       Initialization & Global API Exports
       ------------------------------------------------------------- */
    window.clearFilters = clearFilters;
    window.triggerSync = triggerSync;

    applyTheme(currentTheme, false);
    fetchManifest();

    // Periodic background status check when idle (e.g. catches background cron syncs)
    setInterval(() => {
      if (!isSyncing) {
        checkStatus();
      }
    }, 30000);

