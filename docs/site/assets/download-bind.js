/**
 * Binds primary download links from /releases/latest.json (logone.win mirror).
 */
(async () => {
  const feed = '/releases/latest.json';
  const el = (id) => document.getElementById(id);
  try {
    const manifest = await (await fetch(feed, { cache: 'no-store' })).json();
    const dmg = manifest.assets?.macos_arm64_dmg;
    const zip = manifest.assets?.browser_extension_zip;
    if (dmg?.url && el('download-dmg-primary')) {
      const btn = el('download-dmg-primary');
      btn.href = dmg.url;
      const zh = (document.documentElement.lang || '').toLowerCase().startsWith('zh');
      btn.textContent = zh
        ? `下载 Mac 版 v${manifest.version}（logone.win）`
        : `Download Mac v${manifest.version} (logone.win)`;
    }
    if (zip?.url && el('download-ext-mirror')) el('download-ext-mirror').href = zip.url;
    if (manifest.version && el('download-version')) el('download-version').textContent = `v${manifest.version}`;
    if (manifest.changelogUrl && el('download-changelog')) el('download-changelog').href = manifest.changelogUrl;
  } catch {
    /* static fallbacks in HTML */
  }
})();