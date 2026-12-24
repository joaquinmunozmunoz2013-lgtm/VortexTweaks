const test=require('node:test'),assert=require('node:assert');
const network=require('../src/main/network');

test('comparar DNS ordena por tiempo, avisa si no responde y respeta la consulta local',async()=>{
  const times={'1.1.1.1':30,'8.8.8.8':10};
  const lines=await network.compareDns(async ip=>{if(!(ip in times))throw new Error('x');return times[ip];});
  assert.deepStrictEqual(lines,['Google (8.8.8.8): 10 ms de media','Cloudflare (1.1.1.1): 30 ms de media','Quad9 (9.9.9.9): sin respuesta','OpenDNS (208.67.222.222): sin respuesta','AdGuard (94.140.14.14): sin respuesta']);
  assert.match((await network.diagnostics('dnscompare',{LocalNetwork:true}))[0],/Desactivado/);
});

test('apps en red: suma procesos del mismo programa y admite un solo resultado',()=>{
  assert.deepStrictEqual(network.summarizeApps('[{"name":"chrome","count":2},{"name":"steam","count":1},{"name":"chrome","count":3},{"name":null,"count":1}]'),
    ['chrome: 5 conexiones','steam: 1 conexión','Proceso protegido: 1 conexión']);
  assert.deepStrictEqual(network.summarizeApps('{"name":"a","count":1}'),['a: 1 conexión']);
  assert.match(network.summarizeApps('')[0],/Ningún programa/);
});
