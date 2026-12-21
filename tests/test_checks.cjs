// Offline app tests for Node.js 20+. Network and DOM APIs are simulated.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const file = name => fs.readFileSync(__dirname+'/../'+name,'utf8');
class Element {
  constructor() {
    this.dataset={}; this.classList={add(){}};
    this.children=[]; this.textContent=''; this.disabled=false;
  }
  addEventListener(){}
  append(...items){ this.children.push(...items); }
  replaceChildren(){ this.children=[]; }
  querySelectorAll(){ return []; }
}
async function boot(stored={},tsv=file('site-list.tsv')) {
  const elements=Object.fromEntries([...file('index.html').matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  const state={elements,calls:[],stored,tsv,reads:0};
  const runtime={
    location:{protocol:'https:',pathname:'/site-status/'},
    document:{createElement:()=>new Element(),createTextNode:s=>s,getElementById:id=>elements[id]},
    Node:Element,URL,TextDecoder,Response,AbortController,performance,
    localStorage:{getItem:k=>JSON.stringify(state.stored),setItem:(k,s)=>state.stored=JSON.parse(s)},
    setTimeout(fn,ms){state.ms=ms;state.abort=fn;return 1;},clearTimeout(){},
    async fetch(url,options) {
      if(url.startsWith('site-list.tsv?v=')) {
        state.reads++;
        assert.equal(options.cache,'no-store');
        return state.tsv===null ? new Response('',{status:404}) : new Response(state.tsv);
      }
      state.calls.push({url,options,ms:state.ms});
      const host=new URL(url).hostname;
      if(host==='api.myip.com'){state.abort(); throw Error('aborted');}
      if(host==='www.google.com')return new Response('',{status:200});
      if(host==='www.youtube.com')return new Response('',{status:403});
      if(host==='redirect.example.com')return {type:'opaqueredirect',status:0};
      if(host==='api.ip.sb')return new Response('',{status:429});
      if(host==='api.ip2location.io'||host==='ipwho.is')return Response.json({success:true,ip:'8.8.8.8',country_code:'JP'});
      if(host==='api.country.is')return Response.json({ip:'8.8.8.8',country:'US'});
      throw Error('failed to fetch');
    }
  };
  vm.createContext(runtime);
  await vm.runInContext(file('app.js'),runtime);
  state.read=expr=>vm.runInContext(expr,runtime);
  return state;
}
(async()=>{
  const web=await boot();
  assert.equal(web.calls.length,0);
  const missing=await boot({},null);
  assert.match(missing.elements.siteMsg.textContent,/HTTP 404/);
  await missing.elements.sites.onclick();
  assert.equal(missing.calls.length,0);
  assert.match(web.elements.listSource.textContent,/Repository list/);
  assert.equal(web.read('sites.length'),7);
  assert.equal(web.read('sites.map(x=>x.name).join(",")'),'Search,Video,Documentation,Navitime,NamuWiki,JRE,YahooJP');
  await web.elements.all.onclick();
  assert.equal(web.calls.length,23);
  assert.equal(web.calls.find(x=>x.url==='https://api.myip.com/').ms,15000);
  assert.ok(web.calls.every(x=>x.options.credentials==='omit'&&x.options.redirect==='manual'&&x.options.mode==='cors'));
  assert.ok(web.calls.filter(x=>!x.url.includes('myip.com')).every(x=>x.ms===8000));
  assert.match(web.elements.siteMsg.textContent,/2\/7 .*5 unreadable/);
  assert.match(web.elements.geoMsg.textContent,/1 timed out/);
  assert.equal(web.read("siteRows.get('docs.oracle.com').status"),null);
  assert.equal(web.read("siteRows.get('www.youtube.com').status"),403);
  assert.equal(web.read("siteRows.get('www.google.com').status"),200);
  assert.equal(web.read("geoRows.get('myip').result"),'Timeout · 15 s');
  assert.equal(web.read("geoRows.get('ip2location').country"),'JP');
  assert.equal(web.read("geoRows.get('ipsb').status"),429);
  assert.equal(web.read("agreedIPv4()"),'8.8.8.8');
  await web.elements.geo.onclick();
  assert.match(web.read("geoRows.get('ifconfig').result"),/cooldown/);
  assert.equal(web.calls.filter(c=>c.url==='https://ifconfig.co/json').length,1);
  assert.equal(web.calls.filter(c=>c.url==='https://api.ip.sb/geoip').length,1);
  assert.ok(!JSON.stringify(web.stored).includes('8.8.8.8'));
  const manual=await boot();
  const e=manual.elements;
  e.domain.value='redirect.example.com';
  await e.customForm.onsubmit({preventDefault(){}});

  assert.match(e.customResult.textContent,/Redirect · code hidden/);
  for (const input of ['127.0.0.1','0x7f.0x1','*.com','example.org:1234','user@host.net','myhost.internal']) {
    e.domain.value=input;
    await e.customForm.onsubmit({preventDefault(){}});
    assert.match(e.customResult.textContent,/public DNS/);
  }
  assert.equal(manual.calls.length,1);
  const auto=await boot({auto:true});
  assert.equal(auto.reads,1);
  assert.equal(auto.calls.length,23);
  const saved=await boot({localList:'Saved\twww.example.com'});
  assert.equal(saved.read('sites[0].host'),'www.example.com');
  assert.match(saved.elements.listSource.textContent,/Personal list/);
  await saved.elements.sites.onclick();
  assert.equal(saved.reads,0);
  assert.equal(saved.calls[0].url,'https://www.example.com/');
  saved.tsv='Bad TSV';
  await saved.elements.reset.onclick();
  assert.equal(saved.stored.localList,'Saved\twww.example.com');
  assert.match(saved.elements.listMsg.textContent,/Restore failed/);
  saved.tsv='Latest\tnew.example.com\n';
  await saved.elements.reset.onclick();
  assert.equal(saved.stored.localList,null);
  assert.equal(saved.read('sites[0].host'),'new.example.com');
  saved.tsv='Changed\tnext.example.com\n';
  saved.elements.list.value='Draft\tdraft.example.com';
  await saved.elements.sites.onclick();
  assert.equal(saved.calls.at(-1).url,'https://next.example.com/');
  assert.equal(saved.elements.list.value,'Draft\tdraft.example.com');
  saved.elements.save.onclick();
  await saved.elements.sites.onclick();
  assert.equal(saved.calls.at(-1).url,'https://draft.example.com/');
  assert.equal(saved.stored.localList,'Draft\tdraft.example.com');
  console.log('PASS: web checks, timeouts, cooldowns, list reload, personal override, failed restore, drafts, auto-check.');
})().catch(e=>{console.error(e);process.exitCode=1;});
