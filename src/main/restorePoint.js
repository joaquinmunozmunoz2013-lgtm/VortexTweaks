// Crea un punto de restauración de Windows. Necesita administrador: Windows muestra su aviso (UAC).
const {execFile}=require('child_process');
const encode=script=>Buffer.from(script,'utf16le').toString('base64');
// Salida: 0 creado, 2 falló, 3 Windows ya hizo uno en las últimas 24 h, 4 sin permiso de administrador.
const elevated="try{Checkpoint-Computer -Description 'NimboTweaks' -RestorePointType MODIFY_SETTINGS -WarningVariable w -ErrorAction Stop;if($w){exit 3};exit 0}catch{exit 2}";
const launcher=`try{$p=Start-Process "$PSHOME\\powershell.exe" -Verb RunAs -WindowStyle Hidden -Wait -PassThru -ErrorAction Stop -ArgumentList '-NoProfile','-NonInteractive','-EncodedCommand','${encode(elevated)}';exit $p.ExitCode}catch{exit 4}`;
const messages={
  0:'Punto de restauración creado.',
  3:'Windows ya creó un punto en las últimas 24 horas; puedes usar ese.',
  4:'No se creó: se necesita permiso de administrador.'
};
const runPowerShell=()=>new Promise(resolve=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',encode(launcher)],{windowsHide:true,timeout:180000},error=>resolve(error?error.code:0)));
async function createRestorePoint(run=runPowerShell){
  const code=await run();
  return {ok:code===0,message:messages[code]||'No se pudo crear. Revisa que "Protección del sistema" esté activada en el disco C:.'};
}
module.exports={createRestorePoint};
