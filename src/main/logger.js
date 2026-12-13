const fs=require('fs'),path=require('path');
let file;
exports.init=dir=>{file=path.join(dir,'historial.jsonl');};
exports.add=(action,result,files=[])=>fs.appendFileSync(file,JSON.stringify({date:new Date().toISOString(),action,result,files})+'\n');
exports.read=()=>{try{return fs.readFileSync(file,'utf8').trim().split('\n').map(JSON.parse).reverse();}catch{return [];}};
