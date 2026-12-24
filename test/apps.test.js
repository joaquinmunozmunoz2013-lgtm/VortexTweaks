const test=require('node:test'),assert=require('node:assert');
const {registered}=require('../src/main/apps');

test('solo se desinstala lo que está en la lista de Windows',()=>{
  const entries=[{name:'Juego',uninstall:'"C:\\Juego\\quitar.exe"',publisher:'Real'}];
  assert.equal(registered({name:'Juego',uninstall:entries[0].uninstall,publisher:'Falso'},entries),entries[0]);
  for(const bad of [{name:'Juego',uninstall:'calc.exe'},{name:'Otro',uninstall:entries[0].uninstall},{},null])
    assert.throws(()=>registered(bad,entries),/lista de Windows/);
});
