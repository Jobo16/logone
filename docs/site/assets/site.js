(() => {
  'use strict';
  const THEME_KEY = 'logone-site-theme';
  const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

  function readTheme() {
    try {
      const val = localStorage.getItem(THEME_KEY);
      return ['system', 'light', 'dark'].includes(val) ? val : 'system';
    } catch {
      return 'system';
    }
  }

  function applyTheme(pref) {
    const valid = ['system', 'light', 'dark'].includes(pref) ? pref : 'system';
    const effective = valid === 'system' ? (darkMedia.matches ? 'dark' : 'light') : valid;
    document.documentElement.dataset.theme = effective;
    document.documentElement.style.colorScheme = effective;
    const toggle = document.getElementById('site-theme-toggle');
    if (toggle) {
      const isEn = document.documentElement.lang.startsWith('en');
      const labels = isEn
        ? { system: 'System', light: 'Light', dark: 'Dark' }
        : { system: '系统', light: '浅色', dark: '深色' };
      const labelEl = toggle.querySelector('.theme-label');
      if (labelEl) labelEl.textContent = labels[valid];
    }
  }

  applyTheme(readTheme());
  darkMedia.addEventListener('change', () => {
    if (readTheme() === 'system') applyTheme('system');
  });

  const themeToggle = document.getElementById('site-theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const order = ['system', 'light', 'dark'];
      const next = order[(order.indexOf(readTheme()) + 1) % order.length];
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {}
      applyTheme(next);
    });
  }

  // Copy-to-clipboard for install / command blocks
  for (const btn of document.querySelectorAll('[data-copy-target]')) {
    const target = document.getElementById(btn.dataset.copyTarget);
    if (!target) continue;
    const label = btn.textContent;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(target.textContent || '');
        btn.textContent = btn.dataset.copied || 'Copied';
        setTimeout(() => { btn.textContent = label; }, 1600);
      } catch {}
    });
  }

  // Real star count, only shown when GitHub answers (never invent a number)
  const starChip = document.querySelector('.star-chip');
  const starCount = starChip && starChip.querySelector('[data-gh-stars]');
  if (starChip && starCount) {
    fetch('https://api.github.com/repos/Jobo16/logone', { headers: { Accept: 'application/vnd.github+json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || typeof data.stargazers_count !== 'number') return;
        // A "0 stars" badge is worse than none: stay hidden until it means something.
        if (data.stargazers_count < 20) return;
        starCount.textContent = data.stargazers_count.toLocaleString();
        starChip.hidden = false;
      })
      .catch(() => {});
  }

  // Interactive Workbench Screenshot Switcher
  const tabs = [...document.querySelectorAll('.showcase-tab')];
  const img = document.getElementById('showcase-img');
  const titleEl = document.getElementById('showcase-title');
  const descEl = document.getElementById('showcase-desc');

  if (tabs.length && img) {
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        if (tab.dataset.src) img.src = tab.dataset.src;
        if (tab.dataset.alt) img.alt = tab.dataset.alt;
        if (titleEl && tab.dataset.title) titleEl.textContent = tab.dataset.title;
        if (descEl && tab.dataset.desc) descEl.textContent = tab.dataset.desc;
      });
    });
  }

  // Interactive MCP Config Tabs & Copy Button
  const codeTabs = [...document.querySelectorAll('.code-tab')];
  const codeBlock = document.getElementById('mcp-code-content');
  const codeMeta = document.getElementById('mcp-code-meta');
  const copyBtn = document.getElementById('mcp-copy-btn');

  if (codeTabs.length && codeBlock) {
    codeTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        codeTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        if (tab.dataset.code) codeBlock.textContent = tab.dataset.code;
        if (codeMeta && tab.dataset.meta) codeMeta.textContent = tab.dataset.meta;
      });
    });
  }

  if (copyBtn && codeBlock) {
    const defaultLabel = copyBtn.textContent;
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(codeBlock.textContent || '');
        copyBtn.textContent = copyBtn.dataset.copied || '已复制';
        setTimeout(() => {
          copyBtn.textContent = defaultLabel;
        }, 1600);
      } catch {}
    });
  }

  // Download links follow releases/latest.json instead of the markup.
  //
  // The pages are deployed by the site workflow, the binaries by the release
  // workflow, so a version bump lands on the site before its files exist —
  // twice now that meant a download button pointing at a 404 for a couple of
  // minutes. The manifest is the only thing that is guaranteed to describe
  // artifacts that are actually mirrored; when it lags, this points at the
  // previous release, which still downloads fine.
  const versionEl = document.getElementById('download-version');
  const dmgEl = document.getElementById('download-dmg-primary');
  const extEl = document.getElementById('download-ext-mirror');
  const notesEl = document.getElementById('download-changelog');

  if (versionEl || dmgEl) {
    const isEn = document.documentElement.lang.startsWith('en');
    const manifest = isEn ? '../releases/latest.json' : 'releases/latest.json';
    fetch(manifest, {cache: 'no-cache'})
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !data.version) return;
        const version = String(data.version);
        if (versionEl) versionEl.textContent = `v${version}`;
        const dmg = data.assets?.macos_arm64_dmg;
        if (dmgEl && dmg?.url) {
          dmgEl.href = dmg.url;
          dmgEl.textContent = isEn ? `Download Mac v${version}` : `下载 Mac 版 v${version}`;
        }
        const ext = data.assets?.browser_extension_zip;
        if (extEl && ext?.url) extEl.href = ext.url;
        if (notesEl && data.changelogUrl) notesEl.href = data.changelogUrl;
      })
      .catch(() => {});
  }
})();
