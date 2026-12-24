const {contextBridge,ipcRenderer}=require('electron');
const names=['gamingAutoState','gamingAutoSet','storageOverview','exportAutoBackup','listBackups','exportSavedBackup','verifyTweaks','previewProfile','windowsAccent','authState','updateProfile','authSetup','authLogin','stats','scan','temporarySummary','largeFiles','networkDiagnostic','diskAndBattery','emptyRecycleBin','clean','releaseRam','ramAutoState','ramAutoSet','processes','close','network','flush','history','export','backup','restoreBackup','appCatalog','detectApps','openTool','optimizeApp','restoreAppPriority','startupList','startupToggle','installedApps','uninstallApp','catalog','launch','profileState','buttonState','toggleProfile','toggleButton','undo','restore','cancel'];
contextBridge.exposeInMainWorld('ut',{...Object.fromEntries(names.map(n=>[n,a=>ipcRenderer.invoke(n,a)])),
  onProgress:fn=>ipcRenderer.on('progress',(_e,p)=>fn(p)),
  onVisibility:fn=>ipcRenderer.on('ui-visibility',(_e,visible)=>fn(visible))});
