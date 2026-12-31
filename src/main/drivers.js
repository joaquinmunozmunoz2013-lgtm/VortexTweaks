// Drivers: lo que falta lo dice el Administrador de dispositivos; las versiones nuevas, Windows Update.
const {execFile}=require('child_process');

const run=(script,timeout=7200000)=>new Promise((resolve,reject)=>{
  execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.Encoding]::UTF8;"+script],
    {windowsHide:true,timeout,encoding:'utf8',maxBuffer:4e6},(error,stdout)=>error?reject(error):resolve(stdout));
});
const rows=text=>text.trim()?[].concat(JSON.parse(text)):[];

const SEARCH="$s=(New-Object -ComObject Microsoft.Update.Session).CreateUpdateSearcher();$found=$s.Search(\"IsInstalled=0 and Type='Driver' and IsHidden=0\").Updates";
const PROBLEMS={1:'Mal configurado',10:'No puede iniciarse',14:'Hay que reiniciar el PC',18:'Hay que reinstalar el driver',22:'Desactivado',28:'Falta el driver',31:'No funciona bien',43:'El dispositivo informó un error'};

async function missing(exec=run){
  const text=await exec('Get-CimInstance Win32_PnPEntity | Where-Object {$_.ConfigManagerErrorCode -ne 0} | Select-Object Name,ConfigManagerErrorCode | ConvertTo-Json -Compress');
  return rows(text).map(d=>({name:d.Name||'Dispositivo desconocido',problem:PROBLEMS[d.ConfigManagerErrorCode]||'Código '+d.ConfigManagerErrorCode}));
}

async function updates(exec=run){
  const text=await exec(SEARCH+";$found | ForEach-Object {[pscustomobject]@{id=$_.Identity.UpdateID;name=$_.Title;date=$_.DriverVerDate.ToString('yyyy-MM-dd');bytes=[double]$_.MaxDownloadSize}} | ConvertTo-Json -Compress");
  return rows(text);
}

const isId=id=>typeof id==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

// El id es lo único que entra en el script que corre como administrador: se valida antes.
function installScript(id){
  if(!isId(id))throw new Error('Driver no válido');
  return "$ErrorActionPreference='Stop';try{"+SEARCH+";$c=New-Object -ComObject Microsoft.Update.UpdateColl;"+
    "foreach($u in $found){if($u.Identity.UpdateID -eq '"+id+"'){if(-not $u.EulaAccepted){$u.AcceptEula()};[void]$c.Add($u)}};"+
    "if($c.Count -eq 0){exit 3};$session=New-Object -ComObject Microsoft.Update.Session;"+
    "$d=$session.CreateUpdateDownloader();$d.Updates=$c;[void]$d.Download();"+
    "$i=$session.CreateUpdateInstaller();$i.Updates=$c;$r=$i.Install();"+
    "if($r.ResultCode -ne 2){exit 2};if($r.RebootRequired){exit 10};exit 0}catch{exit 2}";
}

const RESULTS={0:'Driver instalado.',10:'Driver instalado. Reinicia el PC para terminar.',2:'Windows no pudo instalarlo. Prueba desde Windows Update.',3:'Ese driver ya no está en la lista.',1223:'Cancelado: no diste permiso de administrador.'};

async function install(id,exec=run){
  const encoded=Buffer.from(installScript(id),'utf16le').toString('base64');
  const out=await exec("try{$p=Start-Process \"$PSHOME\\powershell.exe\" -Verb RunAs -WindowStyle Hidden -Wait -PassThru -ArgumentList '-NoProfile','-NonInteractive','-EncodedCommand','"+encoded+"';$p.ExitCode}catch{1223}",7200000);
  return {message:RESULTS[Number(out.trim())]||RESULTS[2]};
}
module.exports={missing,updates,install,installScript,isId};
