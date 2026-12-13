const fs=require('fs');
const execFile=require('util').promisify(require('child_process').execFile);
const CV='HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\';
const dw=(key,name,data)=>({type:'reg',key,name,kind:'REG_DWORD',data});
const PLAN={high:'8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c',balanced:'381b4222-f694-41f0-9685-ff5b2060c4f0',saver:'a1841308-3541-4fab-bc81-f71556f20b4a'};
const power=(id,label)=>({label,steps:[{type:'power',data:PLAN[id]}]});
const A={
  high:power('high','Plan de energía de alto rendimiento'),
  balanced:power('balanced','Plan de energía equilibrado'),
  saver:power('saver','Plan de ahorro de energía'),
  gamemode:{label:'Activar Modo de juego de Windows',steps:[dw('HKCU\\Software\\Microsoft\\GameBar','AutoGameModeEnabled','0x1')]},
  dvr:{label:'Desactivar grabación en segundo plano (Game DVR)',steps:[dw('HKCU\\System\\GameConfigStore','GameDVR_Enabled','0x0'),dw(CV+'GameDVR','AppCaptureEnabled','0x0')]},
  background:{label:'Limitar apps en segundo plano (efecto limitado en Windows 11; pueden fallar notificaciones)',steps:[dw(CV+'BackgroundAccessApplications','GlobalUserDisabled','0x1')]},
  visual:{label:'Reducir transparencias y animaciones (al volver a iniciar sesión)',steps:[dw(CV+'Themes\\Personalize','EnableTransparency','0x0'),dw(CV+'Explorer\\Advanced','TaskbarAnimations','0x0'),{type:'reg',key:'HKCU\\Control Panel\\Desktop\\WindowMetrics',name:'MinAnimate',kind:'REG_SZ',data:'0'}]},
  privacy:{label:'Desactivar ID de publicidad, sugerencias y experiencias personalizadas',steps:[dw(CV+'AdvertisingInfo','Enabled','0x0'),dw(CV+'Privacy','TailoredExperiencesWithDiagnosticDataEnabled','0x0'),dw(CV+'ContentDeliveryManager','SubscribedContent-338389Enabled','0x0')]},
  mouse:{label:'Desactivar aceleración del mouse (movimiento más predecible)',steps:[{type:'reg',key:'HKCU\\Control Panel\\Mouse',name:'MouseSpeed',kind:'REG_SZ',data:'0'},{type:'reg',key:'HKCU\\Control Panel\\Mouse',name:'MouseThreshold1',kind:'REG_SZ',data:'0'},{type:'reg',key:'HKCU\\Control Panel\\Mouse',name:'MouseThreshold2',kind:'REG_SZ',data:'0'}]},
  suggestions:{label:'Reducir sugerencias del menú Inicio y contenido promocional',steps:[dw(CV+'ContentDeliveryManager','SystemPaneSuggestionsEnabled','0x0'),dw(CV+'ContentDeliveryManager','SubscribedContent-338388Enabled','0x0')]},
  notifications:{label:'Reducir notificaciones de sugerencias de Windows',steps:[dw(CV+'SoftLanding','SystemPaneSuggestionsEnabled','0x0'),dw(CV+'Explorer\\Advanced','ShowSyncProviderNotifications','0x0')]},
  search:{label:'Desactivar búsquedas destacadas de Windows',steps:[dw(CV+'Search','SearchboxTaskbarMode','0x0')]},
  lockAds:{label:'Ocultar sugerencias de la pantalla de bloqueo',steps:[dw(CV+'ContentDeliveryManager','RotatingLockScreenOverlayEnabled','0x0')]},
  tips:{label:'Ocultar consejos durante el uso de Windows',steps:[dw(CV+'ContentDeliveryManager','SoftLandingEnabled','0x0')]},
  welcome:{label:'Ocultar la experiencia de bienvenida de Windows',steps:[dw(CV+'ContentDeliveryManager','SubscribedContent-310093Enabled','0x0')]},
  settingsAds:{label:'Reducir contenido sugerido en Configuración',steps:[dw(CV+'ContentDeliveryManager','SubscribedContent-338393Enabled','0x0')]},
  startAds:{label:'Reducir recomendaciones promocionales de Inicio',steps:[dw(CV+'Explorer\Advanced','Start_IrisRecommendations','0x0')]},
  widgets:{label:'Ocultar Widgets de la barra de tareas',steps:[dw(CV+'Explorer\Advanced','TaskbarDa','0x0')]},
  chat:{label:'Ocultar Chat de la barra de tareas',steps:[dw(CV+'Explorer\Advanced','TaskbarMn','0x0')]},
  taskview:{label:'Ocultar Vista de tareas de la barra de tareas',steps:[dw(CV+'Explorer\Advanced','ShowTaskViewButton','0x0')]},
  extensions:{label:'Mostrar extensiones de archivos en el Explorador',steps:[dw(CV+'Explorer\Advanced','HideFileExt','0x0')]},
  hidden:{label:'Mostrar archivos ocultos en el Explorador',steps:[dw(CV+'Explorer\Advanced','Hidden','0x1')]},
  fullpath:{label:'Mostrar ruta completa en la barra de título del Explorador',steps:[dw(CV+'Explorer\CabinetState','FullPath','0x1')]},
  files:{label:'Abrir Explorador en Este equipo',steps:[dw(CV+'Explorer\Advanced','LaunchTo','0x1')]},
  recent:{label:'Ocultar archivos recientes en Acceso rápido',steps:[dw(CV+'Explorer','ShowRecent','0x0')]},
  frequent:{label:'Ocultar carpetas frecuentes en Acceso rápido',steps:[dw(CV+'Explorer','ShowFrequent','0x0')]},
  shake:{label:'Desactivar Aero Shake de ventanas',steps:[dw(CV+'Explorer\Advanced','DisallowShaking','0x1')]},
  snap:{label:'Desactivar sugerencias de Snap al maximizar ventanas',steps:[dw(CV+'Explorer\Advanced','EnableSnapAssistFlyout','0x0')]},
  taskbar:{label:'Mostrar todas las aplicaciones en la barra de tareas',steps:[dw(CV+'Explorer\Advanced','TaskbarGlomLevel','0x2')]},
  notificationsOff:{label:'Desactivar notificaciones del sistema para este usuario',steps:[dw(CV+'PushNotifications','ToastEnabled','0x0')]},
  sounds:{label:'Desactivar sonidos de notificación',steps:[dw(CV+'Notifications\Settings','NOC_GLOBAL_SETTING_ALLOW_NOTIFICATION_SOUND','0x0')]},
  clipboard:{label:'Desactivar historial del portapapeles',steps:[dw(CV+'System','EnableClipboardHistory','0x0')]},
  temp:{label:'Borrar temporales de más de 24 h (no se puede deshacer)',steps:[{type:'temp'}]},
  dns:{label:'Vaciar caché DNS (no necesita deshacerse)',steps:[{type:'dns'}]}
};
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
  'Desactivar Aero Shake':'shake','Sin sugerencias de Snap':'snap','No agrupar botones de tareas':'taskbar',
  'Silenciar notificaciones':'notificationsOff','Sin sonidos de notificación':'sounds','Desactivar historial del portapapeles':'clipboard'
};
for(const [name,id] of Object.entries(EXTRA_BUTTONS)) BUTTONS[name]=[id];
const PROFILES={
  'Perfil Gaming':['gamemode','dvr','high'],'Perfil Máximo rendimiento':['high','visual','background','dvr'],
  'Perfil Equilibrado':['balanced','gamemode'],'Perfil Ahorro de energía':['saver','visual','background'],
  'Perfil Privacidad':['privacy','dvr'],'Perfil Limpieza segura':['temp','dns']
};
function create({file,cleaner,net,run=(c,a)=>execFile(c,a,{windowsHide:true})}){
  let busy=false,stop=false;
  const load=()=>{try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){if(e.code==='ENOENT')return [];throw new Error('La copia de seguridad está dañada; no se harán cambios.');}};
  const save=b=>{fs.writeFileSync(file+'.tmp',JSON.stringify(b));fs.renameSync(file+'.tmp',file);};
  async function read(s){
    if(s.type==='power'){const m=(await run('powercfg',['/getactivescheme'])).stdout.match(/[0-9a-f]{8}-[0-9a-f-]{27}/i);if(!m)throw new Error('No se pudo leer el plan actual');return {type:'power',data:m[0]};}
    let out;
    try{out=(await run('reg',['query',s.key,'/v',s.name])).stdout;}
    catch(e){if(e.code!==1)throw e;return {type:'reg',key:s.key,name:s.name,data:null};}
    const m=out.match(/\s(REG_\w+)[ \t]+([^\r\n]*)/);
    if(!m)throw new Error('No se pudo leer '+s.name);
    return {type:'reg',key:s.key,name:s.name,kind:m[1],data:m[2]};
  }
  async function write(s){
    if(s.type==='power')return run('powercfg',['/setactive',s.data]);
    if(s.data===null)return run('reg',['delete',s.key,'/v',s.name,'/f']).catch(async e=>{if((await read(s)).data!==null)throw e;});
    return run('reg',['add',s.key,'/v',s.name,'/t',s.kind,'/d',s.data,'/f']);
  }
  async function lock(fn){if(busy)throw new Error('Ya hay un proceso en curso');busy=true;stop=false;try{return await fn();}finally{busy=false;}}
  const apply=(name,ids,progress)=>lock(async()=>{
    const backup=load(),entry={date:new Date().toISOString(),name,items:[]},results=[];
    for(const [i,id] of ids.entries()){
      if(stop){results.push({label:'Cancelado: no se aplicó el resto',ok:false});break;}
      let ok=true,note='';
      try{
        for(const s of A[id].steps){
          if(stop)throw new Error('cancelado');
          if(s.type==='temp'){const r=await cleaner.clean(()=>stop);note=`${r.mb} MB liberados`;}
          else if(s.type==='dns'){if(!await net.flush())throw new Error('Windows rechazó la orden');}
          else{
            const prev=await read(s);
            if(!entry.items.length)backup.push(entry);
            entry.items.push(prev);save(backup); // la copia se guarda antes de cambiar
            await write(s);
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
      for(const s of [...entry.items].reverse()) await write(s).catch(()=>failed.unshift(s));
      results.push({label:'Deshacer: '+entry.name,ok:!failed.length});
      if(failed.length){entry.items=failed;save(backup);break;}
      backup.pop();save(backup);
      if(!all)break;
    }
    return results;
  });
  const same=(a,b)=>a.type===b.type&&(a.type==='power'||(a.key===b.key&&a.name===b.name));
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
        else await write(s);
        entry.items.splice(entry.items.lastIndexOf(s),1);
        save(backup);
      }catch{failed.unshift(s);}
    }
    if(!entry.items.length){backup.splice(index,1);save(backup);}
    return [{label:'Apagar: '+name,ok:!failed.length,note:failed.length?`${failed.length} ajustes no se pudieron restaurar`:''}];
  });
  return {apply,undo,remove,cancel:()=>{stop=true;},pending:()=>load().map(e=>e.name)};
}
module.exports={A,BUTTONS,PROFILES,create};
