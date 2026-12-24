const test=require('node:test'),assert=require('node:assert');
const {checkUpdates}=require('../src/main/updates');
const updater=result=>({checkForUpdates:async()=>{if(result instanceof Error)throw result;return result;}});

test('buscar actualizaciones informa cada caso',async()=>{
  assert.match((await checkUpdates(updater({isUpdateAvailable:true,updateInfo:{version:'9.9.9'}}),true)).message,/9\.9\.9/);
  assert.match((await checkUpdates(updater({isUpdateAvailable:false}),true)).message,/última/);
  assert.match((await checkUpdates(updater(new Error('red')),true)).message,/conexión/);
  assert.match((await checkUpdates(updater(null),false)).message,/instalada/);
});
