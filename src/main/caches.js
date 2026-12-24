// Cachés de programas. Solo borra archivos dentro de carpetas de caché conocidas:
// nunca contraseñas, cookies, historial ni las carpetas en sí.
const fs=require('fs/promises'),path=require('path');
const {isInside}=require('../shared/validators');
const WEB=['Cache','Code Cache','GPUCache'];

const subfolders=async(root,match=/./)=>(await fs.readdir(root,{withFileTypes:true}).catch(()=>[]))
  .filter(entry=>entry.isDirectory()&&match.test(entry.name)).map(entry=>path.join(root,entry.name));
const chromium=async root=>(await subfolders(root,/^(Default|Profile \d+)$/)).flatMap(profile=>WEB.map(name=>path.join(profile,name)));

function categories(env){
  const local=env.LOCALAPPDATA,roaming=env.APPDATA;
  if(!local||!roaming)throw new Error('Solo disponible en Windows');
  const at=(base,...parts)=>path.join(base,...parts);
  return [
    {id:'thumbs',name:'Miniaturas e iconos',base:local,flat:/^(thumbcache|iconcache)_.*\.db$/i,dirs:async()=>[at(local,'Microsoft','Windows','Explorer')]},
    {id:'shaders',name:'Caché de gráficos (shaders)',base:local,dirs:async()=>['D3DSCache','NVIDIA/DXCache','NVIDIA/GLCache','AMD/DxCache','AMD/DxcCache','AMD/GLCache'].map(dir=>at(local,...dir.split('/')))},
    {id:'chrome',name:'Caché de Chrome',base:local,dirs:()=>chromium(at(local,'Google','Chrome','User Data'))},
    {id:'edge',name:'Caché de Edge',base:local,dirs:()=>chromium(at(local,'Microsoft','Edge','User Data'))},
    {id:'brave',name:'Caché de Brave',base:local,dirs:()=>chromium(at(local,'BraveSoftware','Brave-Browser','User Data'))},
    {id:'firefox',name:'Caché de Firefox',base:local,dirs:async()=>(await subfolders(at(local,'Mozilla','Firefox','Profiles'))).map(profile=>path.join(profile,'cache2'))},
    {id:'discord',name:'Caché de Discord',base:roaming,dirs:async()=>WEB.map(name=>at(roaming,'discord',name))},
    {id:'crashes',name:'Volcados e informes de errores',base:local,dirs:async()=>['CrashDumps','Microsoft/Windows/WER/ReportArchive','Microsoft/Windows/WER/ReportQueue'].map(dir=>at(local,...dir.split('/')))}
  ];
}

async function files(category){
  const base=await fs.realpath(category.base).catch(()=>null);
  if(!base)return [];
  const found=[];
  async function walk(folder){
    for(const entry of await fs.readdir(folder,{withFileTypes:true}).catch(()=>[])){
      const target=path.join(folder,entry.name);
      if(entry.isSymbolicLink())continue;
      if(entry.isDirectory()){if(!category.flat)await walk(target);continue;}
      if(!entry.isFile()||(category.flat&&!category.flat.test(entry.name)))continue;
      const stat=await fs.lstat(target).catch(()=>null);
      if(stat?.isFile())found.push({path:target,bytes:stat.size});
    }
  }
  for(const folder of await category.dirs()){
    // Una unión en medio de la ruta podría sacar el borrado fuera de la carpeta del usuario.
    const real=await fs.realpath(folder).catch(()=>null);
    if(real&&isInside(base,real))await walk(real);
  }
  return found;
}

async function scan(env=process.env){
  const results=[];
  for(const category of categories(env)){
    const found=await files(category);
    if(found.length)results.push({id:category.id,name:category.name,bytes:found.reduce((sum,f)=>sum+f.bytes,0),count:found.length});
  }
  return results;
}
async function clean(ids,env=process.env){
  let bytes=0,count=0,failed=0;
  for(const category of categories(env).filter(c=>ids.includes(c.id))){
    for(const file of await files(category)){
      // Lo que un programa abierto tiene bloqueado se deja.
      await fs.unlink(file.path).then(()=>{bytes+=file.bytes;count++;},()=>failed++);
    }
  }
  return {bytes,count,failed};
}
module.exports={scan,clean};
