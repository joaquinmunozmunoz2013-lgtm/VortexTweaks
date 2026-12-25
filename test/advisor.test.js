const test=require('node:test'),assert=require('node:assert');
const {recommend,addFps}=require('../src/main/advisor');
const {BUTTONS,PROFILES}=require('../src/main/tweaks');

test('recomienda ajustes que existen, sin repetir, según portátil o sobremesa',()=>{
  const laptop=recommend({cores:4,ramGB:8,gpu:'AMD Radeon(TM) Graphics',laptop:true,freeGB:10});
  const desktop=recommend({cores:16,ramGB:32,gpu:'NVIDIA GeForce RTX 4070'});
  for(const result of [laptop,desktop]){
    assert.ok(PROFILES[result.profile],result.profile);
    for(const item of result.items)assert.ok(BUTTONS[item.name],item.name);
    assert.equal(new Set(result.items.map(i=>i.name)).size,result.items.length);
  }
  assert.ok(laptop.items.some(i=>i.name==='Limpiar temporales'));
  assert.ok(!laptop.items.some(i=>i.name==='Activar alto rendimiento'));
  assert.ok(!desktop.items.some(i=>i.name==='Desactivar efectos visuales'));
});

test('guarda FPS válidos y rechaza el resto',()=>{
  const [first]=addFps([], {game:' Juego ',before:'45',after:'60'});
  assert.deepStrictEqual([first.game,first.before,first.after],['Juego',45,60]);
  for(const bad of [{},{game:'x',before:0,after:5},{game:'x',before:'abc',after:5},{game:'',before:1,after:2}])
    assert.throws(()=>addFps([],bad));
  assert.equal(addFps(Array(30).fill(first),{game:'x',before:1,after:2}).length,20);
});

test('el chat reconoce el tema y solo ofrece ajustes que existen',()=>{
  const {reply,topic}=require('../src/main/advisor');
  assert.equal(topic('¿Por qué me va LENTO el juego?'),'games');
  assert.equal(topic('mi batería dura poco'),'battery');
  assert.equal(topic('tengo el disco lleno'),'disk');
  const context={advice:recommend({ramGB:8,laptop:true}),stats:{cpu:10,ram:90,freeGB:50},ping:25,caches:[{name:'Chrome',bytes:2e9}],names:Object.keys(BUTTONS)};
  for(const question of ['juegos','internet','espacio','batería','ram','privacidad','deshacer','game bar','xyz']){
    const answer=reply(question,context);
    assert.ok(answer.text,question);
    for(const item of answer.items)assert.ok(BUTTONS[item.name],item.name);
  }
  assert.match(reply('espacio',context).text,/2\.0 GB/);
  assert.ok(reply('game bar',context).items.length);
});

test('avisa solo si el problema se mantiene y no repite enseguida',()=>{
  const {alerts}=require('../src/main/advisor'),high={cpu:10,ram:95,freeGB:100},sent={};
  assert.equal(alerts([high,high],sent,0),null);
  assert.match(alerts([high,high,high],sent,1000),/memoria/);
  assert.equal(alerts([high,high,high],sent,2000),null);
  assert.match(alerts([high,high,high],sent,700000),/memoria/);
  assert.match(alerts([{cpu:1,ram:1,freeGB:5}],{},0),/espacio/);
});
