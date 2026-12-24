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

test('espacio por carpeta suma lo de dentro y separa los archivos sueltos',async()=>{
  const {folderSizes}=require('../src/main/fileScan');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'size-'));
  fs.mkdirSync(path.join(dir,'a','b'),{recursive:true});
  fs.writeFileSync(path.join(dir,'a','b','x'),'12345');
  fs.writeFileSync(path.join(dir,'a','y'),'12');
  fs.writeFileSync(path.join(dir,'z'),'1');
  assert.deepStrictEqual((await folderSizes(dir)).folders,[{name:'a',bytes:7},{name:'(archivos sueltos)',bytes:1}]);
});
