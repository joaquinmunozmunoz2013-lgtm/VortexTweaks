// Panel profesional: convierte los datos del PC en estados claros y en un informe HTML.
const gb=bytes=>(bytes/1e9).toFixed(0)+' GB';

function evaluate({status={},stats={},missing=null,systemDrive='C',today=new Date()}){
  const items=[],add=(area,title,state,detail,go)=>items.push({area,title,state,detail,...(go&&state!=='ok'?{go}:{})});
  const {antivirus,firewall,restart,lastUpdate,drives=[],recycleBin}=status;

  if(!antivirus)add('Seguridad','Antivirus','unknown','Windows no informó del antivirus.','security');
  else add('Seguridad','Antivirus',!antivirus.on?'bad':antivirus.old?'warn':'ok',antivirus.name+(!antivirus.on?' está desactivado.':antivirus.old?' tiene firmas antiguas.':' está activo.'),'security');
  add('Seguridad','Firewall',firewall===true?'ok':firewall===false?'bad':'unknown',firewall===true?'Activo en todas las redes.':firewall===false?'Desactivado en alguna red.':'No se pudo comprobar.','security');

  const days=lastUpdate?Math.floor((today-new Date(lastUpdate+'T00:00:00'))/864e5):null;
  add('Windows','Actualizaciones',days===null?'unknown':days>60?'warn':'ok',days===null?'No se pudo leer la última actualización.':'Última instalada hace '+Math.max(0,days)+' días.','update');
  add('Windows','Reinicio',restart===true?'warn':restart===false?'ok':'unknown',restart===true?'Hay cambios esperando un reinicio.':restart===false?'No hay reinicios pendientes.':'No se pudo comprobar.');

  const disk=drives.find(d=>d.letter===systemDrive);
  if(!disk)add('Almacenamiento','Disco del sistema','unknown','No se pudo leer el disco.','cleanup');
  else{
    const free=disk.free/disk.total;
    add('Almacenamiento','Disco del sistema',free<0.1?'bad':free<0.2?'warn':'ok',gb(disk.free)+' libres de '+gb(disk.total)+'.','cleanup');
  }
  if(recycleBin)add('Almacenamiento','Papelera',recycleBin.bytes>5e9?'warn':'ok',recycleBin.items+' elementos, '+gb(recycleBin.bytes)+'.','cleanup');

  add('Rendimiento','Memoria',!Number.isFinite(stats.ram)?'unknown':stats.ram>85?'warn':'ok',Number.isFinite(stats.ram)?stats.ram+' % en uso ahora.':'No disponible.','memory');
  add('Dispositivos','Drivers',missing===null?'unknown':missing.length?'warn':'ok',missing===null?'No se pudo comprobar.':missing.length?missing.map(d=>d.name+': '+d.problem).join('; ')+'.':'Ningún dispositivo con problemas.','drivers');

  const count=state=>items.filter(i=>i.state===state).length,bad=count('bad'),warn=count('warn'),unknown=count('unknown');
  const verdict=bad?'Necesita atención':warn?'Hay cosas que revisar':unknown?'Revisión incompleta':'Todo en orden';
  return {verdict,summary:count('ok')+' bien · '+warn+' por revisar · '+bad+' urgentes'+(unknown?' · '+unknown+' sin datos':''),items};
}

const LABEL={ok:'Bien',warn:'Revisar',bad:'Urgente',unknown:'Sin datos'};
const escape=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function html(report,components={},date=new Date()){
  const rows=report.items.map(i=>'<tr><td>'+escape(i.area)+'</td><td>'+escape(i.title)+'</td><td class="'+i.state+'">'+LABEL[i.state]+'</td><td>'+escape(i.detail)+'</td></tr>').join('');
  const parts=[['Procesador',components.cpu],['Hilos',components.cores],['Memoria',components.ramGB&&components.ramGB+' GB'],['Gráfica',components.gpu]]
    .filter(([,value])=>value).map(([name,value])=>'<li><b>'+name+':</b> '+escape(value)+'</li>').join('');
  return '<!doctype html><html lang="es"><meta charset="utf-8"><title>Informe NimboTweaks</title><style>body{font:14px/1.5 Segoe UI,sans-serif;max-width:760px;margin:32px auto;color:#172033}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #d8deea;padding:8px;text-align:left;vertical-align:top}.ok{color:#08765c}.warn{color:#8a5a00}.bad{color:#b3261e}</style>'+
    '<h1>Informe del equipo</h1><p>'+escape(date.toLocaleString('es'))+'</p><h2>'+escape(report.verdict)+'</h2><p>'+escape(report.summary)+'</p><ul>'+parts+'</ul><table><tr><th>Área</th><th>Punto</th><th>Estado</th><th>Detalle</th></tr>'+rows+'</table></html>';
}
module.exports={evaluate,html,LABEL};
