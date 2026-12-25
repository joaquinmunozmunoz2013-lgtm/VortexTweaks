const test=require('node:test'),assert=require('node:assert');
const {evaluate,html}=require('../src/main/proReport');
const good={status:{antivirus:{name:'Defender',on:true,old:false},firewall:true,restart:false,lastUpdate:'2026-12-01',drives:[{letter:'C',total:500e9,free:300e9}]},stats:{ram:40},missing:[],today:new Date('2026-12-24T12:00:00')};

test('distingue bien, revisar, urgente y sin datos',()=>{
  assert.equal(evaluate(good).verdict,'Todo en orden');
  assert.ok(evaluate(good).items.every(i=>!i.go));
  const bad=evaluate({...good,status:{...good.status,firewall:false,drives:[{letter:'C',total:500e9,free:80e9}]}});
  assert.equal(bad.verdict,'Necesita atención');
  assert.equal(bad.items.find(i=>i.title==='Disco del sistema').state,'warn');
  const empty=evaluate({});
  assert.equal(empty.verdict,'Revisión incompleta');
  assert.ok(empty.items.every(i=>i.state==='unknown'));
});

test('el informe no deja pasar HTML de nombres de dispositivos',()=>{
  const page=html(evaluate({...good,missing:[{name:'<script>x</script>',problem:'Falta'}]}),{cpu:'<b>cpu</b>'});
  assert.ok(!page.includes('<script>')&&!page.includes('<b>cpu'));
});
