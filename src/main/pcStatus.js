// Estado del equipo para las tarjetas de Inicio. Solo lectura.
const fs=require('fs/promises');
const execFile=require('util').promisify(require('child_process').execFile);
const run=(command,args)=>execFile(command,args,{windowsHide:true,timeout:15000});
const one=value=>[].concat(value??[]);

// Una unidad de red caída puede tardar mucho; se descarta a los 2 s.
async function drives(statfs=fs.statfs,letters='CDEFGHIJKLMNOPQRSTUVWXYZ'){
  const found=await Promise.all([...letters].map(async letter=>{
    let timer;
    try{
      const s=await Promise.race([statfs(letter+':\\'),new Promise((_,reject)=>{timer=setTimeout(reject,2000);})]);
      return s.blocks?{letter,total:s.blocks*s.bsize,free:s.bavail*s.bsize}:null;
    }catch{return null;}
    finally{clearTimeout(timer);}
  }));
  return found.filter(Boolean);
}

// productState de Windows: el segundo dígito hexadecimal desde arriba indica activo; 0x10 al final, firmas viejas.
function antivirus(products){
  const list=one(products).map(p=>({name:p.displayName,on:((p.productState>>12)&0xF)===1,old:(p.productState&0xF0)===0x10}));
  return list.find(p=>p.on)||list[0]||null;
}

const SCRIPT="[Console]::OutputEncoding=[Text.Encoding]::UTF8; [pscustomobject]@{battery=@(Get-CimInstance Win32_Battery | Select-Object EstimatedChargeRemaining,BatteryStatus);antivirus=@(Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct -ErrorAction SilentlyContinue | Select-Object displayName,productState);design=@(Get-CimInstance -Namespace root/wmi -ClassName BatteryStaticData -ErrorAction SilentlyContinue | Select-Object InstanceName,DesignedCapacity);full=@(Get-CimInstance -Namespace root/wmi -ClassName BatteryFullChargedCapacity -ErrorAction SilentlyContinue | Select-Object InstanceName,FullChargedCapacity)} | ConvertTo-Json -Compress -Depth 3";
// Salud = capacidad plena actual / capacidad de diseño, de la misma batería física (InstanceName).
// shortcut: si hay varias baterías sin InstanceName coincidente, usa la primera de cada lista; raro en equipos de consumo.
function batteryHealth(info){
  const designs=one(info?.design),fulls=one(info?.full);
  const design=designs[0];
  if(!design)return null;
  const full=(fulls.find(f=>f.InstanceName&&f.InstanceName===design.InstanceName)||fulls[0])?.FullChargedCapacity;
  if(!design.DesignedCapacity||!full)return null;
  return Math.max(0,Math.min(100,Math.round(full/design.DesignedCapacity*100)));
}

// Nombre de clase CIM, no contador de rendimiento: los contadores cambian de nombre con el idioma de Windows.
const GPU_SCRIPT="(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction Stop | Where-Object Name -like '*engtype_3D' | Measure-Object UtilizationPercentage -Sum).Sum";

// ExtendedProperty('Size') da bytes; la columna de tamaño viene como texto según el idioma.
const EXTRA_SCRIPT="$h=Get-CimInstance Win32_QuickFixEngineering -ErrorAction SilentlyContinue | Where-Object InstalledOn | Sort-Object InstalledOn -Descending | Select-Object -First 1; $bin=(New-Object -ComObject Shell.Application).NameSpace(10); $n=0; $b=0; foreach($i in $bin.Items()){ $n++; $b+=[double]$i.ExtendedProperty('Size') }; [pscustomobject]@{update=$(if($h){([datetime]$h.InstalledOn).ToString('yyyy-MM-dd')});items=$n;bytes=$b} | ConvertTo-Json -Compress";

async function registry(command,key,value){
  try{return (await command('reg',value?['query',key,'/v',value]:['query',key])).stdout;}
  catch{return null;}
}
async function firewallOn(command){
  const base='HKLM\\SYSTEM\\CurrentControlSet\\Services\\SharedAccess\\Parameters\\FirewallPolicy\\';
  const values=await Promise.all(['StandardProfile','PublicProfile','DomainProfile'].map(p=>registry(command,base+p,'EnableFirewall')));
  if(values.some(v=>v===null))return null;
  return values.every(v=>/0x1\b/.test(v));
}
async function restartPending(command){
  const found=await Promise.all([
    registry(command,'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\WindowsUpdate\\Auto Update\\RebootRequired'),
    registry(command,'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Component Based Servicing\\RebootPending')
  ]);
  return found.some(v=>v!==null);
}

async function pcStatus({command=run,statfs}={}){
  const [volumes,info,gpu,extra,firewall,restart]=await Promise.all([
    drives(statfs),
    command('powershell.exe',['-NoProfile','-NonInteractive','-Command',SCRIPT]).then(r=>JSON.parse(r.stdout.trim()||'{}'),()=>null),
    command('powershell.exe',['-NoProfile','-NonInteractive','-Command',GPU_SCRIPT]).then(r=>{const n=Number(r.stdout.trim());return r.stdout.trim()&&Number.isFinite(n)?Math.min(100,Math.round(n)):null;},()=>null),
    command('powershell.exe',['-NoProfile','-NonInteractive','-Command',EXTRA_SCRIPT]).then(r=>JSON.parse(r.stdout.trim()||'{}'),()=>({})),
    firewallOn(command),
    restartPending(command)
  ]);
  const battery=one(info?.battery)[0];
  return {
    drives:volumes,
    // BatteryStatus 1 = descargando; el resto, con cargador.
    battery:battery?{percent:battery.EstimatedChargeRemaining,charging:battery.BatteryStatus!==1,health:batteryHealth(info)}:null,
    antivirus:info?antivirus(info.antivirus):null,
    gpu,firewall,restart,
    lastUpdate:/^\d{4}-\d{2}-\d{2}$/.test(extra.update)?extra.update:null,
    recycleBin:Number.isFinite(extra.items)?{items:extra.items,bytes:Number(extra.bytes)||0}:null
  };
}
module.exports={pcStatus,drives,antivirus,batteryHealth};
