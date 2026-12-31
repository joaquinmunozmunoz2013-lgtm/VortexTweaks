const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),path=require('path');
const {create,MINUTES}=require('../src/main/trials');

function setup(t){
  const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ut-trials-')),'pruebas.json');
  t.after(()=>fs.rmSync(path.dirname(file),{recursive:true,force:true}));
  const state={time:0,pending:[],ok:true,busy:false,log:[]};
  const tw={pending:()=>[...state.pending],remove:async name=>{
    if(state.busy)throw new Error('Ya hay un proceso en curso');
    if(state.ok)state.pending.splice(state.pending.indexOf(name),1);
    return [{ok:state.ok}];
  }};
  const make=()=>create({file,tw,now:()=>state.time,changed:(name,ok)=>state.log.push([name,ok])});
  return {state,make,trials:make(),on:name=>async()=>{state.pending.push(name);return {results:[]};}};
}

test('una prueba sin confirmar se deshace al cumplirse el plazo, no antes',async t=>{
  const {state,trials,on}=setup(t);
  await trials.start('A',on('A'));
  await assert.rejects(trials.start('A',on('A')),/ya está activo/);
  state.time=MINUTES*60000-1;await trials.tick();assert.deepEqual(state.pending,['A']);
  state.time++;await trials.tick();
  assert.deepEqual([state.pending,trials.list(),state.log],[[],{},[['A',true]]]);
});

test('una prueba conservada o apagada a mano no se vuelve a tocar',async t=>{
  const {state,trials,on}=setup(t);
  await trials.start('A',on('A'));trials.keep('A');
  assert.throws(()=>trials.keep('A'),/ya terminó/);
  await trials.start('B',on('B'));state.pending=['A'];
  await trials.tick(true);
  assert.deepEqual([state.pending,trials.list(),state.log],[['A'],{},[]]);
});

test('tras un cierre inesperado se deshace al abrir, y un fallo se reintenta',async t=>{
  const {state,trials,make,on}=setup(t);
  await trials.start('A',on('A'));
  const reopened=make();
  state.busy=true;await reopened.tick(true);assert.deepEqual(state.pending,['A']);
  state.busy=false;state.ok=false;state.time=60000;await reopened.tick();assert.deepEqual(state.pending,['A']);
  state.ok=true;state.time=120000;await reopened.tick();
  assert.deepEqual([state.pending,reopened.list()],[[],{}]);
});

test('no se puede conservar mientras ya se está deshaciendo',async t=>{
  const {state,trials,on}=setup(t);
  await trials.start('A',on('A'));
  const ending=trials.tick(true);
  assert.throws(()=>trials.keep('A'),/ya terminó/);
  await ending;
  assert.deepEqual(state.pending,[]);
});

test('si el ajuste no llega a aplicarse no queda prueba pendiente',async t=>{
  const {trials}=setup(t);
  await assert.rejects(trials.start('A',async()=>{throw new Error('falló');}),/falló/);
  assert.deepEqual(trials.list(),{});
});
