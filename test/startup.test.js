const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs');
const os=require('os');
const path=require('path');
const startup=require('../src/main/startup');

test('programas de inicio se pueden desactivar y restaurar',async()=>{
  const values=new Map([['Mi Aplicación',{kind:'REG_SZ',command:'"C:\\Apps\\mi app.exe" --inicio'}]]);
  const exec=async(_cmd,args)=>{
    if(args[0]==='query'){
      if(args[2]==='/v'){
        const item=values.get(args[3]);
        if(!item)throw Object.assign(new Error('no existe'),{code:1});
        return {stdout:`    ${args[3]}    ${item.kind}    ${item.command}\r\n`};
      }
      return {stdout:[...values].map(([name,item])=>`    ${name}    ${item.kind}    ${item.command}`).join('\r\n')};
    }
    if(args[0]==='delete')values.delete(args[3]);
    if(args[0]==='add')values.set(args[3],{kind:args[5],command:args[7]});
    return {stdout:''};
  };
  const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'vortex-startup-')),'backup.json');
  const manager=startup.create(file,exec);
  assert.equal((await manager.list())[0].enabled,true);
  await manager.toggle('Mi Aplicación');
  assert.equal(values.size,0);
  assert.equal((await manager.list())[0].enabled,false);
  await manager.toggle('Mi Aplicación');
  assert.equal(values.get('Mi Aplicación').command,'"C:\\Apps\\mi app.exe" --inicio');
});
