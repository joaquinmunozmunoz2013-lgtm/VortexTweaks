(() => {
  const themes={
    vortex:['#141b29','#1d2638','#0f1520','#2a3549','#364359','#f1f5fb','#aebacd'],
    white:['#eff4fb','#ffffff','#e0e9f6','#ffffff','#c9d5e6','#152033','#4d5c75'],
    gray:['#e9edf1','#f7f8fa','#e0e5eb','#dce3ec','#bac4d0','#202a36','#536171'],
    black:['#050505','#111111','#080808','#202020','#353535','#f5f5f5','#acacac'],
    blue:['#071324','#102640','#0a1d33','#173958','#2d5070','#e9f4ff','#9bb8d0'],
    violet:['#150e24','#241a38','#1b132c','#36244d','#513866','#f4edff','#baa5d1'],
    green:['#081b16','#102b23','#0b211b','#193c30','#2a5445','#e8fff4','#9ebfaf'],
    rose:['#23111a','#351e29','#2a1520','#4b2b3c','#644052','#fff0f6','#d3a9bc']
  };
  const translations={"Perfil local":"Local profile","Guardar referencia":"Save baseline","Referencia guardada.":"Baseline saved.","Comparar ahora":"Compare now","Primero guarda una referencia.":"Save a baseline first.","Crea tu cuenta de NimboTweaks":"Create your NimboTweaks account","Es una cuenta local: sirve para guardar tu perfil en este equipo.":"This is a local account: it stores your profile on this PC.","No hay favoritos pendientes. Marca ajustes con la estrella.":"No pending favorites. Mark settings with the star.","Tu equipo va bien":"Your PC is running well","Hay margen de mejora":"There is room for improvement","El equipo está exigido":"Your PC is under heavy load","Mantener":"Maintain","Aplicación":"App","Asistente Nimbo":"Nimbo assistant","Memoria":"Memory","Disco libre":"Free disk space","Procesos":"Processes","Inicio de Windows":"Windows startup","Automática":"Automatic","Puntuación orientativa":"Estimated score","de 100, según CPU, RAM y espacio libre.":"out of 100, based on CPU, RAM and free space.","Ajustes activos:":"Active settings:","Requiere reiniciar sesión":"Requires signing in again","Puedes combinarlo con otros perfiles":"Can be combined with other profiles","Buscar un ajuste (Ctrl+K)":"Search settings (Ctrl+K)","Buscar un ajuste":"Search settings","Color de Windows":"Windows color","Ver mi perfil":"View my profile","Rendimiento":"Performance","Juegos":"Games","Red":"Network","Sistema":"System","Privacidad":"Privacy","MANTENER":"MAINTAIN","APLICACIÓN":"APP","OPTIMIZAR":"OPTIMIZE","Desinstalar apps":"Uninstall apps","Panel profesional":"Pro panel","Cobre":"Copper","Ocultar el cursor en los clips":"Hide cursor in game clips","Game Bar omite el puntero al grabar partidas. Útil para capturas de juego sin el cursor encima.":"Hide the pointer in Game Bar recordings.","Grabar clips sin sonido":"Record silent clips","Desactiva el audio en las nuevas grabaciones de Game Bar. El juego se sigue escuchando mientras jugás.":"Turn off audio in new Game Bar recordings while keeping game playback audible.","Clips en segundo plano solo con corriente":"Background clips only on AC","Pausa la grabación de los últimos momentos al usar batería, si esa función de Game Bar está activa.":"Pause background recording on battery when Game Bar captures are enabled.","Reposo del disco con corriente":"Disk sleep on AC","Pone el disco en reposo tras 20 minutos sin actividad. En discos mecánicos, reanudar el acceso puede llevar unos segundos.":"Request disk sleep after 20 idle minutes on AC. Hard drives may take a few seconds to spin up.","Reposo del disco en batería":"Disk sleep on battery","Solicita el reposo tras 10 minutos de inactividad en batería. Depende del disco y su controlador.":"Request disk sleep after 10 idle minutes on battery if the drive and driver support it.","Pausar presentación en batería":"Pause slideshow on battery","Mantiene fijo el fondo al desconectar el cargador si usás una presentación de imágenes de Windows.":"Pause the Windows desktop slideshow while running on battery.","Inicio a la izquierda":"Left-aligned taskbar","Alinea Inicio y las aplicaciones de la barra de tareas a la izquierda en Windows 11. Puede requerir volver a iniciar sesión.":"Align Start and taskbar apps to the left on Windows 11. You may need to sign in again.","Casillas para seleccionar archivos":"File selection checkboxes","Agrega casillas en el Explorador para seleccionar varios archivos sin mantener Ctrl. Se aplica al volver a abrirlo.":"Select multiple files without holding Ctrl. Reopen File Explorer to see the change.","Ocultar globos del Explorador":"Hide Explorer tooltips","Oculta los detalles emergentes al pasar el cursor sobre archivos y carpetas. Volvé a abrir el Explorador para ver el cambio.":"Hide file and folder tooltips. Reopen File Explorer to see the change.","Limitar sugerencias por uso":"Limit usage-based suggestions","Evita que Windows use las aplicaciones que abrís para personalizar Inicio y la búsqueda.":"Stop Windows using app launches to personalize Start and Search.","Portapapeles solo en este equipo":"Local clipboard only","Desactiva la sincronización del portapapeles entre dispositivos. Podés seguir usando el historial local.":"Turn off cross-device clipboard sync while keeping local clipboard history available.","Ocultar avisos al bloquear":"Hide lock screen alerts","Oculta las notificaciones emergentes en la pantalla de bloqueo. Podés consultarlas al desbloquear Windows.":"Hide toast notifications on the Windows lock screen.","Consulta de red local":"Local network info","Al mostrar la conexión, NimboTweaks lee IP y DNS sin contactar al servidor de latencia. Las pruebas manuales siguen disponibles.":"Show IP and DNS without making a latency probe. Manual tests are still available.","Ocultar la conexión a los 15 s":"Hide details after 15 seconds","NimboTweaks vuelve a ocultar IP, DNS y latencia 15 segundos después de mostrarlos.":"Automatically hide IP, DNS and latency 15 seconds after revealing them.","Prueba TCP extendida":"Extended TCP test","Amplía la prueba manual de estabilidad de 5 a 10 intentos y muestra la diferencia entre el tiempo mínimo y el máximo.":"Run 10 attempts instead of 5 and report the difference between maximum and minimum times.","Conservar registros de diagnóstico":"Keep diagnostic files","Excluye archivos .log, .etl y .dmp del análisis y la limpieza de temporales de NimboTweaks.":"Exclude .log, .etl and .dmp files from temporary file scans and cleanup.","Conservar instaladores":"Keep installers","Excluye paquetes .msi, .msix, .msp, .cab y ejecutables .exe de la limpieza de temporales.":"Exclude .msi, .msix, .msp, .cab and .exe files from temporary file cleanup.","Conservar archivos comprimidos":"Keep compressed files","Protege archivos .zip, .7z, .rar, .tar y .gz en la carpeta temporal cuando usás NimboTweaks.":"Exclude .zip, .7z, .rar, .tar and .gz files from temporary file cleanup.","Perfil Red":"Network profile","Perfil Escritorio":"Desktop profile","Perfil Capturas sin audio":"Silent capture profile","Perfil Limpieza selectiva":"Selective cleanup profile","Nuevos":"New","Nuevo":"New","Graba con Game Bar sin sonido ni puntero.":"Record with Game Bar without sound or pointer.","Alinea Inicio a la izquierda y simplifica la selección en el Explorador.":"Left-align Start and simplify selection in Explorer.","Consulta local, ocultación automática y diez intentos en la prueba TCP manual.":"Local network information, automatic hiding and ten attempts during manual TCP tests.","Protege registros, instaladores y comprimidos para futuras limpiezas. Activar este perfil solo configura exclusiones.":"Protect logs, installers and archives during future cleanups. This profile only configures exclusions.","Copias de seguridad":"Backups","Recomendaciones":"Recommendations","Sin resultados":"No results","TIEMPO ACTIVO":"UPTIME","Actual":"Current","Promedio":"Average","Máximo":"Maximum","ORIENTATIVO":"ESTIMATE","Según el uso de CPU, RAM y espacio libre.":"Based on CPU, RAM and available storage.","Idioma":"Language","Según Windows":"Follow Windows","Español":"Spanish","Inglés":"English","Tema de la aplicación":"Application theme","Oscuro Nimbo":"Nimbo dark","Blanco":"White","Gris claro":"Light gray","Negro":"Black","Azul noche":"Midnight blue","Violeta oscuro":"Dark violet","Verde bosque":"Forest green","Rosa oscuro":"Dark rose","Inicio":"Home","Configuración y juego":"Settings and gaming","Chequeo de PC":"PC health","Limpieza":"Cleanup","Desinstalar aplicaciones":"Uninstall apps","Configuración":"Settings","Planes y ayuda":"Plans and help","PANEL":"DASHBOARD","OPTIMIZAR":"OPTIMIZE","CONTROL DEL SISTEMA":"SYSTEM CONTROL","Configuración de la app":"App settings","Personaliza la apariencia y privacidad de tu panel.":"Customize the appearance and privacy of your dashboard.","Apariencia":"Appearance","Color de acento":"Accent color","Azul Nimbo":"Nimbo blue","Violeta":"Violet","Verde":"Green","Rojo":"Red","Fondo animado":"Animated background","Animaciones de interfaz":"Interface animations","Privacidad":"Privacy","Modo streamer":"Streamer mode","Streamer: activo":"Streamer mode enabled","Notificaciones":"Notifications","Avisos de uso alto de CPU y RAM":"High CPU and RAM usage alerts","Oculta el perfil, nombre del equipo, datos de conexión, aplicaciones, procesos, historial y avisos de NimboTweaks.":"Hide your profile, computer name, connection details, applications, processes, history and NimboTweaks notifications.","Optimizar":"Optimize","Optimizar ahora":"Optimize now","Optimizar todo":"Optimize all","Crear backup":"Create backup","Liberar RAM":"Free RAM","Historial de cambios":"Change history","Perfil del dueño":"Owner profile","Uso actual":"Current usage","MEMORIA":"MEMORY","DISCO LIBRE":"FREE DISK SPACE","ENCENDIDO":"UPTIME","Espacio disponible":"Available space","Tiempo activo":"Uptime","MONITOR EN TIEMPO REAL":"LIVE MONITOR","Uso del equipo":"System usage","EN VIVO":"LIVE","HARDWARE DETECTADO":"DETECTED HARDWARE","Componentes del equipo":"Computer hardware","Información del sistema":"System information","Cargando…":"Loading…","ESTADO ORIENTATIVO":"ESTIMATED STATUS","La puntuación usa CPU, RAM y espacio libre; no mide FPS ni garantiza una mejora.":"The score uses CPU, RAM and free disk space. It does not measure FPS or guarantee an improvement.","Cancelar":"Cancel","Continuar":"Continue","Cerrar":"Close","Guardar":"Save","Aplicar":"Apply","Activar":"Enable","Desactivar":"Disable","Encendido":"On","Apagado":"Off","Impacto bajo":"Low impact","Impacto medio":"Medium impact","Impacto alto":"High impact","Todos los impactos":"All impact levels","Ordenar A–Z":"Sort A–Z","Buscar ajustes…":"Search settings…","Cambio reversible desde Historial":"Reversible from History","Acción puntual · se ejecuta una vez":"One-time action","Acción irreversible · requiere confirmación":"Irreversible action · confirmation required","Perfil combinable · puedes activar varios":"Compatible profiles · enable several","Perfil Gaming":"Gaming profile","Perfil Streaming":"Streaming profile","Perfil Trabajo":"Work profile","Perfil Máximo rendimiento":"Maximum performance profile","Perfil Equilibrado":"Balanced profile","Perfil Ahorro de energía":"Power saving profile","Perfil Privacidad":"Privacy profile","Perfil Limpieza segura":"Safe cleanup profile","Perfil Notebook seguro":"Laptop profile","Rendimiento y hardware":"Performance and hardware","Rendimiento":"Performance","Sistema y Windows":"System and Windows","Red y Wi-Fi":"Network and Wi-Fi","Gaming y tecnología":"Gaming and technology","Gaming y tecnologías":"Gaming and technology","Optimizador de apps":"App optimizer","Sistema":"System","Red":"Network","Historial":"History","Deshacer último cambio":"Undo last change","Restaurar ajustes guardados":"Restore saved settings","Aplicando cambios…":"Applying changes…","ACTIVIDAD RECIENTE":"RECENT ACTIVITY","Analizador de almacenamiento":"Storage analyzer","Analizar almacenamiento":"Analyze storage","ALMACENAMIENTO":"STORAGE","Conexión actual":"Current connection","Mostrar":"Show","Ocultar":"Hide","Diagnóstico de red":"Network diagnostics","Medir estabilidad TCP":"Measure TCP stability","Comprobar DNS":"Check DNS","Velocidad de adaptadores":"Adapter link speed","Tráfico y errores de red":"Network traffic and errors","Conexiones TCP por estado":"TCP connections by state","Consultando…":"Checking…","No se pudo completar.":"Could not complete.","Salud de discos y batería":"Disk and battery health","Consultar estado":"Check health","Consulta el estado que Windows puede leer de los dispositivos.":"View the health information Windows can read from your devices.","Análisis de archivos":"File analysis","Temporales por tipo":"Temporary files by type","Buscar archivos grandes":"Find large files","Vaciar papelera":"Empty recycle bin","Analizando…":"Analyzing…","Antigüedad mínima de temporales":"Minimum age of temporary files","1 día":"1 day","7 días":"7 days","30 días":"30 days","Vista previa":"Preview","Limpiar seleccionados":"Clean selected files","Procesando…":"Processing…","Buscar aplicación…":"Search apps…","Nombre A–Z":"Name A–Z","Mayor tamaño":"Largest first","Desinstalar":"Uninstall","Automático":"Automatic","Por tiempo":"By interval","Por porcentaje":"By percentage","Crear cuenta":"Create account","Iniciar sesión":"Sign in","Nombre de usuario":"Username","Correo electrónico":"Email address","Contraseña":"Password","Repetir contraseña":"Repeat password","Editar perfil":"Edit profile","Mi perfil":"My profile","Restaurar":"Restore","Ver mis perfiles":"View my profiles","Disponible":"Available","Gratis":"Free","Próximamente":"Coming soon","Lo que incluye tu versión":"Your version includes","TU PLAN ACTUAL · GRATIS":"CURRENT PLAN · FREE","Sin reproducción automática":"Disable AutoPlay","Color de acento en ventanas":"Accent color on window borders","Mantener color de acento manual":"Keep manual accent color","CPU mínima al 5 % en batería":"Minimum CPU state at 5% on battery","CPU mínima al 5 % conectado":"Minimum CPU state at 5% plugged in","Wi-Fi de máximo rendimiento conectado":"Maximum Wi-Fi performance plugged in","Wi-Fi con ahorro moderado en batería":"Moderate Wi-Fi power saving on battery"};
  const savedText=new WeakMap();
  const savedAttributes=new WeakMap();
  let language=localStorage.getItem('vortex-language')==='en'?'en':'es';
  function translateText(node){
    const current=node.nodeValue;
    const previous=savedText.get(node);
    const original=previous&&current===previous.rendered?previous.original:current;
    const trimmed=original.trim();
    const translated=language==='en'?(translations[trimmed]||trimmed):trimmed;
    const rendered=original.replace(trimmed,()=>translated);
    savedText.set(node,{original,rendered});
    if(current!==rendered)node.nodeValue=rendered;
  }
  function translate(root){
    if(root.nodeType===Node.TEXT_NODE){
      if(!root.parentElement?.closest('script,style,textarea,[contenteditable]'))translateText(root);
      return;
    }
    if(root.nodeType!==Node.ELEMENT_NODE)return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(!node.parentElement.closest('script,style,textarea,[contenteditable]'))translateText(node);
    }
    for(const element of [root,...root.querySelectorAll('[title],[placeholder],[aria-label]')]){
      const originals=savedAttributes.get(element)||{};
      for(const name of ['title','placeholder','aria-label']){
        if(!element.hasAttribute(name))continue;
        const current=element.getAttribute(name);
        const previous=originals[name];
        const original=previous&&current===previous.rendered?previous.original:current;
        const rendered=language==='en'?(translations[original]||original):original;
        originals[name]={original,rendered};
        if(current!==rendered)element.setAttribute(name,rendered);
      }
      savedAttributes.set(element,originals);
    }
  }
  function applyTheme(value){
    value??='system';
    const light=matchMedia('(prefers-color-scheme: light)');
    const wanted=value==='system'?(light.matches?'white':'vortex'):value;
    const theme=Object.hasOwn(themes,wanted)?wanted:'vortex';
    document.documentElement.dataset.theme=theme;
    document.documentElement.style.colorScheme=['white','gray'].includes(theme)?'light':'dark';
    ['--bg','--panel','--sidebar','--control','--line','--text','--muted'].forEach((key,index)=>document.documentElement.style.setProperty(key,themes[theme][index]));
    // La ventana de Nimbo copia estos colores.
    localStorage.setItem('nimbo-theme',JSON.stringify([theme,...themes[theme]]));
  }
  applyTheme(localStorage.getItem('vortex-theme'));
  document.addEventListener('DOMContentLoaded',()=>{
    const panel=document.querySelector('#settings .settings-panel');
    const controls=document.createElement('div');
    controls.className='appearance-selectors';
    controls.innerHTML='<label for="settings-language">Idioma<select id="settings-language"><option value="es">Español</option><option value="en">Inglés</option></select></label><label for="settings-theme">Tema de la aplicación<select id="settings-theme"><option value="system">Según Windows</option><option value="vortex">Oscuro Nimbo</option><option value="white">Blanco</option><option value="gray">Gris claro</option><option value="black">Negro</option><option value="blue">Azul noche</option><option value="violet">Violeta oscuro</option><option value="green">Verde bosque</option><option value="rose">Rosa oscuro</option></select></label>';
    panel.querySelector('h3').after(controls);
    const languageSelect=document.getElementById('settings-language');
    const themeSelect=document.getElementById('settings-theme');
    languageSelect.value=language;
    themeSelect.value=(localStorage.getItem('vortex-theme')??'system')==='system'?'system':document.documentElement.dataset.theme;
    matchMedia('(prefers-color-scheme: light)').addEventListener('change',()=>{if((localStorage.getItem('vortex-theme')??'system')==='system')applyTheme('system');});
    languageSelect.onchange=()=>{
      language=languageSelect.value;
      localStorage.setItem('vortex-language',language);
      document.documentElement.lang=language;
      translate(document.body);
    };
    themeSelect.onchange=()=>{
      localStorage.setItem('vortex-theme',themeSelect.value);
      applyTheme(themeSelect.value);
    };
    document.documentElement.lang=language;
    translate(document.body);
    const observer=new MutationObserver(records=>{
      observer.disconnect();
      for(const record of records){
        if(record.type==='characterData')translate(record.target);
        else if(record.type==='attributes')translate(record.target);
        else for(const node of record.addedNodes)translate(node);
      }
      observe();
    });
    function observe(){observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','placeholder','aria-label']});}
    observe();
  });
})();