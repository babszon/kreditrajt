/* Same packaged code in the extension and the demo site. Never injected into a
   Neptun page. The only possible request body is {p_event, p_id}. */
(() => {
  'use strict';
  const channel = 'kr.measure.v1';
  const url = 'https://akpckvxycsjtlqrfxjym.supabase.co/rest/v1/rpc/kr_record';
  const apikey = 'sb_publishable_bYkf5nPgflRsyGzvRKKuJQ_zdGr0wcP'; // Publishable key, not an owner credential.
  const loc = globalThis.location;
  const ext = loc?.protocol === 'chrome-extension:';
  const worker = ext && !globalThis.document;
  if (!ext && (loc?.protocol !== 'https:' || !globalThis.document)) return;
  if (ext && (globalThis.chrome?.extension?.inIncognitoContext ||
              loc.href !== chrome.runtime.getURL(worker ? 'worker.js' : 'popup.html'))) return;
  if (!ext && (window.top !== window || new URLSearchParams(loc.search).has('demo'))) return;
  const events = new Set(ext ? ['ext_open','ext_use','ext_plan','ext_coffee'] :
                               ['web_visit','web_demo','web_download','web_coffee']);
  if (ext && !worker) {
    // Keep an outgoing click independent of how quickly Chrome closes the popup.
    const ask = (op, value) => chrome.runtime.sendMessage({channel,op,value}).catch(()=>'off');
    globalThis.KRMeasure = Object.freeze({
      state: () => ask('state'),
      choose: value => ask('choose',value),
      hit: value => events.has(value) ? ask('hit',value) : undefined
    });
    return;
  }
  const pref = channel+'.consent', ttl = 30*86400000;
  const uuid = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/;
  const keyFor = e => channel+'.'+e;
  const day = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Budapest'}).format(new Date());
  const get = async k => ext ? (await chrome.storage.local.get(k))[k] : JSON.parse(localStorage.getItem(k)||'null');
  const put = async (k,v) => ext ? chrome.storage.local.set({[k]:v}) : localStorage.setItem(k,JSON.stringify(v));
  const clearMarks = async () => {
    const keys = [...events].map(keyFor);
    if (ext) await chrome.storage.local.remove(keys);
    else for(const k of keys) localStorage.removeItem(k);
  };
  const enabled = p => p?.allowed===true && typeof p.id==='string' && uuid.test(p.id) &&
    Number.isSafeInteger(p.created) && p.created>0;
  const state = async () => {
    try {
      const p=await get(pref);
      return enabled(p) ? 'yes' : p?.allowed===false ? 'no' : 'ask';
    } catch { return 'off'; }
  };
  const active = new Map();
  let queue=Promise.resolve();
  function atomic(fn) {
    // Only storage changes are serialized. Do not wait on the network here.
    if (!ext && globalThis.navigator?.locks?.request) return navigator.locks.request(channel,fn);
    const next=queue.then(fn,fn);
    queue=next.catch(()=>{});
    return next;
  }
  const newConsent=()=>({allowed:true,id:crypto.randomUUID(),created:Date.now()});
  const choose = async allow => {
    if (typeof allow!=='boolean') return 'off';
    return atomic(async()=>{
      if (!allow) {
        for(const c of active.values()) c.abort();
        active.clear();
        await put(pref,{allowed:false});
        await clearMarks();
      } else if(!enabled(await get(pref))) {
        await clearMarks();
        await put(pref,newConsent());
      }
      return state();
    });
  };
  async function hit(event) {
    if (!events.has(event)) return;
    let controller;
    try {
      const ticket = await atomic(async()=>{
        let p=await get(pref);
        if (!enabled(p) || active.has(event)) return;
        const age=Date.now()-p.created;
        if (age>=ttl || age<0) {
          p=newConsent();
          await clearMarks();
          await put(pref,p);
        }
        const today=day();
        if (await get(keyFor(event))===today) return;
        controller=new AbortController();
        active.set(event,controller);
        return {id:p.id,today};
      });
      if (!ticket || controller.signal.aborted) return;
      const latest=await get(pref);
      if (!enabled(latest) || latest.id!==ticket.id || controller.signal.aborted) return;
      const timer=setTimeout(()=>controller.abort(),4500);
      try {
        const response=await fetch(url,{
          method:'POST', mode:'cors', cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer',
          redirect:'error', keepalive:true, signal:controller.signal,
          headers:{apikey,'Content-Type':'application/json'},
          body: JSON.stringify({p_event:event,p_id:ticket.id})
        });
        if (response.ok) await atomic(async()=>{
          const p=await get(pref);
          if (enabled(p) && p.id===ticket.id) await put(keyFor(event),ticket.today);
        });
      } finally { clearTimeout(timer); }
    } catch {
      // Best effort only. No identifying error reports and no background retries.
    } finally { if(controller && active.get(event)===controller) active.delete(event); }
  }
  if(worker) {
    chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
      if(sender.id!==chrome.runtime.id || sender.url!==chrome.runtime.getURL('popup.html') ||
         sender.tab?.incognito || msg?.channel!==channel) return;
      const job = msg.op==='state' ? state() : msg.op==='choose' ? choose(msg.value) :
        msg.op==='hit' && events.has(msg.value) ? hit(msg.value) : null;
      if(!job) return;
      job.then(v=>reply(v??true),()=>reply('off'));
      return true;
    });
  } else {
    addEventListener('storage',e=>{
      if(e.key===null || e.key===pref) for(const c of active.values()) c.abort();
    });
    globalThis.KRMeasure=Object.freeze({state,choose,hit});
  }
})();
