const os=require('os'),fs=require('fs');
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
  return {cpu,ram,freeGB:Math.round(free/1e9),score:Math.round(score),uptimeH:Math.floor(os.uptime()/3600),
    info:`${os.hostname()} · ${os.version()} (${os.arch()}) · ${os.cpus()[0].model.trim()} · ${Math.round(os.totalmem()/2**30)} GB de RAM`};
};
