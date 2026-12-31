// Impact is the scope of the change and its possible side effects, not a measured FPS gain.
const groups=[
  ['bajo','Personaliza la barra de tareas o el Explorador. Puede requerir volver a iniciar sesión.',['leftStart','fileTips','checkFiles']],
  ['bajo','Afecta al cursor de las capturas de Game Bar.',['capturePointer']],
  ['medio','Puede dejar clips sin sonido o interrumpir la grabación en batería.',['captureSilent','capturePlugged']],
  ['medio','Reactivar un disco en reposo puede demorar el primer acceso.',['driveAc','driveDc']],
  ['bajo','Solo pausa la rotación del fondo cuando se usa batería.',['wallpaperDc']],
  ['bajo','Reduce la personalización de Inicio y búsqueda.',['privateStart']],
  ['medio','El portapapeles deja de compartirse entre dispositivos.',['localClipboard']],
  ['medio','Los avisos emergentes dejan de verse con el equipo bloqueado.',['lockAlerts']],
  ['bajo','Modifica las consultas de red que realiza NimboTweaks.',['localNetwork','hideNetworkSoon','extendedTcp']],
  ['bajo','Reduce el espacio recuperable al excluir archivos de la limpieza de temporales.',['keepLogs','keepInstallers','keepArchives']],
  ['alto','Elimina archivos temporales de forma permanente. La copia de ajustes no recupera archivos borrados.',['temp']],
  ['alto','Puede ocultar avisos importantes o impedir que el usuario vea una advertencia del sistema.',['notificationsOff','noLowDiskWarnings']],
  ['medio','Cambia el perfil o límite de energía; puede afectar consumo, temperatura y rendimiento.',['high','saver','cpuBatteryCap','cpuPluggedMax']],
  ['medio','Puede modificar el comportamiento de juegos y la compatibilidad con algunas aplicaciones.',['gamemode','fullscreenOpt']],
  ['medio','Puede impedir las grabaciones y capturas automáticas de Windows.',['dvr']],
  ['medio','Puede restringir actividad en segundo plano y retrasar algunas notificaciones.',['background']],
  ['medio','Modifica el comportamiento del dispositivo de entrada; conviene verificar que sea cómodo.',['mouse','keyboardDelay','mouseHover']],
  ['medio','Cambia el inicio o la ejecución del Explorador y puede modificar el consumo de recursos.',['startupDelay','separateExplorer','edgePreload']],
  ['medio','Limita funciones que guardan o sincronizan actividad y contenido reciente.',['activityHistory','clipboard','remoteJumpLists','searchHistoryPrivacy']],
  ['medio','Puede cambiar la resolución DNS en sistemas compatibles; revisa la conectividad.',['dnsOverHttps']],
  ['medio','Cambia el estado mínimo de CPU y puede modificar el consumo y la respuesta al cambiar de carga.',['cpuMinimumBattery','cpuMinimumPlugged']],
  ['medio','Ajusta la suspensión automática; las tareas que no impiden la suspensión pueden interrumpirse.',['sleepBattery','sleepPlugged','sleepPluggedHour']],
  ['medio','Modifica el ahorro energético del adaptador inalámbrico; puede afectar batería o conexión.',['wifiPlugged','wifiBattery']],
  ['bajo','Desactiva el menú automático al conectar dispositivos.',['autoPlayOff']],
  ['bajo','Personaliza el color de acento de Windows.',['manualAccent','windowAccent']],
  ['bajo','Desactiva accesos personalizados de Game Bar.',['gameCameraShortcut','gameMicShortcut','gameOverlayShortcut']],
  ['bajo','Selecciona el plan equilibrado estándar, sin modificar configuraciones individuales.',['balanced']],
  ['bajo','Cambia el tiempo de inactividad de la pantalla en el plan de energía actual.',['displayBatteryIdle','displayPluggedIdle','displayBatteryFive','displayPluggedThirty']],
  ['bajo','Borra solamente entradas temporales de resolución DNS; se regeneran al navegar.',['dns']],
  ['bajo','Personaliza la apariencia, navegación o distribución del sistema.',['visual','search','widgets','chat','taskview','extensions','hidden','fullpath','files','darkMode','secondsClock','taskbarEndTask','shake','snap','taskbar','listviewAnimations','listviewShadow','statusBar','thumbnailCache','desktopComposition','startPins','allPins']],
  ['bajo','Reduce sugerencias, elementos recientes o personalización; afecta principalmente la interfaz.',['privacy','suggestions','notifications','lockAds','tips','welcome','settingsAds','startAds','recent','frequent','sounds','cleanSearch','lockScreenStatus','recentJumplists']],
  ['bajo','Cambia accesos directos de Game Bar. No modifica la prioridad del juego.',['gameBar','controllerOverlay','gameScreenshotShortcut','gameRecordShortcut','gameHistoryShortcut']]
];
const actionImpacts=new Map();
for(const [level,reason,ids] of groups){
  for(const id of ids)actionImpacts.set(id,{level,reason});
}
const ranks={bajo:0,medio:1,alto:2};
// Qué gana el equipo y cuándo. Solo lo que cambia trabajo real de CPU, GPU, disco o red; nada de cifras de FPS.
const GAINS={
  'Activar alto rendimiento':'La CPU sube de velocidad sin esperar. Se nota más viniendo de Equilibrado.',
  'Activar modo gaming':'Windows frena sus tareas mientras juegas y la CPU responde antes.',
  'Optimizar Windows para juegos':'Junta Modo de juego, sin grabación de fondo y plan de alto rendimiento.',
  'Modo juego individual':'Windows frena sus tareas mientras juegas. Útil si la CPU va justa.',
  'Desactivar captura en segundo plano':'Libera GPU y disco si Windows estaba grabando.',
  'Impulso de CPU al máximo conectado':'Más velocidad punta si usas el plan Equilibrado.',
  'Sin estacionar núcleos conectado':'Menos tirones si usas el plan Equilibrado.',
  'PCI Express sin ahorro conectado':'La gráfica no espera a despertar su enlace.',
  'Refrigeración activa conectado':'Retrasa la bajada de velocidad por calor.',
  'CPU al 100 % conectado':'Solo ayuda si la CPU estaba limitada.',
  'Desactivar efectos visuales':'Libera GPU y memoria. Se nota en equipos modestos.',
  'Wi-Fi de máximo rendimiento conectado':'Menos picos de ping por Wi-Fi. Con cable no cambia.',
  'Reducir retraso de inicio':'Tus programas de inicio se abren antes.',
  'Abrir apps de inicio sin esperar':'Tus programas de inicio se abren antes.'
};
function classify(ids){
  const impacts=ids.map(id=>actionImpacts.get(id)||{level:'medio',reason:'Requiere revisar los efectos de este ajuste.'});
  const level=impacts.reduce((highest,item)=>ranks[item.level]>ranks[highest]?item.level:highest,'bajo');
  const reasons=[...new Set(impacts.filter(item=>item.level===level).map(item=>item.reason))];
  return {level,reason:reasons.join(' '),oneShot:ids.every(id=>id==='temp'||id==='dns'),irreversible:ids.includes('temp')};
}
function buildImpactCatalog(buttons,profiles){
  return Object.fromEntries(Object.entries({...buttons,...profiles}).map(([name,ids])=>[name,{...classify(ids),gain:GAINS[name]}]));
}
module.exports={GAINS,actionImpacts,classify,buildImpactCatalog};
