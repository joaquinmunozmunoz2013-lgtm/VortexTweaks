const path=require('path');
const PROTECTED=['system','registry','smss.exe','csrss.exe','wininit.exe','winlogon.exe','services.exe','lsass.exe','svchost.exe','dwm.exe','explorer.exe','fontdrvhost.exe','sihost.exe','msmpeng.exe','conhost.exe','ctfmon.exe','electron.exe','ultimatetweaks.exe','vortextweaks.exe','nimbotweaks.exe'];
const canClose=name=>!PROTECTED.includes(String(name).toLowerCase());
const isInside=(base,target)=>{const r=path.relative(base,target);return r!==''&&!r.startsWith('..')&&!path.isAbsolute(r);};
module.exports={canClose,isInside};
