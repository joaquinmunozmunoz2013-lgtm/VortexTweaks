const test=require('node:test'),assert=require('node:assert');
const {createRestorePoint}=require('../src/main/restorePoint');

test('el punto de restauración informa cada resultado sin fingir éxito',async()=>{
  const of=code=>createRestorePoint(async()=>code);
  assert.deepStrictEqual([(await of(0)).ok,(await of(2)).ok,(await of(3)).ok,(await of(4)).ok],[true,false,false,false]);
  assert.match((await of(3)).message,/24 horas/);
  assert.match((await of(4)).message,/administrador/);
  assert.match((await of(null)).message,/Protección del sistema/);
});
