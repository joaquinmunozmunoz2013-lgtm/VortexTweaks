const fs=require('fs'),path=require('path');
let file;
exports.init=dir=>{file=path.join(dir,'historial.jsonl');};
exports.add=(action,result,files=[])=>fs.appendFileSync(file,JSON.stringify({date:new Date().toISOString(),action,result,files})+'\n');
exports.read=()=>{
  let text;try{text=fs.readFileSync(file,'utf8');}catch(e){if(e.code==='ENOENT')return [];throw e;}
  return text.split('\n').filter(Boolean).flatMap(line=>{try{return [JSON.parse(line)];}catch{return [];}}).reverse();
};
