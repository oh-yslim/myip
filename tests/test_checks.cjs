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
  setAttribute(n,x){this[n]=x;}
  focus(){this.focused=true;}
  select(){this.selected=true;}
  setSelectionRange(a,b){this.range=[a,b];}
  append(...items){ this.children.push(...items); }
  replaceChildren(){ this.children=[]; }
  querySelectorAll(){ return []; }
}
async function boot(stored={},tsv=file('site-list.tsv'),userAgent='Mozilla/5.0 (Windows NT 10.0; Win64; x64)') {
  const elements=Object.fromEntries([...file('index.html').matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  const state={elements,calls:[],stored,tsv,reads:0};
  const runtime={
    navigator:{userAgent,clipboard:{async readText(){if(state.denied)throw Error('Denied');return state.copied;},async writeText(value){if(state.denied)throw Error('Denied');state.copied=value;}}},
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
  const ui=web.elements;
  assert.equal(ui.siteRows.children[3].children[1].href,'https://www.navitime.co.jp/');
  assert.ok(ui.siteRows.children.every(row=>row.children[1].target==='_blank'));
  assert.equal(ui.windows['aria-pressed'],'true');
  assert.equal(ui.windowsHint.hidden,false);
  assert.match(ui.ua.textContent,/Windows NT/);
  assert.match(ui.script.value,/curl\.exe -q/);
  await ui.copy.onclick();
  assert.equal(web.copied,ui.script.value);
  for (const os of ['linux','android','windows']) {
    ui[os].onclick();
    assert.match(ui.script.value,/www.cloudflare.com\/cdn-cgi\/trace/);
    assert.ok(ui.script.value.includes({windows:'Set-Clipboard',linux:'wl-copy',android:'termux-clipboard-set'}[os]));
    assert.equal(ui[os]['aria-pressed'],'true');
    assert.equal(ui.windowsHint.hidden,false);
    for(const {host} of web.read('sites'))assert.ok(ui.script.value.includes("'"+host+"'"));
    assert.ok(!ui.script.value.includes('Windows NT'));
    assert.ok(ui.script.value.includes('========== BEGIN REPORT =========='));
    assert.ok(ui.script.value.includes('========== END REPORT =========='));
    if (os==='windows') {
      assert.match(ui.script.value,/Set-Clipboard -Value \$reportText -ErrorAction Stop/);
      assert.match(ui.script.value,/catch \{[^}]*BEGIN REPORT =+'\s+\$reportText\s+'=+ END REPORT/);
    }
    if(os!=='windows'){
      const check=require('node:child_process').spawnSync('bash',['-n'],{input:ui.script.value});
      assert.equal(check.status,0);
    }
  }
  web.denied=true;
  await ui.copy.onclick();
  assert.equal(ui.script.selected,true);
  assert.deepEqual(ui.script.range,[0,ui.script.value.length]);
  assert.equal(web.reads,1);
  assert.equal(web.calls.length,0);
  assert.equal(web.read("recommend('Mozilla Linux Android 16','')"),'android');
  assert.equal(web.read("recommend('X11 Linux','')"),'linux');
  assert.equal(web.read("recommend('X11 Linux','Android')"),'android');
  assert.equal(web.read("recommend('iPhone OS','')"),null);
  await ui.geo.onclick();
  assert.equal(web.calls.length,16);
  assert.equal(web.calls.find(x=>x.url==='https://api.myip.com/').ms,15000);
  assert.ok(web.calls.every(x=>x.options.credentials==='omit'&&x.options.redirect==='manual'&&x.options.mode==='cors'));
  assert.ok(web.calls.filter(x=>!x.url.includes('myip.com')).every(x=>x.ms===8000));
  assert.match(web.elements.geoMsg.textContent,/1 timed out/);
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

  assert.ok(e.script.value.includes('redirect.example.com'));
  assert.ok(!e.script.value.includes('www.google.com'));
  e.back.onclick();
  assert.ok(e.script.value.includes('www.google.com'));
  for (const input of ['127.0.0.1','0x7f.0x1','*.com','example.org:1234','user@host.net','myhost.internal',"bad'host.org",'a.org;whoami','example.com$(id)','example.com\nrm.me','bad|example.org']) {
    e.domain.value=input;
    await e.customForm.onsubmit({preventDefault(){}});
    assert.match(e.customResult.textContent,/public DNS/);
  }
  assert.equal(manual.calls.length,0);
  const unsafe=await boot({},"$(whoami)\ttrusted.example.org","Linux Android $(id)");
  assert.equal(unsafe.elements.android['aria-pressed'],'true');
  assert.ok(!unsafe.elements.script.value.includes('$(whoami)'));
  assert.ok(!unsafe.elements.script.value.includes('$(id)'));
  const empty=await boot({},'');
  assert.equal(empty.elements.script.value,'');
  assert.equal(empty.elements.copy.disabled,true);
  const auto=await boot({auto:true});
  assert.equal(auto.reads,1);
  assert.equal(auto.calls.length,16);
  const saved=await boot({localList:'Saved\twww.example.com'});
  assert.equal(saved.read('sites[0].host'),'www.example.com');
  assert.match(saved.elements.listSource.textContent,/Personal list/);
  await saved.elements.sites.onclick();
  assert.equal(saved.reads,0);
  assert.ok(saved.elements.script.value.includes('www.example.com'));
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
  assert.ok(saved.elements.script.value.includes('next.example.com'));
  assert.equal(saved.elements.list.value,'Draft\tdraft.example.com');
  saved.elements.save.onclick();
  await saved.elements.sites.onclick();
  assert.ok(saved.elements.script.value.includes('draft.example.com'));
  assert.equal(saved.calls.length,0);
  assert.equal(saved.stored.localList,'Draft\tdraft.example.com');
  const valid=[
    'Site Status report v1','Checked  2026-12-21 10:12:13 +09:00',
    'Public IP  8.8.8.8  |  Country  JP  |  Cloudflare Trace','HTTP  Seconds   Curl  Domain',
    '200  0.120000  0  www.google.com','403  0.200000  0  www.youtube.com','000  8.0000  28  docs.oracle.com'
  ].join('\r\n');
  web.denied=false;
  web.copied=valid;
  const before=web.calls.length;
  await ui.pasteReport.onclick();
  assert.equal(ui.reportRows.children.length,3);
  assert.equal(ui.reportRows.children[1].children[5].textContent,'Forbidden');
  assert.equal(ui.reportRows.children[2].children[5].textContent,'Timeout');
  assert.match(ui.comparison.textContent,/matches a browser/);
  assert.equal(ui.reportIP.textContent,'8.8.8.8');
  assert.equal(web.calls.length,before);
  assert.ok(!JSON.stringify(web.stored).includes('8.8.8.8'));
  ui.clearReport.onclick();
  assert.equal(ui.reportView.hidden,true);
  assert.equal(ui.forbiddenNote.hidden,true);
  const head=valid.split('\r\n').slice(0,4).join('\n').replace('v1','v2')+' | Server | Remote IP | HTTP version | CF\n';
  const rows=[
    '403 0.200 0 www.jreast.co.jp | AkamaiGHost | 104.70.122.74 | 1.1 | -',
    '403 0.130 0 www.youtube.com | cloudflare | 2001:db8::12 | 2 | challenge',
    '200 0.112 0 cdn.example.org | cloudflare | 10.0.0.1 | 3 | -',
    '302 0.156 0 redirect.example.org | nginx/1.0 (Ubuntu) | 8.8.8.8 | 2 | -',
    '000 0.101 6 dns.example.org | - | - | - | -',
    '500 0.125 0 example.org | - | 8.8.8.8 | 2 | -',
    '200 0.100 0 demo.example.org | - | 8.8.8.8 | 2 | challenge'
  ];
  web.copied=head+rows.join('\n');
  await ui.pasteReport.onclick();
  const cells=i=>ui.reportRows.children[i].children;
  assert.equal(ui.forbiddenNote.hidden,false);
  assert.equal(cells(0)[0].children[0].href,'https://www.jreast.co.jp/');
  assert.equal(cells(0)[0].children[1].children[1].textContent,'Remote IP · 104.70.122.74');
  assert.equal(cells(0)[1].className,'status-warn');
  assert.equal(cells(0)[2].textContent,'AkamaiGHost');
  assert.equal(cells(0)[5].textContent,'Forbidden');
  assert.equal(cells(1)[5].textContent,'Cloudflare Challenge');
  assert.equal(cells(2)[5].textContent,'Success');
  assert.equal(cells(3)[1].className,'status-redirect');
  assert.equal(cells(3)[2].textContent,'nginx/1.0 (Ubuntu)');
  assert.equal(cells(4)[2].textContent,'—');
  assert.equal(cells(4)[5].textContent,'DNS error');
  assert.equal(cells(5)[1].className,'status-bad');
  assert.equal(cells(6)[5].textContent,'Cloudflare Challenge');
  assert.match(ui.reportMsg.textContent,/1 successful/);
  assert.equal(web.calls.length,before);
  assert.ok(!JSON.stringify(web.stored).includes('AkamaiGHost'));
  const begin='========== BEGIN REPORT ==========',end='========== END REPORT ==========';
  const wrap=body=>[begin,body,end].join('\r\n');
  const marked=wrap(head+rows[2]);
  for (const text of [marked,ui.script.value+'\ncurl: (28) timeout\n'+marked+'\nPS C:> ',
                      'noise'.repeat(5000)+'\n'+marked,wrap(valid)+'\n'+marked]) {
    web.copied=text;
    await ui.pasteReport.onclick();
    assert.equal(ui.reportRows.children.length,1);
    assert.equal(cells(0)[5].textContent,'Success');
  }
  assert.match(ui.reportMsg.textContent,/last of 2/);
  ui.manualPaste.onpaste({preventDefault(){},clipboardData:{getData:()=>wrap(valid)}});
  assert.equal(ui.reportRows.children.length,3);
  assert.equal(web.calls.length,before);
  for(const bad of [begin+'\n'+valid,valid+'\n'+end,wrap(marked),marked+'\n'+begin,
                    marked+'\n'+wrap('broken'),wrap(head+rows[2]+'\n<script>'),
                    'x'.repeat(262145)+'\n'+marked,wrap('x'.repeat(12001))]){
    web.copied=bad;
    await ui.pasteReport.onclick();
    assert.equal(ui.reportView.hidden,true);
    assert.match(ui.reportMsg.textContent,/No valid/);
  }
  web.copied=head+rows[2];
  await ui.pasteReport.onclick();
  assert.equal(ui.forbiddenNote.hidden,true);
  for (const corrupt of ['bad | field','a'.repeat(129),'bad\x1b']) {
    web.copied=head+rows[0].replace('AkamaiGHost',corrupt);
    await ui.pasteReport.onclick();
    assert.equal(ui.reportView.hidden,true);
  }
  web.copied=head+rows[0].replace('AkamaiGHost','<b>Example</b>');
  await ui.pasteReport.onclick();
  assert.equal(cells(0)[2].textContent,'<b>Example</b>');
  assert.equal(cells(0)[2].children.length,0);
  web.denied=true;
  await ui.pasteReport.onclick();
  assert.ok(ui.manualPaste.focused);
  ui.manualPaste.onpaste({preventDefault(){},clipboardData:{getData:()=>valid.replace('8.8.8.8','1.1.1.1')}});
  assert.match(ui.comparison.textContent,/differs from/);
  for (const invalid of ['not a report',valid.replace('www.google.com','<script>'),valid.replace('www.google.com','www.youtube.com'),valid.replace('200  ','999  '),valid.repeat(200)]) {
    ui.manualPaste.value=invalid;
    ui.manualPaste.oninput();
    assert.equal(ui.reportView.hidden,true);
    assert.equal(ui.manualPaste.value,'');
    assert.match(ui.reportMsg.textContent,/No valid/);
  }
  console.log('PASS: GeoIP, lists, links, UA, script selection, clipboard fallback, input safety and Bash syntax.');
})().catch(e=>{console.error(e);process.exitCode=1;});
