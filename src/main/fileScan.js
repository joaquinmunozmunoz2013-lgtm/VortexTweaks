const fs=require('fs/promises');
const path=require('path');

async function largestFiles(root){
  const directory=await fs.realpath(root);
  const files=[];
  let visited=0;
  let limited=false;
  async function walk(folder,depth){
    if(depth>6){limited=true;return;}
    const entries=await fs.readdir(folder,{withFileTypes:true}).catch(()=>[]);
    for(const entry of entries){
      if(visited>=10000){limited=true;break;}
      visited++;
      if(entry.isSymbolicLink())continue;
      const target=path.join(folder,entry.name);
      if(entry.isDirectory())await walk(target,depth+1);
      else if(entry.isFile()){
        const stat=await fs.lstat(target).catch(()=>null);
        if(stat?.isFile()){
          files.push({name:entry.name,bytes:stat.size});
          files.sort((a,b)=>b.bytes-a.bytes);
          if(files.length>15)files.pop();
        }
      }
    }
  }
  await walk(directory,0);
  return {files,limited,visited};
}
module.exports={largestFiles};
