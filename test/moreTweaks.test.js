const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),path=require('path');
const t=require('../src/main/tweaks');
const more=require('../src/main/moreTweaks');

const target=step=>(step.type==='reg'?step.key+'|'+step.name:step.subgroup+'|'+step.setting+'|'+step.mode).toLowerCase();

test('los ajustes nuevos no repiten nombre ni valor de Windows que otro ya cambie',()=>{
  assert.equal(new Set(more.map(item=>item[0])).size,more.length);
  const names=new Set(more.map(item=>item[0]));
  const taken=new Set();
  for(const [name,ids] of Object.entries(t.BUTTONS))
    if(!names.has(name))for(const id of ids)for(const step of t.A[id].steps)if(step.type==='reg')taken.add(target(step)+'='+step.data);
  for(const [name,category,description,steps] of more){
    assert.ok(t.BUTTONS[name]&&category&&description,name);
    for(const step of steps){
      if(step.type==='reg'){assert.ok(step.key.startsWith('HKCU\\')&&!/\\Policies\\/i.test(step.key),name);assert.ok(!taken.has(target(step)+'='+step.data)||step.name==='01',name+' ya lo cambia otro');}
      taken.add(target(step)+'='+step.data);
    }
  }
});

test('aplicar y deshacer todos los nuevos deja el equipo como estaba',async()=>{
  const registry=new Map([['hkcu\\control panel\\accessibility\\stickykeys|flags',['REG_SZ','510']]]);
  const power=new Map();
  const run=async(command,args)=>{
    if(command==='powercfg'){
      if(args[0]==='/qh')return {stdout:(power.get(args[2]+args[3])||[1,1]).map(n=>'0x'+n.toString(16).padStart(8,'0')).join('\r\n')};
      const index={'/setacvalueindex':0,'/setdcvalueindex':1}[args[0]];
      if(index!==undefined){const values=[...(power.get(args[2]+args[3])||[1,1])];values[index]=Number(args[4]);power.set(args[2]+args[3],values);}
      return {stdout:'381b4222-f694-41f0-9685-ff5bb260df2e'};
    }
    const [operation,key,,name]=args,id=(key+'|'+name).toLowerCase();
    if(operation==='add')registry.set(id,[args[5],args[7]]);
    else if(operation==='delete')registry.delete(id);
    else if(!registry.has(id))throw Object.assign(new Error('no existe'),{code:1});
    const value=registry.get(id)||[];
    return {stdout:'    '+name+'    '+value[0]+'    '+value[1]+'\r\n'};
  };
  const tweaks=t.create({file:path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ut-more-')),'c.json'),run});
  const before=JSON.stringify([...registry]);
  const results=await tweaks.apply('Todos los nuevos',more.flatMap(item=>t.BUTTONS[item[0]]),()=>{});
  assert.deepStrictEqual(results.filter(result=>!result.ok),[]);
  await tweaks.undo(true);
  assert.equal(JSON.stringify([...registry]),before);
  for(const values of power.values())assert.deepStrictEqual(values,[1,1]);
});
