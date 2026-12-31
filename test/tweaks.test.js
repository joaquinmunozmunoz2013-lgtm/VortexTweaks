const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),path=require('path');
const t=require('../src/main/tweaks');
test('perfiles y botones usan acciones existentes',()=>{for(const ids of Object.values({...t.BUTTONS,...t.PROFILES}))ids.forEach(i=>assert.ok(t.A[i]));});
test('ningún ajuste está repetido',()=>{
  const seen=new Map();
  for(const [name,ids] of Object.entries(t.BUTTONS)){
    const key=JSON.stringify(ids.map(id=>t.A[id].steps));
    assert.ok(!seen.has(key),name+' repite a '+seen.get(key));
    seen.set(key,name);
  }
});
test('cada perfil tiene de 6 a 20 acciones sin repetir',()=>{for(const [name,ids] of Object.entries(t.PROFILES)){assert.ok(ids.length>=6&&ids.length<=20,name+': '+ids.length);assert.equal(new Set(ids).size,ids.length,name);}});
test('aplicar y deshacer recupera el estado original',async()=>{
  const reg=new Map([['AutoGameModeEnabled','0x0']]);let plan='381b4222-f694-41f0-9685-ff5b2060c4f0';
  const settings=new Map(); // "subgrupo|ajuste" -> [corriente, batería]; valor inicial 1
  const run=async(cmd,a)=>{
    if(cmd==='powercfg'){
      if(a[0]==='/setactive')plan=a[1];
      if(a[0]==='/qh'){
        const values=settings.get(a[2]+'|'+a[3])||[1,1];
        return {stdout:values.map(n=>'0x'+n.toString(16).padStart(8,'0')).join('\r\n')};
      }
      const index={'/setacvalueindex':0,'/setdcvalueindex':1}[a[0]];
      if(index!==undefined){
        const values=settings.get(a[2]+'|'+a[3])||[1,1];
        values[index]=Number(a[4]);settings.set(a[2]+'|'+a[3],values);
      }
      return {stdout:plan};
    }
    const [op,,,name]=a;
    if(op==='add')reg.set(name,a[7]);
    else if(op==='delete')reg.delete(name);
    else if(!reg.has(name))throw Object.assign(new Error('no existe'),{code:1});
    return {stdout:`    ${name}    REG_DWORD    ${reg.get(name)}\r\n`};
  };
  const tw=t.create({file:path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ut-')),'c.json'),run});
  const before=[...reg],start=plan;
  const r=await tw.apply('Perfil Gaming',t.PROFILES['Perfil Gaming'],()=>{});
  assert.ok(r.every(x=>x.ok));assert.notEqual(plan,start);
  assert.ok([...settings.values()].some(([ac])=>ac===0)); // Wi-Fi a máximo rendimiento
  await tw.undo(true);
  assert.deepEqual([...reg],before);assert.equal(plan,start);
  for(const values of settings.values())assert.deepEqual(values,[1,1]);
});
test('apagar un perfil conserva otros perfiles superpuestos',async()=>{
  const reg=new Map([['AutoGameModeEnabled','0x0'],['GameDVR_Enabled','0x1'],['AppCaptureEnabled','0x1']]);
  const balanced='381b4222-f694-41f0-9685-ff5b2060c4f0';let plan=balanced;
  const run=async(cmd,a)=>{
    if(cmd==='powercfg'){if(a[0]==='/setactive')plan=a[1];return {stdout:plan};}
    const [op,,,name]=a;
    if(op==='add')reg.set(name,a[7]);
    else if(op==='delete')reg.delete(name);
    else if(!reg.has(name))throw Object.assign(new Error('no existe'),{code:1});
    return {stdout:`    ${name}    REG_DWORD    ${reg.get(name)}\r\n`};
  };
  const tw=t.create({file:path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ut-overlap-')),'c.json'),run});
  await tw.apply('Perfil Gaming',t.PROFILES['Perfil Gaming'],()=>{});
  await tw.apply('Perfil Máximo rendimiento',t.PROFILES['Perfil Máximo rendimiento'],()=>{});
  assert.deepEqual(tw.pending(),['Perfil Gaming','Perfil Máximo rendimiento']);
  assert.ok((await tw.remove('Perfil Gaming'))[0].ok);
  assert.deepEqual(tw.pending(),['Perfil Máximo rendimiento']);
  assert.equal(reg.get('AutoGameModeEnabled'),'0x0');
  assert.equal(reg.get('GameDVR_Enabled'),'0x0');
  assert.notEqual(plan,balanced);
  assert.ok((await tw.remove('Perfil Máximo rendimiento'))[0].ok);
  assert.equal(reg.get('GameDVR_Enabled'),'0x1');
  assert.equal(plan,balanced);
});

test('la vista previa solo lee y marca lo que cambiaría',async()=>{
  const calls=[];
  const run=async(command,args)=>{
    calls.push(args[0]);
    if(/AutoGameMode/.test(args[3]))return {stdout:'    '+args[3]+'    REG_DWORD    0x1'};
    throw Object.assign(new Error('no existe'),{code:1});
  };
  const results=await t.create({file:'no-se-usa.json',run}).preview(['gamemode','mouse']);
  assert.deepStrictEqual(results.map(r=>r.state),['same','change']);
  assert.ok(calls.every(c=>c==='query'));
});

test('los ajustes retirados se apagan solos y los vigentes no',async()=>{
  const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ut-retired-')),'c.json');
  const item=step=>({type:'reg',key:step.key,name:step.name,kind:'REG_DWORD',data:'0x7'});
  const [chat]=t.A.chat.steps,[oldClipboard]=t.A.oldKeys.steps,[seconds]=t.A.secondsClock.steps;
  fs.writeFileSync(file,JSON.stringify([
    {name:'Ocultar Chat',items:[item(chat)]},
    {name:'Desactivar historial del portapapeles',items:[item(oldClipboard)]},
    {name:'Mostrar segundos en el reloj',items:[item(seconds)]}
  ]));
  const reg=new Map();
  const run=async(command,a)=>{
    if(a[0]==='add')reg.set(a[3],a[7]);
    return {stdout:'    '+a[3]+'    REG_DWORD    '+reg.get(a[3])};
  };
  const tw=t.create({file,run});
  assert.deepEqual(await tw.cleanRetired(),['Ocultar Chat','Desactivar historial del portapapeles']);
  assert.deepEqual(tw.pending(),['Mostrar segundos en el reloj']);
  assert.equal(reg.get(chat.name),'0x7');
  assert.ok(!reg.has(seconds.name));
});

test('solo se anuncia rendimiento en ajustes que existen',()=>{
  const {GAINS,buildImpactCatalog}=require('../src/main/impact');
  for(const name of Object.keys(GAINS))assert.ok(t.BUTTONS[name],name);
  assert.equal(buildImpactCatalog(t.BUTTONS,{})['Mostrar extensiones'].gain,undefined);
});
