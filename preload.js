const {contextBridge,ipcRenderer}=require('electron');
const names=['scanCaches','cleanCaches','pcStatus','folderSizes','installedGames','duplicateFiles','restorePoint','checkUpdates','gamingAutoState','gamingAutoSet','storageOverview','exportAutoBackup','listBackups','exportSavedBackup','verifyTweaks','installUpdate','previewProfile','windowsAccent','authState','updateProfile','authSetup','authLogin','stats','scan','temporarySummary','largeFiles','networkDiagnostic','diskAndBattery','emptyRecycleBin','clean','releaseRam','ramAutoState','ramAutoSet','processes','close','network','flush','history','export','backup','restoreBackup','appCatalog','detectApps','openTool','optimizeApp','restoreAppPriority','startupList','startupToggle','installedApps','uninstallApp','catalog','launch','profileState','buttonState','toggleProfile','toggleButton','undo','restore','cancel'];
contextBridge.exposeInMainWorld('ut',{...Object.fromEntries(names.map(n=>[n,a=>ipcRenderer.invoke(n,a)])),
  onProfilesChanged:fn=>ipcRenderer.on('profiles-changed',()=>fn()),
  onProgress:fn=>ipcRenderer.on('progress',(_e,p)=>fn(p)),
  onUpdate:fn=>ipcRenderer.on('update-ready',(_e,info)=>fn(info)),
  onVisibility:fn=>ipcRenderer.on('ui-visibility',(_e,visible)=>fn(visible))});
