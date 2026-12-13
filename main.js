const {app,BrowserWindow,ipcMain,dialog}=require('electron');
const path=require('path'),fs=require('fs');
const sys=require('./src/main/systemInfo'),cleaner=require('./src/main/cleaner'),memory=require('./src/main/memory'),net=require('./src/main/network'),logger=require('./src/main/logger');
const startup=require('./src/main/startup');
const installedApps=require('./src/main/apps');
const {autoUpdater}=require('electron-updater');
let win;
let startupManager;
// Conserva los perfiles e historial existentes durante el cambio de nombre.
app.setPath('userData',path.join(app.getPath('appData'),'ultimatetweaks'));
// La confirmación vive aquí para que la interfaz no pueda saltársela
const confirm=async(message,detail)=>(await dialog.showMessageBox(win,{type:'warning',buttons:['Cancelar','Continuar'],defaultId:0,cancelId:0,message,detail})).response===1;

// Lista blanca: la interfaz solo puede pedir estas operaciones
const ops={
  stats:()=>sys.stats(),
  scan:()=>cleaner.scan(),
  clean:async()=>{
    const s=await cleaner.scan();
    if(!s.count) return {message:'No hay temporales antiguos que limpiar.'};
    if(!await confirm(`¿Borrar ${s.count} archivos temporales (${s.mb} MB)?`,`Ubicación: ${s.dir}\nNo se puede deshacer.`)) return {message:'Cancelado. No se borró nada.'};
    const r=await cleaner.clean();
    logger.add('Limpieza de temporales',`${r.deleted.length} borrados, ${r.failed} en uso u omitidos`,r.deleted);
    return {message:`Liberados ${r.mb} MB (${r.deleted.length} archivos).`};
  },
  processes:()=>memory.list(),
  close:async pid=>{
    const p=(await memory.list()).find(x=>x.pid===pid);
    if(!p) return {message:'Ese proceso no se puede cerrar.'};
    if(!await confirm(`¿Cerrar ${p.name}?`,'Guarda tu trabajo antes: podrías perder cambios.')) return {message:'Cancelado.'};
    const ok=await memory.close(pid);
    logger.add('Cerrar '+p.name,ok?'Solicitado':'Falló');
    return {message:ok?'Se pidió el cierre.':'No se pudo cerrar (puede requerir administrador).'};
  },
  network:()=>net.info(),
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
  installedApps:()=>installedApps.list(),
  uninstallApp:async app=>{
    if(!app||!app.name) throw new Error('Aplicación no válida.');
    if(!await confirm(`¿Desinstalar ${app.name}?`,`Editor: ${app.publisher||'desconocido'}\nVersión: ${app.version||'desconocida'}\n\nSe abrirá el desinstalador oficial de Windows. Esta acción puede quitar archivos y configuraciones de la aplicación.`)) return {message:'Cancelado. No se desinstaló nada.'};
    await installedApps.uninstall(app); logger.add('Desinstalar '+app.name,'Desinstalador iniciado'); return {message:'Desinstalador iniciado para '+app.name+'.'};
  },
  export:async()=>{
    const {filePath}=await dialog.showSaveDialog(win,{defaultPath:'VortexTweaks-historial.json'});
    if(!filePath) return {message:'Cancelado.'};
    fs.writeFileSync(filePath,JSON.stringify(logger.read(),null,2));
    return {message:'Historial exportado.'};
  }
};
const tweaks=require('./src/main/tweaks');
let tw;
async function launch(name){
  const ids=tweaks.BUTTONS[name]||tweaks.PROFILES[name];
  if(!ids) throw new Error('Acción no permitida');
  const results=await tw.apply(name,ids,p=>win.webContents.send('progress',p));
  logger.add(name,results.map(r=>`${r.label}: ${r.ok?'correcto':'falló'}`).join('; '));
  return {results};
}
async function revert(all){
  if(!tw.pending().length) return {results:[],message:'No hay cambios que deshacer.'};
  const results=await tw.undo(all);
  logger.add(all?'Restaurar todo':'Deshacer',results.every(r=>r.ok)?'Correcto':'Con errores');
  return {results};
}
Object.assign(ops,{
  catalog:()=>({buttons:Object.keys(tweaks.BUTTONS),profiles:Object.keys(tweaks.PROFILES)}),
  launch,
  profileState:()=>({active:tw.pending()}),
  buttonState:()=>({active:tw.pending().filter(name=>!!tweaks.BUTTONS[name])}),
  toggleProfile:async name=>{
    if(!tweaks.PROFILES[name]) throw new Error('Perfil no permitido');
    if(tw.pending().includes(name)){
      const results=await tw.remove(name);
      logger.add('Apagar '+name,results.every(r=>r.ok)?'Correcto':'Con errores');
      return {results};
    }
    return launch(name);
  },
  toggleButton:async name=>{
    if(!tweaks.BUTTONS[name]) throw new Error('Ajuste no permitido');
    if(tw.pending().includes(name)){
      const results=await tw.remove(name);
      logger.add('Desactivar '+name,results.every(r=>r.ok)?'Correcto':'Con errores');
      return {results};
    }
    return launch(name);
  },
  undo:()=>revert(false),restore:()=>revert(true),cancel:()=>tw.cancel()
});
app.whenReady().then(()=>{
  logger.init(app.getPath('userData'));
  startupManager=startup.create(path.join(app.getPath('userData'),'inicio-desactivado.json'));
  if(app.isPackaged){
    autoUpdater.autoDownload=true;
    autoUpdater.autoInstallOnAppQuit=true;
    autoUpdater.on('error',error=>logger.add('Actualización',error.message));
    const check=()=>autoUpdater.checkForUpdates().catch(error=>logger.add('Actualización',error.message));
    setTimeout(check,12000);
    setInterval(check,6*60*60*1000);
  }
  tw=tweaks.create({file:path.join(app.getPath('userData'),'copia.json'),cleaner,net});
  for(const [name,fn] of Object.entries(ops)) ipcMain.handle(name,(e,arg)=>{
    if(e.sender!==win.webContents) throw new Error('Origen no permitido');
    return fn(arg);
  });
  win=new BrowserWindow({width:1100,height:720,minWidth:760,backgroundColor:'#0a0a14',autoHideMenuBar:true,
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.loadFile('src/renderer/index.html');
});
app.on('window-all-closed',()=>app.quit());
