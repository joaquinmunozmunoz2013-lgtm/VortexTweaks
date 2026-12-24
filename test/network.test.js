const test=require('node:test'),assert=require('node:assert');
const network=require('../src/main/network');

test('comparar DNS ordena por tiempo, avisa si no responde y respeta la consulta local',async()=>{
  const times={'1.1.1.1':30,'8.8.8.8':10};
  const lines=await network.compareDns(async ip=>{if(!(ip in times))throw new Error('x');return times[ip];});
  assert.deepStrictEqual(lines,['Google (8.8.8.8): 10 ms de media','Cloudflare (1.1.1.1): 30 ms de media','Quad9 (9.9.9.9): sin respuesta']);
  assert.match((await network.diagnostics('dnscompare',{LocalNetwork:true}))[0],/Desactivado/);
});
