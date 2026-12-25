// Perfil por juego: marcar ajustes, elegir el .exe y ver los guardados.
(()=>{
  const view=document.getElementById('gaming');
  if(!view)return;
  const card=document.createElement('div');
  card.className='card info';
  card.innerHTML='<h3>Perfil por juego</h3><p class="muted">Marca los ajustes y elige el juego. Se activan al abrirlo y se deshacen al cerrarlo. NimboTweaks debe estar abierta.</p><fieldset id="game-choices"><legend>Ajustes</legend></fieldset><div class="actions"><button type="button" id="game-add">Elegir juego (.exe)</button></div><p id="game-status" role="status"></p><ul id="game-list"></ul>';
  view.prepend(card);
  const choices=card.querySelector('#game-choices'),status=card.querySelector('#game-status'),list=card.querySelector('#game-list');

  function render(state){
    if(!choices.querySelector('input'))for(const name of state.choices){
      const label=document.createElement('label'),box=document.createElement('input');
      box.type='checkbox';box.value=name;box.checked=state.choices.indexOf(name)<3;
      label.style.display='block';label.append(box,' '+name);
      choices.append(label);
    }
    list.replaceChildren(...state.games.map(game=>{
      const item=document.createElement('li'),button=document.createElement('button');
      button.type='button';button.textContent='Quitar';button.setAttribute('aria-label','Quitar '+game.name);
      button.onclick=()=>run(()=>window.ut.removeGameProfile(game.exe));
      item.append((game.active?'● Activo ahora: ':'')+game.name+' · '+game.tweaks.join(', ')+' ',button);
      return item;
    }));
  }
  async function run(action){
    status.textContent='';
    try{render(await action());}catch(error){status.textContent=error.message.replace(/^.*Error: /,'');}
  }
  card.querySelector('#game-add').onclick=()=>run(()=>window.ut.addGameProfile([...choices.querySelectorAll('input:checked')].map(box=>box.value)));
  run(()=>window.ut.gameProfiles());
  setInterval(()=>{if(!document.hidden&&view.offsetParent)run(()=>window.ut.gameProfiles());},10000);
})();
