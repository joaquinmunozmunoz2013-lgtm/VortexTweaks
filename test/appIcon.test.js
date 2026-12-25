const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),path=require('path');
const {decode,ico,relink}=require('../src/main/appIcon');
const png=Buffer.alloc(40);Buffer.from('89504e470d0a1a0a','hex').copy(png);png.writeUInt32BE(256,16);png.writeUInt32BE(256,20);

test('solo acepta un PNG de 256 y arma el ico',()=>{
  assert.deepEqual(decode('data:image/png;base64,'+png.toString('base64')),png);
  assert.throws(()=>decode('data:image/svg+xml;base64,AAAA'));
  assert.throws(()=>decode('data:image/png;base64,'+Buffer.from('no es png, es texto largo de sobra').toString('base64')));
  const file=ico(png);
  assert.equal(file.readUInt16LE(2),1);
  assert.equal(file.readUInt32LE(18),22);
  assert.deepEqual(file.subarray(22),png);
});

test('no toca accesos directos de otro programa',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nimbo-icon-'));
  const ours=path.join(dir,'a'),other=path.join(dir,'b');
  for(const folder of [ours,other]){fs.mkdirSync(folder);fs.writeFileSync(path.join(folder,'NimboTweaks.lnk'),'x');}
  const written=[];
  const shell={readShortcutLink:link=>({target:link.startsWith(ours)?'C:\\App\\NimboTweaks.exe':'C:\\Otro\\otro.exe'}),writeShortcutLink:link=>(written.push(link),true)};
  assert.equal(relink({shell,folders:[ours,other,path.join(dir,'no-existe')],exe:'C:\\App\\NimboTweaks.exe',dir,png}),1);
  assert.deepEqual(written,[path.join(ours,'NimboTweaks.lnk')]);
  fs.rmSync(dir,{recursive:true,force:true});
});
