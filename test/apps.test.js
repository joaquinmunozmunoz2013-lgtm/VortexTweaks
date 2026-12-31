const test=require('node:test'),assert=require('node:assert');
const {registered}=require('../src/main/apps');

test('solo se desinstala lo que está en la lista de Windows',()=>{
  const entries=[{name:'Juego',uninstall:'"C:\\Juego\\quitar.exe"',publisher:'Real'}];
  assert.equal(registered({name:'Juego',uninstall:entries[0].uninstall,publisher:'Falso'},entries),entries[0]);
  for(const bad of [{name:'Juego',uninstall:'calc.exe'},{name:'Otro',uninstall:entries[0].uninstall},{},null])
    assert.throws(()=>registered(bad,entries),/lista de Windows/);
});

test('el desinstalador acepta un solo programa y entrecomilla las rutas con espacios',async()=>{
  const {commandLine,uninstall}=require('../src/main/apps');
  assert.equal(commandLine('C:\\Program Files\\A & B\\quitar.exe /S'),'"C:\\Program Files\\A & B\\quitar.exe" /S');
  assert.equal(commandLine('"C:\\A b\\quitar.exe" /x "C:\\A b"'),'"C:\\A b\\quitar.exe" /x "C:\\A b"');
  assert.equal(commandLine('MsiExec.exe /X{123}'),'MsiExec.exe /X{123}');
  for(const bad of ['"C:\\a.exe" & otro','"C:\\a.exe" | otro','\\\\servidor\\a.exe','"C:\\a.exe','%TEMP%\\a.exe','',null])assert.throws(()=>commandLine(bad),/no es seguro/,String(bad));
  const calls=[];
  await uninstall({uninstall:'"C:\\A b\\quitar.exe" /S'},async(...args)=>calls.push(args));
  assert.equal(calls[0][1][3],'""C:\\A b\\quitar.exe" /S"');
});

test('las herramientas de Windows se buscan primero en System32',()=>{
  const moved=[],proc={env:{SystemRoot:'C:\\Windows',Path:'D:\\otra'},chdir:folder=>moved.push(folder)};
  require('../src/main/systemPath').secure(proc);
  assert.ok(proc.env.Path.startsWith('C:\\Windows\\System32;'));
  assert.ok(proc.env.Path.endsWith(';D:\\otra'));
  assert.deepEqual(moved,['C:\\Windows\\System32']);
});
