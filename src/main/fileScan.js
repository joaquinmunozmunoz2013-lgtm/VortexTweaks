const fs=require('fs/promises');
const {createReadStream}=require('fs');
const {createHash}=require('crypto');
const path=require('path');

// Recorre la carpeta sin seguir enlaces; con límite para no colgarse en discos enormes.
async function scanFolder(root,onFile,maxItems=10000,maxDepth=6){
  const directory=await fs.realpath(root);
  let visited=0;
  let limited=false;
  async function walk(folder,depth){
    if(depth>maxDepth){limited=true;return;}
    const entries=await fs.readdir(folder,{withFileTypes:true}).catch(()=>[]);
    for(const entry of entries){
      if(visited>=maxItems){limited=true;break;}
      visited++;
      if(entry.isSymbolicLink())continue;
      const target=path.join(folder,entry.name);
      if(entry.isDirectory())await walk(target,depth+1);
      else if(entry.isFile()){
        const stat=await fs.lstat(target).catch(()=>null);
        if(stat?.isFile())onFile({name:entry.name,path:target,bytes:stat.size});
      }
    }
  }
  await walk(directory,0);
  return {directory,visited,limited};
}

async function largestFiles(root){
  const files=[];
  const {limited,visited}=await scanFolder(root,({name,bytes})=>{
    files.push({name,bytes});
    files.sort((a,b)=>b.bytes-a.bytes);
    if(files.length>15)files.pop();
  });
  return {files,limited,visited};
}

const hashFile=async file=>{
  const hash=createHash('sha256');
  for await(const chunk of createReadStream(file))hash.update(chunk);
  return hash.digest('hex');
};

// Solo informa: nunca borra. Primero agrupa por tamaño y solo lee los que coinciden.
async function duplicateFiles(root,maxBytes=4*1024**3){
  const bySize=new Map();
  const scan=await scanFolder(root,file=>{
    if(!file.bytes)return;
    if(!bySize.has(file.bytes))bySize.set(file.bytes,[]);
    bySize.get(file.bytes).push(file);
  });
  let {limited}=scan,read=0;
  const groups=[];
  for(const [bytes,files] of [...bySize].sort((a,b)=>b[0]-a[0])){
    if(files.length<2)continue;
    if(read+bytes*files.length>maxBytes){limited=true;continue;}
    read+=bytes*files.length;
    const byHash=new Map();
    for(const file of files){
      const key=await hashFile(file.path).catch(()=>null);
      if(!key)continue;
      if(!byHash.has(key))byHash.set(key,[]);
      byHash.get(key).push(path.relative(scan.directory,file.path));
    }
    for(const names of byHash.values())if(names.length>1)groups.push({names,bytes});
  }
  groups.sort((a,b)=>b.bytes*(b.names.length-1)-a.bytes*(a.names.length-1));
  return {groups:groups.slice(0,15),limited,visited:scan.visited};
}
// Cuánto ocupa cada carpeta directa de la elegida; los archivos sueltos van aparte.
async function folderSizes(root){
  const directory=await fs.realpath(root);
  const totals=new Map();
  const {limited,visited}=await scanFolder(directory,file=>{
    const parts=path.relative(directory,file.path).split(path.sep);
    const name=parts.length>1?parts[0]:'(archivos sueltos)';
    totals.set(name,(totals.get(name)||0)+file.bytes);
  },100000,20);
  const folders=[...totals].map(([name,bytes])=>({name,bytes})).sort((a,b)=>b.bytes-a.bytes).slice(0,15);
  return {folders,limited,visited};
}
module.exports={largestFiles,duplicateFiles,folderSizes};
