const test=require('node:test'),assert=require('node:assert');
const {missing,updates,install,installScript}=require('../src/main/drivers');

test('lee dispositivos con problema, uno o varios o ninguno',async()=>{
  assert.deepStrictEqual(await missing(async()=>''),[]);
  assert.deepStrictEqual(await missing(async()=>'{"Name":null,"ConfigManagerErrorCode":28}'),[{name:'Dispositivo desconocido',problem:'Falta el driver'}]);
  assert.equal((await updates(async()=>'[{"id":"a"},{"id":"b"}]')).length,2);
});

test('solo un id de Windows Update llega al script de administrador',async()=>{
  for(const bad of [undefined,'','x',"'; Remove-Item C:\\ -Recurse #",'12345678-1234-1234-1234-123456789012; calc'])
    assert.throws(()=>installScript(bad));
  const id='12345678-abcd-1234-abcd-123456789012';
  assert.ok(installScript(id).includes("-eq '"+id+"'"));
  assert.match((await install(id,async()=>'10\r\n')).message,/Reinicia/);
  assert.match((await install(id,async()=>'1223')).message,/Cancelado/);
});
