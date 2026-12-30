// Menú por tarea, un solo juego de iconos de línea y el icono de la app teñido con el acento.
(()=>{
  const root=document.documentElement,side=document.querySelector('.sidebar');
  // La ventana de Nimbo solo copia el color que eligió la ventana principal.
  if(!side){
    const paint=()=>{
      root.style.setProperty('--accent',localStorage.getItem('nimbo-color')||'#4c9ae8');
      const [theme,...colors]=JSON.parse(localStorage.getItem('nimbo-theme')||'[]');
      if(theme)root.dataset.theme=theme;
      ['--bg','--panel','--sidebar','--control','--line','--text','--muted'].forEach((key,index)=>{if(colors[index])root.style.setProperty(key,colors[index]);});
      const png=localStorage.getItem('nimbo-icon');
      if(png)document.querySelectorAll('img[src*="vortex-icon"],img[data-app-icon]').forEach(node=>{node.dataset.appIcon='1';node.src=png;});
    };
    paint();addEventListener('storage',paint);
    return;
  }

  const PATHS={
    home:'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6',
    performance:'M4 18a9 9 0 1 1 16 0M12 15l4-5M11 15a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
    gaming:'M7 8h10a5 5 0 0 1 4.6 7c-.8 2.2-3 2.6-4.6 1l-1.5-1.5h-7L7 16c-1.6 1.6-3.8 1.2-4.6-1A5 5 0 0 1 7 8zM8 10v4M6 12h4M16 11h.01M18 13h.01',
    network:'M3 9a13 13 0 0 1 18 0M6.5 12.5a8 8 0 0 1 11 0M10 16a3 3 0 0 1 4 0M12 19.5h.01',
    system:'M4 5h16v11H4zM9 20h6M12 16v4',
    privacy:'M12 3l8 3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6zM9 12l2 2 4-4',
    cleanup:'M14 4l-3 7M7 11h8l2 9H5zM9 20v-4M13 20v-3',
    check:'M3 12h4l3-7 4 14 3-7h4',
    uninstall:'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5',
    settings:'M4 7h10M18 7h2M4 17h4M12 17h8M14 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    plans:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01',
    assistant:'M4 5h16v11H11l-4.5 4v-4H4zM8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01'
  };
  const icon=name=>'<svg class="ni" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+PATHS[name]+'"/></svg>';

  // Menú: se reutilizan los botones existentes (app.js ya los escucha) y se añaden los atajos a cada categoría.
  const dress=(node,key,label)=>{
    node.dataset.key=key;node.title=label;
    node.querySelector('.nav-icon').innerHTML=icon(key);
    node.querySelector('.nav-text').textContent=label;
    return node;
  };
  const button=(key,label)=>{
    let node=side.querySelector('button[data-v="'+key+'"]');
    if(!node){node=document.createElement('button');node.type='button';node.innerHTML='<span class="nav-icon" aria-hidden="true"></span><span class="nav-text"></span>';}
    return dress(node,key,label);
  };
  const go=(key,label,group,section)=>{
    const node=button(key,label);
    node.onclick=()=>openPlanSection(group,section);
    return node;
  };
  const performance=dress(side.querySelector('button[data-v="optimize"]'),'performance','Rendimiento');
  // Lo crea assistant-link.js, que se carga antes.
  const assistant=document.getElementById('assistant-open');
  assistant.innerHTML='<span class="nav-icon" aria-hidden="true"></span><span class="nav-text"></span>';
  const groups=[
    ['',[button('home','Inicio')]],
    ['Optimizar',[performance,go('gaming','Juegos','gaming','gaming'),go('network','Red','network','network'),go('system','Sistema','system','system'),go('privacy','Privacidad','system','privacy')]],
    ['Mantener',[button('cleanup','Limpieza'),button('check','Panel profesional'),button('uninstall','Desinstalar apps')]],
    ['Aplicación',[dress(assistant,'assistant','Asistente Nimbo'),button('settings','Configuración'),button('plans','Planes y ayuda')]]
  ];
  const foot=side.querySelector('.sidebar-foot');
  const built=groups.flatMap(([title,buttons])=>{
    const nav=document.createElement('nav');nav.append(...buttons);
    if(!title)return [nav];
    const label=document.createElement('p');label.className='nav-label';label.textContent=title;
    return [label,nav];
  });
  side.querySelectorAll('nav,.nav-label').forEach(node=>node.remove());
  foot.before(...built);

  // El resaltado sigue a la sección visible, se llegue como se llegue.
  const KEY={mem:'performance',appoptimizer:'gaming',startup:'system',log:'system'};
  const mark=()=>{
    const open=document.querySelector('main section:not([hidden])');
    if(!open)return;
    const key=KEY[open.id]||open.id;
    side.querySelectorAll('nav button').forEach(node=>node.classList.toggle('on',node.dataset.key===key));
  };
  new MutationObserver(mark).observe(document.querySelector('main'),{subtree:true,attributes:true,attributeFilter:['hidden']});
  mark();

  // Icono de la app: la N con sus dos controles, teñida con el acento elegido.
  const mix=(hex,other,amount)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-amount)+parseInt(other.slice(i,i+2),16)*amount).toString(16).padStart(2,'0')).join('');
  const artwork=color=>{
    const knob=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="86" fill="#f5f5f5" stroke="#1c1c1c" stroke-width="28"/><circle cx="'+x+'" cy="'+y+'" r="27" fill="'+color+'"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 1024 1024"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="300" y1="260" x2="724" y2="760"><stop offset="0" stop-color="'+mix(color,'#ffffff',.32)+'"/><stop offset="1" stop-color="'+mix(color,'#000000',.14)+'"/></linearGradient></defs><rect x="32" y="32" width="960" height="960" rx="224" fill="#1c1c1c"/><rect x="62" y="62" width="900" height="900" rx="196" fill="none" stroke="'+mix(color,'#1c1c1c',.6)+'" stroke-width="7"/><path d="M300 760V264L724 760V264" fill="none" stroke="url(#g)" stroke-width="128" stroke-linecap="round" stroke-linejoin="round"/>'+knob(300,610)+knob(724,414)+'</svg>';
  };
  let painted='',current='';
  // También los diálogos que se crean después reciben el icono del color elegido.
  const swap=()=>{if(current)document.querySelectorAll('img[src*="vortex-icon"]').forEach(node=>{node.dataset.appIcon='1';node.src=current;});};
  new MutationObserver(swap).observe(document.body,{childList:true,subtree:true});
  const render=async(color,size)=>{
    const image=new Image();
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(artwork(color).replace('width="256" height="256"','width="'+size+'" height="'+size+'"'));
    await image.decode();
    const canvas=Object.assign(document.createElement('canvas'),{width:size,height:size});
    canvas.getContext('2d').drawImage(image,0,0,size,size);
    return canvas.toDataURL('image/png');
  };
  window.renderNimboIcon=render;
  async function paint(){
    const color=root.style.getPropertyValue('--accent').trim().toLowerCase();
    if(!/^#[0-9a-f]{6}$/.test(color)||color===painted)return;
    painted=color;localStorage.setItem('nimbo-color',color);
    const png=await render(color,256);
    current=png;localStorage.setItem('nimbo-icon',png);
    document.querySelectorAll('img[src*="vortex-icon"],img[data-app-icon]').forEach(node=>{node.dataset.appIcon='1';node.src=png;});
    try{await window.ut.setAppIcon(png);}catch(error){window.toast?.(error.message.replace(/^.*Error: /,''));}
  }
  new MutationObserver(paint).observe(root,{attributes:true,attributeFilter:['style']});
  paint();
})();
