// Perfil por juego: al abrir el juego se activan sus ajustes y al cerrarlo se deshacen.
const fs=require('fs'),path=require('path'),{execFile}=require('child_process');

const CHOICES=['Modo juego individual','Optimizar Windows para juegos','Activar alto rendimiento','Desactivar efectos visuales','Ocultar Game Bar',
  'CPU al 100 % conectado','Sin estacionar núcleos conectado','PCI Express sin ahorro conectado'];
const PREFIX='Juego: ';

const processes=()=>new Promise((resolve,reject)=>execFile('tasklist.exe',['/fo','csv','/nh'],{windowsHide:true,timeout:10000,maxBuffer:4e6},
  (error,stdout)=>error?reject(error):resolve(new Set([...stdout.matchAll(/^"([^"]+)"/gm)].map(m=>m[1].toLowerCase())))));

function create({file,tw,buttons,running=processes,apply=()=>{},changed=()=>{}}){
  const load=()=>{try{const list=JSON.parse(fs.readFileSync(file,'utf8'));return Array.isArray(list)?list:[];}catch{return [];}};
  const save=list=>fs.writeFileSync(file,JSON.stringify(list));
  // Juegos ya atendidos: si deshaces a mano con el juego abierto, no se vuelve a aplicar.
  const seen=new Set();
  let working=null;

  function add(exePath,tweaks){
    const exe=path.win32.basename(String(exePath||''));
    if(!/\.exe$/i.test(exe))throw new Error('Elige el archivo .exe del juego.');
    const chosen=CHOICES.filter(name=>Array.isArray(tweaks)&&tweaks.includes(name));
    if(!chosen.length)throw new Error('Marca al menos un ajuste.');
    const entry={name:exe.slice(0,-4),exe:exe.toLowerCase(),tweaks:chosen};
    save([...load().filter(game=>game.exe!==entry.exe),entry]);
  }
  const remove=exe=>save(load().filter(game=>game.exe!==exe));
  const active=()=>tw.pending().filter(name=>name.startsWith(PREFIX));
  const list=()=>load().map(game=>({...game,active:tw.pending().includes(PREFIX+game.name)}));

  async function check(closing){
    const games=load();
    if(!games.length&&!active().length)return;
    const open=closing?new Set():await running();
    for(const key of active()){
      const game=games.find(g=>PREFIX+g.name===key);
      if(game&&open.has(game.exe))continue;
      await apply();
      await tw.remove(key);
      changed(key,false);
    }
    for(const game of games){
      const key=PREFIX+game.name;
      if(!open.has(game.exe)){seen.delete(key);continue;}
      if(seen.has(key))continue;
      if(!tw.pending().includes(key)){
        await apply();
        const results=await tw.apply(key,game.tweaks.flatMap(name=>buttons[name]||[]),()=>{});
        changed(key,true,results);
      }
      seen.add(key);
    }
  }
  // Si la app está ocupada con otro cambio, se reintenta en la siguiente vuelta.
  const tick=(closing=false)=>{
    if(working)return closing?working.then(()=>tick(true)):working;
    working=check(closing).catch(()=>{}).finally(()=>{working=null;});
    return working;
  };
  return {add,remove,list,active,tick};
}
module.exports={create,CHOICES};
