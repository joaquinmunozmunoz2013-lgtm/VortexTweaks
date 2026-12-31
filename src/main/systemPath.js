// Los programas de Windows se buscan primero en la carpeta del sistema, nunca en la carpeta desde la que se abrió la app.
const path=require('path').win32;
function secure(proc=process){
  const system=path.join(proc.env.SystemRoot||'C:\\Windows','System32');
  const key=Object.keys(proc.env).find(name=>name.toLowerCase()==='path')||'Path';
  proc.env[key]=[system,path.join(system,'Wbem'),path.join(system,'WindowsPowerShell','v1.0'),proc.env[key]].filter(Boolean).join(';');
  proc.chdir(system);
}
module.exports={secure};
