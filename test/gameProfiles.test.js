const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),path=require('path');
const {create,CHOICES}=require('../src/main/gameProfiles');
const {BUTTONS,A}=require('../src/main/tweaks');

test('solo ofrece ajustes que existen y que no borran archivos',()=>{
  for(const name of CHOICES){
    assert.ok(BUTTONS[name],name);
    assert.ok(!BUTTONS[name].some(id=>A[id].steps.some(step=>step.type==='temp')),name);
  }
});

test('activa al abrir el juego, deshace al cerrarlo y no insiste',async t=>{
  const file=path.join(os.tmpdir(),'juegos-'+process.pid+'.json');
  t.after(()=>fs.rmSync(file,{force:true}));
  const pending=[],log=[];
  const tw={pending:()=>[...pending],
    apply:async key=>{pending.push(key);log.push('on '+key);return [{ok:true}];},
    remove:async key=>{pending.splice(pending.indexOf(key),1);log.push('off '+key);return [{ok:true}];}};
  let open=new Set();
  const games=create({file,tw,buttons:BUTTONS,running:async()=>open});
  assert.throws(()=>games.add('C:\\x\\nota.txt',CHOICES));
  assert.throws(()=>games.add('C:\\x\\Juego.exe',['Limpiar temporales']));
  games.add('C:\\x\\Juego.exe',[CHOICES[0]]);
  await games.tick();assert.deepStrictEqual(log,[]);
  open=new Set(['juego.exe']);
  await games.tick();await games.tick();
  assert.deepStrictEqual(log,['on Juego: Juego']);
  pending.length=0;                       // deshecho a mano con el juego abierto
  await games.tick();assert.equal(log.length,1);
  open=new Set();await games.tick();
  open=new Set(['juego.exe']);await games.tick();
  await games.tick(true);                 // al cerrar la app
  assert.deepStrictEqual(log,['on Juego: Juego','on Juego: Juego','off Juego: Juego']);
});
