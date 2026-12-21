// Offline app tests for Node.js 20+. Network, DOM and extension APIs are simulated.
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
async function boot(ext=false,stored={},missing=false) {
  const elements=Object.fromEntries([...file('index.html').matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  const state={elements,calls:[],grants:[],allowed:false,autoChecks:0,stored};
  const permissions={
    async request({origins}){state.grants.push([...origins]);return state.allowed;},
    async contains(){state.autoChecks++;return state.allowed;},
    async getAll(){return {origins:state.grants.flat()};},
    async remove({origins}){state.removed=origins;return true;}
  };
  const runtime={
    location:{protocol:ext?'chrome-extension:':'https:',pathname:'/site-status/'},
    document:{createElement:()=>new Element(),createTextNode:s=>s,getElementById:id=>elements[id]},
    Node:Element,URL,TextDecoder,Response,AbortController,performance,chrome:ext?{permissions}:undefined,
    localStorage:{getItem:k=>JSON.stringify(state.stored),setItem:(k,s)=>state.stored=JSON.parse(s)},
    setTimeout(fn,ms){state.ms=ms;state.abort=fn;return 1;},clearTimeout(){},
    async fetch(url,options) {
      if(url==='site-list.tsv') return missing ? new Response('',{status:404}) : new Response(file('site-list.tsv'));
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
  const fallback=await boot(false,{},true);
  assert.equal(fallback.read('JSON.stringify(sites)'),web.read('JSON.stringify(sites)'));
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
  assert.equal(web.grants.length,0);
  assert.ok(!JSON.stringify(web.stored).includes('8.8.8.8'));
  const ext=await boot(true);
  const e=ext.elements;
  await e.sites.onclick();
  assert.equal(ext.calls.length,0);
  assert.match(e.accessMsg.textContent,/declined/);
  assert.deepEqual(ext.grants[0],['https://www.google.com/*','https://www.youtube.com/*','https://docs.oracle.com/*','https://www.navitime.co.jp/*','https://namu.wiki/*','https://www.jreast.co.jp/*','https://yahoo.co.jp/*']);
  ext.allowed=true;
  await e.sites.onclick();
  assert.equal(ext.calls.length,7);
  e.domain.value='redirect.example.com';
  await e.customForm.onsubmit({preventDefault(){}});
  assert.deepEqual(ext.grants.at(-1),['https://redirect.example.com/*']);
  assert.match(e.customResult.textContent,/Redirect · code hidden/);
  for (const input of ['127.0.0.1','0x7f.0x1','*.com','example.org:1234','user@host.net','myhost.internal']) {
    e.domain.value=input;
    await e.customForm.onsubmit({preventDefault(){}});
    assert.match(e.customResult.textContent,/public DNS/);
  }
  assert.equal(ext.calls.length,8);
  await e.all.onclick();
  assert.equal(ext.grants.at(-1).length,23);
  assert.ok(ext.grants.flat().every(x=>!x.includes('://*')));
  await e.revoke.onclick();
  assert.ok(ext.removed.length>0);
  const auto=await boot(true,{auto:true});
  assert.equal(auto.autoChecks,1);
  assert.equal(auto.calls.length+auto.grants.length,0);
  const saved=await boot(false,{localList:'Saved\twww.example.com'});
  assert.equal(saved.read('sites[0].host'),'www.example.com');
  saved.elements.reset.onclick();
  assert.equal(saved.read('sites.length'),7);
  assert.equal(JSON.parse(file('manifest.json')).manifest_version,3);
  console.log('PASS: mock web/extension checks, timeouts, permissions, privacy, cooldowns, redirects, list restore.');
})().catch(e=>{console.error(e);process.exitCode=1;});
