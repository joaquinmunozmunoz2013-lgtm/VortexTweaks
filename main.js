const {app,BrowserWindow,ipcMain,dialog,Tray,Menu,nativeImage}=require('electron');
const path=require('path'),fs=require('fs'),crypto=require('crypto');
const {execFile}=require('child_process');
require('./src/main/systemPath').secure();
const sys=require('./src/main/systemInfo'),cleaner=require('./src/main/cleaner'),memory=require('./src/main/memory'),net=require('./src/main/network'),logger=require('./src/main/logger');
const startup=require('./src/main/startup');
const backups=require('./src/main/backups');
const {checkUpdates}=require('./src/main/updates');
const {createRestorePoint}=require('./src/main/restorePoint');
const ram=require('./src/main/ram');
const appOptimizer=require('./src/main/appOptimizer');
const installedApps=require('./src/main/apps');
const {autoUpdater}=require('electron-updater');
let win;
let startupManager;
let monitorSample=null;
let monitorTimer;
const monitorHistory=[];
function sampleMonitor(){
  monitorSample=sys.stats();
  monitorHistory.push({cpu:monitorSample.cpu,ram:monitorSample.ram});
  if(monitorHistory.length>30)monitorHistory.shift();
  if(Date.now()-lastHourPoint>=60000){
    lastHourPoint=Date.now();
    hourHistory.push({cpu:monitorSample.cpu,ram:monitorSample.ram});
    if(hourHistory.length>60)hourHistory.shift();
  }
}
const hourHistory=[];
let lastHourPoint=0;
function monitorState(){
  if(!monitorSample)sampleMonitor();
  return {...monitorSample,history:monitorHistory,hour:hourHistory};
}
function scheduleMonitor(){
  try{sampleMonitor();}catch{}
  const minimized=win&&!win.isDestroyed()&&(win.isMinimized()||!win.isVisible());
  monitorTimer=setTimeout(scheduleMonitor,minimized?5000:3000);
}
const automaticRam = require('./src/main/automaticRam').create(releaseMemory);
async function releaseMemory(automatic=false){
  const os=require('os');
  const before=os.freemem();
  const result=await ram.release(undefined,{automatic});
  await new Promise(resolve=>setTimeout(resolve,350));
  const after=os.freemem();
  const releasedBytes=Math.max(0,after-before);
  const amount=releasedBytes>=1024**3?(releasedBytes/1024**3).toFixed(2)+' GB':Math.round(releasedBytes/1024**2)+' MB';
  const message=releasedBytes>=1024**2?'RAM disponible aumentó '+amount+'.':automatic&&!result.processes?'No había procesos de fondo adecuados para liberar RAM.':'Windows no reportó una reducción inmediata de RAM.';
  logger.add('Liberar RAM',message+' · '+result.processes+' procesos');
  return {message,releasedBytes};
}
// Conserva los perfiles e historial existentes durante el cambio de nombre.
app.setPath('userData',path.join(app.getPath('appData'),'ultimatetweaks'));
// La confirmación vive aquí para que la interfaz no pueda saltársela
const confirm=async(message,detail)=>(await dialog.showMessageBox(win,{type:'warning',buttons:['Cancelar','Continuar'],defaultId:0,cancelId:0,message,detail})).response===1;
const authPath=()=>path.join(app.getPath('userData'),'auth.json');
const authRead=()=>{try{return JSON.parse(fs.readFileSync(authPath(),'utf8'));}catch{return null;}};
function profileDetails(data){
  if(!data)return {configured:false};
  let isOwner=false;
  try{
    const owner=JSON.parse(fs.readFileSync(path.join(app.getPath('userData'),'owner-profile.json'),'utf8'));
    isOwner=!!data.createdAt&&owner.createdAt===data.createdAt;
  }catch{}
  return {configured:true,username:data.username,createdAt:data.createdAt,isOwner};
}
const authHash=(password,salt)=>crypto.scryptSync(password,salt,64).toString('hex');
const authSetup=({username,email,password})=>{if(!/^[a-zA-Z0-9_.-]{3,30}$/.test(username||''))throw new Error('El usuario debe tener entre 3 y 30 caracteres.');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email||''))throw new Error('Escribe un correo válido.');if(typeof password!=='string'||password.length<8)throw new Error('La contraseña debe tener al menos 8 caracteres.');if(authRead())throw new Error('La cuenta local ya existe.');const salt=crypto.randomBytes(16).toString('hex');fs.writeFileSync(authPath(),JSON.stringify({username,email,salt,hash:authHash(password,salt),createdAt:new Date().toISOString()}));return {username,email};};
const authLogin=({password})=>{const data=authRead();if(!data)throw new Error('Primero debes crear tu cuenta local.');const valid=crypto.timingSafeEqual(Buffer.from(data.hash,'hex'),Buffer.from(authHash(password||'',data.salt),'hex'));if(!valid)throw new Error('Contraseña incorrecta.');return {username:data.username,email:data.email};};

// Lista blanca: la interfaz solo puede pedir estas operaciones
let assistant=null,quitting=false;
// Solo el botón ✕ guarda «cerrada»: apagar la app no cuenta.
const assistantFile=()=>path.join(app.getPath('userData'),'asistente.json');
const readAssistant=()=>{try{return JSON.parse(fs.readFileSync(assistantFile(),'utf8'));}catch{return {};}};
const saveAssistant=changes=>fs.writeFileSync(assistantFile(),JSON.stringify({...readAssistant(),...changes}));
// La ventana flotante solo puede pedir esto; aplicar ajustes queda en la ventana principal.
const ASSISTANT_OPS=['assistantClose','ask','assistantStats','assistantApply','advise','fpsList','fpsAdd','assistantCollapse','showTweak'];
let assistantLaptop=null;
const assistantHistory=[],assistantSent={};
// Burbuja o panel: la esquina inferior derecha no se mueve.
function sizeAssistant(collapsed){
  const b=assistant.getBounds(),area=require('electron').screen.getDisplayMatching(b).workArea;
  const width=collapsed?92:390,height=collapsed?92:Math.min(680,area.height);
  const x=Math.min(Math.max(area.x,b.x+b.width-width),area.x+area.width-width);
  const y=Math.min(Math.max(area.y,b.y+b.height-height),area.y+area.height-height);
  assistant.setBounds({x,y,width,height});
}
// Nimbo solo flota mientras se usa NimboTweaks: se esconde al pasar a otro programa y al minuto se cierra su proceso.
let assistantPlace=null,assistantExpanded=false,assistantStarted=false,assistantAsking=false,assistantCheck=null,assistantEnd=null;
function followAssistant(){
  clearTimeout(assistantCheck);
  // Al pasar de una ventana nuestra a la otra hay un instante sin foco.
  assistantCheck=setTimeout(()=>{
    if(quitting||!win||win.isDestroyed()||assistantAsking)return;
    if(BrowserWindow.getFocusedWindow()&&win.isVisible()&&!win.isMinimized()){
      clearTimeout(assistantEnd);assistantEnd=null;
      if(readAssistant().open!==false)openAssistant(false);
    }else if(assistant){
      assistant.hide();
      assistantEnd??=setTimeout(()=>{assistantEnd=null;if(!assistantAsking&&!BrowserWindow.getFocusedWindow())assistant?.destroy();},60000);
    }
  },200);
}
function openAssistant(expand){
  if(expand)saveAssistant({open:true});
  if(assistant&&!assistant.isDestroyed()){
    if(expand){assistant.show();assistant.webContents.send('assistant-expand');}
    else if(!assistant.isVisible())assistant.showInactive();
    return;
  }
  const reopen=expand||assistantExpanded;
  const area=require('electron').screen.getPrimaryDisplay().workArea;
  assistant=new BrowserWindow({width:92,height:92,x:area.x+area.width-108,y:area.y+area.height-108,...assistantPlace,show:false,frame:false,transparent:true,thickFrame:false,hasShadow:false,resizable:false,alwaysOnTop:true,skipTaskbar:true,maximizable:false,fullscreenable:false,title:'Nimbo',icon:path.join(__dirname,'src/renderer/assets/vortex-icon-v2.png'),
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  assistant.removeMenu();
  assistant.webContents.on('will-navigate',e=>e.preventDefault());
  assistant.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  const own=assistant;
  // Al crearla, Windows la corre unos píxeles; sin esto se movería un poco en cada vuelta.
  if(assistantPlace)own.setBounds({...assistantPlace,width:92,height:92});
  own.on('hide',()=>{const b=own.getBounds();assistantPlace={x:b.x+b.width-92,y:b.y+b.height-92};});
  own.on('closed',()=>{if(assistant===own){assistant=null;clearTimeout(assistantEnd);assistantEnd=null;}});
  for(const event of ['focus','blur'])own.on(event,followAssistant);
  own.webContents.once('did-finish-load',()=>{
    if(reopen)own.webContents.send('assistant-expand');
    if(expand)own.show();else if(!assistantEnd)own.showInactive();
  });
  // La conversación se conserva mientras la app siga abierta.
  own.loadFile('src/renderer/assistant.html',{query:assistantStarted?{}:{nueva:'1'}});
  assistantStarted=true;
}
async function applyRecommended(){
  // La lista se calcula aquí, no la manda la ventana. Borrar archivos queda fuera.
  const {items}=await ops.advise(),active=tw.pending();
  const names=items.map(i=>i.name).filter(name=>!tweaks.BUTTONS[name].includes('temp')&&!active.includes(name));
  if(!names.length)return {message:'Los recomendados ya están activos.'};
  const {response}=await dialog.showMessageBox(assistant,{type:'question',buttons:['Cancelar','Activar'],defaultId:0,cancelId:0,message:'¿Activar '+names.length+' ajustes recomendados?',detail:names.join('\n')+'\n\nPuedes apagar cada uno después desde la app.'});
  if(response!==1)return {message:'Cancelado. No se cambió nada.'};
  let ok=0,failed=0;
  for(const name of names){
    try{trials.forget(name);const {results=[]}=await launch(name);if(results.every(r=>r.ok))ok++;else failed++;}catch{failed++;}
  }
  if(!win.isDestroyed())win.webContents.send('profiles-changed');
  return {message:ok+' activados'+(failed?', '+failed+' con error (mira el Historial)':'')+'.'};
}
const ops={
  assistantOpen:()=>{openAssistant(true);},
  assistantClose:()=>{saveAssistant({open:false});assistantExpanded=false;assistant?.close();},
  assistantCollapse:collapsed=>{assistantExpanded=collapsed!==true;if(assistant)sizeAssistant(collapsed===true);},
  advise:async()=>{
    // Saber si es portátil tarda varios segundos: se mira una vez.
    assistantLaptop??=ops.pcStatus().then(status=>Boolean(status.battery),()=>false);
    const laptop=await assistantLaptop,stats=sys.stats();
    return require('./src/main/advisor').recommend({...stats.components,laptop,freeGB:stats.freeGB});
  },
  assistantStats:()=>{
    const {cpu,ram,freeGB,score}=sys.stats();
    assistantHistory.push({cpu,ram,freeGB});if(assistantHistory.length>3)assistantHistory.shift();
    return {cpu,ram,freeGB,score,alert:require('./src/main/advisor').alerts(assistantHistory,assistantSent,Date.now())};
  },
  ask:async question=>{
    const advisor=require('./src/main/advisor'),text=String(question??'').slice(0,200),about=advisor.topic(text);
    return advisor.reply(text,{
      advice:await ops.advise(),stats:sys.stats(),names:Object.keys(tweaks.BUTTONS),
      ping:about==='network'?await net.info(await tw.preferences()).then(n=>n.localOnly?null:n.ms,()=>null):null,
      caches:about==='disk'?await require('./src/main/caches').scan():[]
    });
  },
  assistantApply:async()=>{
    // Mientras decide, Nimbo no se esconde: la confirmación cuelga de su ventana.
    assistantAsking=true;
    try{return await applyRecommended();}
    finally{assistantAsking=false;followAssistant();}
  },
  fpsList:()=>readAssistant().fps||[],
  fpsAdd:entry=>{
    const fps=require('./src/main/advisor').addFps(readAssistant().fps,entry);
    saveAssistant({fps});
    return fps;
  },
  showTweak:name=>{
    if(typeof name!=='string'||win.isDestroyed())return;
    if(win.isMinimized())win.restore();
    win.show();win.focus();
    win.webContents.send('show-tweak',name);
  },
  missingDrivers:()=>require('./src/main/drivers').missing(),
  driverUpdates:()=>require('./src/main/drivers').updates(),
  openDriverSettings:()=>require('electron').shell.openExternal('ms-settings:windowsupdate-optionalupdates'),
  installDriver:async id=>{
    const drivers=require('./src/main/drivers');
    if(!drivers.isId(id))throw new Error('Driver no válido');
    if(!await confirm('¿Descargar e instalar este driver?','Lo entrega Windows Update y se aceptan sus términos de licencia. Windows pedirá permiso de administrador. Un driver puede fallar: conviene crear antes un punto de restauración.'))return {message:'Cancelado. No se instaló nada.'};
    const result=await drivers.install(id);
    logger.add('Driver',result.message);
    return result;
  },
  scanCaches:()=>require('./src/main/caches').scan(),
  cleanCaches:async ids=>{
    const caches=require('./src/main/caches'),mb=bytes=>(bytes/1e6).toFixed(1)+' MB';
    const list=(await caches.scan()).filter(c=>Array.isArray(ids)&&ids.includes(c.id));
    if(!list.length)return {message:'No hay nada que borrar.'};
    const {response}=await dialog.showMessageBox(win,{type:'warning',buttons:['Cancelar','Borrar'],defaultId:0,cancelId:0,message:'¿Borrar estas cachés?',detail:list.map(c=>c.name+' · '+mb(c.bytes)).join('\n')+'\n\nNo se puede deshacer. Los programas las vuelven a crear. Ciérralos antes para borrar más.'});
    if(response!==1)return {message:'Cancelado.'};
    const result=await caches.clean(list.map(c=>c.id));
    logger.add('Limpiar cachés',mb(result.bytes)+' liberados');
    return {message:mb(result.bytes)+' liberados'+(result.failed?' · '+result.failed+' archivos en uso se quedaron':'')+'.'};
  },
  pcStatus:async()=>{
    const os=require('os');
    return {
      ...await require('./src/main/pcStatus').pcStatus(),
      displays:require('electron').screen.getAllDisplays().map(d=>({width:Math.round(d.size.width*d.scaleFactor),height:Math.round(d.size.height*d.scaleFactor),hz:Math.round(d.displayFrequency||0),scale:Math.round(d.scaleFactor*100)})),
      windows:{name:os.version(),build:os.release().split('.').pop()},
      memory:{total:os.totalmem(),used:os.totalmem()-os.freemem()},
      startupApps:await startupManager.list().then(list=>list.filter(item=>item.enabled).length,()=>null),
      // Solo el ping y la señal: la IP no se muestra en Inicio.
      connection:await Promise.all([
        net.info(await tw.preferences()).then(n=>n.localOnly?null:n.ms,()=>null),
        require('./src/main/netTools').netTool('wifi').then(lines=>lines.find(line=>line.startsWith('Señal:'))?.slice(7)||null,()=>null)
      ]).then(([ms,wifi])=>({ms,wifi}))
    };
  },
  installedGames:()=>require('./src/main/games').installedGames(),
  restorePoint:async()=>{const result=await createRestorePoint();logger.add('Punto de restauración',result.message);return result;},
  checkUpdates:()=>checkUpdates(autoUpdater,app.isPackaged),
  authState:()=>profileDetails(authRead()),
  authSetup:args=>{authSetup(args);return profileDetails(authRead());},
  updateProfile:({username})=>{
    const data=authRead();
    if(!data)throw new Error('Primero debes crear tu cuenta local.');
    if(!/^[a-zA-Z0-9_.-]{3,30}$/.test(username||''))throw new Error('Usa un nombre válido de 3 a 30 caracteres.');
    const next={...data,username};
    fs.writeFileSync(authPath()+'.tmp',JSON.stringify(next));
    fs.renameSync(authPath()+'.tmp',authPath());
    return profileDetails(next);
  },
  authLogin,
  stats:()=>monitorState(),
  scan:async options=>cleaner.scan(options?.days??1,await tw.preferences()),
  temporarySummary:async()=>cleaner.summary(await tw.preferences()),
  duplicateFiles:async()=>{
    const {filePaths,canceled}=await dialog.showOpenDialog(win,{title:'Elige una carpeta para buscar duplicados',properties:['openDirectory']});
    if(canceled||!filePaths.length)return {canceled:true};
    return require('./src/main/fileScan').duplicateFiles(filePaths[0]);
  },
  folderSizes:async()=>{
    const {filePaths,canceled}=await dialog.showOpenDialog(win,{title:'Elige una carpeta para ver su espacio',properties:['openDirectory']});
    if(canceled||!filePaths.length)return {canceled:true};
    return require('./src/main/fileScan').folderSizes(filePaths[0]);
  },
  largeFiles:async()=>{
    const {filePaths,canceled}=await dialog.showOpenDialog(win,{title:'Elige una carpeta para analizar',properties:['openDirectory']});
    if(canceled||!filePaths.length)return {canceled:true};
    return require('./src/main/fileScan').largestFiles(filePaths[0]);
  },
  networkDiagnostic:async kind=>net.diagnostics(kind,await tw.preferences()),
  diskAndBattery:async()=>{
    const script="$ErrorActionPreference='Stop'; $disks=@(Get-PhysicalDisk | ForEach-Object {[pscustomobject]@{size=$_.Size;health=[string]$_.HealthStatus;type=[string]$_.MediaType}}); $battery=@(Get-CimInstance Win32_Battery | Select-Object EstimatedChargeRemaining); [pscustomobject]@{disks=$disks;battery=$battery}|ConvertTo-Json -Compress";
    const result=await require('util').promisify(execFile)('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:15000});
    return JSON.parse(result.stdout);
  },
  emptyRecycleBin:async()=>{
    if(!await confirm('¿Vaciar la papelera de reciclaje?','Se eliminarán definitivamente los archivos de la papelera de tu usuario. Esta acción no se puede deshacer.'))return {message:'Cancelado.'};
    await require('util').promisify(execFile)('powershell.exe',['-NoProfile','-NonInteractive','-Command','Clear-RecycleBin -Force -ErrorAction Stop'],{windowsHide:true,timeout:60000});
    logger.add('Papelera','Vaciada por el usuario');
    return {message:'Papelera vaciada.'};
  },
  clean:async options=>{
    const days=options?.days??1;
    const preferences=await tw.preferences();
    const s=await cleaner.scan(days,preferences);
    if(!s.count) return {message:'No hay temporales antiguos que limpiar.'};
    if(!await confirm(`¿Borrar ${s.count} archivos temporales (${s.mb} MB)?`,`Ubicación: ${s.dir}\nAntigüedad mínima: ${days} día(s).\nNo se puede deshacer.`)) return {message:'Cancelado. No se borró nada.'};
    const r=await cleaner.clean(undefined,days,preferences);
    logger.add('Limpieza de temporales',`${r.deleted.length} borrados, ${r.failed} en uso u omitidos`,r.deleted);
    return {message:`Liberados ${r.mb} MB (${r.deleted.length} archivos).`};
  },
  releaseRam:()=>automaticRam.run(),
  ramAutoState:()=>automaticRam.state(),
  ramAutoSet:settings=>automaticRam.configure(settings),
  processes:()=>memory.list(),
  close:async pid=>{
    const p=(await memory.list()).find(x=>x.pid===pid);
    if(!p) return {message:'Ese proceso no se puede cerrar.'};
    if(!await confirm(`¿Cerrar ${p.name}?`,'Guarda tu trabajo antes: podrías perder cambios.')) return {message:'Cancelado.'};
    const ok=await memory.close(pid);
    logger.add('Cerrar '+p.name,ok?'Solicitado':'Falló');
    return {message:ok?'Se pidió el cierre.':'No se pudo cerrar (puede requerir administrador).'};
  },
  network:async()=>net.info(await tw.preferences()),
  flush:async()=>{
    if(!await confirm('¿Vaciar la caché DNS?','La primera carga de algunas webs puede tardar un poco más.')) return {message:'Cancelado.'};
    const ok=await net.flush(); logger.add('Vaciar DNS',ok?'Correcto':'Falló');
    return {message:ok?'Caché DNS vaciada.':'No se pudo vaciar la caché DNS.'};
  },
  history:()=>logger.read(),
  startupList:()=>startupManager.list(),
  startupToggle:async name=>{
    const result=await startupManager.toggle(name);
    logger.add('Inicio de Windows: '+name,result.enabled?'Activado':'Desactivado');
    return result;
  },
  installedApps:async()=>{
    const entries=await installedApps.list();
    const {attachIcons}=require('./src/main/appIcons');
    return attachIcons(entries,app);
  },
  uninstallApp:async app=>{
    app=installedApps.registered(app,await installedApps.list());
    const command=installedApps.commandLine(app.uninstall);
    if(!await confirm(`¿Desinstalar ${app.name}?`,`Editor: ${app.publisher||'desconocido'}\nVersión: ${app.version||'desconocida'}\nSe ejecutará: ${command.length>300?command.slice(0,300)+'…':command}\n\nEs el desinstalador que registró la propia aplicación. Esta acción puede quitar archivos y configuraciones de la aplicación.`)) return {message:'Cancelado. No se desinstaló nada.'};
    await installedApps.uninstall(app); logger.add('Desinstalar '+app.name,'Desinstalador iniciado'); return {message:'Desinstalador iniciado para '+app.name+'.'};
  },
  export:async()=>{
    const {filePath}=await dialog.showSaveDialog(win,{defaultPath:'NimboTweaks-historial.json'});
    if(!filePath) return {message:'Cancelado.'};
    fs.writeFileSync(filePath,JSON.stringify(logger.read(),null,2));
    return {message:'Historial exportado.'};
  },
  backup:async()=>{
    const {filePath}=await dialog.showSaveDialog(win,{defaultPath:'NimboTweaks-backup.json',filters:[{name:'Copia de seguridad',extensions:['json']}]});
    if(!filePath) return {message:'Cancelado.'};
    const settings=await tw.exportBackup();
    fs.writeFileSync(filePath,JSON.stringify({app:'NimboTweaks',version:app.getVersion(),...settings,history:logger.read()},null,2));
    logger.add('Crear backup',filePath); return {message:'Backup creado correctamente.'};
  },
  restoreBackup:async()=>{
    const {filePaths,canceled}=await dialog.showOpenDialog(win,{title:'Elegir copia de seguridad',properties:['openFile'],filters:[{name:'Copia de seguridad JSON',extensions:['json']}]});
    if(canceled||!filePaths?.length)return {message:'Cancelado. No se restauró nada.'};
    let data;try{data=JSON.parse(fs.readFileSync(filePaths[0],'utf8'));}catch{return {message:'No se pudo leer el JSON. No se restauró nada.'};}
    if(!await confirm('¿Restaurar los ajustes de esta copia?','Se cambiarán valores del Registro y el plan de energía para recuperar el estado anterior.'))return {message:'Cancelado. No se cambió ningún ajuste.'};
    saveAutomaticBackup();
    const results=await tw.importBackup(data);logger.add('Restaurar copia externa',results.every(r=>r.ok)?'Correcto':'Algunos ajustes no se pudieron restaurar');return {results};
  },
  appCatalog:()=>Object.keys(appOptimizer.apps),
  detectApps:()=>appOptimizer.detect(),
  openTool:async name=>{const tools={taskmgr:['taskmgr.exe',[]],settings:['cmd.exe',['/c','start','ms-settings:']],control:['control.exe',[]],cleanmgr:['cleanmgr.exe',[]],graphics:['cmd.exe',['/c','start','ms-settings:display-advancedgraphics']],refresh:['cmd.exe',['/c','start','ms-settings:display-advanced']],coreisolation:['cmd.exe',['/c','start','windowsdefender://coreisolation']],...Object.fromEntries(Object.entries({netstatus:'ms-settings:network-status',windowsupdate:'ms-settings:windowsupdate',windowssecurity:'windowsdefender:',wifisettings:'ms-settings:network-wifi',datausage:'ms-settings:datausage',proxy:'ms-settings:network-proxy',firewall:'windowsdefender://network'}).map(([key,uri])=>[key,['cmd.exe',['/c','start',uri]]]))};if(!tools[name])throw new Error('Herramienta no permitida');return new Promise((resolve,reject)=>execFile(tools[name][0],tools[name][1],{windowsHide:true},e=>e?reject(e):resolve({message:'Herramienta abierta.'})));},
  optimizeApp:async name=>{const r=await appOptimizer.toggle(name,true);logger.add('Optimizar '+name,r.count?`${r.count} proceso(s)`:'No estaba abierto');return {message:r.count?`${name}: ${r.count} proceso(s) optimizado(s).`:`${name} no está abierto.`};},
  restoreAppPriority:async name=>{const r=await appOptimizer.toggle(name,false);logger.add('Restaurar prioridad '+name,`${r.count} proceso(s)`);return {message:r.count?`${name}: prioridad normal restaurada.`:`${name} no está abierto.`};}
};
const tweaks=require('./src/main/tweaks');
const {buildImpactCatalog}=require('./src/main/impact');
let tw;
const automaticProfile = 'Gaming automático';
let automaticGaming = false;
let gamingTask = null;
let gamingStatus = 'Desactivado';
const gameNames = ['RobloxPlayerBeta','RobloxPlayer','FortniteClient-Win64-Shipping','RocketLeague','VALORANT-Win64-Shipping','cs2','League of Legends'];
const automaticBackupPath = () => path.join(app.getPath('userData'),'auto-backup.json');
const backupFolder = () => path.join(app.getPath('userData'),'backups');

function saveAutomaticBackup(){
  backups.save(backupFolder(),automaticBackupPath(),{app:'NimboTweaks',version:app.getVersion(),...tw.exportBackup()});
}

async function updateGaming(){
  if(gamingTask) return gamingTask;
  gamingTask=(async()=>{
    const running = automaticGaming ? await new Promise((resolve,reject)=>{
      const script = '$games=@('+gameNames.map(name=>"'"+name+"'").join(',')+'); Get-Process | Where-Object {$games -contains $_.ProcessName} | Select-Object -ExpandProperty ProcessName -Unique';
      execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:10000},(error,stdout)=>error?reject(error):resolve(stdout.trim()));
    }) : '';
    const active=tw.pending().includes(automaticProfile);
    if(running && automaticGaming && !active){
      saveAutomaticBackup();
      const results=await tw.apply(automaticProfile,['gamemode','high'],()=>{});
      gamingStatus=results.every(result=>result.ok)?'Activo: '+running.replace(/\r?\n/g,', '):'Revisa el historial: algunos ajustes fallaron';
      logger.add(automaticProfile,results.map(result=>result.label+': '+(result.ok?'correcto':'falló')).join(', '));
    } else if((!running||!automaticGaming)&&active){
      saveAutomaticBackup();
      const results=await tw.remove(automaticProfile);
      gamingStatus=results.every(result=>result.ok)?(automaticGaming?'Esperando un juego':'Desactivado'):'No se pudieron restaurar todos los ajustes';
      logger.add(automaticProfile,gamingStatus);
    } else {
      gamingStatus=running?'Activo: '+running.replace(/\r?\n/g,', '):automaticGaming?'Esperando un juego':'Desactivado';
    }
  })().catch(error=>{gamingStatus=error.message;}).finally(()=>{gamingTask=null;});
  return gamingTask;
}
let gameProfiles=null;
let trials=null;
function createTrials(){
  trials=require('./src/main/trials').create({
    file:path.join(app.getPath('userData'),'pruebas.json'),tw,backup:saveAutomaticBackup,
    changed:(name,ok)=>{
      logger.add('Fin de la prueba: '+name,ok?'Deshecho':'No se pudo deshacer; se reintenta');
      if(quitting||!win||win.isDestroyed())return;
      win.webContents.send('profiles-changed');
      tray?.displayBalloon({title:name,content:ok?'Terminó la prueba y el ajuste se deshizo.':'Terminó la prueba, pero no se pudo deshacer. Se volverá a intentar.'});
    }
  });
}
const gameState=()=>({choices:require('./src/main/gameProfiles').CHOICES,games:gameProfiles.list()});
function startGameProfiles(){
  gameProfiles=require('./src/main/gameProfiles').create({
    file:path.join(app.getPath('userData'),'juegos.json'),tw,buttons:tweaks.BUTTONS,apply:saveAutomaticBackup,
    changed:(name,on,results=[])=>{
      logger.add(name,on?results.map(r=>r.label+': '+(r.ok?'correcto':'falló')).join('; '):'Ajustes deshechos');
      if(!win.isDestroyed())win.webContents.send('profiles-changed');
    }
  });
  gameProfiles.tick();
  setInterval(()=>gameProfiles.tick(),15000);
}
async function buildProReport(){
  const [status,missing]=await Promise.all([ops.pcStatus(),require('./src/main/drivers').missing().catch(()=>null)]);
  const stats=sys.stats(),pro=require('./src/main/proReport');
  return {report:pro.evaluate({status,stats,missing,systemDrive:(process.env.SystemDrive||'C:')[0]}),components:stats.components,pro};
}
async function launch(name){
  const ids=tweaks.BUTTONS[name]||tweaks.PROFILES[name];
  if(!ids) throw new Error('Acción no permitida');
  if(ids.includes('temp')&&!await confirm('¿Eliminar archivos temporales antiguos?','Se eliminarán temporales de más de 24 horas. Los archivos borrados no se recuperan con una copia de ajustes.'))return {message:'Cancelado. No se eliminó ningún archivo.'};
  saveAutomaticBackup();
  const results=await tw.apply(name,ids,p=>win.webContents.send('progress',p));
  logger.add(name,results.map(r=>`${r.label}: ${r.ok?'correcto':'falló'}`).join('; '));
  return {results};
}
async function revert(all){
  if(!tw.pending().length) return {results:[],message:'No hay cambios que deshacer.'};
  saveAutomaticBackup();
  const results=await tw.undo(all);
  logger.add(all?'Restaurar todo':'Deshacer',results.every(r=>r.ok)?'Correcto':'Con errores');
  return {results};
}
Object.assign(ops,{
  listBackups:()=>backups.list(backupFolder()),
  exportSavedBackup:async id=>{
    if(typeof id!=='string'||!/^\d+-[a-f0-9-]+\.json$/i.test(id)) throw new Error('Copia no válida');
    const file=path.join(backupFolder(),id);
    if(!fs.existsSync(file)) throw new Error('Copia no encontrada');
    const {filePath}=await dialog.showSaveDialog(win,{defaultPath:'NimboTweaks-backup-'+id});
    if(!filePath) return {message:'Cancelado.'};
    fs.copyFileSync(file,filePath);
    return {message:'Copia exportada. Puedes restaurarla desde Inicio.'};
  },
  // Lee el color de acento de Windows (DWM\AccentColor guarda 0xAABBGGRR) y lo devuelve como #RRGGBB.
  windowsAccent:async()=>{
    const {stdout}=await require('util').promisify(execFile)('reg',['query','HKCU\\Software\\Microsoft\\Windows\\DWM','/v','AccentColor'],{windowsHide:true,timeout:5000});
    const match=/0x([0-9a-f]{8})/i.exec(stdout);
    if(!match) return null;
    const value=parseInt(match[1],16);
    return '#'+[value&0xff,(value>>8)&0xff,(value>>16)&0xff].map(channel=>channel.toString(16).padStart(2,'0')).join('');
  },
  previewProfile:name=>{
    if(!tweaks.PROFILES[name]) throw new Error('Perfil no permitido');
    return tw.preview(tweaks.PROFILES[name]);
  },
  previewTweak:name=>{
    if(!Object.hasOwn(tweaks.BUTTONS,name)) throw new Error('Ajuste no permitido');
    return tw.preview(tweaks.BUTTONS[name],name);
  },
  startTrial:name=>{
    if(!Object.hasOwn(tweaks.BUTTONS,name)||tweaks.BUTTONS[name].some(id=>['temp','dns'].includes(id))) throw new Error('Ese ajuste no se puede probar');
    return trials.start(name,()=>launch(name));
  },
  keepTrial:name=>trials.keep(name),
  // Instalación silenciosa y vuelve a abrir la app.
  installUpdate:()=>autoUpdater.quitAndInstall(true,true),
  verifyTweaks:()=>tw.verify(),
  proReport:async()=>(await buildProReport()).report,
  proExport:async()=>{
    const {report,components,pro}=await buildProReport();
    const {canceled,filePath}=await dialog.showSaveDialog(win,{defaultPath:'NimboTweaks-informe.html',filters:[{name:'Informe',extensions:['html']}]});
    if(canceled||!filePath)return {message:'No se guardó el informe.'};
    fs.writeFileSync(filePath,pro.html(report,components),'utf8');
    return {message:'Informe guardado.'};
  },
  openWindowsPage:page=>{
    const target={security:'windowsdefender:',update:'ms-settings:windowsupdate'}[page];
    if(!target)throw new Error('Página no permitida');
    return require('electron').shell.openExternal(target);
  },
  setAppIcon:dataUrl=>{
    const appIcon=require('./src/main/appIcon'),png=appIcon.decode(dataUrl),image=nativeImage.createFromBuffer(png);
    win.setIcon(image);
    tray?.setImage(image.resize({width:16,height:16}));
    if(!app.isPackaged)return {shortcuts:0};
    const folders=[app.getPath('desktop'),path.join(app.getPath('appData'),'Microsoft/Windows/Start Menu/Programs')];
    return {shortcuts:appIcon.relink({shell:require('electron').shell,folders,exe:process.execPath,dir:app.getPath('userData'),png})};
  },
  gameProfiles:()=>gameState(),
  addGameProfile:async chosen=>{
    const {canceled,filePaths}=await dialog.showOpenDialog(win,{title:'Elige el .exe del juego',properties:['openFile'],filters:[{name:'Programas',extensions:['exe']}]});
    if(!canceled){gameProfiles.add(filePaths[0],chosen);await gameProfiles.tick();}
    return gameState();
  },
  removeGameProfile:async exe=>{gameProfiles.remove(exe);await gameProfiles.tick();return gameState();},
  gamingAutoState:()=>({enabled:automaticGaming,status:gamingStatus}),
  gamingAutoSet:async enabled=>{
    automaticGaming=enabled===true;
    if(gamingTask) await gamingTask;
    await updateGaming();
    return {enabled:automaticGaming,status:gamingStatus};
  },
  storageOverview:async()=>{
    const disk=await fs.promises.statfs((process.env.SystemDrive||'C:')+'\\');
    const entries=await installedApps.list();
    return {total:disk.blocks*disk.bsize,free:disk.bavail*disk.bsize,
      apps:entries.filter(entry=>Number(entry.sizeKB)>0).sort((a,b)=>b.sizeKB-a.sizeKB).slice(0,10).map(({name,sizeKB})=>({name,sizeKB}))};
  },
  exportAutoBackup:async()=>{
    if(!fs.existsSync(automaticBackupPath())) return {message:'Todavía no hay una copia automática. Se creará antes del próximo cambio.'};
    const {filePath}=await dialog.showSaveDialog(win,{defaultPath:'NimboTweaks-backup-automatico.json'});
    if(!filePath) return {message:'Cancelado.'};
    fs.copyFileSync(automaticBackupPath(),filePath);
    return {message:'Copia automática exportada.'};
  },
  catalog:()=>{
    const profiles=Object.entries(tweaks.PROFILES);
    return {
      meta:Object.fromEntries(require('./src/main/moreTweaks').map(([name,category,description])=>[name,[category,'▣',description]])),
      version:app.getVersion(),
      buttons:Object.keys(tweaks.BUTTONS),
      profiles:Object.keys(tweaks.PROFILES),
      impacts:buildImpactCatalog(tweaks.BUTTONS,tweaks.PROFILES),
      profileActionCounts:Object.fromEntries(profiles.map(([name,ids])=>[name,ids.length])),
      profileActions:Object.fromEntries(profiles.map(([name,ids])=>[name,ids.map(id=>tweaks.A[id].label)]))
    };
  },
  launch,
  profileState:()=>({active:tw.pending(),trials:trials.list()}),
  buttonState:()=>({active:tw.pending().filter(name=>!!tweaks.BUTTONS[name])}),
  toggleProfile:async name=>{
    if(!tweaks.PROFILES[name]) throw new Error('Perfil no permitido');
    if(tw.pending().includes(name)){
      saveAutomaticBackup();
      const results=await tw.remove(name);
      logger.add('Apagar '+name,results.every(r=>r.ok)?'Correcto':'Con errores');
      return {results};
    }
    return launch(name);
  },
  toggleButton:async name=>{
    if(!tweaks.BUTTONS[name]) throw new Error('Ajuste no permitido');
    if(tw.pending().includes(name)){
      saveAutomaticBackup();
      const results=await tw.remove(name);
      logger.add('Desactivar '+name,results.every(r=>r.ok)?'Correcto':'Con errores');
      return {results};
    }
    trials.forget(name); // activarlo de forma normal anula una prueba anterior
    return launch(name);
  },
  undo:()=>revert(false),restore:()=>revert(true),cancel:()=>tw.cancel()
});
// Icono junto al reloj: abrir la app o activar los perfiles principales sin buscar la ventana.
let tray;
function showWindow(){if(win.isDestroyed())return;if(win.isMinimized())win.restore();win.show();win.focus();}
async function toggleFromTray(name){
  try{
    const {results,message}=await ops.toggleProfile(name);
    const failed=(results||[]).filter(result=>!result.ok).length;
    tray.displayBalloon({title:name,content:message||(failed?failed+' acciones fallaron. Ábrela para ver cuáles.':'Listo.')});
  }catch(error){logger.add(name,error.message);dialog.showErrorBox('NimboTweaks',error.message);}
  finally{if(!win.isDestroyed())win.webContents.send('profiles-changed');}
}
function createTray(){
  tray=new Tray(nativeImage.createFromPath(path.join(__dirname,'src/renderer/assets/vortex-icon-v2.png')).resize({width:16,height:16}));
  tray.setToolTip('NimboTweaks');
  tray.on('click',showWindow);
  tray.on('right-click',()=>tray.popUpContextMenu(Menu.buildFromTemplate([
    {label:'Abrir NimboTweaks',click:showWindow},
    {type:'separator'},
    ...['Perfil Gaming','Perfil Streaming','Perfil Notebook seguro'].map(name=>({label:name,type:'checkbox',checked:tw.pending().includes(name),click:()=>toggleFromTray(name)})),
    {type:'separator'},
    {label:'Salir',click:()=>app.quit()}
  ])));
}

app.whenReady().then(async()=>{
  logger.init(app.getPath('userData'));
  startupManager=startup.create(path.join(app.getPath('userData'),'inicio-desactivado.json'));
  if(app.isPackaged){
    autoUpdater.autoDownload=true;
    autoUpdater.autoInstallOnAppQuit=true;
    autoUpdater.on('error',error=>logger.add('Actualización',error.message));
    autoUpdater.on('update-downloaded',info=>{
      if(!win.isDestroyed())win.webContents.send('update-ready',{current:app.getVersion(),version:info.version,notes:typeof info.releaseNotes==='string'?info.releaseNotes:''});
    });
    const check=()=>autoUpdater.checkForUpdates().catch(error=>logger.add('Actualización',error.message));
    setTimeout(check,12000);
    setInterval(check,6*60*60*1000);
  }
  tw=tweaks.create({file:path.join(app.getPath('userData'),'copia.json'),cleaner,net});
  // Antes de abrir la ventana: comparte el turno con los demás cambios de Windows.
  try{for(const name of await tw.cleanRetired())logger.add('Retirado: '+name,'Correcto');}
  catch(error){logger.add('Ajustes retirados',error.message);}
  createTrials();
  // Pruebas que quedaron a medias por un cierre inesperado.
  await trials.tick(true).catch(error=>logger.add('Pruebas',error.message));
  for(const [name,fn] of Object.entries(ops)) ipcMain.handle(name,(e,arg)=>{
    const fromAssistant=assistant&&e.sender===assistant.webContents&&ASSISTANT_OPS.includes(name);
    if(e.sender!==win.webContents&&!fromAssistant) throw new Error('Origen no permitido');
    return fn(arg);
  });
  win=new BrowserWindow({width:1100,height:720,minWidth:760,backgroundColor:'#0a0a14',autoHideMenuBar:true,icon:path.join(__dirname,'src/renderer/assets/vortex-icon-v2.png'),
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  const reportVisibility=()=>{
    if(!win.isDestroyed())win.webContents.send('ui-visibility',!win.isMinimized()&&win.isVisible());
  };
  for(const event of ['minimize','restore','show','hide'])win.on(event,reportVisibility);
  win.webContents.on('did-finish-load',reportVisibility);
  win.loadFile('src/renderer/index.html');
  win.on('closed',()=>{quitting=true;assistant?.destroy();});
  for(const event of ['focus','blur','minimize','restore','show','hide'])win.on(event,followAssistant);
  win.webContents.once('did-finish-load',followAssistant);
  createTray();
  scheduleMonitor();
  updateGaming();
  setInterval(updateGaming,15000);
  startGameProfiles();
  setInterval(()=>trials.tick().catch(error=>logger.add('Pruebas',error.message)),5000);
});
let quittingAfterRestore=false;
app.on('before-quit',event=>{
  if(quittingAfterRestore||!tw||(!gamingTask&&!tw.pending().includes(automaticProfile)&&!gameProfiles?.active().length&&!Object.keys(trials?.list()||{}).length)) return;
  event.preventDefault();
  automaticGaming=false;
  Promise.resolve(gamingTask).then(updateGaming).then(()=>gameProfiles?.tick(true)).then(()=>trials?.tick(true)).catch(error=>logger.add('Cierre',error.message)).finally(()=>{
    quittingAfterRestore=true;
    app.quit();
  });
});
app.on('window-all-closed',()=>app.quit());
app.on('before-quit',()=>{quitting=true;});
app.on('before-quit',()=>{automaticRam.configure({enabled:false,minutes:2});clearTimeout(monitorTimer);});
