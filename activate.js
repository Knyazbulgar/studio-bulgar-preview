'use strict';
const form=document.getElementById('activate'),field=document.getElementById('code'),statusText=document.getElementById('status'),button=form.querySelector('button');
const pages={intellectual:'intellectual-purchase.html','neon-frontier':'purchase.html','survival-racing':'racing-purchase.html'};
const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
form.addEventListener('submit',async event=>{
 event.preventDefault();
 if(button.disabled)return;
 const raw=field.value.trim().toUpperCase().replace(/[\s‐‑–—-]/g,'');
 if(!/^SB[A-F0-9]{32}$/.test(raw)){
  statusText.textContent='Проверьте код. После SB должно быть 8 групп по 4 символа. Ключ запуска вводится в самой игре.';
  field.focus();return;
 }
 const code='SB-'+raw.slice(2).match(/.{4}/g).join('-');
 button.disabled=true;field.readOnly=true;statusText.textContent='Проверяем код…';
 try{
  const tag='bulgar-sb-'+hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code))));
  let access;
  try{
   access=sessionStorage.getItem(tag);
   if(!access||!/^[a-f0-9]{64}$/.test(access)){
    access=hex(crypto.getRandomValues(new Uint8Array(32)));
    sessionStorage.setItem(tag,access);
   }
  }catch{throw Error('Разрешите хранение данных для сайта перед активацией. Код ещё не отправлен.');}
  const res=await fetch('https://studio-bulgar.neighborlygrain.chatgpt.site/api/market/claim',{
   method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',redirect:'error',
   body:JSON.stringify({code,access}),signal:AbortSignal.timeout(20000)
  });
  const result=await res.json();
  if(!res.ok){statusText.textContent=result.error||'Повторите попытку в этой же вкладке.';return;}
  if(!Object.hasOwn(pages,result.product)||!/^[a-f0-9-]{36}$/.test(result.id))throw Error();
  field.value='';statusText.textContent='Код принят. Открываем ваш заказ…';
  location.replace('./'+pages[result.product]+'#'+new URLSearchParams({order:result.id,access}));
 }catch(error){
  statusText.textContent=error.message?.startsWith('Разрешите хранение')?error.message:'Связь с сервером прервалась. Повторите активацию в этой же вкладке, не закрывая её.';
 }finally{button.disabled=false;field.readOnly=false;}
});
