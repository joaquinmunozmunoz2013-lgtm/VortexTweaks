// Herramientas de red de solo lectura. Las que salen a internet solo corren al pulsar su botón.
const run=require('util').promisify(require('child_process').execFile);
const ps=async(script,timeout=20000)=>(await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',"[Console]::OutputEncoding=[Text.Encoding]::UTF8; "+script],{windowsHide:true,timeout})).stdout.trim();
const one=value=>[].concat(value??[]);
const mbps=(bytes,ms)=>(bytes*8/1e6/(Math.max(ms,1)/1000)).toFixed(1);

function parseWifi(text){
  const get=regex=>text.match(regex)?.[1]?.trim();
  const signal=get(/:\s*(\d{1,3})\s*%/);
  if(!signal)return ['No hay una conexión Wi-Fi activa (o el equipo usa cable).'];
  const quality=signal>=70?'buena':signal>=45?'regular':'débil';
  const rates=[...text.matchAll(/\(Mbps\)\s*:\s*([\d.,]+)/g)].map(match=>match[1]);
  const lines=['Red: '+(get(/^\s*SSID\s*:\s*(.+)$/m)||'oculta'),'Señal: '+signal+' % ('+quality+')'];
  const band=get(/^\s*(?:Banda|Band)\s*:\s*(.+)$/m),channel=get(/^\s*(?:Canal|Channel)\s*:\s*(\d+)/m),radio=get(/(802\.11\w+)/);
  if(band||channel)lines.push([band&&'Banda '+band,channel&&'Canal '+channel].filter(Boolean).join(' · '));
  if(radio)lines.push('Estándar: '+radio);
  if(rates.length>1)lines.push('Enlace con el router: recibe '+rates[0]+' Mbps · envía '+rates[1]+' Mbps');
  return lines;
}

// Cada muestra es el tiempo en ms, o -1 si se perdió.
function summarizeLoss({router,internet}){
  const describe=(name,samples)=>{
    const ok=samples.filter(ms=>ms>=0);
    return name+': '+(samples.length-ok.length)+'/'+samples.length+' perdidos'+(ok.length?' · '+Math.round(ok.reduce((a,b)=>a+b,0)/ok.length)+' ms de media':'');
  };
  const lost=samples=>samples.filter(ms=>ms<0).length;
  const near=one(router),far=one(internet);
  const routerSilent=!near.length||lost(near)===near.length;
  let advice;
  if(lost(far)===far.length)advice=routerSilent?'No responde ni el router ni internet: revisa el cable o el Wi-Fi.':'El router responde, pero no llega a internet: revisa tu proveedor.';
  else if(!routerSilent&&lost(near))advice='Hay pérdida entre tu PC y el router: acércate al Wi-Fi o usa cable.';
  else if(lost(far))advice='El router va bien; la pérdida está más allá, probablemente en tu proveedor.';
  else advice='Sin pérdida hasta internet en esta prueba.';
  return [near.length?describe('Router',near):'Router: no se encontró',describe('Internet',far),...(routerSilent&&near.length&&lost(far)<far.length?['Tu router no responde a ping; es normal en algunos.']:[]),advice];
}

const LOSS_SCRIPT="$gateway=(Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Sort-Object RouteMetric | Select-Object -First 1).NextHop; $ping=New-Object Net.NetworkInformation.Ping; function Measure-Ip($ip){ @(1..10 | ForEach-Object { try { $reply=$ping.Send($ip,1000); if($reply.Status -eq 'Success'){[int]$reply.RoundtripTime}else{-1} } catch { -1 } }) }; [pscustomobject]@{router=$(if($gateway){Measure-Ip $gateway}else{@()});internet=Measure-Ip '1.1.1.1'} | ConvertTo-Json -Compress";
// .NET directo: Get-NetIPConfiguration puede tardar más de 20 s.
const DETAILS_SCRIPT="[Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() | Where-Object { $_.OperationalStatus -eq 'Up' -and $_.NetworkInterfaceType -ne 'Loopback' } | ForEach-Object { $p=$_.GetIPProperties(); [pscustomobject]@{name=$_.Name;ip=(($p.UnicastAddresses.Address | Where-Object AddressFamily -eq 'InterNetwork') -join ', ');gateway=(($p.GatewayAddresses.Address | Where-Object AddressFamily -eq 'InterNetwork') -join ', ');dns=(($p.DnsAddresses | Where-Object AddressFamily -eq 'InterNetwork') -join ', ');speed=$(if($_.Speed -gt 0){'{0:0} Mbps' -f ($_.Speed/1e6)}else{''})} } | ConvertTo-Json -Compress";
const LIVE_SCRIPT="function Get-Total{ $s=Get-NetAdapterStatistics; [pscustomobject]@{down=($s | Measure-Object ReceivedBytes -Sum).Sum;up=($s | Measure-Object SentBytes -Sum).Sum} }; $a=Get-Total; $clock=[Diagnostics.Stopwatch]::StartNew(); Start-Sleep -Seconds 2; $b=Get-Total; [pscustomobject]@{down=$b.down-$a.down;up=$b.up-$a.up;ms=$clock.ElapsedMilliseconds} | ConvertTo-Json -Compress";

async function download(){
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),20000);
  let bytes=0,start=Date.now();
  try{
    const response=await fetch('https://speed.cloudflare.com/__down?bytes=25000000',{signal:stop.signal});
    if(!response.ok)throw new Error('respuesta '+response.status);
    start=Date.now();
    for await(const chunk of response.body)bytes+=chunk.length;
  }catch(error){if(!bytes)throw error;}
  finally{clearTimeout(timer);}
  return {bytes,ms:Date.now()-start};
}
async function upload(){
  const body=Buffer.alloc(5000000),start=Date.now();
  const response=await fetch('https://speed.cloudflare.com/__up',{method:'POST',body,signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error('respuesta '+response.status);
  await response.arrayBuffer();
  return {bytes:body.length,ms:Date.now()-start};
}

const EXTERNAL=['loss','speed','publicip'];
const tools={
  wifi:async()=>{
    try{return parseWifi((await run('cmd.exe',['/d','/c','chcp 65001>nul & netsh wlan show interfaces'],{windowsHide:true,timeout:10000})).stdout);}
    catch{return ['Windows no permitió leer el Wi-Fi. En Windows 11 puede hacer falta activar Ubicación.'];}
  },
  details:async()=>{
    const list=one(JSON.parse(await ps(DETAILS_SCRIPT)||'[]'));
    return list.length?list.map(a=>[a.name,'IP '+(a.ip||'—'),'Router '+(a.gateway||'—'),'DNS '+(a.dns||'—'),a.speed].filter(Boolean).join(' · ')):['No hay adaptadores conectados.'];
  },
  live:async()=>{
    const d=JSON.parse(await ps(LIVE_SCRIPT));
    return ['Bajando ahora: '+mbps(d.down,d.ms)+' Mbps','Subiendo ahora: '+mbps(d.up,d.ms)+' Mbps','Es el uso de este momento, no la velocidad máxima.'];
  },
  loss:async()=>summarizeLoss(JSON.parse(await ps(LOSS_SCRIPT,45000))),
  speed:async()=>{
    const down=await download();
    const up=await upload().catch(()=>null);
    return ['Descarga: '+mbps(down.bytes,down.ms)+' Mbps',up?'Subida: '+mbps(up.bytes,up.ms)+' Mbps':'No se pudo medir la subida.','Medido contra Cloudflare con una sola conexión; puede quedar por debajo de tu plan.'];
  },
  publicip:async()=>{
    const text=await (await fetch('https://1.1.1.1/cdn-cgi/trace',{signal:AbortSignal.timeout(8000)})).text();
    const ip=text.match(/^ip=(.+)$/m)?.[1],country=text.match(/^loc=(.+)$/m)?.[1];
    return ip?['IP pública: '+ip,'País detectado: '+(country||'desconocido'),'No la incluyas en capturas que vayas a compartir.']:['No se pudo obtener la IP pública.'];
  }
};
async function netTool(kind,options={}){
  if(!Object.hasOwn(tools,kind))throw new Error('Diagnóstico no permitido.');
  if(options.LocalNetwork&&EXTERNAL.includes(kind))return ['Desactivado: tienes activa «Consulta de red local».'];
  return tools[kind]();
}
module.exports={netTool,parseWifi,summarizeLoss};
