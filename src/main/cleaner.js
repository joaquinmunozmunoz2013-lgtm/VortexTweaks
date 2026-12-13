const fs=require('fs/promises'),os=require('os'),path=require('path');
const {isInside}=require('../shared/validators');
// Solo %LOCALAPPDATA%\Temp; si TEMP apunta a otro lado, no se toca nada
function tempDir(){
  const local=process.env.LOCALAPPDATA;
  if(!local) throw new Error('Solo disponible en Windows');
  const dir=path.join(local,'Temp');
  return {dir,local};
}
async function find(){
  const {dir,local}=tempDir(),limit=Date.now()-24*3600e3,files=[];
  if(!isInside(await fs.realpath(local),await fs.realpath(dir))) throw new Error('Carpeta temporal no válida');
  async function walk(d){
    for(const e of await fs.readdir(d,{withFileTypes:true}).catch(()=>[])){
      const p=path.join(d,e.name);
      if(e.isSymbolicLink()||!isInside(dir,p)) continue;
      if(e.isDirectory()) await walk(p);
      else if(e.isFile()){const s=await fs.stat(p).catch(()=>null); if(s&&s.mtimeMs<limit&&s.ctimeMs<limit) files.push({p,size:s.size});}
    }
  }
  await walk(dir);
  return {dir,files};
}
const mb=l=>+(l.reduce((a,f)=>a+f.size,0)/1e6).toFixed(1);
exports.scan=async()=>{const {dir,files}=await find();return {dir,count:files.length,mb:mb(files)};};
exports.clean=async(stop=()=>false)=>{
  const {files}=await find(),done=[]; let failed=0;
  for(const f of files) if(stop()) break; else await fs.unlink(f.p).then(()=>done.push(f),()=>failed++);
  return {deleted:done.map(f=>f.p),failed,mb:mb(done)};
};
