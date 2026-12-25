// Icono de la app con el color elegido: valida el PNG, arma el .ico y actualiza los accesos directos.
const fs=require('fs'),path=require('path'),crypto=require('crypto');

function decode(dataUrl){
  const prefix='data:image/png;base64,';
  if(typeof dataUrl!=='string'||!dataUrl.startsWith(prefix)||dataUrl.length>700000)throw new Error('Icono no válido');
  const png=Buffer.from(dataUrl.slice(prefix.length),'base64');
  if(png.length<24||png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||png.readUInt32BE(16)!==256||png.readUInt32BE(20)!==256)throw new Error('Icono no válido');
  return png;
}

// Un .ico puede llevar el PNG tal cual: cabecera, una entrada y los datos.
function ico(png){
  const head=Buffer.alloc(22);
  head.writeUInt16LE(1,2);head.writeUInt16LE(1,4);
  head.writeUInt16LE(1,10);head.writeUInt16LE(32,12);
  head.writeUInt32LE(png.length,14);head.writeUInt32LE(22,18);
  return Buffer.concat([head,png]);
}

// Solo toca accesos directos que ya existen y que apuntan a este mismo ejecutable.
function relink({shell,folders,exe,dir,png}){
  const data=ico(png),file=path.join(dir,'icono-'+crypto.createHash('sha1').update(data).digest('hex').slice(0,8)+'.ico');
  fs.writeFileSync(file,data);
  let updated=0;
  for(const folder of folders){
    const link=path.join(folder,'NimboTweaks.lnk');
    try{
      if(!fs.existsSync(link)||shell.readShortcutLink(link).target.toLowerCase()!==exe.toLowerCase())continue;
      if(shell.writeShortcutLink(link,'update',{target:exe,icon:file,iconIndex:0}))updated++;
    }catch{ /* un acceso directo protegido no impide cambiar los demás */ }
  }
  return updated;
}
module.exports={decode,ico,relink};
