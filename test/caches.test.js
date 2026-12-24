const test=require('node:test'),assert=require('node:assert');
const fs=require('fs'),os=require('os'),path=require('path');
const {scan,clean}=require('../src/main/caches');

test('borra solo la caché elegida; respeta cookies, carpetas y uniones hacia fuera',async()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'cache-'));
  const env={LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roaming')};
  const write=(file,text='1234')=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,text);return file;};
  const profile=path.join(env.LOCALAPPDATA,'Google','Chrome','User Data','Default');
  const cached=write(path.join(profile,'Cache','Cache_Data','f_1'));
  const cookies=write(path.join(profile,'Cookies'));
  const outside=write(path.join(root,'fuera','importante.txt'));
  fs.symlinkSync(path.dirname(outside),path.join(profile,'Cache','union'),'junction');
  fs.mkdirSync(env.APPDATA,{recursive:true});
  // Una carpeta de caché que en realidad apunta fuera no se toca.
  fs.symlinkSync(path.dirname(outside),path.join(profile,'GPUCache'),'junction');
  const thumbs=write(path.join(env.LOCALAPPDATA,'Microsoft','Windows','Explorer','thumbcache_32.db'));
  const other=write(path.join(env.LOCALAPPDATA,'Microsoft','Windows','Explorer','otro.db'));

  assert.deepStrictEqual((await scan(env)).map(c=>[c.id,c.count,c.bytes]),[['thumbs',1,4],['chrome',1,4]]);
  assert.deepStrictEqual(await clean(['chrome'],env),{bytes:4,count:1,failed:0});
  assert.ok(!fs.existsSync(cached));
  for(const kept of [cookies,outside,thumbs,other])assert.ok(fs.existsSync(kept),kept);
});
