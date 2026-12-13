const run=require('util').promisify(require('child_process').execFile);
const {canClose}=require('../shared/validators');
async function list(){
  const {stdout}=await run('tasklist',['/FO','CSV','/NH'],{windowsHide:true});
  return stdout.trim().split(/\r?\n/).map(l=>l.slice(1,-1).split('","'))
    .filter(c=>c[3]!=='0'&&canClose(c[0]))
    .map(c=>({name:c[0],pid:+c[1],mb:Math.round(+c[4].replace(/\D/g,'')/1024)}))
    .sort((a,b)=>b.mb-a.mb).slice(0,15);
}
// Sin /F: cierre normal, no forzado
const close=pid=>run('taskkill',['/PID',String(pid)],{windowsHide:true}).then(()=>true,()=>false);
module.exports={list,close};
