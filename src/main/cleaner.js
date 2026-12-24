const fs=require('fs/promises'),os=require('os'),path=require('path');
const {isInside}=require('../shared/validators');
// Solo %LOCALAPPDATA%\Temp; si TEMP apunta a otro lado, no se toca nada
function tempDir(){
  const local=process.env.LOCALAPPDATA;
  if(!local) throw new Error('Solo disponible en Windows');
  const dir=path.join(local,'Temp');
  return {dir,local};
}
const exclusions={
  KeepLogs:['.log','.etl','.dmp'],
  KeepArchives:['.zip','.rar','.7z','.tar','.gz'],
  KeepInstallers:['.msi','.msix','.msp','.cab','.exe']
};
async function find(days=1,options={}){
  const protectedExtensions=new Set();
  for(const [name,extensions] of Object.entries(exclusions)){
    if(options[name])for(const extension of extensions)protectedExtensions.add(extension);
  }
  if(![1,7,30].includes(days))throw new Error('Antigüedad de temporales no válida.');
  const {dir,local}=tempDir(),limit=Date.now()-days*24*3600e3,files=[];
  if(!isInside(await fs.realpath(local),await fs.realpath(dir))) throw new Error('Carpeta temporal no válida');
  async function walk(d){
    for(const e of await fs.readdir(d,{withFileTypes:true}).catch(()=>[])){
      const p=path.join(d,e.name);
      if(e.isSymbolicLink()||!isInside(dir,p)) continue;
      if(e.isDirectory()) await walk(p);
      else if(e.isFile()&&!protectedExtensions.has(path.extname(e.name).toLowerCase())){const s=await fs.stat(p).catch(()=>null); if(s&&s.mtimeMs<limit&&s.ctimeMs<limit) files.push({p,size:s.size});}
    }
  }
  await walk(dir);
  return {dir,files};
}
const mb=l=>+(l.reduce((a,f)=>a+f.size,0)/1e6).toFixed(1);
exports.scan=async(days=1,options={})=>{const {dir,files}=await find(days,options);return {dir,count:files.length,mb:mb(files)};};
exports.summary=async(options={})=>{
  const {files}=await find(1,options);
  const types=new Map();
  for(const file of files){
    const extension=path.extname(file.p).toLowerCase()||'(sin extensión)';
    const entry=types.get(extension)||{name:extension,count:0,bytes:0};
    entry.count++;entry.bytes+=file.size;
    types.set(extension,entry);
  }
  return [...types.values()].sort((a,b)=>b.bytes-a.bytes).slice(0,10);
};
exports.clean=async(stop=()=>false,days=1,options={})=>{
  const {files}=await find(days,options),done=[]; let failed=0;
  for(const f of files) if(stop()) break; else await fs.unlink(f.p).then(()=>done.push(f),()=>failed++);
  return {deleted:done.map(f=>f.p),failed,mb:mb(done)};
};
