const {contextBridge,ipcRenderer}=require('electron');
const names=['stats','scan','clean','processes','close','network','flush','history','export','startupList','startupToggle','installedApps','uninstallApp','catalog','launch','profileState','buttonState','toggleProfile','toggleButton','undo','restore','cancel'];
contextBridge.exposeInMainWorld('ut',{...Object.fromEntries(names.map(n=>[n,a=>ipcRenderer.invoke(n,a)])),
  onProgress:fn=>ipcRenderer.on('progress',(_e,p)=>fn(p))});
