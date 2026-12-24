const test=require('node:test'),assert=require('node:assert');
const {pcStatus,antivirus}=require('../src/main/pcStatus');

test('antivirus: prefiere el activo y marca firmas viejas',()=>{
  assert.deepStrictEqual(antivirus([{displayName:'Viejo',productState:393472},{displayName:'Defender',productState:397568}]),{name:'Defender',on:true,old:false});
  assert.deepStrictEqual(antivirus({displayName:'X',productState:397584}),{name:'X',on:true,old:true});
  assert.equal(antivirus({displayName:'Off',productState:393472}).on,false);
  assert.equal(antivirus([]),null);
});

test('estado: junta unidades, batería, firewall y reinicio, y aguanta fallos',async()=>{
  const statfs=async path=>{if(path!=='C:\\')throw new Error('no hay');return {blocks:100,bavail:25,bsize:10};};
  const command=async(name,args)=>{
    if(name==='powershell.exe')return {stdout:args[3].includes('GPUEngine')?'137.4\r\n':args[3].includes('QuickFix')?'{"update":"2026-11-12","items":2,"bytes":2048}':'{"battery":[{"EstimatedChargeRemaining":80,"BatteryStatus":1}],"antivirus":[]}'};
    if(args[1].includes('FirewallPolicy'))return {stdout:'    EnableFirewall    REG_DWORD    0x1'};
    throw new Error('no existe');
  };
  assert.deepStrictEqual(await pcStatus({command,statfs}),{drives:[{letter:'C',total:1000,free:250}],battery:{percent:80,charging:false},antivirus:null,gpu:100,firewall:true,restart:false,lastUpdate:'2026-11-12',recycleBin:{items:2,bytes:2048}});
  const broken=await pcStatus({command:async()=>{throw new Error('x');},statfs});
  assert.deepStrictEqual([broken.battery,broken.antivirus,broken.gpu,broken.firewall,broken.restart,broken.lastUpdate,broken.recycleBin],[null,null,null,null,false,null,null]);
});
