// Demo web: reemplaza el puente de Electron (window.ut) con datos simulados.
// Nada de esto toca el equipo de quien visita la página.
(function () {
  const catalog = window.__CATALOG__;
  const active = new Set();
  const DEMO = 'Demo web: no se cambia nada en tu equipo.';
  const rand = (min, max) => Math.round(min + Math.random() * (max - min));
  const done = names => names.map(label => ({ ok: true, label, note: 'simulado' }));

  function stats() {
    const cpu = rand(8, 38), ram = rand(48, 63);
    return {
      cpu, ram, freeGB: 214, score: 91, uptimeH: 5,
      components: { cpu: 'Procesador de ejemplo', cores: 12, ramGB: 16, gpu: 'Tarjeta gráfica de ejemplo', temperature: 'No disponible', arch: 'x64', platform: 'win32' },
      info: 'PC de demostración · Windows 11 (x64) · 16 GB de RAM'
    };
  }

  function toggle(name) {
    const on = !active.has(name);
    if (on) active.add(name); else active.delete(name);
    return { results: done([name]) };
  }

  const impl = {
    stats,
    catalog: () => catalog,
    authState: () => ({ configured: true, username: 'Demo', createdAt: null, isOwner: false }),
    profileState: () => ({ active: [...active] }),
    buttonState: () => ({ active: [...active] }),
    toggleProfile: toggle,
    toggleButton: toggle,
    launch: name => ({ results: done([name]) }),
    undo: () => { active.clear(); return { results: done(['Deshacer']) }; },
    restore: () => { active.clear(); return { results: done(['Restaurar']) }; },
    history: () => [],
    listBackups: () => [],
    processes: () => [],
    startupList: () => [],
    installedApps: () => [],
    appCatalog: () => [],
    detectApps: () => [],
    verifyTweaks: () => [],
    diskAndBattery: () => ({ disks: [], battery: [] }),
    networkDiagnostic: () => [DEMO],
    network: () => ({ ip: '—', dns: [], latency: null }),
    gamingAutoState: () => ({ enabled: false, status: 'Desactivado' }),
    gamingAutoSet: () => ({ enabled: false, status: DEMO }),
    ramAutoState: () => ({ enabled: false, minutes: 2, threshold: 0 }),
    ramAutoSet: () => ({ enabled: false, minutes: 2, threshold: 0 }),
    releaseRam: () => ({ message: DEMO, releasedBytes: 0 }),
    scan: () => ({ count: 128, mb: 342, dir: 'C:\\Temp (ejemplo)' }),
    temporarySummary: () => [],
    largeFiles: () => ({ canceled: true }),
    storageOverview: () => ({ total: 512e9, free: 214e9, apps: [] }),
    windowsAccent: () => '#0078d7'
  };

  window.ut = new Proxy({ onProgress() {}, onVisibility() {} }, {
    get(target, key) {
      if (key in target) return target[key];
      return async arg => (impl[key] ? impl[key](arg) : { message: DEMO });
    }
  });

  addEventListener('DOMContentLoaded', () => {
    const banner = document.createElement('div');
    banner.className = 'demo-banner';
    banner.textContent = 'Demostración: datos simulados, no modifica tu PC.';
    document.body.append(banner);
  });
})();
