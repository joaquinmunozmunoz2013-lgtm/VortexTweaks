// Recordatorio semanal de limpieza, lista de juegos y gráfica de la última hora.
const WEEK=7*24*60*60*1000;
// Devuelve la fecha a guardar y si toca avisar. La primera vez solo empieza a contar.
function cleanupReminder(now,last){
  if(!last)return {due:false,save:now};
  return now-last>=WEEK?{due:true,save:now}:{due:false,save:last};
}
if(typeof module!=='undefined')module.exports={cleanupReminder};
else{
  const toggle=document.getElementById('settings-cleanup-reminder');
  toggle.checked=localStorage.getItem('vortex-cleanup-reminder')!=='0';
  toggle.onchange=()=>localStorage.setItem('vortex-cleanup-reminder',toggle.checked?'1':'0');
  const checkCleanup=()=>{
    if(!toggle.checked||document.body.classList.contains('auth-mode'))return;
    const {due,save}=cleanupReminder(Date.now(),Number(localStorage.getItem('vortex-cleanup-last')));
    localStorage.setItem('vortex-cleanup-last',String(save));
    if(due)window.toast('Hace una semana que no revisas la limpieza. Abre «Limpieza» cuando quieras.','Limpieza','warning');
  };
  setTimeout(checkCleanup,4000);
  setInterval(checkCleanup,60*60*1000);

  // Lo que más mueve los FPS lo decide Windows: se abre su pantalla y el usuario elige allí.
  const toolCard=(view,html)=>{
    const card=document.createElement('div');
    card.className='card info';
    card.innerHTML=html;
    card.querySelectorAll('button').forEach(button=>button.onclick=async()=>{
      try{window.toast((await window.ut.openTool(button.dataset.tool)).message);}catch(error){window.toast(error.message);}
    });
    document.getElementById(view).append(card);
  };
  toolCard('network','<h3>Red: ajustes de Windows</h3><p class="muted">Abren la pantalla de Windows correspondiente.</p><div class="actions"><button type="button" data-tool="netstatus">Estado de la red</button><button type="button" data-tool="wifisettings">Redes Wi-Fi</button><button type="button" data-tool="datausage">Consumo de datos</button><button type="button" data-tool="proxy">Proxy</button><button type="button" data-tool="firewall">Firewall</button></div>');
  toolCard('gaming','<h3>FPS: ajustes de Windows</h3><p class="muted">Se cambian en Windows. «Integridad de memoria» protege contra programas maliciosos: desactivarla puede dar más FPS, pero deja el PC menos protegido.</p><div class="actions"><button type="button" data-tool="graphics">Gráfica por juego y programación de GPU</button><button type="button" data-tool="refresh">Frecuencia de la pantalla</button><button type="button" data-tool="coreisolation">Integridad de memoria</button></div>');

  const games=document.createElement('div');
  games.className='card info';
  games.innerHTML='<h3>Mis juegos</h3><p class="muted">Juegos instalados de Steam y Epic.</p><div class="actions"><button type="button" id="games-list">Ver juegos instalados</button></div><p id="games-status" role="status"></p><ul id="games-results"></ul>';
  document.getElementById('home').append(games);
  const button=games.querySelector('button');
  button.onclick=async()=>{
    button.disabled=true;
    const status=games.querySelector('#games-status'),results=games.querySelector('ul');
    status.textContent='Buscando…';results.replaceChildren();
    try{
      const found=await window.ut.installedGames();
      status.textContent=found.length?found.length+' juegos':'No se encontraron juegos de Steam ni de Epic.';
      results.replaceChildren(...found.map(game=>{const item=document.createElement('li');item.textContent=game.name+' · '+game.store;return item;}));
    }catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  };
}
