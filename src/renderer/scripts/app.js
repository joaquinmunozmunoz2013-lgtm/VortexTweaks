const $=id=>document.getElementById(id);
const toast=message=>{$('toast').textContent=message;setTimeout(()=>{$('toast').textContent='';},5500);};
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
  'Perfil Gaming':'Modo de juego, Game DVR y plan de alto rendimiento.',
  'Perfil Máximo rendimiento':'Energía, efectos visuales y apps de fondo.',
  'Perfil Equilibrado':'Plan equilibrado y Modo de juego.',
  'Perfil Ahorro de energía':'Ahorro de energía y menos actividad visual.',
  'Perfil Privacidad':'Menos sugerencias, publicidad y grabación de fondo.',
  'Perfil Limpieza segura':'Temporales antiguos y caché DNS.'
};
const extraCategories={
  privacy:['Sin sugerencias en bloqueo','Sin consejos de Windows','Sin pantalla de bienvenida','Sin sugerencias en Configuración','Sin recomendaciones de Inicio','Silenciar notificaciones','Sin sonidos de notificación','Desactivar historial del portapapeles'],
  system:['Ocultar Widgets','Ocultar Chat','Ocultar Vista de tareas','Mostrar extensiones','Mostrar archivos ocultos','Ruta completa del Explorador','Explorador en Este equipo','Sin archivos recientes','Sin carpetas frecuentes','Desactivar Aero Shake','Sin sugerencias de Snap','No agrupar botones de tareas']
};
for(const [category,names] of Object.entries(extraCategories)) for(const name of names) meta[name]=[category,'▣',name+'. Puedes restaurar el valor anterior al apagar este ajuste.'];
function card(name,description,icon,profile){const el=document.createElement('article');el.className='card tweak';const badge=document.createElement('span');badge.className='icon';badge.textContent=icon;const h=document.createElement('h3');h.textContent=name;const p=document.createElement('p');p.textContent=description;const detail=document.createElement('small');detail.className='tweak-detail';detail.textContent=profile?'Perfil combinable · puedes activar varios':'Cambio reversible desde Historial';const footer=document.createElement('div');footer.className='tweak-footer';const impact=document.createElement('span');impact.className='impact';impact.textContent=profile?'Impacto medio':'Impacto bajo';const b=document.createElement('button');b.className='power-switch';b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-checked','false');b.dataset.tweak=name;b.innerHTML='<span class="switch-track"><span class="switch-thumb"></span></span><span class="switch-label">Apagado</span>';b.setAttribute('aria-label',name+': apagado');b.onclick=()=>execute(name,()=>profile?ut.toggleProfile(name):ut.toggleButton(name));footer.append(impact,b);el.append(badge,h,p,detail,footer);return el;}
async function syncProfiles(){const {active}=await ut.profileState();document.querySelectorAll('.power-switch').forEach(b=>{const on=active.includes(b.dataset.tweak);b.setAttribute('aria-checked',String(on));b.setAttribute('aria-label',b.dataset.tweak+': '+(on?'encendido':'apagado'));b.querySelector('.switch-label').textContent=on?'Encendido':'Apagado';b.closest('.tweak').classList.toggle('is-on',on);});}
async function execute(name,fn){$('activity').hidden=false;$('activity-title').textContent=name;$('out').replaceChildren();$('bar').value=0;$('cancel').disabled=false;document.querySelectorAll('.tweak button').forEach(b=>b.disabled=true);
  try{const response=await fn();const results=response.results||[];$('out').replaceChildren(...results.map(r=>row(`${r.ok?'✓':'✕'} ${r.label}${r.note?' — '+r.note:''}`)));if(response.message)toast(response.message);else if(!results.length)toast('No se aplicaron cambios.');$('bar').value=results.length?1:0;}
  catch(e){toast('No se pudo completar: '+e.message);$('out').append(row('Error: '+e.message));}
  finally{$('cancel').disabled=true;document.querySelectorAll('.tweak button').forEach(b=>b.disabled=false);syncProfiles().catch(e=>toast(e.message));}
}
ut.onProgress(p=>{$('bar').value=p.total?p.done/p.total:0;});
ut.catalog().then(async c=>{for(const name of c.profiles)$('profile-grid').append(card(name,profileDescriptions[name]||'', '◇',true));for(const name of c.buttons){const m=meta[name];if(m)$(m[0]+'-grid').append(card(name,m[2],m[1],false));}for(const id of ['profiles','gaming','performance','system','privacy','cleanup']){const section=$(id),grid=section.querySelector('.grid'),toolbar=document.createElement('div');toolbar.className='tweak-toolbar';const search=document.createElement('input');search.type='search';search.placeholder='Buscar ajustes…';search.setAttribute('aria-label','Buscar ajustes de '+id);search.oninput=()=>grid.querySelectorAll('.tweak').forEach(item=>item.hidden=!item.textContent.toLocaleLowerCase().includes(search.value.toLocaleLowerCase()));const sort=document.createElement('button');sort.textContent='Ordenar A–Z';sort.onclick=()=>[...grid.children].sort((a,b)=>a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent,'es')).forEach(item=>grid.append(item));toolbar.append(search,sort);section.querySelector('.intro').after(toolbar);}await syncProfiles();}).catch(e=>toast(e.message));
const titles={home:['RESUMEN','Tu equipo, de un vistazo'],profiles:['PERFILES','Un clic, a tu manera'],gaming:['GAMING','Ajustes para jugar'],performance:['RENDIMIENTO','Controla la energía'],system:['SISTEMA','Ajustes del sistema'],privacy:['PRIVACIDAD','Toma el control'],cleanup:['LIMPIEZA Y RED','Mantenimiento rápido'],startup:['INICIO','Programas de inicio'],mem:['PROCESOS','Uso de memoria'],log:['HISTORIAL','Actividad reciente']};
async function stats(){const s=await ut.stats();$('score').textContent=s.score;$('ring').style.setProperty('--p',s.score);$('state').textContent=s.score>80?'Tu equipo va bien':s.score>50?'Hay margen de mejora':'El equipo está exigido';$('cpu').textContent=s.cpu+' %';$('ram').textContent=s.ram+' %';$('disk').textContent=s.freeGB+' GB';$('up').textContent=s.uptimeH+' h';$('info').textContent=s.info;}
async function processes(){$('procs').replaceChildren(...(await ut.processes()).map(p=>{const b=document.createElement('button');b.textContent='Cerrar';b.onclick=async()=>{b.disabled=true;try{toast((await ut.close(p.pid)).message);await processes();}catch(e){toast(e.message);}finally{b.disabled=false;}};return row(`${p.name} · ${p.mb} MB`,b);}));}
async function network(){const n=await ut.network();$('netinfo').textContent=`IP local: ${n.ip} · DNS: ${n.dns} · Latencia: ${n.ms==null?'sin conexión':n.ms+' ms'}`;}
async function history(){const h=await ut.history();$('hist').replaceChildren(...(h.length?h.map(x=>row(`${new Date(x.date).toLocaleString('es')}: ${x.action}. ${x.result}`)):[row('Aún no hay acciones registradas.')]));}
async function startupItems(){const items=await ut.startupList();$('startup-list').replaceChildren(...(items.length?items.map(item=>{const b=document.createElement('button');b.textContent=item.enabled?'Desactivar':'Activar';b.onclick=async()=>{b.disabled=true;try{const result=await ut.startupToggle(item.name);toast(`${result.name}: ${result.enabled?'activado':'desactivado'} para el próximo inicio de sesión.`);await startupItems();}catch(e){toast(e.message);b.disabled=false;}};return row(item.name+' · '+(item.enabled?'Activo':'Desactivado'),b);}):[row('No se encontraron aplicaciones en el inicio de tu usuario.')]));}
async function checkPc(){const s=await ut.stats();$('check-list').replaceChildren(row(`CPU: ${s.cpu}%`),row(`Memoria: ${s.ram}%`),row(`Disco libre: ${s.freeGB} GB`),row(`Tiempo encendido: ${s.uptimeH} h`),row(s.score>70?'Estado general: correcto':'Estado general: revisar'));}
async function installedApps(){const apps=await ut.installedApps();$('apps-list').replaceChildren(...(apps.length?apps.map(a=>{const b=document.createElement('button');b.textContent='Desinstalar';b.onclick=async()=>{b.disabled=true;try{toast((await ut.uninstallApp(a)).message);setTimeout(()=>installedApps().catch(e=>toast(e.message)),1000);}catch(e){toast(e.message);}finally{b.disabled=false;}};return row(`${a.name} · ${a.publisher||'Editor desconocido'}${a.version?' · v'+a.version:''}`,b);}):[row('No se encontraron aplicaciones registradas.')]));}
const loaders={home:stats,cleanup:network,startup:startupItems,mem:processes,log:history,check:checkPc,uninstall:installedApps};
const groups={performance:[['performance','Rendimiento'],['profiles','Mis perfiles'],['mem','Procesos']],network:[['cleanup','Limpieza y red']],system:[['system','Windows'],['privacy','Privacidad'],['startup','Inicio de Windows'],['log','Historial']],gaming:[['gaming','Modo juego']],tools:[['check','Chequeo de PC'],['uninstall','Desinstalar aplicaciones']]};
function showSection(id){document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==id);$('breadcrumb').textContent=titles[id][0];$('page-title').textContent=titles[id][1];document.querySelectorAll('#category-sub button').forEach(b=>b.classList.toggle('on',b.dataset.section===id));if(loaders[id])loaders[id]().catch(e=>toast(e.message));}
function showGroup(group){document.querySelectorAll('.category-main button').forEach(b=>b.classList.toggle('on',b.dataset.group===group));$('category-sub').replaceChildren(...groups[group].map(([id,label])=>{const b=document.createElement('button');b.type='button';b.dataset.section=id;b.textContent=label;b.onclick=()=>showSection(id);return b;}));showSection(groups[group][0][0]);}
document.querySelectorAll('.category-main button').forEach(b=>b.onclick=()=>showGroup(b.dataset.group));
document.querySelectorAll('.sidebar nav button[data-v]').forEach(b=>b.onclick=()=>{document.querySelectorAll('.sidebar nav button').forEach(x=>x.classList.toggle('on',x===b));const id=b.dataset.v;const optimize=id==='optimize';$('category-tabs').hidden=!optimize;if(optimize)showGroup('performance');else showSection(id);});
$('scan').onclick=async()=>{const b=$('scan');b.disabled=true;$('result').textContent='Analizando…';try{const s=await ut.scan();$('result').textContent=`${s.count} archivos temporales de más de 24 h · ${s.mb} MB · ${s.dir}`;}catch(e){toast(e.message);}finally{b.disabled=false;}};
$('clean').onclick=async()=>{const b=$('clean');b.disabled=true;try{$('result').textContent=(await ut.clean()).message;await stats();}catch(e){toast(e.message);}finally{b.disabled=false;}};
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
stats().catch(e=>toast(e.message));setInterval(()=>{if(!$('home').hidden)stats().catch(()=>{});},3000);
