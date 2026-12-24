// Juegos instalados de Steam y Epic, leyendo sus propios manifiestos. Solo lectura.
const fs=require('fs/promises'),path=require('path');
const read=file=>fs.readFile(file,'utf8').catch(()=>'');
const list=folder=>fs.readdir(folder).catch(()=>[]);
const DEFAULT_STEAM=path.join(process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)','Steam');
const DEFAULT_EPIC=path.join(process.env.ProgramData||'C:\\ProgramData','Epic','EpicGamesLauncher','Data','Manifests');

async function installedGames(steam=DEFAULT_STEAM,epic=DEFAULT_EPIC){
  const games=new Map();
  const vdf=await read(path.join(steam,'steamapps','libraryfolders.vdf'));
  const libraries=new Set([steam,...[...vdf.matchAll(/"path"\s+"([^"]+)"/g)].map(match=>match[1].replace(/\\\\/g,'\\'))].map(folder=>path.resolve(folder)));
  for(const library of libraries){
    const folder=path.join(library,'steamapps');
    for(const file of await list(folder)){
      if(!/^appmanifest_\d+\.acf$/.test(file))continue;
      const name=(await read(path.join(folder,file))).match(/"name"\s+"([^"]+)"/)?.[1];
      if(name&&!name.startsWith('Steamworks'))games.set(name,'Steam');
    }
  }
  for(const file of await list(epic)){
    if(!file.endsWith('.item'))continue;
    try{const name=JSON.parse(await read(path.join(epic,file))).DisplayName;if(name)games.set(name,'Epic');}catch{}
  }
  return [...games].map(([name,store])=>({name,store})).sort((a,b)=>a.name.localeCompare(b.name,'es'));
}
module.exports={installedGames};
