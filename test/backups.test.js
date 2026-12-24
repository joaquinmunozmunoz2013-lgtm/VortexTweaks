const test=require('node:test'),assert=require('node:assert');
const fs=require('fs'),os=require('os'),path=require('path');
const backups=require('../src/main/backups');

test('copias: sin repetidas, máximo 50 y una dañada no rompe la lista',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vt-')),folder=path.join(dir,'backups'),latest=path.join(dir,'auto.json');
  const data=n=>({createdAt:new Date(n*1000).toISOString(),activeTweaks:[{name:'t'+n,items:[]}]});
  try{
    backups.save(folder,latest,data(1));
    backups.save(folder,latest,{...data(1),createdAt:data(2).createdAt});
    assert.strictEqual(backups.list(folder).length,1);
    for(let n=2;n<=60;n++)backups.save(folder,latest,data(n));
    assert.strictEqual(fs.readdirSync(folder).length,50);
    fs.writeFileSync(path.join(folder,'1-dead.json'),'{cortado');
    assert.strictEqual(backups.list(folder).length,50);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
