// Modo prueba: un ajuste se deshace solo si no se confirma a tiempo. Se guarda en disco para que un cierre inesperado también lo deshaga.
const fs=require('fs');
const MINUTES=10,RETRY=60000;

function create({file,tw,backup=()=>{},changed=()=>{},now=Date.now}){
  let running=null,ending='';
  const load=()=>{try{const data=JSON.parse(fs.readFileSync(file,'utf8'));return data&&typeof data==='object'&&!Array.isArray(data)?data:{};}catch{return {};}};
  const save=data=>{fs.writeFileSync(file+'.tmp',JSON.stringify(data));fs.renameSync(file+'.tmp',file);};
  const forget=name=>{const data=load();if(Object.hasOwn(data,name)){delete data[name];save(data);}};

  // Se apunta antes de aplicar: si la app se cierra a mitad, al abrirla se deshace igual.
  async function start(name,apply){
    if(tw.pending().includes(name))throw new Error('Ese ajuste ya está activo.');
    save({...load(),[name]:now()+MINUTES*60000});
    try{return await apply();}
    finally{if(!tw.pending().includes(name))forget(name);}
  }
  function keep(name){
    if(ending===name||!Object.hasOwn(load(),name))throw new Error('La prueba ya terminó.');
    forget(name);
  }
  async function check(all){
    for(const [name,end] of Object.entries(load())){
      if(!all&&end>now())continue;
      if(!tw.pending().includes(name)){forget(name);continue;}
      let ok=false;
      ending=name;
      try{backup();ok=(await tw.remove(name)).every(result=>result.ok);}catch{ /* ocupada: se reintenta */ }
      ending='';
      if(ok)forget(name);
      else if(Object.hasOwn(load(),name))save({...load(),[name]:now()+RETRY});
      changed(name,ok);
    }
  }
  const tick=(all=false)=>{
    if(running)return all?running.then(()=>tick(true)):running;
    running=check(all).finally(()=>{running=null;});
    return running;
  };
  // Apagado a mano: el apunte caduca solo, pero ya no se muestra.
  const list=()=>{const on=tw.pending();return Object.fromEntries(Object.entries(load()).filter(([name])=>on.includes(name)));};
  return {start,keep,forget,tick,list};
}
module.exports={create,MINUTES};
