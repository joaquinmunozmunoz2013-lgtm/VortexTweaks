const $=id=>document.getElementById(id);
let windowVisible=true;
const visibleUi=()=>windowVisible&&!document.hidden;
let currentProfile=null;
let profileStats=null;
let viewingCreator=false;
let openAccountProfile=()=>{};
function setAccountProfile(user){
  currentProfile={username:user.username,createdAt:user.createdAt,isOwner:user.isOwner===true};
  localStorage.setItem('vortex-profile',JSON.stringify(currentProfile));
  $('owner-name').textContent=currentProfile.isOwner?user.username:'joaquin';
  if($('welcome-name'))$('welcome-name').textContent=', '+user.username;
  if($('home-account-name'))$('home-account-name').textContent=user.username;
}
function renderProfileStats(){
  if(!profileStats||viewingCreator) return;
  const {score,components}=profileStats;
  $('profile-score').textContent=score+'%';
  $('profile-score-bar').value=score;
  $('profile-hardware').replaceChildren(...[
    ['Procesador',components.cpu],
    ['Gráficos',components.gpu||'No disponible'],
    ['RAM',components.ramGB+' GB'],
    ['Núcleos',String(components.cores)]
  ].map(([label,value])=>{
    const item=document.createElement('div');
    const name=document.createElement('span');
    const detail=document.createElement('strong');
    name.textContent=label;
    detail.textContent=value;
    item.append(name,detail);
    return item;
  }));
}
function ensureProfileUi(){
  const overlay=document.createElement('div');
  overlay.id='profile-overlay';
  overlay.className='profile-overlay';
  overlay.hidden=true;
  overlay.innerHTML=`<form class="profile-modal vortex-profile">
    <div class="profile-cover"><span>NIMBOTWEAKS</span><button type="button" id="profile-cancel" aria-label="Cerrar perfil">×</button></div>
    <div class="profile-content">
      <div class="profile-banner"><img src="assets/vortex-icon-v2.png" alt=""><div><small id="profile-role">PERFIL LOCAL</small><h2 id="profile-title">Mi perfil</h2><p id="profile-since"></p></div></div>
      <div id="profile-device">
        <div class="profile-score-panel"><div class="profile-score-header"><span>Estado de optimización<small>Indicador orientativo</small></span><strong id="profile-score">—</strong></div><progress id="profile-score-bar" max="100" value="0"></progress><small>Según el uso de CPU, RAM y espacio libre.</small></div>
        <div class="profile-section-title"><h3>Mi equipo</h3><span>HARDWARE</span></div>
        <div id="profile-hardware" class="profile-hardware"></div>
      </div>
      <details id="profile-edit"><summary>Editar nombre de usuario</summary><label id="profile-name-label" for="profile-name">Nombre de usuario</label><input id="profile-name" maxlength="30" autocomplete="username"><div class="profile-error" id="profile-error" role="alert"></div><button class="primary" type="submit" id="profile-save">Guardar perfil</button></details>
    </div>
  </form>`;
  document.body.append(overlay);
  function open(creator=false){
    if(!currentProfile||document.body.classList.contains('streamer-mode'))return;
    viewingCreator=creator&&!currentProfile.isOwner;
    $('profile-title').textContent=viewingCreator?'joaquin':currentProfile.username;
    $('profile-role').textContent=creator||currentProfile.isOwner?'CREADOR DE NIMBOTWEAKS':'PERFIL LOCAL';
    $('profile-since').textContent=viewingCreator?'Perfil del creador':currentProfile.createdAt?'Miembro desde '+new Date(currentProfile.createdAt).toLocaleDateString('es'):'Cuenta local';
    $('profile-name').value=currentProfile.username;
    $('profile-edit').hidden=viewingCreator;
    $('profile-edit').open=false;
    $('profile-device').hidden=viewingCreator;
    $('profile-error').textContent='';
    overlay.hidden=false;
    if(!viewingCreator){renderProfileStats();stats().catch(()=>{});}
  }
  openAccountProfile=()=>open();
  $('owner-profile').onclick=()=>open(true);
  $('profile-cancel').onclick=()=>{overlay.hidden=true;};
  overlay.querySelector('form').onsubmit=async event=>{
    event.preventDefault();
    if(viewingCreator)return;
    const submit=$('profile-save');
    submit.disabled=true;
    try{
      const saved=await ut.updateProfile({username:$('profile-name').value.trim()});
      setAccountProfile(saved);
      overlay.hidden=true;
      toast('Perfil guardado.');
    }catch(error){$('profile-error').textContent=error.message;}
    finally{submit.disabled=false;}
  };
}
function toast(message,title='NimboTweaks',kind='info'){
  if(document.body.classList.contains('streamer-mode'))return;
  const stack=$('toast');
  const notice=document.createElement('article');
  notice.className='notification-card '+kind;
  const icon=document.createElement('span');
  icon.className='notification-icon';
  icon.textContent=kind==='success'?'✓':kind==='warning'?'!':'i';
  const content=document.createElement('div');
  const heading=document.createElement('strong');
  heading.textContent=title;
  const detail=document.createElement('p');
  detail.textContent=message;
  content.append(heading,detail);
  const close=document.createElement('button');
  close.type='button';
  close.setAttribute('aria-label','Cerrar aviso');
  close.textContent='×';
  close.onclick=()=>notice.remove();
  notice.append(icon,content,close);
  stack.prepend(notice);
  while(stack.children.length>4)stack.lastElementChild.remove();
  setTimeout(()=>notice.remove(),6500);
}
const row=(text,button)=>{const li=document.createElement('li'),span=document.createElement('span');span.textContent=text;li.append(span);if(button)li.append(button);return li;};
const meta={
  'Activar modo gaming':['gaming','◈','Activa el Modo de juego y selecciona el plan de alto rendimiento.'],
  'Optimizar Windows para juegos':['gaming','⚡','Activa Modo de juego, desactiva Game DVR y usa alto rendimiento.'],
  'Activar alto rendimiento':['performance','↗','Cambia el plan de energía de Windows a alto rendimiento.'],
  'Reducir apps en segundo plano':['system','▣','Limita algunas apps de fondo. Podrían dejar de llegar notificaciones.'],
  'Desactivar efectos visuales':['system','✦','Reduce transparencias y animaciones. Algunos cambios requieren volver a iniciar sesión.'],
  'Privacidad recomendada':['privacy','◉','Desactiva el ID de publicidad, sugerencias y experiencias personalizadas.'],
  'Mouse más preciso':['performance','⌁','Desactiva la aceleración del mouse para que el movimiento sea más predecible.'],
  'Reducir sugerencias de Windows':['privacy','◇','Reduce contenido promocional y sugerencias del menú Inicio.'],
  'Reducir notificaciones de sugerencias':['privacy','♧','Reduce avisos de sugerencias y proveedores sincronizados.'],
  'Búsqueda más limpia':['system','⌕','Oculta el modo destacado de búsqueda de Windows.'],
  'Limpiar temporales':['cleanup','✧','Elimina temporales de más de 24 horas. Esta acción no se puede deshacer.'],
  'Vaciar caché DNS':['cleanup','⌁','Vacía la caché DNS si una página no carga correctamente.']
};
const profileDescriptions={
  'Perfil Gaming':'Modo de juego, captura en segundo plano, accesos de Game Bar y energía del adaptador Wi-Fi.',
  'Perfil Streaming':'Alto rendimiento y menos efectos visuales; conserva las apps de transmisión y grabación.',
  'Perfil Trabajo':'Plan equilibrado, menos sugerencias y personalización de colores.',
  'Perfil Máximo rendimiento':'Energía, efectos visuales y apps de fondo.',
  'Perfil Equilibrado':'Plan equilibrado y Modo de juego.',
  'Perfil Ahorro de energía':'Ahorro de energía, estado mínimo de CPU, suspensión y ahorro Wi-Fi en batería.',
  'Perfil Privacidad':'Menos sugerencias, publicidad y grabación de fondo.',
  'Perfil Limpieza segura':'Temporales antiguos y caché DNS.',
  'Perfil Notebook seguro':'Plan equilibrado y cambios conservadores para cuidar batería, audio y conectividad.',
  'Perfil Capturas sin audio':'Clips sin sonido ni cursor y menos avisos de Game Bar.',
  'Perfil Escritorio':'Explorador y barra de tareas más prácticos.',
  'Perfil Red':'DNS, Wi-Fi y consulta de red.',
  'Perfil Limpieza selectiva':'Conserva registros, instaladores y comprimidos, y quita anuncios de Windows.'
};
const featuredProfiles=['Perfil Gaming','Perfil Streaming','Perfil Notebook seguro'];
const extraCategories={
  system:['Ocultar Widgets','Ocultar Chat','Ocultar Vista de tareas','Mostrar extensiones','Mostrar archivos ocultos','Ruta completa del Explorador','Explorador en Este equipo','Sin archivos recientes','Sin carpetas frecuentes','Modo oscuro de Windows','Mostrar segundos en el reloj','Finalizar tarea desde la barra','Reducir retraso de inicio','Búsqueda de Inicio más limpia','Listas del Explorador más rápidas','Sin sombras del Explorador','Barra de estado del Explorador','Explorador separado','Sin avisos de disco lleno','Pantalla de bloqueo limpia','Sin precarga de Edge','Ocultar Game Bar','Sin recientes en listas rápidas','Conservar miniaturas','Composición visual estable','Desactivar Aero Shake','Sin sugerencias de Snap','No agrupar botones de tareas'],
  privacy:['Sin sugerencias en bloqueo','Sin consejos de Windows','Sin pantalla de bienvenida','Sin sugerencias en Configuración','Sin recomendaciones de Inicio','Silenciar notificaciones','Sin sonidos de notificación','Desactivar historial del portapapeles','Sin historial de actividad'],
  performance:['Vista previa del mouse ajustada','Teclado más rápido','Pantalla completa compatible'],
  cleanup:['DNS seguro preferido']
};
for(const [category,names] of Object.entries(extraCategories)) for(const name of names) meta[name]=[category,'▣',name+'. Puedes restaurar el valor anterior al apagar este ajuste.'];
Object.assign(meta,{
  'Modo oscuro de Windows':['system','◐','Cambia el tema de aplicaciones y del sistema a oscuro. Es reversible desde el mismo panel.'],
  'Mostrar segundos en el reloj':['system','◷','Muestra los segundos en el reloj de la barra de tareas. Puede requerir reiniciar el Explorador.'],
  'Finalizar tarea desde la barra':['system','■','Añade Finalizar tarea al menú contextual de la barra de tareas en versiones compatibles.'],
  'Reducir retraso de inicio':['system','↗','Quita el retraso heredado que Windows aplica a algunas aplicaciones al iniciar sesión.'],
  'Sin historial de actividad':['privacy','◉','Evita que Windows publique y cargue el historial de actividad del usuario.'],
  'Modo juego individual':['gaming','◎','Activa solamente Modo de juego de Windows, conservando el plan de energía actual.'],
  'Desactivar captura en segundo plano':['gaming','▣','Desactiva capturas de Game DVR, sin cambiar OBS ni la prioridad de los procesos.'],
  'Sin Game Bar desde el mando':['gaming','◎','Evita que el botón del mando abra Game Bar.'],
  'Sin atajo de captura de juego':['gaming','▣','Desactiva el atajo personalizable de captura de Game Bar.'],
  'Sin atajo de grabación':['gaming','▣','Desactiva el atajo personalizable de grabación de Game Bar.'],
  'Sin grabación histórica por atajo':['gaming','▣','Desactiva el atajo para guardar una grabación histórica de Game Bar.'],
  'Ocultar Game Bar':['gaming','▣','Reduce el panel de inicio de Game Bar en versiones compatibles.'],
  'Pantalla completa compatible':['gaming','▣','Cambia el comportamiento de optimizaciones de pantalla completa en versiones compatibles. Puede variar el rendimiento.'],
  'Más aplicaciones fijadas en Inicio':['system','▦','Selecciona la distribución con más aplicaciones fijadas en Windows 11 compatible.'],
  'Mostrar todos los accesos de Inicio':['system','▦','Muestra de forma predeterminada todos los elementos fijados en Inicio, si la versión lo admite.'],
  'Sin historial de búsqueda del Explorador':['privacy','◉','Evita sugerencias basadas en búsquedas anteriores del Explorador. Directiva para ediciones compatibles.'],
  'No registrar documentos remotos':['network','⌁','Evita rastrear documentos de red en las listas rápidas. Directiva para ediciones compatibles; no cambia la velocidad de Internet.'],
  'CPU al 85 % en batería':['performance','◴','Limita la CPU al 85 % mientras usas batería en el plan activo. Reduce consumo potencialmente a costa de rendimiento.'],
  'CPU al 100 % conectado':['performance','⚡','Permite el estado máximo de CPU en el plan activo al estar conectado a corriente. Puede aumentar consumo.'],
  'Pantalla en reposo a los 3 minutos':['performance','◷','Apaga la pantalla tras tres minutos de inactividad en batería.'],
  'Pantalla en reposo a los 15 minutos':['performance','◷','Apaga la pantalla tras quince minutos de inactividad conectado a corriente.'],
  'Plan equilibrado de energía':['performance','◐','Selecciona el plan equilibrado sin aplicar otros cambios.'],
  'Vaciar caché DNS':['network','⌁','Vacía la caché DNS del sistema para solucionar problemas de resolución.'],
  'DNS seguro preferido':['network','⌁','Configura la preferencia DNS compatible con el sistema. No garantiza menos ping.'],
  "Sin atajo de cámara de Game Bar":["gaming","◎","Desactiva el acceso personalizado de cámara de Game Bar. Conserva los permisos de cámara."],
  "Sin atajo de micrófono de Game Bar":["gaming","◎","Desactiva el atajo personalizado de captura del micrófono de Game Bar."],
  "Sin atajo personalizado de Game Bar":["gaming","◎","Desactiva el atajo personalizado de Game Bar en versiones compatibles."],
  "CPU mínima al 5 % en batería":["performance","◷","Permite reducir el estado mínimo del procesador con poca carga en batería."],
  "CPU mínima al 5 % conectado":["performance","◷","Permite reducir el estado mínimo del procesador con poca carga conectado a corriente."],
  "Suspender tras 15 minutos en batería":["performance","◷","Configura la suspensión tras 15 minutos de inactividad en batería."],
  "Suspender tras 30 minutos conectado":["performance","◷","Configura la suspensión tras 30 minutos de inactividad conectado a corriente."],
  "Sin reproducción automática":["privacy","◎","Evita las opciones automáticas de reproducción al conectar dispositivos extraíbles."],
  "Mantener color de acento manual":["system","◎","Evita que Windows cambie automáticamente el color de acento según el fondo."],
  "Color de acento en ventanas":["system","◎","Usa el color de acento en los bordes de ventanas compatibles."],
  "Wi-Fi de máximo rendimiento conectado":["network","⌁","Reduce el ahorro energético del adaptador Wi-Fi conectado a corriente. Depende del controlador."],
  "Wi-Fi con ahorro moderado en batería":["network","⌁","Configura ahorro moderado de Wi-Fi en batería. Puede afectar la respuesta de la red."]
});
const newTweaks={
  "Ocultar el cursor en los clips":["gaming","","Game Bar omite el puntero al grabar partidas. Útil para capturas de juego sin el cursor encima."],
  "Grabar clips sin sonido":["gaming","","Desactiva el audio en las nuevas grabaciones de Game Bar. El juego se sigue escuchando mientras jugás."],
  "Clips en segundo plano solo con corriente":["gaming","","Pausa la grabación de los últimos momentos al usar batería, si esa función de Game Bar está activa."],
  "Reposo del disco con corriente":["performance","","Pone el disco en reposo tras 20 minutos sin actividad. En discos mecánicos, reanudar el acceso puede llevar unos segundos."],
  "Reposo del disco en batería":["performance","","Solicita el reposo tras 10 minutos de inactividad en batería. Depende del disco y su controlador."],
  "Pausar presentación en batería":["performance","","Mantiene fijo el fondo al desconectar el cargador si usás una presentación de imágenes de Windows."],
  "Inicio a la izquierda":["system","","Alinea Inicio y las aplicaciones de la barra de tareas a la izquierda en Windows 11. Puede requerir volver a iniciar sesión."],
  "Casillas para seleccionar archivos":["system","","Agrega casillas en el Explorador para seleccionar varios archivos sin mantener Ctrl. Se aplica al volver a abrirlo."],
  "Ocultar globos del Explorador":["system","","Oculta los detalles emergentes al pasar el cursor sobre archivos y carpetas. Volvé a abrir el Explorador para ver el cambio."],
  "Limitar sugerencias por uso":["privacy","","Evita que Windows use las aplicaciones que abrís para personalizar Inicio y la búsqueda."],
  "Portapapeles solo en este equipo":["privacy","","Desactiva la sincronización del portapapeles entre dispositivos. Podés seguir usando el historial local."],
  "Ocultar avisos al bloquear":["privacy","","Oculta las notificaciones emergentes en la pantalla de bloqueo. Podés consultarlas al desbloquear Windows."],
  "Consulta de red local":["network","","Al mostrar la conexión, NimboTweaks lee IP y DNS sin contactar al servidor de latencia. Las pruebas manuales siguen disponibles."],
  "Ocultar la conexión a los 15 s":["network","","NimboTweaks vuelve a ocultar IP, DNS y latencia 15 segundos después de mostrarlos."],
  "Prueba TCP extendida":["network","","Amplía la prueba manual de estabilidad de 5 a 10 intentos y muestra la diferencia entre el tiempo mínimo y el máximo."],
  "Conservar registros de diagnóstico":["cleanup","","Excluye archivos .log, .etl y .dmp del análisis y la limpieza de temporales de NimboTweaks."],
  "Conservar instaladores":["cleanup","","Excluye paquetes .msi, .msix, .msp, .cab y ejecutables .exe de la limpieza de temporales."],
  "Conservar archivos comprimidos":["cleanup","","Protege archivos .zip, .7z, .rar, .tar y .gz en la carpeta temporal cuando usás NimboTweaks."],
  "Pantalla en reposo a los 5 minutos en batería":["performance","","Apaga la pantalla tras cinco minutos sin actividad mientras usás batería. No suspende el equipo."],
  "Pantalla en reposo a los 30 minutos conectado":["performance","","Apaga la pantalla tras media hora sin actividad cuando el equipo está conectado a corriente."],
  "Suspender tras 1 hora conectado":["performance","","Suspende el equipo tras una hora sin actividad cuando está conectado a corriente. Guardá el trabajo antes de dejarlo sin supervisión."]
};
Object.assign(newTweaks,{
  'Impulso de CPU al máximo conectado':['gaming','','Deja que el procesador suba de frecuencia sin reservas. Si tu PC ya usa Alto rendimiento, no notarás cambio.'],
  'Sin estacionar núcleos conectado':['gaming','','Mantiene todos los núcleos despiertos; puede reducir tirones en equipos con plan Equilibrado.'],
  'PCI Express sin ahorro conectado':['gaming','','La tarjeta gráfica no baja su enlace para ahorrar. Gasta algo más de energía.'],
  'Refrigeración activa conectado':['gaming','','Sube el ventilador antes de frenar el procesador. Puede hacer más ruido.'],
  'Sin reconocimiento de voz en línea':['privacy','','Apaga el reconocimiento de voz en la nube. El dictado en línea puede dejar de funcionar.'],
  'No enviar datos de escritura':['privacy','','Evita que Windows envíe datos sobre cómo escribes para mejorar el teclado.'],
  'Sin diccionario personal de escritura':['privacy','','Windows deja de aprender de tu texto, tu letra y tus contactos.'],
  'Sin peticiones de opinión':['privacy','','Windows deja de pedirte comentarios.'],
  'Arrastrar ventanas solo con el contorno':['performance','','Al mover una ventana se ve solo su borde. Se aplica al volver a iniciar sesión.'],
  'Menús más rápidos':['performance','','Los menús se abren con menos espera. Se aplica al volver a iniciar sesión.'],
  'Sin vista rápida del escritorio':['system','','Desactiva la vista del escritorio al pasar el ratón por la esquina de la barra.'],
  'Bloq Num activado al iniciar':['system','','Deja el teclado numérico activado al iniciar sesión.'],
  'Barras de desplazamiento siempre visibles':['system','','Las barras de desplazamiento dejan de ocultarse solas.'],
  'Porcentaje de batería en la barra':['system','','Muestra el porcentaje de batería, en las versiones de Windows 11 que lo admiten.']
});
Object.assign(meta,newTweaks);
Object.assign(profileDescriptions,{
  "Perfil Capturas sin audio": "Graba con Game Bar sin sonido ni puntero.",
  "Perfil Escritorio": "Alinea Inicio a la izquierda y simplifica la selección en el Explorador.",
  "Perfil Red": "Consulta local, ocultación automática y diez intentos en la prueba TCP manual.",
  "Perfil Limpieza selectiva": "Protege registros, instaladores y comprimidos para futuras limpiezas. Activar este perfil solo configura exclusiones."
});
const restartTweaks=new Set();
const RESTART_RE=/reinici|volver a iniciar sesión/i;
function restartPending(){try{const saved=JSON.parse(localStorage.getItem('vortex-restart-pending')||'[]');return new Set(Array.isArray(saved)?saved.filter(n=>typeof n==='string'):[]);}catch{return new Set();}}
function setRestartPending(set){localStorage.setItem('vortex-restart-pending',JSON.stringify([...set]));renderRestartReminder();}
function renderRestartReminder(){
  const pending=[...restartPending()];
  let card=$('restart-reminder');
  if(!pending.length){if(card)card.hidden=true;return;}
  if(!card){
    card=document.createElement('div');card.id='restart-reminder';card.className='card warning restart-reminder';
    card.innerHTML='<h3>Ajustes pendientes de reiniciar sesión</h3><p class="muted"></p><div class="actions"><button type="button" class="ack-restart">Ya reinicié sesión</button></div>';
    card.querySelector('.ack-restart').onclick=()=>setRestartPending(new Set());
    $('home')?.prepend(card);
  }
  card.hidden=false;
  card.querySelector('p').textContent=pending.length+' ajuste'+(pending.length>1?'s necesitan':' necesita')+' que reinicies sesión para notarse: '+pending.join(', ')+'.';
}
function impactBadge(assessment){
  const badge=document.createElement('span');
  badge.className='impact impact-'+assessment.level;
  badge.textContent='Impacto '+assessment.level;
  badge.title=assessment.reason;
  badge.tabIndex=0;
  badge.setAttribute('aria-label',badge.textContent+'. '+assessment.reason);
  return badge;
}
function card(name,description,icon,profile,assessment={level:'medio',reason:'Revisa los posibles efectos del cambio.'}){
  const el=document.createElement('article');
  el.className='card tweak';
  el.dataset.impact=assessment.level;
  const badge=document.createElement('span');
  badge.className='icon';
  badge.textContent=icon;
  const heading=document.createElement('h3');
  heading.textContent=name;
  const content=document.createElement('p');
  content.textContent=description;
  const detail=document.createElement('small');
  detail.className='tweak-detail';
  detail.textContent=assessment.irreversible?'Acción irreversible · requiere confirmación':assessment.oneShot?'Acción puntual · se ejecuta una vez':profile?'Perfil combinable · puedes activar varios':'Cambio reversible desde Historial';
  const needsRestart=RESTART_RE.test(description+' '+assessment.reason);
  if(needsRestart&&!profile)restartTweaks.add(name);
  const footer=document.createElement('div');
  footer.className='tweak-footer';
  const button=document.createElement('button');
  button.type='button';
  button.dataset.tweak=name;
  const apply=()=>{
    if(meta[name]?.[0]==='network')hideNetwork();
    return profile?ut.toggleProfile(name):ut.toggleButton(name);
  };
  if(assessment.oneShot){
    button.className='action-once';
    button.textContent='Ejecutar';
    button.onclick=()=>execute(name,apply);
  }else{
    button.className='power-switch';
    button.setAttribute('role','switch');
    button.setAttribute('aria-checked','false');
    button.innerHTML='<span class="switch-track"><span class="switch-thumb"></span></span><span class="switch-label">Apagado</span>';
    button.setAttribute('aria-label',name+': apagado');
    button.onclick=()=>execute(name,apply,button.getAttribute('aria-checked')!=='true');
  }
  footer.append(impactBadge(assessment),button);
  if(needsRestart){
    const restartBadge=document.createElement('span');
    restartBadge.className='restart-flag';
    restartBadge.textContent='↻ Reiniciar sesión';
    restartBadge.title='Este cambio se nota después de cerrar y volver a abrir sesión.';
    footer.append(restartBadge);
  }
  el.append(badge,heading,content,detail,footer);
  return el;
}
async function syncProfiles(){const {active}=await ut.profileState();if($('home-active-count'))$('home-active-count').textContent=new Set(active).size;const featured=featuredProfiles.filter(name=>active.includes(name));if($('optimize-active-count'))$('optimize-active-count').textContent=featured.length+' de '+featuredProfiles.length;if($('optimize-active-names'))$('optimize-active-names').textContent=featured.length?featured.map(name=>name.replace('Perfil ','')).join(' · '):'Todavía no hay perfiles iniciados';document.querySelectorAll('.power-switch').forEach(b=>{const on=active.includes(b.dataset.tweak);b.setAttribute('aria-checked',String(on));b.setAttribute('aria-label',b.dataset.tweak+': '+(on?'encendido':'apagado'));b.querySelector('.switch-label').textContent=on?'Encendido':'Apagado';const card=b.closest('.tweak');card.classList.toggle('is-on',on);const start=card.querySelector('.profile-start');if(start){start.textContent=on?'Ver ajustes':'Iniciar';start.setAttribute('aria-label',start.textContent+': '+b.dataset.tweak);}});}
function showProfileResults(card,results){
  const status=card.querySelector('.profile-result');
  const failed=results.filter(result=>!result.ok).length;
  status.textContent=results.length?`${results.length-failed} aplicados · ${failed} fallidos`:'Sin resultados de aplicación';
  status.classList.toggle('has-failures',failed>0||!results.length);
  const details=card.querySelector('.profile-result-details');
  details.querySelector('ul').replaceChildren(...results.map(result=>row(`${result.ok?'Aplicado':'Fallido'} · ${result.label}${result.note?' — '+result.note:''}`)));
  details.hidden=!results.length;
  details.open=failed>0;
}
async function execute(name,fn,requestedState){$('activity').dataset.started='1';$('activity').hidden=false;$('activity-title').textContent=name;$('out').replaceChildren();$('bar').value=0;$('cancel').disabled=false;document.querySelectorAll('.tweak button').forEach(b=>b.disabled=true);
  let succeeded=false;
  try{
    const response=await fn();
    const results=response.results||[];
    succeeded=results.length>0&&results.every(result=>result.ok);
    $('out').replaceChildren(...results.map(r=>row(`${r.ok?'✓':'✕'} ${r.label}${r.note?' — '+r.note:''}`)));
    const failed=results.filter(result=>!result.ok).length;
    const profileCard=[...$('profile-grid').children].find(card=>card.querySelector('.power-switch')?.dataset.tweak===name);
    if(profileCard&&requestedState===true){
      showProfileResults(profileCard,results);
    }
    if(results.length){
      const state=await ut.profileState();
      const title=failed?'Revisar cambios':requestedState===false?'Ajuste desactivado':requestedState===true&&state.active.includes(name)?'Ajuste activado':'Acción completada';
      const details=results.slice(0,2).map(result=>result.label+(result.note?' · '+result.note:'')).join(' · ');
      const detail=name+' · '+results.filter(result=>result.ok).length+'/'+results.length+' correctos'+(details?'\n'+details:'')+(failed?' · Revisa el historial.':'');
      toast(detail,title,failed?'warning':'success');
    }else toast(response.message||'No se aplicaron cambios.',name);
    $('bar').value=results.length?1:0;
  }
  catch(e){const profileCard=[...$('profile-grid').children].find(card=>card.querySelector('.power-switch')?.dataset.tweak===name);if(profileCard&&requestedState===true){const status=profileCard.querySelector('.profile-result');status.textContent='No se pudo confirmar la aplicación: '+e.message;status.classList.add('has-failures');}toast('No se pudo completar: '+e.message);$('out').append(row('Error: '+e.message));}
  finally{
    $('cancel').disabled=true;document.querySelectorAll('.tweak button').forEach(b=>b.disabled=b.dataset.unavailable==='true');syncProfiles().catch(e=>toast(e.message));
    if(succeeded&&requestedState!==undefined&&restartTweaks.has(name)){
      const pending=restartPending();
      requestedState?pending.add(name):pending.delete(name);
      setRestartPending(pending);
    }
  }
}
ut.onProfilesChanged?.(()=>syncProfiles().catch(e=>toast(e.message)));
ut.onProgress(p=>{$('bar').value=p.total?p.done/p.total:0;});
function createTweakToolbar(id){
  const section=$(id);
  const grid=$(id+'-grid');
  const toolbar=document.createElement('div');
  toolbar.className='tweak-toolbar';
  toolbar.innerHTML=`<input type="search" placeholder="Buscar ajustes…" aria-label="Buscar ajustes">
    <button type="button" class="filter-new" aria-pressed="false">Nuevos</button>
    <button type="button" class="filter-favorites" aria-pressed="false">Favoritos</button>
    <select aria-label="Filtrar por impacto">
      <option value="todos">Todos los impactos</option>
      <option value="bajo">Impacto bajo</option>
      <option value="medio">Impacto medio</option>
      <option value="alto">Impacto alto</option>
    </select>
    <button type="button" class="sort-tweaks">Ordenar A–Z</button>
    <span class="tweak-count" role="status" aria-live="polite"></span>`;
  const search=toolbar.querySelector('input');
  const filter=toolbar.querySelector('select');
  const latest=toolbar.querySelector('.filter-new');
  const favorites=toolbar.querySelector('.filter-favorites');
  const countLabel=toolbar.querySelector('.tweak-count');
  const empty=document.createElement('p');
  empty.textContent='Sin resultados';
  empty.hidden=true;
  grid.after(empty);
  function applyFilter(){
    const query=search.value.trim().toLocaleLowerCase();
    const onlyNew=latest.getAttribute('aria-pressed')==='true';
    const onlyFavorites=favorites.getAttribute('aria-pressed')==='true';
    let count=0;
    for(const item of grid.children){
      item.hidden=(onlyNew&&!item.classList.contains('new-tweak'))||
        (onlyFavorites&&!item.querySelector('.favorite-toggle.is-favorite'))||
        (filter.value!=='todos'&&item.dataset.impact!==filter.value)||
        !item.textContent.toLocaleLowerCase().includes(query);
      if(!item.hidden)count++;
    }
    empty.hidden=count>0;
    countLabel.textContent=count+' de '+grid.children.length+' ajustes';
  }
  search.oninput=applyFilter;
  filter.onchange=applyFilter;
  latest.onclick=()=>{
    latest.setAttribute('aria-pressed',String(latest.getAttribute('aria-pressed')!=='true'));
    applyFilter();
  };
  favorites.onclick=()=>{
    favorites.setAttribute('aria-pressed',String(favorites.getAttribute('aria-pressed')!=='true'));
    applyFilter();
  };
  grid.addEventListener('favorites-changed',applyFilter);
  toolbar.querySelector('.sort-tweaks').onclick=()=>{
    const title=item=>item.querySelector('h3').textContent;
    const sorted=[...grid.children].sort((a,b)=>title(a).localeCompare(title(b),'es'));
    grid.append(...sorted);
  };
  section.querySelector('.intro').after(toolbar);
  applyFilter();
}

ut.catalog().then(async catalog=>{
    Object.assign(meta,catalog.meta);
  $('app-version').textContent='v'+catalog.version;
  for(const name of new Set([...featuredProfiles.filter(name=>catalog.profiles.includes(name)),...catalog.profiles])){
    const profile=card(name,profileDescriptions[name]||'',profileIcon(name),true,catalog.impacts?.[name]);
    const actions=catalog.profileActions?.[name];
    const preview=document.createElement('details');
    preview.className='profile-actions';
    const summary=document.createElement('summary');
    summary.textContent=Array.isArray(actions)?`Ver acciones incluidas (${actions.length})`:'Acciones no disponibles';
    const list=document.createElement('ul');
    if(Array.isArray(actions))list.replaceChildren(...actions.map(title=>row(title)));
    preview.append(summary,list);
    const status=document.createElement('p');
    status.className='profile-result';
    status.setAttribute('role','status');
    const details=document.createElement('details');
    details.className='profile-result-details profile-actions';
    details.hidden=true;
    const resultSummary=document.createElement('summary');
    resultSummary.textContent='Resultados de la última aplicación';
    details.append(resultSummary,document.createElement('ul'));
    profile.querySelector('p').after(preview,status,details);
    const start=document.createElement('button');
    start.type='button';
    start.className='profile-start';
    start.textContent='Iniciar';
    start.onclick=async()=>{
      if((await ut.profileState()).active.includes(name)){
        preview.open=true;
        preview.scrollIntoView({block:'nearest'});
        summary.tabIndex=-1;
        summary.focus({preventScroll:true});
        return;
      }
      if(!preview.open){
        preview.open=true;
        start.textContent='Aplicar perfil';
        preview.scrollIntoView({block:'nearest'});
        summary.tabIndex=-1;
        summary.focus({preventScroll:true});
        return;
      }
      await execute(name,()=>ut.toggleProfile(name),true);
    };
    preview.addEventListener('toggle',()=>{if(!preview.open&&start.textContent==='Aplicar perfil')start.textContent='Iniciar';});
    preview.addEventListener('toggle',async()=>{
      if(!preview.open)return;
      const states={change:'Cambiará',same:'Ya está así',run:'Se ejecutará',unknown:'No se pudo comprobar'};
      try{
        const results=await ut.previewProfile(name);
        list.replaceChildren(...results.map(({label,state})=>row(states[state]+' · '+label)));
      }catch{summary.textContent=`Ver acciones incluidas (${actions?.length??0}) · sin vista previa`;}
    });
    // Los perfiles de una sola acción no tienen interruptor: se quita "Ejecutar" para que pasen por la vista previa.
    profile.querySelector('.action-once')?.remove();
    const power=profile.querySelector('.power-switch');
    if(power)power.onclick=async()=>{
      if((await ut.profileState()).active.includes(name))await execute(name,()=>ut.toggleProfile(name),false);
      else start.click();
    };
    if(!Array.isArray(actions)||!actions.length){
      for(const control of [start,power].filter(Boolean)){control.disabled=true;control.dataset.unavailable='true';}
    }
    profile.querySelector('.tweak-footer').prepend(start);
    $('profile-grid').append(profile);
  }
  const categories={gaming:'\uE7FC',performance:'\uE9D9',network:'\uE701',privacy:'\uE72E',system:'\uE770',cleanup:'\uE74D'};
  const isNew=name=>Object.hasOwn(newTweaks,name);
  for(const name of [...catalog.buttons].sort((a,b)=>Number(isNew(b))-Number(isNew(a)))){
    const [category,icon,description]=meta[name];
    // Un ajuste nuevo sin icono propio usa el de su categoría.
    const element=card(name,description,(isNew(name)&&icon)||categories[category],false,catalog.impacts?.[name]);
    const iconElement=element.querySelector('.icon');
    iconElement.setAttribute('aria-hidden','true');
    const heading=element.querySelector('h3');
    const title=document.createElement('div');
    title.className='tweak-title';
    heading.before(title);
    title.append(iconElement,heading);
    if(isNew(name)){
      element.classList.add('new-tweak');
      const label=document.createElement('span');
      label.className='new-label';
      label.textContent='Nuevo';
      title.append(label);
    }
    if(catalog.unavailable?.includes(name)){
      const button=element.querySelector('.power-switch');
      button.disabled=true;
      button.dataset.unavailable='true';
      button.title='Requiere Windows Pro, Enterprise o Education';
      element.querySelector('.tweak-detail').textContent='Requiere una edición compatible de Windows';
    }
    $(category+'-grid').append(element);
  }
  for(const id of Object.keys(categories))createTweakToolbar(id);
  await syncProfiles();
}).catch(error=>toast(error.message));
const titles={appoptimizer:['OPTIMIZADOR','Optimiza tus apps'],home:['RESUMEN','Tu equipo, de un vistazo'],gaming:['GAMING','Ajustes para jugar'],performance:['RENDIMIENTO','Controla la energía'],system:['SISTEMA','Ajustes del sistema'],privacy:['PRIVACIDAD','Toma el control'],network:['RED','Conectividad y diagnóstico'],cleanup:['LIMPIEZA','Mantenimiento rápido'],startup:['INICIO','Programas de inicio'],mem:['PROCESOS','Uso de memoria'],log:['HISTORIAL','Actividad reciente']};
const usage={cpu:[],ram:[]};
let metricMode='cpu';
let hourMode=false;
function drawUsage(){
  const canvas=$('usage-chart');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const values=usage[metricMode];
  if(!w||!h||!values.length)return;
  const ctx=canvas.getContext('2d'),scale=devicePixelRatio||1;
  canvas.width=Math.round(w*scale);
  canvas.height=Math.round(h*scale);
  ctx.scale(scale,scale);
  const styles=getComputedStyle(canvas);
  const color=styles.getPropertyValue(metricMode==='cpu'?'--ink-accent':'--success').trim();
  const top=14,bottom=h-15,left=46,right=w-10;
  const y=value=>bottom-(bottom-top)*Math.min(100,Math.max(0,value))/100;
  ctx.font='12px Segoe UI';
  ctx.fillStyle=styles.getPropertyValue('--muted').trim();
  ctx.strokeStyle=styles.getPropertyValue('--line').trim();
  ctx.setLineDash([4,5]);
  for(const percent of [0,25,50,75,100]){
    ctx.fillText(percent+'%',0,y(percent)+4);
    ctx.beginPath();
    ctx.moveTo(left,y(percent));
    ctx.lineTo(right,y(percent));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const span=hourMode?59:29;
  const first=right-(values.length-1)*(right-left)/span;
  const current=values.at(-1);
  ctx.beginPath();
  values.forEach((value,i)=>ctx.lineTo(first+i*(right-left)/span,y(value)));
  ctx.strokeStyle=color;
  ctx.lineWidth=2.5;
  ctx.lineJoin='round';
  ctx.stroke();
  ctx.lineTo(right,bottom);
  ctx.lineTo(first,bottom);
  const area=ctx.createLinearGradient(0,top,0,bottom);
  area.addColorStop(0,color);
  area.addColorStop(1,'transparent');
  ctx.globalAlpha=.28;
  ctx.fillStyle=area;
  ctx.fill();
  ctx.globalAlpha=1;
  ctx.beginPath();
  ctx.arc(right,y(current),4,0,2*Math.PI);
  ctx.fillStyle=color;
  ctx.fill();
  $('metric-now').textContent=current+'%';
  $('metric-average').textContent=Math.round(values.reduce((sum,value)=>sum+value,0)/values.length)+'%';
  $('metric-peak').textContent=Math.max(...values)+'%';
}
new ResizeObserver(drawUsage).observe($('usage-chart'));
const rangeButton=document.createElement('button');
rangeButton.type='button';
rangeButton.id='chart-range';
rangeButton.textContent='Ver última hora';
rangeButton.onclick=()=>{hourMode=!hourMode;rangeButton.textContent=hourMode?'Ver en vivo':'Ver última hora';stats().catch(e=>toast(e.message));};
$('usage-chart').before(rangeButton);
function showComponents(c){$('components-list').replaceChildren(...[['Procesador',c.cpu],['Núcleos',String(c.cores)],['Memoria RAM',c.ramGB+' GB'],['GPU',c.gpu||'No disponible'],['Temperatura',c.temperature||'No disponible'],['Arquitectura',c.arch],['Plataforma',c.platform]].map(([k,v])=>{const d=document.createElement('div');d.className='component-row';d.innerHTML='<span>'+k+'</span><strong></strong>';d.querySelector('strong').textContent=v;return d;}));}
async function stats(){
  const s=await ut.stats();
  profileStats=s;
  if(!visibleUi())return;
  if(!$('profile-overlay').hidden)renderProfileStats();
  $('score').textContent=s.score+'%';
  $('ring').style.setProperty('--p',s.score);
  $('state').textContent=s.score>80?'Tu equipo va bien':s.score>50?'Hay margen de mejora':'El equipo está exigido';
  $('cpu').textContent=s.cpu+' %';
  $('ram').textContent=s.ram+' %';
  $('disk').textContent=s.freeGB+' GB';
  $('up').textContent=s.uptimeH+' h';
  $('info').textContent=document.body.classList.contains('streamer-mode')?'Información del equipo oculta.':s.info;
  const points=hourMode?s.hour:s.history;
  if(Array.isArray(points)&&points.length){
    for(const metric of ['cpu','ram']){
      usage[metric]=points.map(point=>point[metric]).slice(hourMode?-60:-30);
    }
  }
  if(!$('home').hidden){drawUsage();showComponents(s.components);}
  healthAlerts();
}
async function processes(){$('procs').replaceChildren(...(await ut.processes()).map(p=>{const b=document.createElement('button');b.textContent='Cerrar';b.onclick=async()=>{b.disabled=true;try{toast((await ut.close(p.pid)).message);await processes();}catch(e){toast(e.message);}finally{b.disabled=false;}};return row(`${p.name} · ${p.mb} MB`,b);}));}
let networkRequest = 0;
let networkTimer;
function hideNetwork(){
  clearTimeout(networkTimer);
  networkRequest++;
  $('netinfo').textContent='IP local, DNS y latencia ocultos.';
  $('network-show').setAttribute('aria-pressed','false');
  $('network-hide').setAttribute('aria-pressed','true');
}
async function network(){
  hideNetwork();
}
$('network-hide').onclick=hideNetwork;
$('network-show').onclick=async()=>{
  if(document.body.classList.contains('streamer-mode')) return;
  clearTimeout(networkTimer);
  const request=++networkRequest;
  $('network-show').setAttribute('aria-pressed','true');
  $('network-hide').setAttribute('aria-pressed','false');
  $('netinfo').textContent='Consultando conexión…';
  try{
    const n=await ut.network();
    if(request!==networkRequest) return;
    const latency=n.localOnly?'':(' · Latencia: '+(n.ms==null?'sin conexión':n.ms+' ms'));
    $('netinfo').textContent='IP local: '+n.ip+' · DNS: '+n.dns+latency;
    if(n.hideSoon)networkTimer=setTimeout(()=>{
      if(request===networkRequest)hideNetwork();
    },15000);
  }catch{
    if(request===networkRequest) $('netinfo').textContent='No se pudieron consultar los datos de conexión.';
  }
};
let historyRows=[];
// shortcut: busca palabras de fallo en el texto libre del historial; un resultado futuro que diga "sin errores" se marcaria mal, sube si pasa.
const HIST_FAIL_RE=/fall[oó]|error|no se pud(o|ieron)/i;
async function history(){const h=await ut.history();historyRows=h;let search=$('history-search');if(!search){search=document.createElement('input');search.id='history-search';search.type='search';search.placeholder='Buscar en el historial…';search.setAttribute('aria-label','Buscar en el historial');search.style.cssText='width:100%;margin:0 0 12px;background:#0b1421;border:1px solid #344969;border-radius:9px;color:#edf3fc;padding:10px 13px;font:inherit';$('hist').before(search);search.oninput=()=>renderHistory(search.value,$('history-errors-only').checked);const errOnly=document.createElement('label');errOnly.style.cssText='display:flex;align-items:center;gap:6px;margin:0 0 12px;color:var(--muted);font-size:12px';errOnly.innerHTML='<input type="checkbox" id="history-errors-only"> Solo errores';search.after(errOnly);$('history-errors-only').onchange=()=>renderHistory(search.value,$('history-errors-only').checked);}renderHistory(search.value,$('history-errors-only').checked);}
function renderHistory(query='',errOnly=false){const q=query.toLocaleLowerCase();const rows=historyRows.filter(x=>`${x.action} ${x.result}`.toLocaleLowerCase().includes(q)).filter(x=>!errOnly||HIST_FAIL_RE.test(x.result));$('hist').replaceChildren(...(rows.length?rows.map(x=>{const li=row(`${new Date(x.date).toLocaleString('es')}: ${x.action}. ${x.result}`);li.className=HIST_FAIL_RE.test(x.result)?'hist-fail':'hist-ok';return li;}):[row(q||errOnly?'No hay coincidencias.':'Aún no hay acciones registradas.')]));}
async function startupItems(){const items=await ut.startupList();$('startup-list').replaceChildren(...(items.length?items.map(item=>{const b=document.createElement('button');b.textContent=item.enabled?'Desactivar':'Activar';b.onclick=async()=>{b.disabled=true;try{const result=await ut.startupToggle(item.name);toast(`${result.name}: ${result.enabled?'activado':'desactivado'} para el próximo inicio de sesión.`);await startupItems();}catch(e){toast(e.message);b.disabled=false;}};return row(item.name+' · '+(item.enabled?'Activo':'Desactivado'),b);}):[row('No se encontraron aplicaciones en el inicio de tu usuario.')]));}
async function checkPc(){const s=await ut.stats();const advice=[];if(s.cpu>80)advice.push('CPU alta: cierra programas que no uses antes de jugar.');if(s.ram>85)advice.push('Memoria alta: revisa Procesos o libera RAM.');if(s.freeGB<20)advice.push('Poco espacio libre: revisa Limpieza.');if(!advice.length)advice.push('No se encontraron señales básicas de saturación.');$('check-list').replaceChildren(row(`CPU: ${s.cpu}%`),row(`Memoria: ${s.ram}%`),row(`Disco libre: ${s.freeGB} GB`),row(`Tiempo encendido: ${s.uptimeH} h`),row(s.score>70?'Estado general: correcto':'Estado general: revisar'),...advice.map(x=>row('Recomendación: '+x)));}
function formatAppSize(sizeKB) {
  const size = Number(sizeKB);
  if (!Number.isFinite(size) || size <= 0) return "Tamaño no disponible";
  const unit = size >= 1024 * 1024 ? "GB" : size >= 1024 ? "MB" : "KB";
  const divisor = unit === "GB" ? 1024 * 1024 : unit === "MB" ? 1024 : 1;
  return "≈ " + new Intl.NumberFormat("es", {maximumFractionDigits: 1}).format(size / divisor) + " " + unit;
}
async function installedApps(){const apps=await ut.installedApps();const list=$("apps-list");list.classList.add("app-card-list");list.replaceChildren(...(apps.length?apps.map(a=>{const item=document.createElement("li");item.className="installed-app-card";item.dataset.name=a.name;item.dataset.size=Number(a.sizeKB)||0;const logo=document.createElement("div");logo.className="app-logo";const image=document.createElement("img");image.src=a.icon||"assets/app-logos/default.svg";image.onerror=()=>{image.onerror=null;image.src="assets/app-logos/default.svg";};image.alt="Logo de "+a.name;logo.append(image);const info=document.createElement("div");info.className="app-meta";const title=document.createElement("strong");title.textContent=a.name;const detail=document.createElement("span");detail.textContent=`${a.publisher||"Editor desconocido"}${a.version?" · v"+a.version:""}`;const size=document.createElement("span");size.className="app-size";size.textContent=formatAppSize(a.sizeKB);size.title="Tamaño estimado registrado por Windows";info.append(title,detail,size);const b=document.createElement("button");b.className="danger-button";b.textContent="Desinstalar";b.onclick=async()=>{b.disabled=true;try{toast((await ut.uninstallApp(a)).message);setTimeout(()=>installedApps().catch(e=>toast(e.message)),1000);}catch(e){toast(e.message);}finally{b.disabled=false;}};item.append(logo,info,b);return item;}):[row("No se encontraron aplicaciones registradas.")]));filterInstalledApps();}async function appOptimizer(){const grid=$('appoptimizer-grid');if(grid.children.length)return;const names=await ut.appCatalog();for(const name of names){const card=document.createElement('article');card.className='card tweak';const h=document.createElement('h3');h.textContent=name;const p=document.createElement('p');p.textContent='Cambia temporalmente la prioridad mientras está abierta y permite restaurarla.';const actions=document.createElement('div');actions.className='actions';const b=document.createElement('button');b.textContent='Optimizar';b.onclick=async()=>{b.disabled=true;try{toast((await ut.optimizeApp(name)).message);}catch(e){toast(e.message);}finally{b.disabled=false;}};const restore=document.createElement('button');restore.textContent='Restaurar';restore.onclick=async()=>{restore.disabled=true;try{toast((await ut.restoreAppPriority(name)).message);}catch(e){toast(e.message);}finally{restore.disabled=false;}};actions.append(b,restore);card.dataset.impact='medio';card.append(h,p,impactBadge({level:'medio',reason:'Aumentar temporalmente la prioridad puede reducir recursos disponibles para otras aplicaciones.'}),actions);grid.append(card);}}
const loaders={home:stats,network:network,startup:startupItems,mem:processes,log:history,check:checkPc,uninstall:installedApps,appoptimizer:async()=>{await appOptimizer();if(!$('detect-apps')){const b=document.createElement('button');b.id='detect-apps';b.className='primary';b.textContent='Detectar apps abiertas';b.onclick=async()=>{b.disabled=true;try{const found=await ut.detectApps();toast(found.length?'Abiertas: '+found.join(', '):'No se detectaron apps compatibles abiertas.');}catch(e){toast(e.message);}finally{b.disabled=false;}};$('appoptimizer').querySelector('.intro').after(b);}}};
const groups={performance:[['performance','Rendimiento'],['mem','Procesos'],['appoptimizer','Optimizador de apps']],network:[['network','Red y Wi-Fi'],['cleanup','Almacenamiento y limpieza']],system:[['system','Windows'],['privacy','Privacidad'],['startup','Inicio de Windows'],['log','Historial']],gaming:[['gaming','Modo juego'],['appoptimizer','Optimizador de apps']],tools:[['check','Chequeo de PC'],['uninstall','Desinstalar aplicaciones']]};
titles.check=['DIAGNÓSTICO','Panel profesional'];titles.uninstall=['APLICACIONES','Desinstalar aplicaciones'];
titles.plans=['NIMBOTWEAKS','Planes y ayuda'];
titles.settings=['NIMBOTWEAKS','Configuración'];
function openPlanSection(group,section){
  document.querySelector('.sidebar [data-v="optimize"]').click();
  showGroup(group);
  showSection(section);
}
$('plans-profiles').onclick=()=>{document.querySelector('[data-v=home]').click();openOptimization();};
$('plans-history').onclick=()=>openPlanSection('system','log');
function showSection(id){
  hideNetwork();
  document.querySelector('main').scrollTop=0;
  document.querySelector('main').classList.toggle('is-home',id==='home');
  $('activity').hidden=id==='plans'||!$('activity').dataset.started;
  document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==id);$('breadcrumb').textContent=titles[id][0];$('page-title').textContent=titles[id][1];document.querySelectorAll('#category-sub button').forEach(b=>b.classList.toggle('on',b.dataset.section===id));if(loaders[id])loaders[id]().catch(e=>toast(e.message));}
function showGroup(group){document.querySelectorAll('.category-main button').forEach(b=>b.classList.toggle('on',b.dataset.group===group));$('category-sub').replaceChildren(...groups[group].map(([id,label])=>{const b=document.createElement('button');b.type='button';b.dataset.section=id;b.textContent=label;b.onclick=()=>showSection(id);return b;}));showSection(groups[group][0][0]);}
document.querySelectorAll('.category-main button').forEach(b=>b.onclick=()=>showGroup(b.dataset.group));
document.querySelectorAll('.sidebar nav button[data-v]').forEach(b=>b.onclick=()=>{document.querySelectorAll('.sidebar nav button').forEach(x=>x.classList.toggle('on',x===b));const id=b.dataset.v;const optimize=id==='optimize';$('category-tabs').hidden=!optimize;if(optimize)showGroup('performance');else showSection(id);});
$('scan').onclick=async()=>{const b=$('scan');b.disabled=true;$('result').textContent='Analizando…';try{const s=await ut.scan();$('result').textContent=`${s.count} archivos temporales de más de 24 h · ${s.mb} MB · ${s.dir}`;}catch(e){toast(e.message);}finally{b.disabled=false;}};
$('release-ram').onclick=async()=>{const b=$('release-ram');b.disabled=true;try{const result=await ut.releaseRam();$('result').textContent=result.message;toast(result.message,'Liberación de RAM',result.releasedBytes>0?'success':'info');await stats();}catch(e){toast(e.message,'Error al liberar RAM','warning');}finally{b.disabled=false;}};
function ensureAutomaticRam(){
  const controls=document.createElement('div');
  controls.className='ram-auto-controls';
  controls.innerHTML='<button type="button" id="ram-auto-toggle" role="switch" aria-checked="false" aria-label="RAM automática" title="RAM automática"><span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span></button><select id="ram-auto-interval" aria-label="Intervalo de liberación automática"><option value="1">1 min</option><option value="2" selected>2 min</option></select><select id="ram-auto-threshold" aria-label="Modo de liberación automática"><option value="0">Por tiempo</option><option value="50">Al llegar al 50 %</option><option value="60">Al llegar al 60 %</option><option value="70">Al llegar al 70 %</option><option value="80">Al llegar al 80 %</option><option value="90">Al llegar al 90 %</option></select><span id="ram-auto-status" role="status">Desactivada</span>';
  $('release-ram').after(controls);
  const toggle=$('ram-auto-toggle');
  const interval=$('ram-auto-interval');
  const threshold=$('ram-auto-threshold');
  let lastAutomaticNotice=0;
  function render(state){
    toggle.setAttribute('aria-checked',String(state.enabled));
    toggle.title=state.enabled?'Desactivar RAM automática':'Activar RAM automática';
    interval.value=String(state.minutes);
    threshold.value=String(state.threshold);
    const remaining=Math.max(0,Math.ceil((state.next-Date.now())/1000));
    $('ram-auto-status').textContent=state.running?'Liberando RAM…':state.enabled?(state.threshold?'Vigilando RAM ≥ '+state.threshold+' %':'Próxima: '+remaining+' s'):'Desactivada';
    $('ram-auto-status').title=state.lastMessage||'';
    if(state.automaticCount>lastAutomaticNotice){
      lastAutomaticNotice=state.automaticCount;
      toast(state.automaticMessage,'RAM automática',state.automaticMessage.startsWith('Error:')?'warning':'info');
    }
  }
  async function configure(enabled){
    toggle.disabled=true;
    interval.disabled=true;
    threshold.disabled=true;
    try{const state=await ut.ramAutoSet({enabled,minutes:Number(interval.value),threshold:Number(threshold.value)});render(state);toast(state.enabled?(state.threshold?'Al alcanzar el '+state.threshold+' % de RAM':'Cada '+state.minutes+' min'):'La limpieza programada se detuvo.',state.enabled?'RAM automática activada':'RAM automática desactivada',state.enabled?'success':'info');}
    catch(error){toast(error.message);}
    finally{toggle.disabled=false;interval.disabled=false;threshold.disabled=false;}
  }
  toggle.onclick=()=>configure(toggle.getAttribute('aria-checked')!=='true');
  interval.onchange=()=>configure(toggle.getAttribute('aria-checked')==='true');
  threshold.onchange=()=>configure(toggle.getAttribute('aria-checked')==='true');
  const refresh=()=>{if(visibleUi()&&!toggle.disabled)ut.ramAutoState().then(state=>{if(visibleUi()&&!toggle.disabled)render(state);}).catch(()=>{});};
  refresh();
  setInterval(refresh,1000);
}
ensureAutomaticRam();
$('backup').onclick=async()=>{const b=$('backup');b.disabled=true;try{$('result').textContent=(await ut.backup()).message;}catch(e){toast(e.message);}finally{b.disabled=false;}};$('clean').onclick=async()=>{const b=$('clean');b.disabled=true;try{$('result').textContent=(await ut.clean()).message;await stats();}catch(e){toast(e.message);}finally{b.disabled=false;}};
document.querySelectorAll('.metric-tabs button').forEach(b=>b.onclick=()=>{metricMode=b.dataset.metric;document.querySelectorAll('.metric-tabs button').forEach(x=>x.classList.toggle('on',x===b));drawUsage();});
$('restore-backup').onclick=()=>execute('Restaurar copia externa',ut.restoreBackup);
$('reload').onclick=()=>processes().catch(e=>toast(e.message));
$('startup-reload').onclick=()=>startupItems().catch(e=>toast(e.message));
$('export').onclick=async()=>{try{toast((await ut.export()).message);}catch(e){toast(e.message);}};
$('cancel').onclick=()=>ut.cancel();$('undo').onclick=()=>execute('Deshacer último cambio',ut.undo);$('restore').onclick=()=>execute('Restaurar ajustes guardados',ut.restore);
const anim=$('anim');try{const saved=localStorage.getItem('anim');anim.checked=saved===null?!matchMedia('(prefers-reduced-motion: reduce)').matches:saved==='1';}catch{}function motion(){document.body.classList.toggle('no-motion',!anim.checked);}anim.onchange=()=>{try{localStorage.setItem('anim',anim.checked?'1':'0');}catch{}motion();};motion();
document.addEventListener('click',event=>{
  if(document.body.classList.contains('no-motion'))return;
  const ripple=document.createElement('span');
  ripple.className='click-ripple';
  ripple.style.left=event.clientX+'px';
  ripple.style.top=event.clientY+'px';
  document.body.append(ripple);
  ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});
  if(event.target.closest('.tweak')){const tweak=event.target.closest('.tweak');tweak.classList.remove('clicked');void tweak.offsetWidth;tweak.classList.add('clicked');tweak.addEventListener('animationend',()=>tweak.classList.remove('clicked'),{once:true});}
});
function profileIcon(name){
  const icons={'Perfil Gaming':'◎','Perfil Streaming':'▣','Perfil Trabajo':'▤','Perfil Ahorro de energía':'◴','Perfil Máximo rendimiento':'⚡','Perfil Equilibrado':'◐','Perfil Privacidad':'◇','Perfil Limpieza segura':'✧','Perfil Notebook seguro':'▱'};
  return icons[name]||'◇';
}
function createOptimizationDialog(){
  const dialog=document.createElement('dialog');
  dialog.id='home-optimize';
  dialog.className='optimization-dialog';
  dialog.setAttribute('aria-labelledby','optimization-title');
  dialog.setAttribute('aria-describedby','optimization-description');
  dialog.innerHTML='<div class="optimization-panel"><header class="optimization-heading"><div><small>PERFILES NIMBOTWEAKS</small><h2 id="optimization-title">Optimizar tu PC</h2><p id="optimization-description">Elige Gaming, Streaming o Notebook. Puedes desactivar cada perfil después.</p></div><button type="button" id="optimization-close" aria-label="Cerrar optimización">×</button></header><div class="optimization-summary"><div class="optimization-state"><div><strong id="optimize-active-count">0 de 3</strong><span> perfiles en uso</span></div><p id="optimize-active-names">Todavía no hay perfiles iniciados</p></div><div class="optimization-tools"><button type="button" id="optimization-history">Ver historial</button><button type="button" id="optimization-backup">Guardar copia de ajustes</button></div></div><div class="grid profile-home-grid" id="profile-grid"></div></div>';
  document.querySelector('#home .dashboard-grid').after(dialog);
  $('optimization-close').onclick=()=>dialog.close();
  $('optimization-backup').onclick=async()=>{try{toast((await ut.backup()).message,'Backup');}catch(error){toast(error.message,'Backup','warning');}};
  $('optimization-history').onclick=()=>{dialog.close();openPlanSection('system','log');};
  dialog.addEventListener('close',()=>document.body.append($('toast')));
  dialog.onclick=event=>{if(event.target===dialog)dialog.close();};
}
function openOptimization(){
  const dialog=$('home-optimize');
  if(dialog.open)return;
  $('global-search').value='';
  $('global-search').dispatchEvent(new Event('input'));
  dialog.showModal();
  $('optimization-close').focus();
  dialog.append($('toast'));
  syncProfiles().catch(error=>toast(error.message));
}
function ensureHomeTools(){const info=document.querySelector('#home .info');if(!info||document.querySelector('#global-search'))return;const actions=document.createElement('div');actions.className='actions';const search=document.createElement('input');search.id='global-search';search.type='search';search.placeholder='Buscar cualquier tweak…';search.setAttribute('aria-label','Buscar cualquier tweak');const recommend=document.createElement('button');recommend.id='recommend';recommend.textContent='Recomendaciones';actions.append(search,recommend);info.append(actions);  const results=document.createElement('div');
  results.className='search-results';
  results.hidden=true;
  search.after(results);
  search.oninput=()=>{
    const query=search.value.trim().toLocaleLowerCase();
    results.hidden=!query;
    results.replaceChildren();
    if(!query)return;
    for(const section of ['performance','gaming','system','privacy','network','cleanup']){
      for(const card of $(section+'-grid').querySelectorAll('.tweak')){
        if(!card.textContent.toLocaleLowerCase().includes(query))continue;
        const button=document.createElement('button');
        button.type='button';
        button.textContent=card.querySelector('h3').textContent;
        button.onclick=()=>{
          const group=Object.keys(groups).find(key=>groups[key].some(([id])=>id===section));
          search.value='';
          results.hidden=true;
          openPlanSection(group,section);
          const toolbar=$(section).querySelector('.tweak-toolbar');
          toolbar.querySelector('select').value='todos';
          toolbar.querySelector('.filter-new').setAttribute('aria-pressed','false');
          const local=toolbar.querySelector('input');
          local.value='';
          local.dispatchEvent(new Event('input'));
          card.scrollIntoView({block:'center'});
          card.querySelector('.power-switch,.action-once')?.focus({preventScroll:true});
        };
        results.append(button);
      }
    }
    if(!results.childElementCount)results.textContent='Sin resultados';
  };
  search.onfocus=()=>search.oninput();
  document.addEventListener('focusout',event=>{
    if(!search.parentElement.contains(event.target))return;
    if(!search.parentElement.contains(event.relatedTarget))results.hidden=true;
  });
  search.onkeydown=event=>{
    if(event.key==='Escape')results.hidden=true;
    if(event.key==='Enter'&&!results.hidden)results.querySelector('button')?.click();
  };
  recommend.onclick=async()=>{const s=await ut.stats();const advice=[];if(s.ram>80)advice.push('liberar RAM y revisar Procesos');if(s.cpu>75)advice.push('cerrar apps pesadas antes de jugar');if(s.freeGB<25)advice.push('limpiar temporales');if(!advice.length)advice.push('Perfil Equilibrado');toast('Para tu PC: '+advice.join(' · '));};createOptimizationDialog();}
function favoriteNames(){try{const saved=JSON.parse(localStorage.getItem('vortex-favorites')||'[]');return new Set(Array.isArray(saved)?saved.filter(name=>typeof name==='string'):[]);}catch{return new Set();}}
function addFavorites(){const selected=favoriteNames();document.querySelectorAll('.tweak').forEach(card=>{const name=card.querySelector('h3')?.textContent;if(!name)return;let button=card.querySelector('.favorite-toggle');if(!button){const footer=card.querySelector('.tweak-footer');if(!footer)return;button=document.createElement('button');button.className='favorite-toggle';button.type='button';button.onclick=()=>{const next=favoriteNames();next.has(name)?next.delete(name):next.add(name);localStorage.setItem('vortex-favorites',JSON.stringify([...next]));addFavorites();};footer.prepend(button);}const active=selected.has(name);button.textContent=active?'★':'☆';button.title=active?'Quitar de favoritos':'Añadir a favoritos';button.setAttribute('aria-label',button.title+': '+name);button.setAttribute('aria-pressed',String(active));button.classList.toggle('is-favorite',active);});document.querySelectorAll('.tweak-toolbar').forEach(toolbar=>toolbar.nextElementSibling?.dispatchEvent(new Event('favorites-changed')));}
function ensureSafeTools(){if(document.querySelector('#safe-tools'))return;const card=document.createElement('div');card.id='safe-tools';card.className='card info quick-tools';card.innerHTML='<h3>Herramientas rápidas</h3><p class="muted">Accesos seguros y reversibles para revisar tu equipo.</p>';const actions=document.createElement('div');actions.className='actions';[['taskmgr','Administrador de tareas'],['settings','Configuración de Windows'],['control','Panel de control'],['cleanmgr','Limpieza de disco']].forEach(([id,label])=>{const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{try{toast((await ut.openTool(id)).message);}catch(e){toast(e.message);}};actions.append(b);});const theme=document.createElement('button');theme.textContent='Cambiar tema';theme.onclick=()=>{document.body.classList.toggle('contrast-theme');localStorage.setItem('vortex-contrast',document.body.classList.contains('contrast-theme')?'1':'0');};const baseline=document.createElement('button');baseline.textContent='Guardar referencia';baseline.onclick=async()=>{localStorage.setItem('vortex-baseline',JSON.stringify(await ut.stats()));toast('Referencia guardada.');};const compare=document.createElement('button');compare.textContent='Comparar ahora';compare.onclick=async()=>{const old=JSON.parse(localStorage.getItem('vortex-baseline')||'null');if(!old){toast('Primero guarda una referencia.');return;}const now=await ut.stats();const boot=(now.bootSeconds&&old.bootSeconds)?` · Arranque ${old.bootSeconds}s → ${now.bootSeconds}s`:'';toast(`Cambio desde la referencia: CPU ${now.cpu-old.cpu} puntos · RAM ${now.ram-old.ram} puntos${boot}.`);};const exportFav=document.createElement('button');exportFav.textContent='Exportar favoritos';exportFav.onclick=()=>{const blob=new Blob([localStorage.getItem('vortex-favorites')||'[]'],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='NimboTweaks-favoritos.json';a.click();URL.revokeObjectURL(a.href);};const importFav=document.createElement('button');importFav.textContent='Importar favoritos';importFav.onclick=()=>{const input=document.createElement('input');input.type='file';input.accept='.json';input.onchange=()=>{const file=input.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(reader.result);if(!Array.isArray(data))throw new Error();localStorage.setItem('vortex-favorites',JSON.stringify(data.filter(x=>typeof x==='string')));addFavorites();toast('Favoritos importados.');}catch{toast('El archivo de favoritos no es válido.');}};reader.readAsText(file);};input.click();};const applyFav=document.createElement('button');applyFav.textContent='Aplicar favoritos';applyFav.onclick=async()=>{applyFav.disabled=true;try{await applyFavorites();}catch(e){toast(e.message);}finally{applyFav.disabled=false;}};actions.append(theme,baseline,compare,exportFav,importFav,applyFav);card.append(actions);document.querySelector("#home").append(card);if(localStorage.getItem("vortex-contrast")==="1")document.body.classList.add('contrast-theme');}
let lastHealthAlert=0;
function healthAlerts(){
  if(!visibleUi()||!profileStats||localStorage.getItem('vortex-health-alerts')==='0'||Date.now()-lastHealthAlert<60000)return;
  if(profileStats.cpu>=90||profileStats.ram>=90){
    lastHealthAlert=Date.now();
    toast(`Uso alto detectado · CPU ${profileStats.cpu}% · RAM ${profileStats.ram}%.`,'Rendimiento','warning');
  }
}
async function ensureAuthUi(){
  document.body.classList.add('auth-mode');
  const overlay=document.createElement('div');
  overlay.className='auth-overlay auth-page';
  overlay.innerHTML='<section class="auth-brand"><img src="assets/vortex-icon-v2.png" alt="NimboTweaks"><small>NIMBOTWEAKS</small><h1>Tu Windows,<br><em>bajo control.</em></h1><p>Configura tu cuenta local y accede a tus ajustes, perfiles y herramientas de optimización.</p></section><form class="auth-card"><small>PRIMER ACCESO</small><h2>Crear tu cuenta</h2><p>Completa tus datos para crear tu perfil de NimboTweaks.</p><label for="auth-user">Nombre de usuario</label><input id="auth-user" required maxlength="30" autocomplete="username" placeholder="Tu nombre de usuario"><label for="auth-email">Correo electrónico</label><input id="auth-email" required type="email" autocomplete="email" placeholder="correo@ejemplo.com"><label for="auth-password">Contraseña</label><input id="auth-password" type="password" minlength="8" autocomplete="new-password" required placeholder="Al menos 8 caracteres"><p class="auth-error" id="auth-error" role="alert"></p><button class="primary" type="submit" id="auth-submit">Crear cuenta y continuar</button><p class="auth-privacy">El perfil y la contraseña protegida se guardan en este equipo. Solo necesitas registrarte una vez.</p></form>';
  document.body.append(overlay);
  const form=overlay.querySelector('form');
  const submit=$('auth-submit');
  const finish=user=>{
    setAccountProfile(user);
    localStorage.setItem('vortex-auth-once','1');
    overlay.remove();
    document.body.classList.remove('auth-mode');
    document.querySelector('[data-v=home]').click();
  };
  submit.disabled=true;
  try{
    const state=await ut.authState();
    if(state.configured){finish(state);return;}
    submit.disabled=false;
    $('auth-user').focus();
  }catch(error){
    $('auth-error').textContent='No se pudo consultar la cuenta. Cierra y vuelve a abrir NimboTweaks.';
    return;
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    submit.disabled=true;
    $('auth-error').textContent='';
    try{
      const user=await ut.authSetup({username:$('auth-user').value.trim(),email:$('auth-email').value.trim(),password:$('auth-password').value});
      finish(user);
    }catch(error){$('auth-error').textContent=error.message;submit.disabled=false;}
  };
}
function ensureNewTools(){
  const gaming=document.createElement('div');
  gaming.className='card info';
  gaming.innerHTML='<small>GAMING</small><h3>Modo gaming automático</h3><p>Detecta juegos compatibles y activa el Modo de juego y el plan de alto rendimiento mientras juegas. Disponible mientras NimboTweaks está abierto.</p><div class="actions"><button id="gaming-auto-button" role="switch" aria-checked="false">Activar</button><span id="gaming-auto-status">Desactivado</span></div>';
  $('home-optimize').after(gaming);
  const button=$('gaming-auto-button');
  const render=state=>{
    button.setAttribute('aria-checked',String(state.enabled));
    button.textContent=state.enabled?'Desactivar':'Activar';
    $('gaming-auto-status').textContent=state.status;
  };
  button.onclick=async()=>{
    button.disabled=true;
    try{render(await ut.gamingAutoSet(button.getAttribute('aria-checked')!=='true'));await syncProfiles();}
    catch(error){toast(error.message);}
    finally{button.disabled=false;}
  };
  const refresh=()=>{if(visibleUi())ut.gamingAutoState().then(state=>{if(visibleUi())render(state);}).catch(()=>{});};
  refresh();
  setInterval(refresh,5000);
  const backup=document.createElement('button');
  backup.textContent='Exportar copia automática';
  backup.onclick=async()=>{try{toast((await ut.exportAutoBackup()).message);}catch(error){toast(error.message);}};
  $('backup').after(backup);
  const storage=document.createElement('div');
  storage.className='card info';
  storage.innerHTML='<small>ALMACENAMIENTO</small><h3>Analizador de almacenamiento</h3><p>Consulta el disco del sistema y los programas con mayor tamaño registrado.</p><button id="storage-scan">Analizar almacenamiento</button><p id="storage-summary"></p><progress id="storage-bar" max="100" value="0" hidden></progress><ul id="storage-apps"></ul>';
  $('cleanup-grid').after(storage);
  $('storage-scan').onclick=async()=>{
    const scan=$('storage-scan');scan.disabled=true;
    try{
      const result=await ut.storageOverview();
      const used=result.total-result.free;
      $('storage-summary').textContent=formatAppSize(used/1024)+' usados · '+formatAppSize(result.free/1024)+' disponibles';
      $('storage-bar').hidden=false;
      $('storage-bar').value=result.total?used/result.total*100:0;
      $('storage-apps').replaceChildren(...result.apps.map(entry=>row(entry.name+' · '+formatAppSize(entry.sizeKB))));
    }catch(error){toast(error.message);}
    finally{scan.disabled=false;}
  };
}
function ensureSettings(){
  const accents={copper:'#d5905f',blue:'#72a7ff',violet:'#b49aff',green:'#63d5aa',red:'#ff8d9a',windows:'#72a7ff'};
  const accent=$('settings-accent');
  const background=$('settings-background');
  const animations=$('settings-motion');
  const streamer=$('settings-streamer');
  const alerts=$('settings-alerts');
  const shortcut=document.createElement('button');
  shortcut.type='button';
  shortcut.className='streamer-shortcut';
  document.querySelector('header').append(shortcut);
  const backgroundShortcut=document.createElement('button');
  backgroundShortcut.type='button';
  backgroundShortcut.className='background-shortcut';
  backgroundShortcut.textContent='Fondo de Inicio';
  document.querySelector('header').append(backgroundShortcut);
  const applyStreamer=()=>{
    document.body.classList.toggle('streamer-mode',streamer.checked);
    shortcut.textContent=streamer.checked?'Streamer: activo':'Modo streamer';
    shortcut.setAttribute('aria-pressed',String(streamer.checked));
    $('network-show').disabled=streamer.checked;
    hideNetwork();
    if(streamer.checked){
      $('info').textContent='Información del equipo oculta.';
      $('profile-overlay').hidden=true;
      $('toast').textContent='';
    } else if(!$('home').hidden) stats().catch(()=>{});
  };
  // El rediseño estrena color una sola vez; después manda lo que elija la persona.
  if(localStorage.getItem('nimbo-design')!=='3'){localStorage.setItem('vortex-accent','copper');localStorage.setItem('nimbo-design','3');}
  accent.value=Object.hasOwn(accents,localStorage.getItem('vortex-accent'))?localStorage.getItem('vortex-accent'):'copper';
  const applyAccent=async()=>{
    let color=accents[accent.value];
    if(accent.value==='windows'){
      // Si Windows no entrega un color válido, se usa el azul de Nimbo.
      try{color=await ut.windowsAccent()||accents.blue;}catch{color=accents.blue;}
    }
    document.documentElement.style.setProperty('--accent',color);
  };
  background.checked=localStorage.getItem('vortex-background')!=='0';
  animations.checked=anim.checked;
  streamer.checked=localStorage.getItem('vortex-streamer')==='1';
  alerts.checked=localStorage.getItem('vortex-health-alerts')!=='0';
  const applyBackground=()=>{
    document.body.classList.toggle('no-background',!background.checked);
    backgroundShortcut.setAttribute('aria-pressed',String(background.checked));
    backgroundShortcut.title=background.checked?'Ocultar fondo de Inicio':'Mostrar fondo de Inicio';
  };
  accent.onchange=()=>{localStorage.setItem('vortex-accent',accent.value);applyAccent();};
  background.onchange=()=>{localStorage.setItem('vortex-background',background.checked?'1':'0');applyBackground();};
  backgroundShortcut.onclick=()=>{background.checked=!background.checked;background.onchange();};
  animations.onchange=()=>{anim.checked=animations.checked;anim.onchange();};
  anim.addEventListener('change',()=>{animations.checked=anim.checked;});
  streamer.onchange=()=>{localStorage.setItem('vortex-streamer',streamer.checked?'1':'0');applyStreamer();};
  shortcut.onclick=()=>{streamer.checked=!streamer.checked;streamer.onchange();};
  alerts.onchange=()=>localStorage.setItem('vortex-health-alerts',alerts.checked?'1':'0');
  for(const id of ['uninstall','mem','log','startup']){
    const message=document.createElement('p');
    message.className='streamer-message card info';
    message.textContent='Contenido oculto mientras el modo streamer está activo.';
    $(id).querySelector('.intro').after(message);
  }
  applyAccent();applyBackground();applyStreamer();
}
function ensureMaintenance(){
  const panel=document.createElement('div');
  panel.className='card info';
  panel.id='maintenance-panel';
  panel.innerHTML='<small>SEGURIDAD</small><h3>Copias y verificación</h3><p class="muted">Consulta las copias automáticas y comprueba los valores registrados por NimboTweaks en Windows.</p><div class="actions"><button id="backup-list">Ver copias guardadas</button><button id="verify-tweaks">Verificar ajustes activos</button></div><p id="maintenance-status" role="status"></p><ul id="maintenance-results"></ul>';
  $('home-optimize').after(panel);
  async function action(button,fn){
    button.disabled=true;
    $('maintenance-status').textContent='Consultando…';
    $('maintenance-results').replaceChildren();
    try{await fn();}
    catch(error){$('maintenance-status').textContent=error.message;}
    finally{button.disabled=false;}
  }
  $('backup-list').onclick=()=>action($('backup-list'),async()=>{
    const entries=await ut.listBackups();
    $('maintenance-status').textContent=entries.length?entries.length+' copias guardadas':'Todavía no hay nuevas copias automáticas.';
    $('maintenance-results').replaceChildren(...entries.map(entry=>{
      const button=document.createElement('button');
      button.textContent='Exportar';
      button.onclick=async()=>{try{toast((await ut.exportSavedBackup(entry.id)).message);}catch(error){toast(error.message);}};
      return row(new Date(entry.date).toLocaleString('es')+' · '+entry.count+' perfiles o ajustes registrados',button);
    }));
  });
  // Windows puede revertir ajustes al actualizarse: se comprueba al abrir (solo lectura) y se avisa.
  ut.verifyTweaks().then(entries=>{
    const lost=entries.filter(entry=>!entry.verified).length;
    if(!lost)return;
    const message='⚠ '+lost+(lost===1?' ajuste activo ya no coincide':' ajustes activos ya no coinciden')+' con Windows. Pulsa «Verificar ajustes activos» para ver cuáles.';
    $('maintenance-status').textContent=message;
    toast(message);
  }).catch(()=>{});
  $('verify-tweaks').onclick=()=>action($('verify-tweaks'),async()=>{
    const entries=await ut.verifyTweaks();
    $('maintenance-status').textContent=entries.length?entries.filter(entry=>entry.verified).length+' de '+entries.length+' valores coinciden con Windows.':'No hay valores registrados que verificar.';
    $('maintenance-results').replaceChildren(...entries.map(entry=>row((entry.verified?'✓ ':'⚠ ')+entry.label+(entry.verified?' · Coincide':' · Revisar'))));
  });
}
function ensureDashboard(){
  const home=$('home');
  const hero=home.querySelector('.hero');
  const header=document.querySelector('main > header');
  const welcome=document.createElement('div');
  welcome.className='home-welcome';
  welcome.innerHTML='<h1>Bienvenido<span id="welcome-name"></span></h1><div id="home-search-slot"></div>';
  header.prepend(welcome);
  $('home-search-slot').append($('global-search'),document.querySelector('.search-results'));
  const overview=document.createElement('div');
  overview.className='home-overview';
  hero.before(overview);
  overview.append(hero);
  const account=document.createElement('article');
  account.className='card home-account';
  account.innerHTML='<div class="home-account-identity"><img src="assets/vortex-icon-v2.png" alt=""><div><strong id="home-account-name">Mi perfil</strong><span>Cuenta local</span></div></div><div class="home-active-stat"><strong id="home-active-count">—</strong><span>Ajustes y perfiles activos</span></div><button type="button" id="home-account-open">Ver mi perfil</button>';
  overview.append(account);
  $('home-account-open').onclick=()=>openAccountProfile();

  const actions=hero.querySelector('.actions');
  const autoBackup=$('backup').nextElementSibling;
  const maintenance=$('maintenance-panel');
  const backupActions=maintenance.querySelector('.actions');
  backupActions.prepend($('backup'),autoBackup,$('restore-backup'));
  const optimize=document.createElement('button');
  optimize.type='button';
  optimize.className='primary';
  optimize.textContent='Optimizar';
  optimize.onclick=openOptimization;
  const copies=document.createElement('button');
  copies.type='button';
  copies.textContent='Copias de seguridad';
  copies.onclick=()=>{maintenance.scrollIntoView({block:'center'});$('backup').focus({preventScroll:true});};
  actions.append(optimize,copies,$('recommend'));
  const ram=document.createElement('div');
  ram.className='ram-row';
  ram.append($('release-ram'),document.querySelector('.ram-auto-controls'));
  actions.after(ram);
  const scanActions=document.createElement('div');
  scanActions.className='actions';
  scanActions.append($('scan'),$('clean'));
  $('safe-tools').querySelector('p').after(scanActions);
  $('safe-tools').append($('result'));
  const tools=document.createElement('div');
  tools.className='maintenance-grid';
  const systemInfo=$('info').closest('.card');
  tools.append(maintenance,$('gaming-auto-button').closest('.card'),$('safe-tools'),systemInfo);
  home.append(tools);
  syncProfiles().catch(()=>{});
}
function filterInstalledApps(){
  const list=$('apps-list');
  if(!$('installed-search'))return;
  const query=$('installed-search').value.toLocaleLowerCase();
  const sort=$('installed-sort').value;
  const cards=[...list.querySelectorAll('.installed-app-card')];
  cards.sort((a,b)=>sort==='size'?Number(b.dataset.size)-Number(a.dataset.size):a.dataset.name.localeCompare(b.dataset.name,'es'));
  for(const card of cards){card.hidden=!card.textContent.toLocaleLowerCase().includes(query);list.append(card);}
}
function ensureExtraTools(){
  const appTools=document.createElement('div');
  appTools.className='tweak-toolbar';
  appTools.innerHTML='<input type="search" id="installed-search" placeholder="Buscar aplicación…" aria-label="Buscar aplicación"><select id="installed-sort" aria-label="Orden de aplicaciones"><option value="name">Nombre A–Z</option><option value="size">Mayor tamaño</option></select>';
  $('apps-list').before(appTools);
  $('installed-search').oninput=filterInstalledApps;
  $('installed-sort').onchange=filterInstalledApps;
  const check=document.createElement('div');
  check.className='card info';
  check.innerHTML='<h3>Salud de discos y batería</h3><p>Consulta el estado que Windows puede leer de los dispositivos.</p><button id="check-hardware">Consultar estado</button><ul id="check-hardware-results"></ul>';
  $('check').append(check);
  $('check-hardware').onclick=async()=>{
    const button=$('check-hardware');button.disabled=true;
    $('check-hardware-results').replaceChildren(row('Consultando…'));
    try{
      const data=await ut.diskAndBattery();
      const health={Healthy:'Saludable',Warning:'Advertencia',Unhealthy:'Revisar',Unknown:'Desconocida'};
      const readings=(data.disks||[]).map((disk,index)=>'Disco '+(index+1)+' · '+formatAppSize(disk.size/1024)+' · '+(health[disk.health]||disk.health||'No disponible'));
      for(const battery of data.battery||[])readings.push('Carga de batería: '+(battery.EstimatedChargeRemaining??'No disponible')+' %');
      $('check-hardware-results').replaceChildren(...(readings.length?readings:['Sin información disponible']).map(text=>row(text)));
    }catch(error){$('check-hardware-results').replaceChildren(row('No se pudo consultar el hardware.'));}
    finally{button.disabled=false;}
  };
  const networkPanel=document.createElement('div');
  networkPanel.className='card info';
  networkPanel.innerHTML='<h3>Diagnóstico de red</h3><p class="muted">Wi-Fi, velocidad, pérdida de paquetes y DNS. Las pruebas de internet usan Cloudflare.</p><div class="actions" id="network-diagnosis-actions"></div><ul id="network-diagnosis-results" aria-live="polite"></ul>';
  const copyResults=document.createElement('button');copyResults.textContent='Copiar resultados';
  copyResults.onclick=async()=>{const text=[...$('network-diagnosis-results').children].map(li=>li.textContent).join('\n');if(!text)return toast('No hay resultados para copiar.');try{await navigator.clipboard.writeText(text);toast('Resultados copiados.');}catch{toast('No se pudo copiar al portapapeles.');}};
  networkPanel.append(copyResults);
  $('network').append(networkPanel);
  for(const [kind,label] of [['latency','Medir estabilidad TCP'],['dns','Comprobar DNS'],['dnscompare','Comparar servidores DNS'],['adapters','Velocidad de adaptadores'],['traffic','Tráfico y errores de red'],['connections','Conexiones TCP por estado'],['apps','Apps que usan la red'],['details','Datos de mi conexión'],['wifi','Señal Wi-Fi'],['loss','Pérdida de paquetes'],['live','Uso de red ahora'],['speed','Test de velocidad (usa 30 MB)'],['publicip','Ver mi IP pública'],['services','Ping a juegos y servicios'],['route','Ruta hasta internet'],['channels','Canales Wi-Fi cercanos'],['saved','Redes Wi-Fi guardadas'],['neighbors','Equipos en mi red'],['ports','Puertos abiertos'],['hosts','Archivo hosts']]){
    const button=document.createElement('button');button.textContent=label;
    button.onclick=async()=>{
      button.disabled=true;$('network-diagnosis-results').replaceChildren(row('Consultando…'));
      try{$('network-diagnosis-results').replaceChildren(...(await ut.networkDiagnostic(kind)).map(text=>row(text)));}catch(error){toast(error.message);$('network-diagnosis-results').replaceChildren(row('No se pudo completar.'));}
      finally{button.disabled=false;}
    };
    $('network-diagnosis-actions').append(button);
  }
  const cleanup=document.createElement('div');
  cleanup.className='card info';
  cleanup.innerHTML='<h3>Análisis de archivos</h3><p class="muted">Consulta temporales por tipo y encuentra archivos pesados en una carpeta elegida. Solo análisis.</p><div class="actions"><button id="temp-summary">Temporales por tipo</button><button id="large-file-scan">Buscar archivos grandes</button><button id="duplicate-scan">Buscar duplicados</button><button id="folder-scan">Espacio por carpeta</button></div><p id="file-scan-status" role="status"></p><ul id="file-scan-results"></ul>';
  $('cleanup').append(cleanup);
  async function scan(button,kind){
    button.disabled=true;$('file-scan-status').textContent='Analizando…';$('file-scan-results').replaceChildren();
    try{
      if(kind==='temp'){
        const data=await ut.temporarySummary();
        $('file-scan-status').textContent=data.length?'Tipos de temporales antiguos más grandes':'No se encontraron temporales antiguos.';
        $('file-scan-results').replaceChildren(...data.map(item=>row(item.name+' · '+item.count+' archivos · '+formatAppSize(item.bytes/1024))));
      }else if(kind==='folders'){
        const data=await ut.folderSizes();
        $('file-scan-status').textContent=data.canceled?'Cancelado.':data.visited+' elementos revisados'+(data.limited?' · análisis limitado, los tamaños pueden quedarse cortos':'');
        if(!data.canceled)$('file-scan-results').replaceChildren(...data.folders.map(item=>row(item.name+' · '+formatAppSize(item.bytes/1024))));
      }else if(kind==='duplicates'){
        const data=await ut.duplicateFiles();
        $('file-scan-status').textContent=data.canceled?'Cancelado.':(data.groups.length?'Archivos idénticos. Revísalos antes de borrar nada.':'No se encontraron duplicados.')+(data.limited?' Análisis limitado.':'');
        if(!data.canceled)$('file-scan-results').replaceChildren(...data.groups.map(group=>row(group.names.join(' = ')+' · '+formatAppSize(group.bytes/1024)+' cada uno')));
      }else{
        const data=await ut.largeFiles();
        $('file-scan-status').textContent=data.canceled?'Cancelado.':data.visited+' elementos revisados'+(data.limited?' · análisis limitado':'');
        if(!data.canceled)$('file-scan-results').replaceChildren(...data.files.map(item=>row(item.name+' · '+formatAppSize(item.bytes/1024))));
      }
    }catch(error){$('file-scan-status').textContent=error.message;}
    finally{button.disabled=false;}
  }
  const ageControls=document.createElement('div');
  ageControls.className='actions';
  ageControls.innerHTML='<label for="cleanup-age">Antigüedad mínima de temporales</label><select id="cleanup-age"><option value="1">1 día</option><option value="7">7 días</option><option value="30">30 días</option></select><button id="age-preview">Vista previa</button><button id="age-clean">Limpiar seleccionados</button>';
  cleanup.append(ageControls);
  for(const [id,action] of [['age-preview','scan'],['age-clean','clean']]){
    $(id).onclick=async()=>{
      const days=Number($('cleanup-age').value);
      $('age-preview').disabled=$('age-clean').disabled=$('cleanup-age').disabled=true;
      try{
        $('file-scan-status').textContent='Procesando…';
        $('file-scan-results').replaceChildren();
        const result=await ut[action]({days});
        $('file-scan-status').textContent=action==='scan'?result.count+' archivos · '+result.mb+' MB · más de '+days+' día(s)':result.message;
        if(action==='clean')toast(result.message,'Limpieza');
      }catch(error){$('file-scan-status').textContent=error.message;}
      finally{$('age-preview').disabled=$('age-clean').disabled=$('cleanup-age').disabled=false;}
    };
  }
  $('temp-summary').onclick=()=>scan($('temp-summary'),'temp');
  $('large-file-scan').onclick=()=>scan($('large-file-scan'),'large');
  $('duplicate-scan').onclick=()=>scan($('duplicate-scan'),'duplicates');
  $('folder-scan').onclick=()=>scan($('folder-scan'),'folders');
  const recycle=document.createElement('button');
  recycle.textContent='Vaciar papelera';
  recycle.className='danger-button';
  recycle.onclick=async()=>{recycle.disabled=true;try{toast((await ut.emptyRecycleBin()).message,'Papelera');}catch(error){toast(error.message,'Papelera','warning');}finally{recycle.disabled=false;}};
  $('large-file-scan').after(recycle);
}
ensureHomeTools();ensureNewTools();ensureExtraTools();ensureMaintenance();ensureSafeTools();ensureProfileUi();ensureDashboard();ensureSettings();ensureAuthUi().catch(error=>toast(error.message));renderRestartReminder();setTimeout(addFavorites,1200);stats().catch(e=>toast(e.message));setInterval(()=>{if(visibleUi()&&(!$('home').hidden||!$('profile-overlay').hidden))stats().catch(()=>{});},3000);setInterval(()=>{if(visibleUi())addFavorites();},10000);
function refreshWindowVisibility(){
  document.body.classList.toggle('ui-paused',!visibleUi());
  if(visibleUi()){
    stats().catch(()=>{});
    syncProfiles().catch(()=>{});
  }
}
ut.onVisibility(visible=>{windowVisible=visible;refreshWindowVisibility();});
document.addEventListener('visibilitychange',refreshWindowVisibility);



















// Atajos: Ctrl+K busca, Ctrl+1 a Ctrl+7 cambia de pantalla. Ninguno aplica ajustes, para evitar cambios por accidente.
const navButtons=[...document.querySelectorAll('button[data-v]')];
navButtons.forEach((button,index)=>{button.title+=' (Ctrl+'+(index+1)+')';});
document.addEventListener('keydown',event=>{
  if(!event.ctrlKey||event.altKey||event.shiftKey||document.body.classList.contains('auth-mode'))return;
  if(event.key.toLowerCase()==='k'){
    event.preventDefault();
    document.querySelector('[data-v=home]')?.click();
    document.querySelector('input[placeholder^="Buscar cualquier"]')?.focus();
    return;
  }
  const target=navButtons[Number(event.key)-1];
  if(target){event.preventDefault();target.click();}
});
// Perfil propio: aplica los ajustes marcados con estrella. Deja fuera lo irreversible y lo ya activo
// (toggleButton apagaría un ajuste que ya está encendido).
function favoritesToApply(favorites,buttons,active,impacts){
  return [...favorites].filter(name=>buttons.includes(name)&&!active.includes(name)&&!impacts?.[name]?.oneShot&&!impacts?.[name]?.irreversible);
}
async function applyFavorites(){
  const [catalog,state]=await Promise.all([ut.catalog(),ut.profileState()]);
  const names=favoritesToApply(favoriteNames(),catalog.buttons,state.active,catalog.impacts);
  if(!names.length){toast('No hay favoritos pendientes. Marca ajustes con ☆.');return;}
  if(!confirm('Se activarán estos ajustes:\n\n'+names.join('\n')+'\n\n¿Continuar?'))return;
  let failed=0;
  for(const name of names){
    try{const {results}=await ut.toggleButton(name);if(results?.some(result=>!result.ok))failed++;}
    catch{failed++;}
  }
  await syncProfiles();
  toast((names.length-failed)+' aplicados · '+failed+' con errores');
}
