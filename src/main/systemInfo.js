const os=require('os'),fs=require('fs'),{execFile}=require('child_process');
let gpu='No disponible';
let gpuChecked=0;
let gpuPending=false;
function refreshGpu(){
  if(gpuPending||Date.now()-gpuChecked<300000) return;
  gpuPending=true;
  gpuChecked=Date.now();
  execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command','(Get-CimInstance Win32_VideoController | Select-Object -First 1 -ExpandProperty Name)'],{windowsHide:true,timeout:10000,encoding:'utf8'},(error,stdout)=>{
    if(!error&&stdout.trim()) gpu=stdout.trim();
    gpuPending=false;
  });
}
let bootSeconds=null;
let bootChecked=false;
// Windows registra el arranque una sola vez por sesión; se consulta una vez y se guarda en memoria.
// shortcut: si stats() se llama antes de que termine esta consulta, bootSeconds sale null esa vez; se corrige en la siguiente llamada.
// shortcut: toma el evento 100 más reciente sin más verificación; si el registro de diagnóstico está desactivado, puede devolver un arranque viejo.
function refreshBoot(){
  if(bootChecked)return;
  bootChecked=true;
  execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',"(Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-Diagnostics-Performance/Operational';Id=100} -MaxEvents 1 -ErrorAction Stop | ForEach-Object {([xml]$_.ToXml()).Event.EventData.Data | Where-Object Name -eq 'BootTime' | Select-Object -ExpandProperty '#text'})"],{windowsHide:true,timeout:10000,encoding:'utf8'},(error,stdout)=>{
    const ms=Number((stdout||'').trim());
    if(!error&&Number.isFinite(ms)&&ms>0) bootSeconds=Math.round(ms/1000);
  });
}
let last=snap();
function snap(){return os.cpus().reduce((a,{times:t})=>({idle:a.idle+t.idle,total:a.total+t.user+t.nice+t.sys+t.idle+t.irq}),{idle:0,total:0});}
exports.stats=()=>{
  const now=snap(),d=now.total-last.total;
  const cpu=d?Math.round(100*(1-(now.idle-last.idle)/d)):0; last=now;
  const ram=Math.round(100*(1-os.freemem()/os.totalmem()));
  const s=fs.statfsSync((process.env.SystemDrive||'C:')+'\\');
  const free=s.bavail*s.bsize,freePct=Math.round(100*s.bavail/s.blocks);
  // Puntuación orientativa: resta por CPU y RAM altas y por disco casi lleno
  const score=Math.max(0,100-Math.max(0,cpu-50)-Math.max(0,ram-60)-Math.max(0,20-freePct)*2);
  const model=os.cpus()[0].model.trim();
  refreshGpu();refreshBoot();
  return {cpu,ram,freeGB:Math.round(free/1e9),score:Math.round(score),uptimeH:Math.floor(os.uptime()/3600),bootSeconds,
    components:{cpu:model,cores:os.cpus().length,ramGB:Math.round(os.totalmem()/2**30),gpu,temperature:'No disponible',arch:os.arch(),platform:process.platform},
    info:`${os.hostname()} · ${os.version()} (${os.arch()}) · ${model} · ${Math.round(os.totalmem()/2**30)} GB de RAM`};
};
