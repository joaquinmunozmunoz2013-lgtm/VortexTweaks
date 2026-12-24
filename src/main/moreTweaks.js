// Ajustes reversibles del usuario actual, con valores tomados de Raphire/Win11Debloat y
// memstechtips/Winhance, más opciones de energía documentadas (powercfg /aliases).
// Formato: [nombre, categoría, descripción, pasos, perfiles]
const MS='HKCU\\Software\\Microsoft\\';
const CV=MS+'Windows\\CurrentVersion\\';
const ADV=CV+'Explorer\\Advanced';
const CDM=CV+'ContentDeliveryManager';
const SEARCH=CV+'SearchSettings';
const ACCESS='HKCU\\Control Panel\\Accessibility\\';
const dw=(key,name,value)=>({type:'reg',key,name,kind:'REG_DWORD',data:'0x'+value.toString(16)});
const sz=(key,name,value)=>({type:'reg',key,name,kind:'REG_SZ',data:value});
const pw=(subgroup,setting,mode,data)=>({type:'powerSetting',subgroup,setting,mode,data});
const off=(name,category,description,key,value,profiles)=>[name,category,description,[dw(key,value,0)],profiles];
const on=(name,category,description,key,value,data=1,profiles)=>[name,category,description,[dw(key,value,data)],profiles];

const SENSE=CV+'StorageSense\\Parameters\\StoragePolicy';
const denied=(name,capability,description)=>[name,'network',description,[sz(CV+'CapabilityAccessManager\\ConsentStore\\'+capability,'Value','Deny')]];

module.exports=[
  // Juegos, teclado y sonido
  ['Sin atajo de Teclas especiales','gaming','Pulsar Shift cinco veces ya no abre el aviso. No lo actives si usas Teclas especiales. Se aplica al volver a iniciar sesión.',[sz(ACCESS+'StickyKeys','Flags','2')],['Gaming']],
  ['Sin atajo de Teclas filtro','gaming','Mantener Shift derecho ya no activa Teclas filtro. No lo actives si las usas. Se aplica al volver a iniciar sesión.',[sz(ACCESS+'Keyboard Response','Flags','2')],['Gaming']],
  ['Sin atajo de Teclas de alternancia','gaming','Mantener Bloq Num ya no activa sus pitidos. Se aplica al volver a iniciar sesión.',[sz(ACCESS+'ToggleKeys','Flags','34')],['Gaming']],
  ['No bajar otros sonidos en llamadas','gaming','Windows deja de bajar el volumen del juego cuando detecta una llamada.',[dw(MS+'Multimedia\\Audio','UserDuckingPreference',3)],['Streaming']],

  // Energía
  ['USB sin suspensión conectado','gaming','Evita que Windows duerma mouse, teclado o mando USB para ahorrar.',[pw('2a737441-1930-4402-8d77-b2bebba308a3','48e6b7a6-50f5-4782-a5d4-53bb8f07e226','ac',0)],['Gaming']],
  ['Pantalla siempre encendida conectado','performance','La pantalla no se apaga sola mientras estés conectado a la corriente.',[pw('SUB_VIDEO','VIDEOIDLE','ac',0)]],
  ['No suspender conectado','performance','El equipo no se suspende solo conectado. Útil para directos y descargas.',[pw('SUB_SLEEP','STANDBYIDLE','ac',0)],['Streaming']],
  ['Hibernar tras 2 horas en batería','performance','Guarda la sesión y apaga si queda olvidado sin cargador. No disponible en todos los equipos.',[pw('SUB_SLEEP','HIBERNATEIDLE','dc',7200)],['Ahorro de energía']],
  ['Ahorro de batería al 30 %','performance','Activa el ahorro de batería de Windows cuando queda un 30 %.',[pw('SUB_ENERGYSAVER','ESBATTTHRESHOLD','dc',30)],['Ahorro de energía','Notebook seguro']],
  ['Menos brillo con ahorro de batería','performance','Baja el brillo al 50 % del que tengas cuando entra el ahorro de batería.',[pw('SUB_ENERGYSAVER','ESBRIGHTNESS','dc',50)],['Ahorro de energía']],
  ['Brillo al 60 % en batería','performance','Fija un brillo moderado sin cargador. Solo en pantallas de portátil.',[pw('SUB_VIDEO','aded5e82-b909-4619-9949-f5d71dac0bcb','dc',60)],['Notebook seguro']],
  ['Sin reactivación programada en batería','performance','Las tareas programadas no despiertan el equipo sin cargador.',[pw('SUB_SLEEP','RTCWAKE','dc',0)],['Notebook seguro']],
  ['Sin impulso de CPU en batería','performance','Menos calor y más batería, a cambio de menos velocidad punta.',[pw('SUB_PROCESSOR','PERFBOOSTMODE','dc',0)],['Ahorro de energía']],
  ['Refrigeración pasiva en batería','performance','Frena el procesador antes de subir el ventilador, solo sin cargador.',[pw('SUB_PROCESSOR','SYSCOOLPOL','dc',0)]],

  // Barra de tareas
  off('Ocultar botón de Copilot','system','Quita Copilot de la barra de tareas.',ADV,'ShowCopilotButton',['Trabajo']),
  off('Ocultar asistente de la barra','system','Quita el acompañante de la barra de tareas, si tu Windows lo tiene.',ADV,'TaskbarCompanion'),
  off('No fijar Copilot web','system','Evita que Copilot web quede anclado en la barra.',ADV,'CopilotPWAPin'),
  off('No fijar Recall','privacy','Evita que Recall quede anclado en la barra.',ADV,'RecallPin',['Privacidad']),
  off('Sin avisos de Copilot','privacy','Oculta las invitaciones a usar Copilot.',ADV,'ShowCopilotNudges',['Privacidad']),
  off('Sin contadores en la barra','system','Los iconos dejan de mostrar números de avisos.',ADV,'TaskbarBadges'),
  off('Sin parpadeo en la barra','system','Las apps dejan de parpadear para llamar la atención.',ADV,'TaskbarFlashing',['Trabajo']),
  off('Sin esquina de escritorio','system','Desactiva el botón invisible que muestra el escritorio.',ADV,'TaskbarSd'),
  off('Sin botón de compartir ventana','system','Quita el botón para compartir desde la barra durante llamadas.',ADV,'TaskbarSn'),
  off('Mostrar todos los iconos junto al reloj','system','No esconde iconos en la flecha de la barra.',CV+'Explorer','EnableAutoTray'),
  off('Sin campana de notificaciones','system','Oculta el icono de campana junto al reloj.',ADV,'ShowNotificationIcon'),
  off('Barra solo en la pantalla principal','system','Con dos monitores, la barra aparece solo en el principal.',ADV,'MMTaskbarEnabled'),
  on('Iconos solo en su pantalla','system','Cada monitor muestra en su barra solo sus ventanas.',ADV,'MMTaskbarMode',2),
  on('No agrupar en la segunda pantalla','system','Muestra cada ventana por separado en la barra del segundo monitor.',ADV,'MMTaskbarGlomLevel',2),
  on('Abrir la última ventana con un clic','system','Al pulsar un icono agrupado se abre la última ventana usada.',ADV,'LastActiveClick',1,['Escritorio']),

  // Inicio
  on('Inicio en vista de lista','system','Muestra todas las apps como lista.',CV+'Start','AllAppsViewMode',2),
  off('Sin apps recién agregadas','privacy','Inicio deja de mostrar lo último instalado.',CV+'Start','ShowRecentList'),
  off('Sin apps más usadas','privacy','Inicio deja de listar lo que más abres.',CV+'Start','ShowFrequentList',['Privacidad']),
  off('Sin avisos de cuenta en Inicio','privacy','Quita recordatorios de la cuenta Microsoft en Inicio.',ADV,'Start_AccountNotifications'),
  on('Ocultar mi usuario en Inicio','privacy','No muestra tu nombre ni tu foto en Inicio.',CV+'Start','HideUserInformation'),
  off('Sin Enlace Móvil en Inicio','system','Quita el panel del teléfono junto a Inicio.',CV+'Start\\Companions\\Microsoft.YourPhone_8wekyb3d8bbwe','IsEnabled'),

  // Explorador y ventanas
  on('Explorador compacto','system','Menos espacio entre archivos y carpetas.',ADV,'UseCompactMode',1,['Escritorio']),
  on('Letra de unidad primero','system','Muestra (C:) antes del nombre del disco.',CV+'Explorer','ShowDriveLettersFirst',4),
  on('Menús del Explorador visibles','system','Deja siempre a la vista la barra de menús clásica donde exista.',ADV,'AlwaysShowMenus'),
  on('Panel lateral sigue la carpeta','system','El panel izquierdo se abre hasta la carpeta actual.',ADV,'NavPaneExpandToCurrentFolder',1,['Trabajo']),
  on('Panel lateral con todas las carpetas','system','Muestra también Panel de control y Papelera en el panel.',ADV,'NavPaneShowAllFolders'),
  on('Iconos en lugar de miniaturas','system','Carga carpetas con iconos, sin previsualizar imágenes.',ADV,'IconsOnly'),
  off('Miniaturas sin icono encima','system','Quita el icono del programa sobre las miniaturas.',ADV,'ShowTypeOverlay'),
  off('Sin asistente para compartir','system','Usa los permisos clásicos en vez del asistente.',ADV,'SharingWizardOn'),
  off('Avisar al combinar carpetas','system','Pregunta antes de mezclar dos carpetas con el mismo nombre.',ADV,'HideMergeConflicts',['Trabajo']),
  on('Reabrir carpetas al iniciar sesión','system','Vuelve a abrir las carpetas que tenías.',ADV,'PersistBrowsers'),
  on('Color en archivos comprimidos','system','Distingue por color los archivos comprimidos o cifrados.',ADV,'ShowEncryptCompressedColor'),
  off('Sin panel de vista previa','system','Evita cargar previsualizadores de archivos.',ADV,'ShowPreviewHandlers'),
  on('Escribir busca en la carpeta','system','Al teclear en una carpeta, el texto va a la búsqueda.',ADV,'TypeAhead'),
  off('Sin archivos de Office en la nube','privacy','Acceso rápido deja de mostrar documentos de Office.com.',CV+'Explorer','ShowCloudFilesInQuickAccess',['Privacidad']),
  on('Alt+Tab sin pestañas de Edge','system','Alt+Tab muestra solo ventanas.',ADV,'MultiTaskingAltTabFilter',3,['Gaming','Trabajo']),
  ['Sin acoplar ventanas al arrastrar','system','Arrastrar a un borde ya no cambia el tamaño. Se aplica al volver a iniciar sesión.',[sz('HKCU\\Control Panel\\Desktop','WindowArrangementActive','0')]],
  off('Sin sugerir segunda ventana','system','Al acoplar una ventana no propone otra para el hueco.',ADV,'SnapAssist'),
  off('Sin diseños al maximizar','system','No despliega la barra de diseños al arrastrar arriba.',ADV,'EnableSnapBar'),
  ['Fondo de pantalla sin compresión','system','El fondo JPG conserva toda su calidad. Vuelve a ponerlo para verlo.',[dw('HKCU\\Control Panel\\Desktop','JPEGImportQuality',100)]],
  off('Sin Sensor de almacenamiento','system','Windows deja de borrar archivos por su cuenta.',CV+'StorageSense\\Parameters\\StoragePolicy','01'),
  off('Sin precarga del Explorador','performance','No mantiene una ventana del Explorador cargada de antemano.',ADV,'ShouldPrelaunchFileExplorer'),
  off('Abrir apps de inicio sin esperar','performance','No espera a que Windows esté en reposo para abrirlas.',CV+'Explorer\\Serialize','WaitForIdleState'),

  // Dispositivos
  off('Sin iluminación dinámica','system','Windows deja de controlar las luces RGB compatibles.',MS+'Lighting','AmbientLightingEnabled'),
  off('Las apps no controlan las luces','system','La app en primer plano deja de cambiar las luces RGB.',MS+'Lighting','ControlledByForegroundApp'),
  on('No cambiar mi impresora predeterminada','system','Windows deja de elegir como predeterminada la última usada.',MS+'Windows NT\\CurrentVersion\\Windows','LegacyDefaultPrinterMode',1,['Trabajo']),

  // Publicidad y apps sugeridas
  off('Sin apps instaladas solas','privacy','Windows deja de instalar apps sugeridas.',CDM,'SilentInstalledAppsEnabled',['Privacidad']),
  off('Sin apps promocionadas','privacy','Desactiva la promoción de apps preinstaladas.',CDM,'PreInstalledAppsEnabled',['Privacidad']),
  off('Sin apps del fabricante','privacy','Desactiva las apps promocionadas por el fabricante del equipo.',CDM,'OemPreInstalledAppsEnabled',['Privacidad']),
  off('No reinstalar apps promocionadas','privacy','Evita que vuelvan las apps de promoción.',CDM,'PreInstalledAppsEverEnabled'),
  off('Sin contenido entregado solo','privacy','Corta la entrega automática de promociones.',CDM,'ContentDeliveryAllowed'),
  off('Sin contenido por suscripción','privacy','Desactiva recomendaciones que Microsoft envía.',CDM,'SubscribedContentEnabled'),
  off('Sin funciones promocionadas','privacy','No recibe funciones de prueba con fines promocionales.',CDM,'FeatureManagementEnabled'),
  off('Sin sugerencias en la línea de tiempo','privacy','Quita sugerencias entre tus actividades.',CDM,'SubscribedContent-353698Enabled'),
  ['Sin sugerencias extra de Configuración','privacy','Oculta dos tipos más de contenido sugerido en Configuración.',[dw(CDM,'SubscribedContent-353694Enabled',0),dw(CDM,'SubscribedContent-353696Enabled',0)]],
  off('Sin consejos al bloquear','privacy','Quita datos curiosos de la pantalla de bloqueo.',CDM,'SubscribedContent-338387Enabled'),
  off('Sin "termina de configurar tu equipo"','privacy','No vuelve a mostrar la pantalla de configuración pendiente.',CV+'UserProfileEngagement','ScoobeSystemSettingEnabled',['Trabajo']),
  off('Sin avisos de cuenta en Configuración','privacy','Quita recordatorios de la cuenta en Configuración.',CV+'SystemSettings\\AccountNotifications','EnableAccountNotifications'),
  off('Sin apps sugeridas al compartir','privacy','El menú Compartir deja de proponer apps.',CV+'CDP','EnablePromotionalAppsForShare'),
  off('Sin avisos para vincular el móvil','privacy','Apaga las invitaciones a conectar tu teléfono.',CV+'Mobility','OptedIn'),
  off('Sin aviso de copia de seguridad','privacy','Quita el recordatorio de Copia de seguridad de Windows.',CV+'Notifications\\Settings\\Windows.SystemToast.BackupReminder','Enabled'),
  off('Sin notificaciones sugeridas','privacy','Apaga las notificaciones de sugerencias.',CV+'Notifications\\Settings\\Windows.SystemToast.Suggested','Enabled'),
  off('Sin aviso de cambio de hora','system','No avisa cuando cambia el horario de verano.','HKCU\\Control Panel\\Desktop','DstNotification'),

  // Búsqueda y datos
  on('No compartir idiomas con sitios web','privacy','Los sitios dejan de recibir tu lista de idiomas.','HKCU\\Control Panel\\International\\User Profile','HttpAcceptLanguageOptOut',1,['Privacidad']),
  off('Sin historial de búsqueda del equipo','privacy','La búsqueda no guarda lo que buscas en este equipo.',SEARCH,'IsDeviceSearchHistoryEnabled',['Privacidad']),
  off('Sin destacados en el buscador','privacy','Quita las ilustraciones y tendencias del buscador.',SEARCH,'IsDynamicSearchBoxEnabled'),
  off('Sin apps de la Store al buscar','privacy','La búsqueda no propone apps de la tienda.',SEARCH,'IsStoreSuggestionsEnabled'),
  off('Sin búsqueda en tu nube personal','privacy','No busca en los archivos de tu cuenta Microsoft.',SEARCH,'IsMSACloudSearchEnabled'),
  off('Sin búsqueda en la nube del trabajo','privacy','No busca en la cuenta de tu trabajo o escuela.',SEARCH,'IsAADCloudSearchEnabled'),
  off('Sin datos de escritura para sugerencias','privacy','El teclado deja de guardar estadísticas de cómo escribes.',MS+'input\\Settings','InsightsEnabled'),
  off('Retirar consentimiento de privacidad de voz','privacy','Marca como no aceptada la política de personalización.',MS+'Personalization\\Settings','AcceptedPrivacyPolicy'),
  ['Desactivar Copilot de Windows','privacy','Marca Copilot y el chat de Bing como no disponibles para tu usuario.',[dw(MS+'Windows\\Shell\\Copilot','IsCopilotAvailable',0),dw(MS+'Windows\\Shell\\Copilot\\BingChat','IsUserEligible',0)],['Privacidad']],
  off('Sin Copilot en Word','privacy','Apaga Copilot en Word, si tienes Office.',MS+'Office\\16.0\\Word\\Options','EnableCopilot'),
  off('Sin Copilot en Excel','privacy','Apaga Copilot en Excel, si tienes Office.',MS+'Office\\16.0\\Excel\\Options','EnableCopilot'),
  off('Sin Copilot en OneNote','privacy','Apaga Copilot en OneNote, si tienes Office.',MS+'Office\\16.0\\OneNote\\Options\\Other','EnableCopilot'),

  // Red: permisos de las apps de la Microsoft Store (Configuración > Privacidad)
  denied('Apps sin control de radios','radios','Las apps de la Store no pueden encender ni apagar Wi-Fi o Bluetooth.'),
  denied('Apps sin datos de Wi-Fi','wifiData','Las apps de la Store no leen información de tus redes Wi-Fi.'),
  denied('Apps sin Wi-Fi Direct','wiFiDirect','Las apps de la Store no se conectan directamente a otros equipos.'),
  denied('Apps sin sincronizar por Bluetooth','bluetoothSync','Las apps de la Store no sincronizan con dispositivos Bluetooth.'),
  denied('Apps sin datos móviles','cellularData','Las apps de la Store no usan la conexión móvil.'),
  denied('Apps sin hacer llamadas','phoneCall','Las apps de la Store no pueden iniciar llamadas.'),
  ['Sin red durante la suspensión en batería','network','Ahorra batería mientras duerme. No llegarán avisos ni descargas. Solo en equipos con suspensión moderna.',[pw('fea3413e-7e05-4911-9a71-700331f1c294','f15576e8-98b7-4186-b944-eafa664402d9','dc',0)]],
  ['Sin red durante la suspensión conectado','network','El equipo dormido deja de usar la red aunque tenga cargador. Solo en equipos con suspensión moderna.',[pw('fea3413e-7e05-4911-9a71-700331f1c294','f15576e8-98b7-4186-b944-eafa664402d9','ac',0)]],
  ['No suspender al compartir multimedia','network','Si otro equipo está viendo tu contenido por la red, este no se suspende.',[pw('9596fb26-9850-41fd-ac3e-f7c3c00afd4b','03680956-93bc-4294-bba6-4e0f09bb717f','ac',1)]],

  // Limpieza automática (Sensor de almacenamiento). Lo que borre Windows no se recupera.
  ['Sensor: borrar temporales solo','cleanup','Windows borra por su cuenta temporales que las apps no usan. Lo borrado no se recupera.',[dw(SENSE,'01',1),dw(SENSE,'04',1)]],
  ['Sensor: vaciar papelera tras 30 días','cleanup','Windows borra para siempre lo que lleve 30 días en la papelera.',[dw(SENSE,'01',1),dw(SENSE,'08',1),dw(SENSE,'256',30)]],
  ['Sensor: limpiar cada semana','cleanup','El Sensor de almacenamiento pasa una vez a la semana.',[dw(SENSE,'01',1),dw(SENSE,'2048',7)]],
  ['Sensor: limpiar cada mes','cleanup','El Sensor de almacenamiento pasa una vez al mes.',[dw(SENSE,'01',1),dw(SENSE,'2048',30)]]
];
