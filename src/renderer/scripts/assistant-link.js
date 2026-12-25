// En la ventana principal: botón para abrir el asistente y salto al ajuste que recomienda.
(()=>{
  const button=Object.assign(document.createElement('button'),{type:'button',id:'assistant-open',textContent:'Nimbo'});
  button.style.cssText='position:fixed;right:18px;bottom:18px;z-index:50';
  button.onclick=()=>window.ut.assistantOpen();
  document.body.append(button);
  window.ut.onShowTweak(name=>{
    const search=document.getElementById('global-search');
    if(!search)return;
    document.querySelector('[data-v=home]')?.click();
    search.value=name;
    search.oninput();
    [...document.querySelectorAll('.search-results button')].find(b=>b.textContent===name)?.click();
  });
})();
