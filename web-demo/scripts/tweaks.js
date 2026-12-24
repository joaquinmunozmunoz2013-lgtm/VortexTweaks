const all=()=>document.querySelectorAll('#one button:not(#cancel)');
async function execute(fn,profile){
  all().forEach(b=>b.disabled=true);$('cancel').disabled=false;$('bar').value=0;$('out').replaceChildren();
  try{
    const {results,message}=await fn();
    $('out').replaceChildren(...results.map(r=>row(`${r.ok?'✔':'✖'} ${r.label}${r.note?` (${r.note})`:''}`)));
    if(message) toast(message);
    if(results.length){const ok=results.every(r=>r.ok);$('bar').value=1;flash(ok);if(ok&&profile)burst();}
  }catch(e){toast(e.message);flash(false);}
  all().forEach(b=>b.disabled=false);$('cancel').disabled=true;
}
ut.onProgress(p=>$('bar').value=p.done/p.total);
ut.catalog().then(c=>{
  for(const [id,names,profile] of [['profiles',c.profiles,true],['buttons',c.buttons,false]])
    $(id).replaceChildren(...names.map(n=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>execute(()=>ut.launch(n),profile);return b;}));
});
$('undo').onclick=()=>execute(ut.undo);
$('restore').onclick=()=>execute(ut.restore);
$('cancel').onclick=()=>ut.cancel();
$('opt-mem').onclick=()=>document.querySelector('[data-v=mem]').click();
