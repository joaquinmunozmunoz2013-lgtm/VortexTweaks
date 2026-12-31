// Ventana «versión nueva»: se abre cuando la actualización ya está descargada.
function showUpdate({current,version,notes}){
  document.getElementById('update-dialog')?.remove();
  const make=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text)el.textContent=text;return el;};
  const dialog=make('dialog','update-dialog');
  dialog.id='update-dialog';
  dialog.setAttribute('aria-labelledby','update-title');

  const head=make('header','update-head');
  const logo=make('img');logo.src='assets/vortex-icon-v2.png';logo.alt='';
  const title=make('h2','','NimboTweaks '+version+' está listo');title.id='update-title';
  const versions=make('p','update-versions');
  versions.append(make('span','',current),make('span','','→'),make('strong','',version));
  head.append(logo,title,versions);

  // Las notas vienen de GitHub: se copian solo como texto, nunca como HTML.
  const body=make('div','update-notes');
  const doc=new DOMParser().parseFromString(notes||'','text/html');
  let list=null;
  for(const el of doc.body.querySelectorAll('h1,h2,h3,h4,li,p')){
    const text=el.textContent.trim();
    if(!text||el.querySelector('li,p'))continue;
    if(el.tagName==='LI'){
      if(!list)body.append(list=make('ul'));
      list.append(make('li','',text));
    }else{
      list=null;
      body.append(make(el.tagName==='P'?'p':'h3','',text));
    }
  }
  if(!body.childElementCount)body.append(make('p','',doc.body.textContent.trim()||'Mejoras y correcciones.'));

  const actions=make('footer','update-actions');
  const later=make('button','update-later','Instalar al cerrar');
  later.type='button';later.onclick=()=>dialog.close();
  const now=make('button','update-now','Reiniciar y actualizar');
  now.type='button';now.onclick=()=>{now.disabled=true;ut.installUpdate();};
  actions.append(later,now);

  dialog.append(head,body,actions);
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  now.focus();
}
window.ut?.onUpdate?.(showUpdate);

const updateButton=document.getElementById('settings-update');
if(updateButton)updateButton.onclick=async()=>{
  const status=document.getElementById('settings-update-status');
  updateButton.disabled=true;
  status.textContent='Buscando…';
  try{status.textContent=(await window.ut.checkUpdates()).message;}
  catch(error){status.textContent=error.message;}
  finally{updateButton.disabled=false;}
};

const restoreButton=document.getElementById('settings-restore');
if(restoreButton)restoreButton.onclick=async()=>{
  const status=document.getElementById('settings-restore-status');
  restoreButton.disabled=true;
  status.textContent='Creando… puede tardar un minuto.';
  try{status.textContent=(await window.ut.restorePoint()).message;}
  catch(error){status.textContent=error.message;}
  finally{restoreButton.disabled=false;}
};

// Informe para pedir ayuda. No incluye stats.info: lleva el nombre del equipo.
function buildReport(stats,version,active){
  const c=stats.components;
  return ['NimboTweaks '+version,'CPU: '+c.cpu+' ('+c.cores+' hilos), uso '+stats.cpu+' %','RAM: '+c.ramGB+' GB, uso '+stats.ram+' %',
    'GPU: '+c.gpu,'Disco libre: '+stats.freeGB+' GB','Encendido: '+stats.uptimeH+' h','Sistema: '+c.platform+' '+c.arch,
    'Activos: '+(active.length?active.join(', '):'ninguno')].join('\n');
}
const reportButton=document.getElementById('settings-report');
if(reportButton)reportButton.onclick=async()=>{
  const status=document.getElementById('settings-report-status');
  reportButton.disabled=true;
  try{
    const [stats,catalog,state]=await Promise.all([window.ut.stats(),window.ut.catalog(),window.ut.profileState()]);
    await navigator.clipboard.writeText(buildReport(stats,catalog.version,state.active));
    status.textContent='Informe copiado. Pégalo con Ctrl + V.';
  }catch(error){status.textContent='No se pudo copiar: '+error.message;}
  finally{reportButton.disabled=false;}
};
// Guía de primer uso: se muestra una sola vez.
function showGuide(){
  if(localStorage.getItem('vortex-guide')||document.body.classList.contains('auth-mode'))return;
  const dialog=document.createElement('dialog');
  dialog.className='update-dialog';
  dialog.setAttribute('aria-labelledby','guide-title');
  dialog.innerHTML='<header class="update-head"><img src="assets/vortex-icon-v2.png" alt=""><h2 id="guide-title">Bienvenido a NimboTweaks</h2></header>'+
    '<div class="update-notes"><ul><li><strong>Protege tu PC:</strong> en Configuración, crea un punto de restauración.</li>'+
    '<li><strong>Mira antes de aplicar:</strong> al pulsar Iniciar en un perfil ves qué cambiará.</li>'+
    '<li><strong>Deshaz cuando quieras:</strong> apaga el ajuste o usa «Deshacer último cambio».</li></ul></div>'+
    '<div class="update-actions"><button type="button" class="update-now">Entendido</button></div>';
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>{localStorage.setItem('vortex-guide','1');dialog.remove();};
  document.body.append(dialog);
  dialog.showModal();
}
// La cuenta se comprueba al arrancar; se espera un momento para no taparla.
setTimeout(showGuide,2500);