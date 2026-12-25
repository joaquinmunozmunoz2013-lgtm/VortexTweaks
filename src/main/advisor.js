// Asistente: reglas fijas según los componentes. No mide FPS: los anota el usuario.
function recommend({cpu='',cores=0,ramGB=0,gpu='',laptop=false,freeGB=null}){
  const items=[],add=(name,why)=>items.push({name,why});
  const integrated=/radeon\(tm\) graphics|intel.*(uhd|iris|hd) graphics|vega \d+ graphics/i.test(gpu);
  add('Modo juego individual','Windows da prioridad al juego que tienes delante.');
  add('Optimizar Windows para juegos','Ajustes básicos para jugar.');
  if(ramGB&&ramGB<=8)add('Desactivar efectos visuales','Con '+ramGB+' GB de RAM conviene gastar menos en animaciones.');
  if(integrated)add('Desactivar efectos visuales','Tu gráfica integrada comparte memoria con el sistema.');
  if(laptop){
    add('Ahorro de batería al 30 %','Es un portátil: alarga la batería cuando queda poca.');
    add('CPU al 100 % conectado','Con el cargador puesto, que el procesador no se limite.');
  }else{
    add('Activar alto rendimiento','Es un PC de sobremesa: no hay batería que cuidar.');
    add('PCI Express sin ahorro conectado','La tarjeta gráfica no baja su enlace para ahorrar.');
  }
  if(cores&&cores<=4)add('Sin estacionar núcleos conectado','Con '+cores+' núcleos, mejor tenerlos todos despiertos.');
  if(freeGB!==null&&freeGB<30)add('Limpiar temporales','Te quedan '+freeGB+' GB libres. Lo que borra no se recupera.');
  const unique=items.filter((item,i)=>items.findIndex(x=>x.name===item.name)===i);
  const profile=laptop?'Perfil Notebook seguro':'Perfil Gaming';
  const summary=[cpu,cores?cores+' hilos':'',ramGB?ramGB+' GB de RAM':'',gpu&&gpu!=='No disponible'?gpu:'',laptop?'portátil':'sobremesa'].filter(Boolean).join(' · ');
  return {summary,profile,items:unique};
}

function addFps(list,entry){
  const game=String(entry?.game??'').trim().slice(0,60),before=Number(entry?.before),after=Number(entry?.after);
  if(!game)throw new Error('Escribe el nombre del juego.');
  if(![before,after].every(n=>Number.isFinite(n)&&n>=1&&n<=1000))throw new Error('Los FPS van de 1 a 1000.');
  return [{game,before,after,date:new Date().toISOString().slice(0,10)},...(Array.isArray(list)?list:[])].slice(0,20);
}
// Chat por palabras clave: no es un modelo de lenguaje.
const plain=text=>String(text??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const TOPICS=[
  ['disk',/espacio|disco|limpi|basura|cache|almacen|lleno/],
  ['network',/internet|wifi|wi-fi|\bred\b|ping|conexion|descarga/],
  ['battery',/bateria|portatil|carga|autonomia/],
  ['memory',/\bram\b|memoria|cpu|procesador|consum|caliente|temperatura/],
  ['games',/juego|jugar|fps|lag|tiron|lent|rendimiento|gaming|trabad/],
  ['privacy',/privacidad|publicidad|anuncio|rastre|espi/],
  ['undo',/deshacer|revertir|volver|quitar|desactivar todo/]
];
const topic=question=>TOPICS.find(([,words])=>words.test(plain(question)))?.[0]||'search';
const gb=bytes=>(bytes/1e9).toFixed(1)+' GB';

function reply(question,{advice,stats={},ping=null,caches=[],names=[]}){
  const pick=(...wanted)=>wanted.map(name=>({name,why:''})).filter(item=>names.includes(item.name));
  switch(topic(question)){
    case 'games':return {text:'Para '+(advice.summary||'tu PC')+' probaría esto. Anota tus FPS antes y después para saber si de verdad cambia.',items:advice.items.filter(i=>i.name!=='Limpiar temporales')};
    case 'disk':{
      const total=caches.reduce((sum,c)=>sum+c.bytes,0);
      return {text:'Tienes '+stats.freeGB+' GB libres. '+(total?'Hay '+gb(total)+' en cachés: '+caches.slice().sort((a,b)=>b.bytes-a.bytes).slice(0,3).map(c=>c.name+' ('+gb(c.bytes)+')').join(', ')+'. Se borran desde Limpieza, con confirmación.':'No encontré cachés que borrar.'),items:pick('Limpiar temporales')};
    }
    case 'network':return {text:(ping===null?'No pude medir el ping.':'Tu ping ahora es de '+ping+' ms'+(ping<40?', está bien.':ping<100?', es aceptable.':', es alto: prueba con cable o acércate al router.'))+' En Red tienes test de velocidad y de pérdida de paquetes.',items:pick('Wi-Fi de máximo rendimiento conectado')};
    case 'battery':return {text:'Para que la batería dure más:',items:pick('Ahorro de batería al 30 %','Brillo al 60 % en batería','Sin impulso de CPU en batería','Pantalla en reposo a los 5 minutos en batería')};
    case 'memory':return {text:'Ahora: CPU '+stats.cpu+' %, RAM '+stats.ram+' %. '+(stats.ram>80?'La RAM está alta: cierra programas o usa «Liberar RAM» en Inicio.':'Va con margen.')+' La app no puede leer la temperatura.',items:pick('Desactivar efectos visuales')};
    case 'privacy':return {text:'En Privacidad puedes apagar publicidad y seguimiento, o aplicar el «Perfil Privacidad» completo.',items:[]};
    case 'undo':return {text:'Cada interruptor encendido se puede apagar y Windows vuelve a como estaba. En Inicio, «Copias de seguridad» guarda y restaura. Los archivos borrados no vuelven.',items:[]};
    default:{
      const words=plain(question).split(/\W+/).filter(word=>word.length>3);
      const found=names.filter(name=>words.some(word=>plain(name).includes(word))).slice(0,6);
      return found.length?{text:'Encontré estos ajustes:',items:pick(...found)}:{text:'No entendí. Pregunta por juegos, internet, espacio, batería, memoria o privacidad, o escribe parte del nombre de un ajuste.',items:[]};
    }
  }
}
// Avisos solos: la RAM y la CPU deben seguir altas en 3 lecturas, y cada aviso se repite como mucho cada 10 minutos.
function alerts(history,sent,now){
  const last=history.slice(-3),steady=test=>last.length===3&&last.every(test),latest=history.at(-1);
  const found=[
    ['ram',steady(s=>s.ram>85),'La memoria lleva rato por encima del 85 %. Cierra lo que no uses o pulsa «Liberar RAM» en Inicio.'],
    ['cpu',steady(s=>s.cpu>90),'El procesador lleva rato al límite. Mira el Administrador de tareas.'],
    ['disk',Boolean(latest)&&latest.freeGB<15,'Queda poco espacio en el disco. Pregúntame por «espacio».']
  ].find(([kind,active])=>active&&!(now-sent[kind]<600000));
  if(!found)return null;
  sent[found[0]]=now;
  return found[2];
}
module.exports={recommend,addFps,reply,topic,alerts};
