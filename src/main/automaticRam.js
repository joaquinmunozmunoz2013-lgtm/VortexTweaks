const os = require('os');
function create(release, timers = {setTimeout,clearTimeout,now:Date.now}, memoryUsage = ()=>100*(1-os.freemem()/os.totalmem())){
  let enabled=false;
  let minutes=2;
  let threshold=0;
  let lastAutomatic=0;
  let timer;
  let next=0;
  let lastMessage='';
  let automaticCount=0;
  let automaticMessage='';
  let running=null;

  function state(){
    return {enabled,minutes,threshold,next,running:!!running,lastMessage,automaticCount,automaticMessage};
  }
  function schedule(){
    timers.clearTimeout(timer);
    next=0;
    if(!enabled) return;
    const delay=threshold?10000:minutes*60000;
    next=timers.now()+delay;
    timer=timers.setTimeout(async()=>{
      next=0;
      try{
        if(!threshold||(memoryUsage()>=threshold&&(!lastAutomatic||timers.now()-lastAutomatic>=minutes*60000))){
          lastAutomatic=timers.now();
          const result=await run(true);
          automaticMessage=result.message;
          automaticCount++;
        }
      }
      catch(error){lastMessage='Error: '+error.message;automaticMessage=lastMessage;automaticCount++;}
      finally{schedule();}
    },delay);
  }
  function run(automatic=false){
    if(!running){
      running=Promise.resolve().then(()=>release(automatic)).then(result=>{
        lastMessage=result.message;
        return result;
      }).finally(()=>{running=null;});
    }
    return running;
  }
  function configure(settings){
    if(!settings||![1,2].includes(settings.minutes)) throw new Error('Intervalo no válido');
    const requestedThreshold=settings.threshold??0;
    if(![0,50,60,70,80,90].includes(requestedThreshold)) throw new Error('Porcentaje no válido');
    enabled=settings.enabled===true;
    minutes=settings.minutes;
    threshold=requestedThreshold;
    schedule();
    return state();
  }
  return {state,configure,run};
}
module.exports={create};
