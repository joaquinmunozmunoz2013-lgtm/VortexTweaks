const os=require('os'),dns=require('dns'),tcp=require('net');
const run=require('util').promisify(require('child_process').execFile);
const ping=()=>new Promise(res=>{
  const t=Date.now(),s=tcp.connect(443,'1.1.1.1');
  const end=v=>{s.destroy();res(v);};
  s.setTimeout(3000,()=>end(null)); s.on('connect',()=>end(Date.now()-t)); s.on('error',()=>end(null));
});
exports.info=async(options={})=>({
  ip:Object.values(os.networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&!i.internal).map(i=>i.address).join(', ')||'Sin red',
  dns:dns.getServers().join(', '),
  ms:options.LocalNetwork?null:await ping(),
  localOnly:!!options.LocalNetwork,
  hideSoon:!!options.HideNetworkSoon
});
exports.flush=()=>run('ipconfig',['/flushdns'],{windowsHide:true}).then(()=>true,()=>false);
exports.diagnostics=async (kind,options={})=>{
  if(kind==='latency'){
    const samples=[];
    const attempts=options.ExtendedTcp?10:5;
    for(let i=0;i<attempts;i++)samples.push(await ping());
    const valid=samples.filter(value=>value!==null);
    const lines=['Pruebas TCP: '+valid.length+'/'+attempts+' correctas'];
    if(valid.length){
      const min=Math.min(...valid),max=Math.max(...valid);
      const avg=Math.round(valid.reduce((sum,value)=>sum+value,0)/valid.length);
      lines.push('Mínima: '+min+' ms · Promedio: '+avg+' ms · Máxima: '+max+' ms');
      if(options.ExtendedTcp&&valid.length>1)lines.push('Diferencia entre extremos: '+(max-min)+' ms');
    }else lines.push('No se completó ninguna conexión.');
    return lines;
  }
  if(kind==='dns'){
    const start=Date.now();
    let timer;
    try{
      await Promise.race([dns.promises.lookup('example.com'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Tiempo de espera agotado')),5000);})]);
      return ['Resolución DNS correcta','Tiempo de consulta: '+(Date.now()-start)+' ms'];
    }catch(error){return ['No se pudo completar la consulta DNS',error.message];}
    finally{clearTimeout(timer);}
  }
  if(kind==='adapters'){
    const result=await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',"Get-NetAdapter | Where-Object Status -eq 'Up' | Select-Object -ExpandProperty LinkSpeed"],{windowsHide:true,timeout:10000});
    const speeds=result.stdout.trim().split(/\r?\n/).filter(Boolean);
    return speeds.length?speeds.map((speed,index)=>'Adaptador activo '+(index+1)+': '+speed):['No se detectaron adaptadores activos.'];
  }
  if(kind==='traffic'||kind==='connections'){
    const script=kind==='traffic'
      ? 'Get-NetAdapterStatistics -ErrorAction Stop | Select-Object ReceivedBytes,SentBytes,ReceivedPacketErrors,OutboundPacketErrors | ConvertTo-Json -Compress'
      : 'Get-NetTCPConnection -ErrorAction Stop | Group-Object State | Select-Object Name,Count | ConvertTo-Json -Compress';
    const result=await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:15000});
    const parsed=JSON.parse(result.stdout.trim()||'[]');
    const entries=Array.isArray(parsed)?parsed:[parsed];
    if(kind==='connections')return entries.length?entries.map(item=>item.Name+': '+item.Count):['Sin conexiones TCP registradas.'];
    return entries.length?entries.map((item,index)=>'Adaptador '+(index+1)+' · Recibido: '+(item.ReceivedBytes/1048576).toFixed(1)+' MiB · Enviado: '+(item.SentBytes/1048576).toFixed(1)+' MiB · Errores: '+(Number(item.ReceivedPacketErrors||0)+Number(item.OutboundPacketErrors||0))):['Sin estadísticas de adaptadores disponibles.'];
  }
  throw new Error('Diagnóstico no permitido.');
};
