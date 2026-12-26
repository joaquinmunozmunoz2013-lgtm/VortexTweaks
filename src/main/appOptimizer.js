const {execFile}=require('child_process');
const run=(file,args)=>new Promise((resolve,reject)=>execFile(file,args,{windowsHide:true},(e,stdout,stderr)=>e?reject(e):resolve(stdout.trim())));
const apps={
 'TikTok Live Studio':['TikTokLiveStudio','TikTok Live Studio'],'OBS Studio':['obs'],'Streamlabs':['Streamlabs'],'Roblox':['RobloxPlayerBeta','RobloxPlayer'],'Fortnite':['FortniteClient-Win64-Shipping'],'Rocket League':['RocketLeague'],'VALORANT':['VALORANT-Win64-Shipping'],'Counter-Strike 2':['cs2'],'Minecraft':['javaw','MinecraftLauncher'],'League of Legends':['LeagueClient','League of Legends'],'Discord':['Discord'],'Chrome':['chrome'],'Spotify':['Spotify'],'Epic Games Launcher':['EpicGamesLauncher'],'Steam':['steam']
};
Object.assign(apps,{
  'Roblox Studio':['RobloxStudioBeta'],
  'Terraria':['Terraria'],
  'Overwatch':['Overwatch'],
  'Grand Theft Auto V':['GTA5','GTA5_Enhanced'],
  'Blender':['blender'],
  'Firefox':['firefox'],
  'Microsoft Edge':['msedge'],
  'Brave':['brave'],
  // shortcut: nombres de proceso supuestos para juegos no confirmados en esta PC; si no coinciden al detectar, ajustar al exe real.
  'Blood Strike':['BloodStrike','BloodStrike-Win64-Shipping'],
  'Rob Run':['RobloxPlayerBeta'],
  'PUBG: Battlegrounds':['TslGame'],
  'Apex Legends':['r5apex'],
  'Call of Duty: Warzone':['cod','ModernWarfare'],
  'Genshin Impact':['GenshinImpact'],
  'Kovaak\'s':['KovaaksFPSAimTrainer'],
  'Medal':['Medal']
});
async function detect(){const names=Object.values(apps).flat().map(x=>`'${x}'`).join(',');const script=`$n=@(${names});Get-Process | Where-Object { $n -contains $_.ProcessName } | Select-Object -ExpandProperty ProcessName -Unique`;const out=await run('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-Command',script]);const found=new Set(out.split(/\r?\n/).map(x=>x.trim()).filter(Boolean));return Object.keys(apps).filter(name=>apps[name].some(x=>found.has(x)));}
async function toggle(name,on=true){if(!apps[name])throw new Error('Aplicación no permitida.');const names=apps[name].map(x=>`'${x}'`).join(',');const script=on?`$n=@(${names});$found=Get-Process | Where-Object { $n -contains $_.ProcessName };$count=0;foreach($p in $found){try{$p.PriorityClass='AboveNormal';$count++}catch{}};Write-Output $count`:`$n=@(${names});$found=Get-Process | Where-Object { $n -contains $_.ProcessName };$count=0;foreach($p in $found){try{$p.PriorityClass='Normal';$count++}catch{}};Write-Output $count`;const out=await run('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-Command',script]);return {count:Number(out)||0};}
module.exports={apps,toggle,detect};
