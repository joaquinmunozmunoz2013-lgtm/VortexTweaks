const test=require('node:test'),assert=require('node:assert');
const fs=require('fs'),os=require('os'),path=require('path');
const {installedGames}=require('../src/main/games');
const {cleanupReminder}=require('../src/renderer/scripts/extras');

test('lee juegos de Steam (varias bibliotecas) y Epic, y tolera archivos rotos',async()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'games-'));
  const write=(file,text)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,text);};
  const steam=path.join(root,'steam'),other=path.join(root,'otra'),epic=path.join(root,'epic');
  write(path.join(steam,'steamapps','libraryfolders.vdf'),'"0" { "path" "'+other.replace(/\\/g,'\\\\')+'" }');
  write(path.join(steam,'steamapps','appmanifest_1.acf'),'"name"  "Zeta"');
  write(path.join(steam,'steamapps','appmanifest_2.acf'),'"name" "Steamworks Common Redistributables"');
  write(path.join(other,'steamapps','appmanifest_3.acf'),'"name" "Alfa"');
  write(path.join(epic,'a.item'),'{"DisplayName":"Beta"}');
  write(path.join(epic,'roto.item'),'{');
  assert.deepStrictEqual((await installedGames(steam,epic)).map(g=>g.name+':'+g.store),['Alfa:Steam','Beta:Epic','Zeta:Steam']);
  assert.deepStrictEqual(await installedGames(path.join(root,'no'),path.join(root,'no')),[]);
});

test('el recordatorio de limpieza avisa una vez por semana',()=>{
  const week=7*24*60*60*1000;
  assert.deepStrictEqual(cleanupReminder(100,0),{due:false,save:100});
  assert.deepStrictEqual(cleanupReminder(100+week-1,100),{due:false,save:100});
  assert.deepStrictEqual(cleanupReminder(100+week,100),{due:true,save:100+week});
});
