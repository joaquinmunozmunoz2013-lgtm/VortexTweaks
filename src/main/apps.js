const execFile=require('util').promisify(require('child_process').execFile);
const PS='HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall;HKLM:\\Software\\Wow6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall;HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall';
async function list(run=execFile){const script=`$roots='${PS}'.Split(';'); $apps=@(foreach($root in $roots){Get-ChildItem $root -ErrorAction SilentlyContinue | ForEach-Object {$p=Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue; if($p.DisplayName -and $p.UninstallString){[PSCustomObject]@{name=[string]$p.DisplayName;publisher=[string]$p.Publisher;version=[string]$p.DisplayVersion;uninstall=[string]$p.UninstallString;iconPath=[string]$p.DisplayIcon;location=[string]$p.InstallLocation;sizeKB=$p.EstimatedSize}}}}); $apps | ConvertTo-Json -Compress`;const r=await run('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-Command',script],{windowsHide:true,maxBuffer:4*1024*1024});if(!r.stdout.trim())return [];const x=JSON.parse(r.stdout);return (Array.isArray(x)?x:[x]).filter(a=>a.name&&a.uninstall).sort((a,b)=>a.name.localeCompare(b.name));}
// La pantalla solo señala cuál; el comando que se ejecuta sale siempre de la lista de Windows.
function registered(app,entries){const found=entries.find(e=>e.name===app?.name&&e.uninstall===app?.uninstall);if(!found)throw new Error('Esa aplicación ya no está en la lista de Windows. Actualiza la lista.');return found;}
// Acepta un solo programa local con sus argumentos; pone comillas a las rutas con espacios que vienen sin ellas.
function commandLine(text){
  const raw=typeof text==='string'?text.trim():'',bare=raw.match(/^([a-z]:\\[^"]*?\.exe)(?=\s|$)(.*)$/i);
  const command=bare?'"'+bare[1]+'"'+bare[2]:raw;
  const local=/^("[a-z]:\\[^"]+"|[\w.-]+)(\s|$)/i.test(command);
  if(!local||/[\x00-\x1f%]/.test(command)||command.split('"').length%2===0||/[&|<>^]/.test(command.replace(/"[^"]*"/g,'')))
    throw new Error('El desinstalador de esta aplicación no es seguro de ejecutar desde aquí. Usa Configuración de Windows > Aplicaciones.');
  return command;
}
async function uninstall(app,run=execFile){return run('cmd.exe',['/d','/s','/c','"'+commandLine(app?.uninstall)+'"'],{windowsHide:false,windowsVerbatimArguments:true});}
module.exports={list,uninstall,registered,commandLine};
