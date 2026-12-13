const fs=require('fs');
const {promisify}=require('util');
const {execFile}=require('child_process');
const run=promisify(execFile);
const KEY='HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';

function create(file,exec=run){
  const readDisabled=()=>{try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){if(e.code==='ENOENT')return {};throw new Error('No se pudo leer la copia de programas de inicio.');}};
  const save=data=>{fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2));fs.renameSync(file+'.tmp',file);};
  async function enabled(){
    let output;
    try{output=(await exec('reg',['query',KEY])).stdout;}catch(e){if(e.code===1)return [];throw e;}
    return output.split(/\r?\n/).map(line=>line.match(/^\s+(.+?)\s+(REG_SZ|REG_EXPAND_SZ)\s+(.+)$/)).filter(Boolean).map(m=>({name:m[1],kind:m[2],command:m[3],enabled:true}));
  }
  async function list(){
    const active=await enabled(),disabled=readDisabled();
    return [...active,...Object.entries(disabled).filter(([name])=>!active.some(item=>item.name===name)).map(([name,item])=>({name,...item,enabled:false}))].sort((a,b)=>a.name.localeCompare(b.name));
  }
  async function toggle(name){
    if(typeof name!=='string'||!name||name.length>200||/[\r\n]/.test(name))throw new Error('Nombre no válido');
    const active=await enabled(),disabled=readDisabled();
    const item=active.find(entry=>entry.name===name);
    if(item){
      disabled[name]={kind:item.kind,command:item.command};save(disabled);
      try{await exec('reg',['delete',KEY,'/v',name,'/f']);}catch(e){delete disabled[name];save(disabled);throw e;}
      return {name,enabled:false};
    }
    if(!disabled[name])throw new Error('Programa de inicio no encontrado');
    const saved=disabled[name];
    await exec('reg',['add',KEY,'/v',name,'/t',saved.kind,'/d',saved.command,'/f']);
    delete disabled[name];save(disabled);
    return {name,enabled:true};
  }
  return {list,toggle};
}
module.exports={create};
