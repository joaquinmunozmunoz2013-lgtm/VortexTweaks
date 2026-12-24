const test=require('node:test'),assert=require('node:assert');
const fs=require('fs'),os=require('os'),path=require('path');
const {duplicateFiles,largestFiles}=require('../src/main/fileScan');

test('duplicados: mismo contenido sí, mismo tamaño distinto no, y no borra nada',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dup-'));
  for(const [name,data] of [['a.txt','hola'],['b.txt','hola'],['c.txt','chao'],['v1',''],['v2','']])fs.writeFileSync(path.join(dir,name),data);
  const result=await duplicateFiles(dir);
  assert.deepStrictEqual(result.groups.map(group=>group.names.sort()),[['a.txt','b.txt']]);
  assert.strictEqual(fs.readdirSync(dir).length,5);
  assert.strictEqual((await duplicateFiles(dir,1)).limited,true);
  assert.strictEqual((await largestFiles(dir)).files[0].bytes,4);
});
