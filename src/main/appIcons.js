const fs = require('fs/promises');
const path = require('path');

function localPath(value) {
  const expanded = String(value || '').replace(/%([^%]+)%/g, (match, key) => process.env[key] || match);
  const cleaned = expanded.trim().replace(/,\s*-?\d+$/, '').replace(/^"|"$/g, '');
  return /^[A-Za-z]:\\/.test(cleaned) ? cleaned : '';
}

async function iconFor(entry, electronApp) {
  const candidates = [localPath(entry.iconPath)];
  const location = localPath(entry.location);
  if (location) {
    try {
      const files = await fs.readdir(location, {withFileTypes:true});
      const normalized = entry.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const executable = files.find(file => file.isFile() && /\.exe$/i.test(file.name)
        && normalized.includes(path.basename(file.name, '.exe').toLowerCase().replace(/[^a-z0-9]/g, ''))
        && !/uninstall|setup|update/i.test(file.name));
      if (executable) candidates.push(path.join(location, executable.name));
    } catch {}
  }
  for (const candidate of candidates) {
    if (!candidate || !/\.(exe|ico|dll|lnk)$/i.test(candidate)) continue;
    try {
      if (!(await fs.stat(candidate)).isFile()) continue;
      const icon = await electronApp.getFileIcon(candidate, {size:'large'});
      if (!icon.isEmpty()) return icon.toDataURL();
    } catch {}
  }
  return '';
}

async function attachIcons(entries, electronApp) {
  const result = [];
  for (let offset = 0; offset < entries.length; offset += 8) {
    const batch = entries.slice(offset, offset + 8);
    result.push(...await Promise.all(batch.map(async entry => ({
      ...entry, icon: await iconFor(entry, electronApp)
    }))));
  }
  return result;
}

module.exports = {attachIcons};
