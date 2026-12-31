const $=id=>document.getElementById(id);
const element=(tag,text,className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const clean=error=>error.message.replace(/^.*Error: /,'');
let voice=localStorage.getItem('voice')==='1';
// La ventana se cierra cuando no se usa la app: aquí queda lo necesario para volver igual.
const KEPT=['chat','tab','fps'],load=key=>{try{return JSON.parse(localStorage.getItem('nimbo-'+key));}catch{return null;}},keep=(key,value)=>localStorage.setItem('nimbo-'+key,JSON.stringify(value));
if(new URLSearchParams(location.search).has('nueva'))for(const key of KEPT)localStorage.removeItem('nimbo-'+key);
const log=load('chat')||[];

async function setBubble(bubble){
  await window.ut.assistantCollapse(bubble);
  document.body.classList.toggle('bubble',bubble);
  if(!bubble){$('badge').hidden=true;$('chat').lastElementChild?.scrollIntoView({block:'nearest'});}
}
$('open').onclick=()=>setBubble(false);
$('collapse').onclick=()=>setBubble(true);
$('close').onclick=()=>window.ut.assistantClose();
window.ut.onExpand(()=>setBubble(false));

function showTab(id){
  keep('tab',id);
  for(const tab of document.querySelectorAll('[data-tab]')){
    const on=tab.dataset.tab===id;
    tab.setAttribute('aria-selected',String(on));$(tab.dataset.tab).hidden=!on;
  }
}
for(const tab of document.querySelectorAll('[data-tab]'))tab.onclick=()=>showTab(tab.dataset.tab);

function tweak(item){
  const button=element('button',item.name);
  button.type='button';button.title='Ver en la app';
  button.onclick=()=>window.ut.showTweak(item.name);
  return button;
}
function say(text,{kind='',items=[]}={},restoring=false){
  if(!restoring){log.push({text,kind,items});log.splice(0,log.length-40);keep('chat',log);}
  const li=element('li','',kind);
  li.append(element('span',text));
  if(items.length){const chips=element('div','','chips');chips.append(...items.map(tweak));li.append(chips);}
  $('chat').append(li);
  li.scrollIntoView({block:'nearest'});
  if(voice&&!restoring&&kind!=='me'){speechSynthesis.cancel();speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text),{lang:'es-ES'}));}
}
function busy(on){document.body.classList.toggle('busy',on);$('state').textContent=on?'Pensando…':'Listo para ayudarte';}
async function ask(question){
  say(question,{kind:'me'});busy(true);
  try{const answer=await window.ut.ask(question);say(answer.text,{items:answer.items});}
  catch(error){say(clean(error));}
  busy(false);
}
$('ask').onsubmit=event=>{
  event.preventDefault();
  const input=event.target.question,question=input.value.trim();
  input.value='';
  if(question)ask(question);
};
for(const chip of document.querySelectorAll('#quick button'))chip.onclick=()=>ask(chip.textContent);

function showVoice(){$('voice').textContent=voice?'Voz sí':'Voz no';$('voice').setAttribute('aria-pressed',String(voice));}
$('voice').onclick=()=>{voice=!voice;localStorage.setItem('voice',voice?'1':'0');if(!voice)speechSynthesis.cancel();showVoice();};

async function live(){
  if(document.hidden)return;
  const s=await window.ut.assistantStats();
  $('cpu').textContent=s.cpu+' %';$('cpu-bar').value=s.cpu;
  $('ram').textContent=s.ram+' %';$('ram-bar').value=s.ram;
  $('free').textContent=s.freeGB+' GB';
  if(s.alert){say(s.alert,{kind:'warn'});$('badge').hidden=!document.body.classList.contains('bubble');}
}

$('apply').onclick=async()=>{
  $('apply').disabled=true;$('apply-status').textContent='Esperando…';
  try{$('apply-status').textContent=(await window.ut.assistantApply()).message;}
  catch(error){$('apply-status').textContent=clean(error);}
  $('apply').disabled=false;
};

function showFps(list){
  $('fps-list').replaceChildren(...list.map(f=>{
    const li=document.createElement('li'),change=Math.round((f.after-f.before)/f.before*100);
    li.append(element('strong',f.game),element('span',f.before+' → '+f.after+' FPS '),
      element('span','('+(change>0?'+':'')+change+' %)',change>0?'up':change<0?'down':''),element('span',' · '+f.date,'muted'));
    return li;
  }));
}
$('fps').oninput=()=>keep('fps',Object.fromEntries(new FormData($('fps'))));
for(const [name,value] of Object.entries(load('fps')||{}))$('fps').elements[name].value=value;
$('fps').onsubmit=async event=>{
  event.preventDefault();
  $('fps-error').textContent='';
  try{showFps(await window.ut.fpsAdd(Object.fromEntries(new FormData(event.target))));event.target.reset();localStorage.removeItem('nimbo-fps');}
  catch(error){$('fps-error').textContent=clean(error);}
};

showVoice();
live();setInterval(live,3000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)speechSynthesis.cancel();else live();});
window.ut.fpsList().then(showFps);
if(load('tab'))showTab(load('tab'));
if(log.length)for(const {text,...rest} of log)say(text,rest,true);
else say('Hola, soy Nimbo. Pregúntame por tus juegos, internet, espacio o batería. Si veo algo raro, te aviso.');
window.ut.advise().then(result=>{
  $('summary').textContent=result.summary;
  $('items').replaceChildren(...result.items.map(item=>{
    const li=document.createElement('li');
    li.append(element('strong',item.name),element('span',item.why),document.createElement('br'),Object.assign(tweak(item),{textContent:'Ver en la app'}));
    return li;
  }));
},()=>{$('summary').textContent='No pude leer los componentes de este PC.';});
