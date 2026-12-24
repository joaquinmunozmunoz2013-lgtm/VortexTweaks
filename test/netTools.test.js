const test=require('node:test'),assert=require('node:assert');
const {netTool,parseWifi,summarizeLoss}=require('../src/main/netTools');

test('lee el Wi-Fi en español y avisa si no hay conexión',()=>{
  const sample=['    Nombre                 : Wi-Fi','    SSID                   : MiCasa','    AP BSSID               : aa:bb:cc:dd:ee:ff','    Banda                  : 5 GHz','    Canal                  : 36','    Tipo de radio          : 802.11ac','    Velocidad de recepción (Mbps) : 433.3','    Velocidad de transmisión (Mbps) : 390','    Señal                  : 48%'].join('\r\n');
  assert.deepStrictEqual(parseWifi(sample),['Red: MiCasa','Señal: 48 % (regular)','Banda 5 GHz · Canal 36','Estándar: 802.11ac','Enlace con el router: recibe 433.3 Mbps · envía 390 Mbps']);
  assert.match(parseWifi('No hay ninguna interfaz inalámbrica.')[0],/No hay una conexión/);
});

test('la pérdida señala dónde está el problema',()=>{
  const ok=[5,5],bad=[5,-1],dead=[-1,-1];
  const last=(router,internet)=>summarizeLoss({router,internet}).at(-1);
  assert.match(last(ok,ok),/Sin pérdida/);
  assert.match(last(bad,ok),/entre tu PC y el router/);
  assert.match(last(ok,bad),/proveedor/);
  assert.match(last(ok,dead),/no llega a internet/);
  assert.match(last(dead,dead),/cable o el Wi-Fi/);
  assert.match(last(dead,ok),/Sin pérdida/);
});

test('con consulta local no sale a internet y rechaza nombres desconocidos',async()=>{
  for(const kind of ['loss','speed','publicip'])assert.match((await netTool(kind,{LocalNetwork:true}))[0],/Desactivado/);
  await assert.rejects(netTool('toString'),/no permitido/);
});

test('lee equipos, redes guardadas, canales y hosts',()=>{
  const {parseArp,parseProfiles,parseChannels,parseHosts}=require('../src/main/netTools');
  assert.deepStrictEqual(parseArp('  192.168.1.1     aa-bb-cc-dd-ee-ff     dinámico\r\n  192.168.1.255   ff-ff-ff-ff-ff-ff     estático\r\n  224.0.0.22      01-00-5e-00-00-16     estático'),['192.168.1.1 · aa-bb-cc-dd-ee-ff']);
  assert.deepStrictEqual(parseProfiles('    Perfil de todos los usuarios     : Casa\r\n    All User Profile     : Work \r\n'),['Casa','Work']);
  assert.deepStrictEqual(parseChannels('  Canal : 6\r\n  Canal : 36\r\n  Channel : 6'),['Canal 6: 2 redes','Canal 36: 1 red']);
  assert.deepStrictEqual(parseHosts('# comentario\r\n\r\n127.0.0.1 x # nota'),['127.0.0.1 x']);
});
