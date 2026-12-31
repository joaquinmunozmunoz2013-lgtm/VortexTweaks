const fs=require('fs');
const execFile=require('util').promisify(require('child_process').execFile);
const CV='HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\';
const dw=(key,name,data)=>({type:'reg',key,name,kind:'REG_DWORD',data});
const PLAN={high:'8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c',balanced:'381b4222-f694-41f0-9685-ff5bb260df2e',saver:'a1841308-3541-4fab-bc81-f71556f20b4a'};
const power=(id,label)=>({label,steps:[{type:'power',data:PLAN[id]}]});
const powerSetting=(label,subgroup,setting,mode,data)=>({label,steps:[{type:'powerSetting',subgroup,setting,mode,data}]});
const A={
  high:power('high','Plan de energía de alto rendimiento'),
  balanced:power('balanced','Plan de energía equilibrado'),
  saver:power('saver','Plan de ahorro de energía'),
  gamemode:{label:'Activar Modo de juego de Windows',steps:[dw('HKCU\\Software\\Microsoft\\GameBar','AutoGameModeEnabled','0x1'),dw('HKCU\\Software\\Microsoft\\GameBar','AllowAutoGameMode','0x1')]},
  dvr:{label:'Desactivar grabación en segundo plano (Game DVR)',steps:[dw('HKCU\\System\\GameConfigStore','GameDVR_Enabled','0x0'),dw(CV+'GameDVR','AppCaptureEnabled','0x0')]},
  background:{label:'Limitar apps en segundo plano (efecto limitado en Windows 11; pueden fallar notificaciones)',steps:[dw(CV+'BackgroundAccessApplications','GlobalUserDisabled','0x1')]},
  visual:{label:'Reducir transparencias y animaciones (al volver a iniciar sesión)',steps:[dw(CV+'Themes\\Personalize','EnableTransparency','0x0'),dw(CV+'Explorer\\Advanced','TaskbarAnimations','0x0'),{type:'reg',key:'HKCU\\Control Panel\\Desktop\\WindowMetrics',name:'MinAnimate',kind:'REG_SZ',data:'0'}]},
  privacy:{label:'Desactivar ID de publicidad, sugerencias y experiencias personalizadas',steps:[dw(CV+'AdvertisingInfo','Enabled','0x0'),dw(CV+'Privacy','TailoredExperiencesWithDiagnosticDataEnabled','0x0'),dw(CV+'ContentDeliveryManager','SubscribedContent-338389Enabled','0x0')]},
  mouse:{label:'Desactivar aceleración del mouse (movimiento más predecible)',steps:[{type:'reg',key:'HKCU\\Control Panel\\Mouse',name:'MouseSpeed',kind:'REG_SZ',data:'0'},{type:'reg',key:'HKCU\\Control Panel\\Mouse',name:'MouseThreshold1',kind:'REG_SZ',data:'0'},{type:'reg',key:'HKCU\\Control Panel\\Mouse',name:'MouseThreshold2',kind:'REG_SZ',data:'0'}]},
  suggestions:{label:'Reducir sugerencias del menú Inicio y contenido promocional',steps:[dw(CV+'ContentDeliveryManager','SystemPaneSuggestionsEnabled','0x0'),dw(CV+'ContentDeliveryManager','SubscribedContent-338388Enabled','0x0')]},
  notifications:{label:'Reducir notificaciones de sugerencias de Windows',steps:[dw(CV+'Explorer\\Advanced','ShowSyncProviderNotifications','0x0')]},
  search:{label:'Desactivar búsquedas destacadas de Windows',steps:[dw(CV+'Search','SearchboxTaskbarMode','0x0')]},
  lockAds:{label:'Ocultar sugerencias de la pantalla de bloqueo',steps:[dw(CV+'ContentDeliveryManager','RotatingLockScreenOverlayEnabled','0x0')]},
  tips:{label:'Ocultar consejos durante el uso de Windows',steps:[dw(CV+'ContentDeliveryManager','SoftLandingEnabled','0x0')]},
  welcome:{label:'Ocultar la experiencia de bienvenida de Windows',steps:[dw(CV+'ContentDeliveryManager','SubscribedContent-310093Enabled','0x0')]},
  settingsAds:{label:'Reducir contenido sugerido en Configuración',steps:[dw(CV+'ContentDeliveryManager','SubscribedContent-338393Enabled','0x0')]},
  startAds:{label:'Reducir recomendaciones promocionales de Inicio',steps:[dw(CV+'Explorer\\Advanced','Start_IrisRecommendations','0x0')]},
  widgets:{label:'Ocultar Widgets de la barra de tareas',steps:[dw(CV+'Explorer\\Advanced','TaskbarDa','0x0')]},
  chat:{label:'Ocultar Chat de la barra de tareas',steps:[dw(CV+'Explorer\\Advanced','TaskbarMn','0x0')]},
  taskview:{label:'Ocultar Vista de tareas de la barra de tareas',steps:[dw(CV+'Explorer\\Advanced','ShowTaskViewButton','0x0')]},
  extensions:{label:'Mostrar extensiones de archivos en el Explorador',steps:[dw(CV+'Explorer\\Advanced','HideFileExt','0x0')]},
  hidden:{label:'Mostrar archivos ocultos en el Explorador',steps:[dw(CV+'Explorer\\Advanced','Hidden','0x1')]},
  fullpath:{label:'Mostrar ruta completa en la barra de título del Explorador',steps:[dw(CV+'Explorer\\CabinetState','FullPath','0x1')]},
  files:{label:'Abrir Explorador en Este equipo',steps:[dw(CV+'Explorer\\Advanced','LaunchTo','0x1')]},
  recent:{label:'Ocultar archivos recientes en Acceso rápido',steps:[dw(CV+'Explorer','ShowRecent','0x0')]},
  frequent:{label:'Ocultar carpetas frecuentes en Acceso rápido',steps:[dw(CV+'Explorer','ShowFrequent','0x0')]},
  darkMode:{label:'Activar modo oscuro de Windows',steps:[dw(CV+'Themes\\Personalize','AppsUseLightTheme','0x0'),dw(CV+'Themes\\Personalize','SystemUsesLightTheme','0x0')]},
  secondsClock:{label:'Mostrar segundos en el reloj de la barra de tareas',steps:[dw(CV+'Explorer\\Advanced','ShowSecondsInSystemClock','0x1')]},
  taskbarEndTask:{label:'Activar Finalizar tarea en la barra de tareas',steps:[dw(CV+'Explorer\\Advanced\\TaskbarDeveloperSettings','TaskbarEndTask','0x1')]},
  startupDelay:{label:'Reducir el retraso de aplicaciones al iniciar sesión',steps:[dw(CV+'Explorer\\Serialize','StartupDelayInMS','0x0')]},
  activityHistory:{label:'Desactivar historial de actividad de Windows',steps:[dw(CV+'System','PublishUserActivities','0x0'),dw(CV+'System','UploadUserActivities','0x0')]},
  shake:{label:'Desactivar Aero Shake de ventanas',steps:[dw(CV+'Explorer\\Advanced','DisallowShaking','0x1')]},
  snap:{label:'Desactivar sugerencias de Snap al maximizar ventanas',steps:[dw(CV+'Explorer\\Advanced','EnableSnapAssistFlyout','0x0')]},
  taskbar:{label:'Mostrar todas las aplicaciones en la barra de tareas',steps:[dw(CV+'Explorer\\Advanced','TaskbarGlomLevel','0x2')]},
  notificationsOff:{label:'Desactivar notificaciones del sistema para este usuario',steps:[dw(CV+'PushNotifications','ToastEnabled','0x0')]},
  sounds:{label:'Desactivar sonidos de notificación',steps:[dw(CV+'Notifications\\Settings','NOC_GLOBAL_SETTING_ALLOW_NOTIFICATION_SOUND','0x0')]},
  clipboard:{label:'Desactivar historial del portapapeles',steps:[dw('HKCU\\Software\\Microsoft\\Clipboard','EnableClipboardHistory','0x0')]},
  temp:{label:'Borrar temporales de más de 24 h (no se puede deshacer)',steps:[{type:'temp'}]},
  dns:{label:'Vaciar caché DNS (no necesita deshacerse)',steps:[{type:'dns'}]}
};
Object.assign(A,{
  cleanSearch:{label:'Ocultar búsquedas web en Inicio',steps:[dw(CV+'Search','BingSearchEnabled','0x0'),dw(CV+'Search','CortanaConsent','0x0')]},
  listviewAnimations:{label:'Reducir animaciones de listas del Explorador',steps:[dw(CV+'Explorer\\Advanced','ListviewAlphaSelect','0x0')]},
  listviewShadow:{label:'Ocultar sombras de selección del Explorador',steps:[dw(CV+'Explorer\\Advanced','ListviewShadow','0x0')]},
  statusBar:{label:'Mostrar barra de estado del Explorador',steps:[dw(CV+'Explorer\\Advanced','ShowStatusBar','0x1')]},
  separateExplorer:{label:'Abrir ventanas del Explorador en procesos separados',steps:[dw(CV+'Explorer\\Advanced','SeparateProcess','0x1')]},
  noLowDiskWarnings:{label:'Ocultar avisos de poco espacio en disco',steps:[dw(CV+'Policies\\Explorer','NoLowDiskSpaceChecks','0x1')]},
  lockScreenStatus:{label:'Ocultar estado detallado en la pantalla de bloqueo',steps:[dw(CV+'ContentDeliveryManager','RotatingLockScreenEnabled','0x0')]},
  edgePreload:{label:'Evitar precarga de Edge al iniciar Windows',steps:[dw(CV+'Microsoft\\Edge\\Main','AllowPrelaunch','0x0'),dw(CV+'Microsoft\\Edge\\Main','AllowTabPreloading','0x0')]},
  mouseHover:{label:'Ajustar retraso de vista previa del mouse',steps:[{type:'reg',key:'HKCU\\Control Panel\\Mouse',name:'MouseHoverTime',kind:'REG_SZ',data:'400'}]},
  keyboardDelay:{label:'Reducir retraso inicial del teclado',steps:[{type:'reg',key:'HKCU\\Control Panel\\Keyboard',name:'KeyboardDelay',kind:'REG_SZ',data:'0'}]},
  gameBar:{label:'Ocultar botón de Game Bar',steps:[dw('HKCU\\Software\\Microsoft\\GameBar','ShowStartupPanel','0x0')]},
  fullscreenOpt:{label:'Desactivar optimizaciones de pantalla completa',steps:[['GameDVR_FSEBehaviorMode',2],['GameDVR_HonorUserFSEBehaviorMode',1],['GameDVR_DXGIHonorFSEWindowsCompatible',1],['GameDVR_EFSEFeatureFlags',0]].map(([name,data])=>dw('HKCU\\System\\GameConfigStore',name,'0x'+data))},
  dnsOverHttps:{label:'Preferir DNS seguro del sistema',steps:[dw(CV+'Internet Settings','EnableAutoDoh','0x2')]},
  recentJumplists:{label:'Ocultar elementos recientes de listas rápidas',steps:[dw(CV+'Explorer\\Advanced','Start_TrackDocs','0x0')]},
  thumbnailCache:{label:'Mantener miniaturas del Explorador',steps:[dw(CV+'Explorer\\Advanced','DisableThumbnailCache','0x0')]},
  desktopComposition:{label:'Mantener composición visual de ventanas',steps:[dw(CV+'Explorer\\Advanced','DisablePreviewDesktop','0x0')]}
});
const BUTTONS={
  'Activar alto rendimiento':['high'],'Activar modo gaming':['gamemode','high'],'Optimizar Windows para juegos':['gamemode','dvr','high'],
  'Reducir apps en segundo plano':['background'],'Desactivar efectos visuales':['visual'],'Privacidad recomendada':['privacy'],'Mouse más preciso':['mouse'],'Reducir sugerencias de Windows':['suggestions'],'Reducir notificaciones de sugerencias':['notifications'],'Búsqueda más limpia':['search'],
  'Limpiar temporales':['temp'],'Vaciar caché DNS':['dns']
};
const EXTRA_BUTTONS={
  'Sin sugerencias en bloqueo':'lockAds','Sin consejos de Windows':'tips','Sin pantalla de bienvenida':'welcome',
  'Sin sugerencias en Configuración':'settingsAds','Sin recomendaciones de Inicio':'startAds',
  'Ocultar Widgets':'widgets','Ocultar Chat':'chat','Ocultar Vista de tareas':'taskview',
  'Mostrar extensiones':'extensions','Mostrar archivos ocultos':'hidden','Ruta completa del Explorador':'fullpath',
  'Explorador en Este equipo':'files','Sin archivos recientes':'recent','Sin carpetas frecuentes':'frequent',
  'Modo oscuro de Windows':'darkMode','Mostrar segundos en el reloj':'secondsClock','Finalizar tarea desde la barra':'taskbarEndTask','Reducir retraso de inicio':'startupDelay','Sin historial de actividad':'activityHistory',
  'Desactivar Aero Shake':'shake','Sin sugerencias de Snap':'snap','No agrupar botones de tareas':'taskbar',
  'Silenciar notificaciones':'notificationsOff','Sin sonidos de notificación':'sounds','Desactivar historial del portapapeles':'clipboard'
};
for(const [name,id] of Object.entries(EXTRA_BUTTONS)) BUTTONS[name]=[id];
Object.assign(EXTRA_BUTTONS,{
  'Búsqueda de Inicio más limpia':'cleanSearch','Listas del Explorador más rápidas':'listviewAnimations','Sin sombras del Explorador':'listviewShadow','Barra de estado del Explorador':'statusBar','Explorador separado':'separateExplorer','Sin avisos de disco lleno':'noLowDiskWarnings','Pantalla de bloqueo limpia':'lockScreenStatus','Sin precarga de Edge':'edgePreload','Vista previa del mouse ajustada':'mouseHover','Teclado más rápido':'keyboardDelay','Ocultar Game Bar':'gameBar','Pantalla completa compatible':'fullscreenOpt','DNS seguro preferido':'dnsOverHttps','Sin recientes en listas rápidas':'recentJumplists','Conservar miniaturas':'thumbnailCache','Composición visual estable':'desktopComposition'
});
for(const [name,id] of Object.entries(EXTRA_BUTTONS)) BUTTONS[name]=[id];
// Windows 11 settings reference and documented powercfg aliases.
Object.assign(A,{
  controllerOverlay:{label:'Evitar abrir Game Bar con el mando',steps:[dw('HKCU\\Software\\Microsoft\\GameBar','UseNexusForGameBarEnabled','0x0')]},
  gameScreenshotShortcut:{label:'Desactivar atajo de captura de Game Bar',steps:[dw(CV+'GameDVR','VKMTakeScreenshot','0x0')]},
  gameRecordShortcut:{label:'Desactivar atajo de grabación de Game Bar',steps:[dw(CV+'GameDVR','VKMToggleRecording','0x0')]},
  gameHistoryShortcut:{label:'Desactivar atajo de grabación histórica',steps:[dw(CV+'GameDVR','VKMSaveHistoricalVideo','0x0')]},
  startPins:{label:'Mostrar más aplicaciones fijadas en Inicio',steps:[dw(CV+'Explorer\\Advanced','Start_Layout','0x1')]},
  allPins:{label:'Mostrar todas las aplicaciones fijadas en Inicio',steps:[dw(CV+'Start','ShowAllPinsList','0x1')]},
  searchHistoryPrivacy:{label:'Ocultar historial de búsquedas del Explorador',steps:[dw('HKCU\\Software\\Policies\\Microsoft\\Windows\\Explorer','DisableSearchBoxSuggestions','0x1')]},
  remoteJumpLists:{label:'Evitar registrar documentos remotos en listas rápidas',steps:[dw('HKCU\\Software\\Policies\\Microsoft\\Windows\\Explorer','NoRemoteDestinations','0x1')]},
  cpuBatteryCap:powerSetting('Limitar CPU al 85 % en batería','SUB_PROCESSOR','PROCTHROTTLEMAX','dc',85),
  cpuPluggedMax:powerSetting('Permitir CPU al 100 % conectado','SUB_PROCESSOR','PROCTHROTTLEMAX','ac',100),
  displayBatteryIdle:powerSetting('Apagar pantalla tras 3 minutos en batería','SUB_VIDEO','VIDEOIDLE','dc',180),
  displayPluggedIdle:powerSetting('Apagar pantalla tras 15 minutos conectado','SUB_VIDEO','VIDEOIDLE','ac',900)
});
Object.assign(BUTTONS,{
  'Modo juego individual':['gamemode'],
  'Desactivar captura en segundo plano':['dvr'],
  'Sin Game Bar desde el mando':['controllerOverlay'],
  'Sin atajo de captura de juego':['gameScreenshotShortcut'],
  'Sin atajo de grabación':['gameRecordShortcut'],
  'Sin grabación histórica por atajo':['gameHistoryShortcut'],
  'Más aplicaciones fijadas en Inicio':['startPins'],
  'Mostrar todos los accesos de Inicio':['allPins'],
  'Sin historial de búsqueda del Explorador':['searchHistoryPrivacy'],
  'No registrar documentos remotos':['remoteJumpLists'],
  'CPU al 85 % en batería':['cpuBatteryCap'],
  'CPU al 100 % conectado':['cpuPluggedMax'],
  'Pantalla en reposo a los 3 minutos':['displayBatteryIdle'],
  'Pantalla en reposo a los 15 minutos':['displayPluggedIdle'],
  'Plan equilibrado de energía':['balanced']
});
const PROFILES={
  'Perfil Gaming':['gamemode','dvr','high'],'Perfil Máximo rendimiento':['high','visual','background','dvr'],
  'Perfil Streaming':['high','visual'],'Perfil Trabajo':['balanced','suggestions'],
  'Perfil Equilibrado':['balanced','gamemode'],'Perfil Ahorro de energía':['saver','visual','background'],
  'Perfil Privacidad':['privacy','dvr'],'Perfil Limpieza segura':['temp','dns'],'Perfil Notebook seguro':['balanced','visual','background']
};
// Register new settings and their compatible profiles together.
const wirelessGroup='19cbb8fa-5279-450e-9fac-8a3d5fedd0c1';
const wirelessSetting='12bbebe6-58d6-4636-95bb-3217ef867c1a';
const preferencesKey='HKCU\\Software\\VortexTweaks';
Object.assign(PROFILES,{
  'Perfil Capturas sin audio':[],
  'Perfil Escritorio':[],
  'Perfil Red':[],
  'Perfil Limpieza selectiva':[]
});
const additionalSettings=[
  ['capturePointer',"Ocultar el cursor en los clips",
    {label:"Ocultar el cursor en los clips",steps:[dw(CV+"GameDVR",'CursorCaptureEnabled','0x0')]},["Capturas sin audio","Streaming"]],
  ['captureSilent',"Grabar clips sin sonido",
    {label:"Grabar clips sin sonido",steps:[dw(CV+"GameDVR",'AudioCaptureEnabled','0x0')]},["Capturas sin audio"]],
  ['capturePlugged',"Clips en segundo plano solo con corriente",
    {label:"Clips en segundo plano solo con corriente",steps:[dw(CV+"GameDVR",'HistoricalCaptureOnBatteryAllowed','0x0')]},["Notebook seguro","Ahorro de energía"]],
  ['driveAc',"Reposo del disco con corriente",
    powerSetting("Reposo del disco con corriente",'SUB_DISK','DISKIDLE','ac',1200),["Equilibrado"]],
  ['driveDc',"Reposo del disco en batería",
    powerSetting("Reposo del disco en batería",'SUB_DISK','DISKIDLE','dc',600),["Ahorro de energía"]],
  ['wallpaperDc',"Pausar presentación en batería",
    powerSetting("Pausar presentación en batería",'0d7dbae2-4294-402a-ba8e-26777e8488cd','309dce9b-bef4-4119-9921-a851fb12f0f4','dc',1),["Ahorro de energía","Notebook seguro"]],
  ['leftStart',"Inicio a la izquierda",
    {label:"Inicio a la izquierda",steps:[dw(CV+"Explorer\\Advanced",'TaskbarAl','0x0')]},["Escritorio"]],
  ['checkFiles',"Casillas para seleccionar archivos",
    {label:"Casillas para seleccionar archivos",steps:[dw(CV+"Explorer\\Advanced",'AutoCheckSelect','0x1')]},["Escritorio"]],
  ['fileTips',"Ocultar globos del Explorador",
    {label:"Ocultar globos del Explorador",steps:[dw(CV+"Explorer\\Advanced",'ShowInfoTip','0x0')]},["Escritorio"]],
  ['privateStart',"Limitar sugerencias por uso",
    {label:"Limitar sugerencias por uso",steps:[dw(CV+"Explorer\\Advanced",'Start_TrackProgs','0x0')]},["Privacidad"]],
  ['localClipboard',"Portapapeles solo en este equipo",
    {label:"Portapapeles solo en este equipo",steps:[dw("HKCU\\Software\\Microsoft\\Clipboard",'EnableCloudClipboard','0x0')]},["Privacidad"]],
  ['lockAlerts',"Ocultar avisos al bloquear",
    {label:"Ocultar avisos al bloquear",steps:[dw(CV+"Notifications\\Settings",'NOC_GLOBAL_SETTING_ALLOW_TOASTS_ABOVE_LOCK','0x0')]},["Privacidad"]],
  ['localNetwork',"Consulta de red local",
    {label:"Consulta de red local",steps:[dw(preferencesKey,'LocalNetwork','0x1')]},["Red"]],
  ['hideNetworkSoon',"Ocultar la conexión a los 15 s",
    {label:"Ocultar la conexión a los 15 s",steps:[dw(preferencesKey,'HideNetworkSoon','0x1')]},["Red","Privacidad"]],
  ['extendedTcp',"Prueba TCP extendida",
    {label:"Prueba TCP extendida",steps:[dw(preferencesKey,'ExtendedTcp','0x1')]},["Red"]],
  ['keepLogs',"Conservar registros de diagnóstico",
    {label:"Conservar registros de diagnóstico",steps:[dw(preferencesKey,'KeepLogs','0x1')]},["Limpieza selectiva"]],
  ['keepInstallers',"Conservar instaladores",
    {label:"Conservar instaladores",steps:[dw(preferencesKey,'KeepInstallers','0x1')]},["Limpieza selectiva"]],
  ['keepArchives',"Conservar archivos comprimidos",
    {label:"Conservar archivos comprimidos",steps:[dw(preferencesKey,'KeepArchives','0x1')]},["Limpieza selectiva"]],
  ["gameCameraShortcut","Sin atajo de cámara de Game Bar",{label:'Desactivar atajo personalizado de cámara',steps:[dw(CV+'GameDVR','VKMToggleCameraCapture','0x0')]},["Gaming","Privacidad"]],
  ["gameMicShortcut","Sin atajo de micrófono de Game Bar",{label:'Desactivar atajo personalizado de micrófono',steps:[dw(CV+'GameDVR','VKMToggleMicrophoneCapture','0x0')]},["Gaming"]],
  ["gameOverlayShortcut","Sin atajo personalizado de Game Bar",{label:'Desactivar atajo personalizado de Game Bar',steps:[dw(CV+'GameDVR','VKMToggleGameBar','0x0')]},["Gaming"]],
  ["cpuMinimumBattery","CPU mínima al 5 % en batería",powerSetting('CPU mínima en batería al 5 %','SUB_PROCESSOR','PROCTHROTTLEMIN','dc',5),["Ahorro de energía","Notebook seguro"]],
  ["cpuMinimumPlugged","CPU mínima al 5 % conectado",powerSetting('CPU mínima conectado al 5 %','SUB_PROCESSOR','PROCTHROTTLEMIN','ac',5),["Equilibrado","Ahorro de energía"]],
  ["sleepBattery","Suspender tras 15 minutos en batería",powerSetting('Suspender en batería tras 15 minutos','SUB_SLEEP','STANDBYIDLE','dc',900),["Ahorro de energía","Notebook seguro"]],
  ["sleepPlugged","Suspender tras 30 minutos conectado",powerSetting('Suspender conectado tras 30 minutos','SUB_SLEEP','STANDBYIDLE','ac',1800),["Equilibrado"]],
  ["autoPlayOff","Sin reproducción automática",{label:'Desactivar reproducción automática',steps:[dw(CV+'Explorer\\AutoplayHandlers','DisableAutoplay','0x1')]},["Privacidad"]],
  ["manualAccent","Mantener color de acento manual",{label:'Desactivar color de acento automático',steps:[dw('HKCU\\Control Panel\\Desktop','AutoColorization','0x0')]},["Trabajo"]],
  ["windowAccent","Color de acento en ventanas",{label:'Mostrar color de acento en bordes de ventanas',steps:[dw('HKCU\\Software\\Microsoft\\Windows\\DWM','ColorPrevalence','0x1')]},["Trabajo"]],
  ["wifiPlugged","Wi-Fi de máximo rendimiento conectado",powerSetting('Máximo rendimiento Wi-Fi conectado',wirelessGroup,wirelessSetting,'ac',0),["Gaming","Streaming","Máximo rendimiento"]],
  ["wifiBattery","Wi-Fi con ahorro moderado en batería",powerSetting('Ahorro moderado Wi-Fi en batería',wirelessGroup,wirelessSetting,'dc',2),["Ahorro de energía","Notebook seguro"]],
  ["displayBatteryFive","Pantalla en reposo a los 5 minutos en batería",powerSetting('Apagar pantalla tras 5 minutos en batería','SUB_VIDEO','VIDEOIDLE','dc',300),["Notebook seguro"]],
  ["displayPluggedThirty","Pantalla en reposo a los 30 minutos conectado",powerSetting('Apagar pantalla tras 30 minutos conectado','SUB_VIDEO','VIDEOIDLE','ac',1800),["Trabajo"]],
  ["sleepPluggedHour","Suspender tras 1 hora conectado",powerSetting('Suspender conectado tras 1 hora','SUB_SLEEP','STANDBYIDLE','ac',3600),["Trabajo"]]
];
// Valores HKCU tomados de la lista pública de WinUtil (github.com/ChrisTitusTech/winutil); no van en ningún perfil.
const sz=(key,name,data)=>({type:'reg',key,name,kind:'REG_SZ',data});
additionalSettings.push(...[
  ['speechOnline','Sin reconocimiento de voz en línea',[dw('HKCU\\Software\\Microsoft\\Speech_OneCore\\Settings\\OnlineSpeechPrivacy','HasAccepted','0x0')]],
  ['typingData','No enviar datos de escritura',[dw('HKCU\\Software\\Microsoft\\Input\\TIPC','Enabled','0x0')]],
  ['typingDictionary','Sin diccionario personal de escritura',[dw('HKCU\\Software\\Microsoft\\InputPersonalization','RestrictImplicitInkCollection','0x1'),dw('HKCU\\Software\\Microsoft\\InputPersonalization','RestrictImplicitTextCollection','0x1'),dw('HKCU\\Software\\Microsoft\\InputPersonalization\\TrainedDataStore','HarvestContacts','0x0')]],
  ['feedback','Sin peticiones de opinión',[dw('HKCU\\Software\\Microsoft\\Siuf\\Rules','NumberOfSIUFInPeriod','0x0')]],
  ['outlineDrag','Arrastrar ventanas solo con el contorno',[sz('HKCU\\Control Panel\\Desktop','DragFullWindows','0')]],
  ['menuDelay','Menús más rápidos',[sz('HKCU\\Control Panel\\Desktop','MenuShowDelay','200')]],
  ['aeroPeek','Sin vista rápida del escritorio',[dw('HKCU\\Software\\Microsoft\\Windows\\DWM','EnableAeroPeek','0x0')]],
  ['numLock','Bloq Num activado al iniciar',[sz('HKCU\\Control Panel\\Keyboard','InitialKeyboardIndicators','2')]],
  ['scrollbars','Barras de desplazamiento siempre visibles',[dw('HKCU\\Control Panel\\Accessibility','DynamicScrollbars','0x0')]],
  ['batteryPercent','Porcentaje de batería en la barra',[dw(CV+'Explorer\\Advanced','IsBatteryPercentageEnabled','0x1')]]
].map(([id,label,steps])=>[id,label,{label,steps},[]]));
// Energía con efecto posible en FPS (alias de powercfg). El plan Alto rendimiento ya los trae así:
// solo cambian algo en equipos que se quedan en Equilibrado, como muchos portátiles.
additionalSettings.push(...[
  ['cpuBoostAc','Impulso de CPU al máximo conectado','SUB_PROCESSOR','PERFBOOSTMODE',2],
  ['coresAwakeAc','Sin estacionar núcleos conectado','SUB_PROCESSOR','CPMINCORES',100],
  ['pcieAc','PCI Express sin ahorro conectado','SUB_PCIEXPRESS','ASPM',0],
  ['coolingAc','Refrigeración activa conectado','SUB_PROCESSOR','SYSCOOLPOL',1]
].map(([id,name,subgroup,setting,data])=>[id,name,powerSetting(name,subgroup,setting,'ac',data),['Gaming','Máximo rendimiento']]));
for(const [id,name,action,profiles] of additionalSettings){
  A[id]=action;
  BUTTONS[name]=[id];
  for(const profile of profiles)PROFILES['Perfil '+profile].push(id);
}
// Completa cada perfil (8 a 10 acciones) con ajustes existentes de su mismo tema.
for(const [profile,ids] of Object.entries({
  'Gaming':['controllerOverlay','mouse'],
  'Máximo rendimiento':['cpuPluggedMax','startupDelay','listviewAnimations','listviewShadow'],
  'Streaming':['gamemode','dvr','cpuPluggedMax','notificationsOff','sounds'],
  'Trabajo':['extensions','fullpath','statusBar'],
  'Equilibrado':['suggestions','tips','startupDelay'],
  'Limpieza segura':['recent','frequent','recentJumplists','startAds','suggestions','settingsAds'],
  'Capturas sin audio':['gameMicShortcut','gameCameraShortcut','controllerOverlay','gameBar','tips','notifications'],
  'Escritorio':['extensions','files','chat','taskview','secondsClock'],
  'Red':['dns','wifiPlugged','dnsOverHttps','edgePreload','cleanSearch'],
  'Limpieza selectiva':['startAds','lockAds','settingsAds','welcome','tips']
}))PROFILES['Perfil '+profile].push(...ids);
function create({file,cleaner,net,run=(c,a)=>execFile(c,a,{windowsHide:true})}){
  let busy=false,stop=false;
  const load=()=>{try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){if(e.code==='ENOENT')return [];throw new Error('La copia de seguridad está dañada; no se harán cambios.');}};
  const save=b=>{fs.writeFileSync(file+'.tmp',JSON.stringify(b));fs.renameSync(file+'.tmp',file);};
  async function read(s){
    if(s.type==='powerSetting'){
      const scheme=s.scheme||(await read({type:'power'})).data;
      // /qh incluye los ajustes ocultos (impulso de CPU, núcleos); /query no los lista.
      const out=(await run('powercfg',['/qh',scheme,s.subgroup,s.setting])).stdout;
      const values=out.match(/0x[0-9a-f]{8}\b/gi)||[];
      if(values.length<2)throw new Error('Ajuste de energía no disponible en este equipo');
      const data=Number(values.at(s.mode==='ac'?-2:-1));
      return {...s,scheme,data};
    }
    if(s.type==='power'){const m=(await run('powercfg',['/getactivescheme'])).stdout.match(/[0-9a-f]{8}-[0-9a-f-]{27}/i);if(!m)throw new Error('No se pudo leer el plan actual');return {type:'power',data:m[0]};}
    let out;
    try{out=(await run('reg',['query',s.key,'/v',s.name])).stdout;}
    catch(e){if(e.code!==1)throw e;return {type:'reg',key:s.key,name:s.name,data:null};}
    const m=out.match(/\s(REG_\w+)[ \t]+([^\r\n]*)/);
    if(!m)throw new Error('No se pudo leer '+s.name);
    return {type:'reg',key:s.key,name:s.name,kind:m[1],data:m[2]};
  }
  async function preferences(){
    const names=['KeepLogs','KeepArchives','KeepInstallers','LocalNetwork','HideNetworkSoon','ExtendedTcp'];
    const options={};
    const saved=load().flatMap(entry=>entry.items.filter(item=>item.key===preferencesKey));
    if(!saved.length)return options;
    // Never continue a cleanup with missing exclusions when the registry cannot be read.
    const {stdout}=await run('reg',['query',preferencesKey]);
    for(const line of stdout.split(/\r?\n/)){
      const match=line.trim().match(/^(\w+)\s+REG_DWORD\s+(0x[\da-f]+)$/i);
      if(match&&names.includes(match[1]))options[match[1]]=Number(match[2])===1;
    }
    if(saved.some(item=>!Object.hasOwn(options,item.name))){
      throw new Error('No se pudieron comprobar las preferencias de NimboTweaks. Revisá los ajustes activos.');
    }
    return options;
  }
  async function write(s){
    if(s.type==='powerSetting'){
      await run('powercfg',[s.mode==='ac'?'/setacvalueindex':'/setdcvalueindex',s.scheme,s.subgroup,s.setting,String(s.data)]);
      if((await read({type:'power'})).data.toLowerCase()===s.scheme.toLowerCase())await run('powercfg',['/setactive',s.scheme]);
      return;
    }
    if(s.type==='power')return run('powercfg',['/setactive',s.data]);
    if(s.data===null)return run('reg',['delete',s.key,'/v',s.name,'/f']).catch(async e=>{if((await read(s)).data!==null)throw e;});
    return run('reg',['add',s.key,'/v',s.name,'/t',s.kind,'/d',s.data,'/f']);
  }
  async function lock(fn){if(busy)throw new Error('Ya hay un proceso en curso');busy=true;stop=false;try{return await fn();}finally{busy=false;}}
  const matches=(target,current)=>target.type==='reg'&&target.data===null?current.data===null:target.type==='reg'&&target.kind==='REG_DWORD'
    ? current.data!==null&&Number(current.data)===Number(target.data)
    : String(current.data).toLowerCase()===String(target.data).toLowerCase();
  async function writeVerified(target){
    await write(target);
    if(!matches(target,await read(target)))throw new Error('Windows no confirmó el cambio. Revisa el historial y prueba de nuevo.');
  }
  const apply=(name,ids,progress)=>lock(async()=>{
    const backup=load(),entry={date:new Date().toISOString(),name,items:[]},results=[];
    for(const [i,id] of ids.entries()){
      if(stop){results.push({label:'Cancelado: no se aplicó el resto',ok:false});break;}
      let ok=true,note='';
      try{
        for(const s of A[id].steps){
          if(stop)throw new Error('cancelado');
          if(s.type==='temp'){const r=await cleaner.clean(()=>stop,1,await preferences());note=`${r.mb} MB liberados`;}
          else if(s.type==='dns'){if(!await net.flush())throw new Error('Windows rechazó la orden');}
          else{
            const prev=await read(s);
            if(!entry.items.length)backup.push(entry);
            entry.items.push(prev);save(backup); // la copia se guarda antes de cambiar
            let target=s.type==='powerSetting'?{...s,scheme:prev.scheme}:s;
            try{await writeVerified(target);}
            catch(error){
              if(s.type!=='power'||s.data!==PLAN.saver)throw error;
              const available=(await run('powercfg',['/list'])).stdout.toLowerCase();
              if(available.includes(PLAN.saver)||!available.includes(PLAN.balanced))throw error;
              target={...s,data:PLAN.balanced};
              await writeVerified(target);
              note='El plan Ahorro no está instalado. Se aplicó Equilibrado como alternativa.';
            }
          }
        }
      }catch(e){ok=false;note=e.message.split('\n')[0];}
      results.push({label:A[id].label,ok,note});progress({done:i+1,total:ids.length});
    }
    return results;
  });
  const undo=all=>lock(async()=>{
    const backup=load(),results=[];
    while(backup.length){
      const entry=backup[backup.length-1],failed=[];
      for(const s of [...entry.items].reverse()) await writeVerified(s).catch(()=>failed.unshift(s));
      results.push({label:'Deshacer: '+entry.name,ok:!failed.length});
      if(failed.length){entry.items=failed;save(backup);break;}
      backup.pop();save(backup);
      if(!all)break;
    }
    return results;
  });
  const same=(a,b)=>a.type===b.type&&(a.type==='power'||(a.type==='powerSetting'?a.scheme===b.scheme&&a.subgroup===b.subgroup&&a.setting===b.setting&&a.mode===b.mode:(a.key===b.key&&a.name===b.name)));
  const remove=name=>lock(async()=>{
    const backup=load(),index=backup.map(e=>e.name).lastIndexOf(name);
    if(index<0)return [{label:'Perfil no activo: '+name,ok:false}];
    const entry=backup[index],failed=[];
    for(const s of [...entry.items].reverse()){
      let next;
      for(const later of backup.slice(index+1)){
        next=later.items.find(item=>same(item,s));
        if(next)break;
      }
      try{
        if(next)Object.assign(next,s);
        else await writeVerified(s);
        entry.items.splice(entry.items.lastIndexOf(s),1);
        save(backup);
      }catch{failed.unshift(s);}
    }
    if(!entry.items.length){backup.splice(index,1);save(backup);}
    return [{label:'Apagar: '+name,ok:!failed.length,note:failed.length?`${failed.length} ajustes no se pudieron restaurar`:''}];
  });
  // Apaga lo que quedó activo de ajustes retirados o que apuntaban a otra clave; devuelve los nombres.
  const cleanRetired=async()=>{
    const stale=load().filter(({name,items})=>RETIRED.includes(name)||
      (BUTTONS[name]&&items.length&&!items.some(item=>BUTTONS[name].some(id=>A[id].steps.some(step=>same(item,{...step,scheme:item.scheme})))))).map(entry=>entry.name);
    const done=[];
    for(const name of stale)if((await remove(name))[0].ok)done.push(name);
    return done;
  };
  const exportBackup=()=>({format:'vortextweaks-settings',schema:1,createdAt:new Date().toISOString(),activeTweaks:load()});
  const importBackup=data=>lock(async()=>{
    if(!data||data.format!=='vortextweaks-settings'||data.schema!==1||!Array.isArray(data.activeTweaks))throw new Error('La copia no es compatible con NimboTweaks. No se cambió ningún ajuste.');
    const entries=JSON.parse(JSON.stringify(data.activeTweaks));
    for(const entry of entries){
      if(!entry||typeof entry.name!=='string'||!Array.isArray(entry.items))throw new Error('La copia contiene una entrada dañada. No se cambió ningún ajuste.');
      for(const item of entry.items)if(!item||!['reg','power','powerSetting'].includes(item.type)||typeof item.data==='undefined'||(item.type==='reg'&&(typeof item.key!=='string'||typeof item.name!=='string'||(item.data!==null&&(typeof item.kind!=='string'||typeof item.data!=='string'))))||(item.type==='power'&&typeof item.data!=='string'))throw new Error('La copia contiene un ajuste inválido. No se cambió ningún ajuste.');
    }
    const allowed=Object.values(A).flatMap(action=>action.steps);
    for(const entry of entries)for(const item of entry.items){
      if(item.type==='power'){
        if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.data))throw new Error('Plan de energía inválido.');
      }else if(item.type==='powerSetting'){
        if(typeof item.scheme!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.scheme)||!Number.isInteger(item.data)||item.data<0||item.data>0xffffffff||!allowed.some(step=>step.type==='powerSetting'&&step.mode===item.mode&&step.setting===item.setting&&step.subgroup===item.subgroup))throw new Error('Preferencia de energía inválida.');
      }else if(!allowed.some(s=>s.type==='reg'&&s.key===item.key&&s.name===item.name)||(item.data!==null&&!['REG_SZ','REG_DWORD'].includes(item.kind)))throw new Error('La copia contiene ajustes ajenos al catálogo.');
    }
    const results=[],current=load(),recovery={name:'Restaurar copia externa',date:new Date().toISOString(),items:[]};
    for(const entry of [...entries].reverse()){
      const failed=[];
      for(const item of [...entry.items].reverse())try{
        const previous=await read(item);
        if(!recovery.items.length)current.push(recovery);
        recovery.items.push(previous);save(current);
        await writeVerified(item);
      }catch{failed.unshift(item);}
      results.push({label:'Restaurar: '+entry.name,ok:failed.length===0});
      if(failed.length)return results;
    }
    return results;
  });
  const verify=()=>lock(async()=>{
    const expected=new Map();
    for(const entry of load()){
      const ids=BUTTONS[entry.name]||PROFILES[entry.name]||(entry.name==='Gaming automático'?['gamemode','high']:[]);
      for(const id of ids) for(const step of A[id].steps){
        if(step.type==='powerSetting'){
          const saved=entry.items.find(item=>item.type===step.type&&item.subgroup===step.subgroup&&item.setting===step.setting&&item.mode===step.mode);
          if(saved)expected.set(saved.scheme+'|'+step.setting+'|'+step.mode,{...step,scheme:saved.scheme,label:A[id].label});
          continue;
        }
        if(!['reg','power'].includes(step.type)||!entry.items.some(item=>same(item,step))) continue;
        const key=step.type==='power'?'power':step.key+'|'+step.name;
        expected.set(key,{...step,label:A[id].label});
      }
    }
    const results=[];
    for(const step of expected.values()){
      try{
        const current=await read(step);
        const verified=step.kind==='REG_DWORD'?current.data!==null&&Number(current.data)===Number(step.data):String(current.data).toLowerCase()===String(step.data).toLowerCase();
        results.push({label:step.label,verified});
      }catch{results.push({label:step.label,verified:false});}
    }
    return results;
  });
  // Solo lee: dice qué acciones cambiarían algo antes de aplicarlas.
  // Con el nombre del ajuste añade el valor que tenía Windows antes de activarlo.
  const preview=async(ids,name)=>{
    const results=[],saved=load().findLast(entry=>entry.name===name)?.items||[];
    for(const id of ids){
      let state='same';
      const values=[];
      try{
        for(const step of A[id].steps){
          if(step.type==='temp'||step.type==='dns'){state='run';continue;}
          const current=await read(step),previous=saved.find(item=>same(item,{...step,scheme:item.scheme}));
          if(!matches(step,current))state='change';
          values.push({where:step.type==='reg'?step.key+'\\'+step.name:step.type==='power'?'Plan de energía':'Opción de energía '+step.setting,now:current.data,next:step.data,before:previous?.data});
        }
      }catch{state='unknown';}
      results.push({label:A[id].label,state,values});
    }
    return results;
  };
  return {apply,undo,remove,cleanRetired,preview,preferences,cancel:()=>{stop=true;},pending:()=>load().map(e=>e.name),exportBackup,importBackup,verify};
}
// Ajustes importados: cada uno es un botón y, si lo indica, se suma a algún perfil.
require('./moreTweaks').forEach(([name,,,steps,profiles=[]],index)=>{
  const id='extra'+index;
  A[id]={label:name,steps};
  BUTTONS[name]=[id];
  for(const profile of profiles)PROFILES['Perfil '+profile].push(id);
});
// Retirados tras auditarlos en Windows 11: sin administrador Windows los rechaza (Widgets, avisos de disco y
// directivas), escriben donde Windows no mira o fijan el valor que ya viene puesto. Sus acciones siguen en A
// para poder deshacerlos y restaurar copias antiguas.
const RETIRED=['Ocultar Widgets','Ocultar Chat','Sin historial de actividad','Sin precarga de Edge','DNS seguro preferido',
  'Conservar miniaturas','Composición visual estable','Vista previa del mouse ajustada','Listas del Explorador más rápidas',
  'Sin avisos de disco lleno','Sin historial de búsqueda del Explorador','No registrar documentos remotos'];
for(const name of RETIRED){
  const [id]=BUTTONS[name];
  delete BUTTONS[name];
  for(const profile of Object.keys(PROFILES))PROFILES[profile]=PROFILES[profile].filter(item=>item!==id);
}
// Claves que versiones anteriores escribían en el sitio equivocado; solo sirven para aceptar sus copias.
A.oldKeys={label:'Claves de versiones anteriores',steps:[dw(CV+'System','EnableClipboardHistory','0x0'),dw(CV+'GameBar','ShowStartupPanel','0x0'),dw(CV+'SoftLanding','SystemPaneSuggestionsEnabled','0x0')]};
module.exports={A,BUTTONS,PROFILES,RETIRED,create};
