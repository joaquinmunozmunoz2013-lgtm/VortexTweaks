const fs=require('fs'),path=require('path'),crypto=require('crypto');
const NAME=/^\d+-[a-f0-9-]+\.json$/i,KEEP=50;
const read=file=>{try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch{return null;}};

function save(folder,latest,data){
  // Un reintento que falla no cambia nada: no hace falta otra copia igual.
  if(JSON.stringify(read(latest)?.activeTweaks)===JSON.stringify(data.activeTweaks))return;
  const text=JSON.stringify(data,null,2);
  fs.mkdirSync(folder,{recursive:true});
  fs.writeFileSync(path.join(folder,Date.now()+'-'+crypto.randomUUID()+'.json'),text,{flag:'wx'});
  fs.writeFileSync(latest+'.tmp',text);
  fs.renameSync(latest+'.tmp',latest);
  for(const old of fs.readdirSync(folder).filter(name=>NAME.test(name)).sort().slice(0,-KEEP))fs.rmSync(path.join(folder,old),{force:true});
}

function list(folder){
  if(!fs.existsSync(folder))return [];
  return fs.readdirSync(folder,{withFileTypes:true}).filter(entry=>entry.isFile()&&NAME.test(entry.name)).flatMap(entry=>{
    const data=read(path.join(folder,entry.name));
    return typeof data?.createdAt==='string'?[{id:entry.name,date:data.createdAt,count:data.activeTweaks?.length||0}]:[];
  }).sort((a,b)=>b.date.localeCompare(a.date));
}

module.exports={save,list};
