// Búsqueda manual de actualizaciones; la descarga e instalación las sigue haciendo electron-updater.
async function checkUpdates(updater,packaged){
  if(!packaged)return {message:'Solo funciona en la app instalada.'};
  try{
    const result=await updater.checkForUpdates();
    return {message:result?.isUpdateAvailable
      ?'Descargando la versión '+result.updateInfo.version+'. Te avisaré cuando esté lista.'
      :'Ya tienes la última versión.'};
  }catch{return {message:'No se pudo comprobar. Revisa tu conexión a internet.'};}
}
module.exports={checkUpdates};
