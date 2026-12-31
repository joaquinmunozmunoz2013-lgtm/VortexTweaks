const {contextBridge,ipcRenderer}=require('electron');
const names=['setAppIcon','proReport','proExport','openWindowsPage','gameProfiles','addGameProfile','removeGameProfile','missingDrivers','driverUpdates','openDriverSettings','installDriver','assistantClose','ask','assistantStats','assistantApply','advise','fpsList','fpsAdd','assistantOpen','assistantCollapse','showTweak','scanCaches','cleanCaches','pcStatus','folderSizes','installedGames','duplicateFiles','restorePoint','checkUpdates','gamingAutoState','gamingAutoSet','storageOverview','exportAutoBackup','listBackups','exportSavedBackup','verifyTweaks','installUpdate','previewProfile','previewTweak','startTrial','keepTrial','windowsAccent','authState','updateProfile','authSetup','authLogin','stats','scan','temporarySummary','largeFiles','networkDiagnostic','diskAndBattery','emptyRecycleBin','clean','releaseRam','ramAutoState','ramAutoSet','processes','close','network','flush','history','export','backup','restoreBackup','appCatalog','detectApps','openTool','optimizeApp','restoreAppPriority','startupList','startupToggle','installedApps','uninstallApp','catalog','launch','profileState','buttonState','toggleProfile','toggleButton','undo','restore','cancel'];
contextBridge.exposeInMainWorld('ut',{...Object.fromEntries(names.map(n=>[n,a=>ipcRenderer.invoke(n,a)])),
  onExpand:fn=>ipcRenderer.on('assistant-expand',()=>fn()),
  onShowTweak:fn=>ipcRenderer.on('show-tweak',(_e,name)=>fn(name)),
  onProfilesChanged:fn=>ipcRenderer.on('profiles-changed',()=>fn()),
  onProgress:fn=>ipcRenderer.on('progress',(_e,p)=>fn(p)),
  onUpdate:fn=>ipcRenderer.on('update-ready',(_e,info)=>fn(info)),
  onVisibility:fn=>ipcRenderer.on('ui-visibility',(_e,visible)=>fn(visible))});
