const os=require('os'),dns=require('dns'),tcp=require('net');
const run=require('util').promisify(require('child_process').execFile);
const ping=()=>new Promise(res=>{
  const t=Date.now(),s=tcp.connect(443,'1.1.1.1');
  const end=v=>{s.destroy();res(v);};
  s.setTimeout(3000,()=>end(null)); s.on('connect',()=>end(Date.now()-t)); s.on('error',()=>end(null));
});
exports.info=async()=>({ip:Object.values(os.networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&!i.internal).map(i=>i.address).join(', ')||'Sin red',dns:dns.getServers().join(', '),ms:await ping()});
exports.flush=()=>run('ipconfig',['/flushdns'],{windowsHide:true}).then(()=>true,()=>false);
