'use strict';
// The same files run as a static page or a standalone extension tab.
const extensionMode = location.protocol === 'chrome-extension:';
const unreadable = extensionMode ? 'Request failed' : 'Unreadable · CORS or network';
const providers = [
 ['ipwhois','ipwho.is','https://ipwho.is/','country_code'],
 ['country_is','Country.is','https://api.country.is/','country'],
 ['ip_pe_kr','ip.pe.kr','https://api.ip.pe.kr/json/','country_code'],
 ['ipinfo','IPinfo','https://ipinfo.io/json','country'],
 ['ifconfig','ifconfig.co','https://ifconfig.co/json','country_iso'],
 ['ipleak','IPLeak','https://ipv4.ipleak.net/json/','country_code'],
 ['cloudflare','Cloudflare Trace','https://www.cloudflare.com/cdn-cgi/trace','loc'],
 ['myip','MyIP.com','https://api.myip.com/','cc'],
 ['ipquery','IPQuery','https://api.ipquery.io/?format=json','location.country_code'],
 ['geojs','GeoJS','https://get.geojs.io/v1/ip/geo.json','country_code'],
 ['ipsb','IP.SB','https://api.ip.sb/geoip','country_code'],
 ['ip2location','IP2Location.io','https://api.ip2location.io/','country_code'],
 ['ident','ident.me','https://ident.me/json','cc'],
 ['ipapi_is','ipapi.is','https://api.ipapi.is/','location.country_code']
];
const probes=[['ipv4','ipify IPv4','https://api.ipify.org/?format=json',''],['ipv6','ipify IPv6','https://api6.ipify.org/?format=json','']];
const extras=[['freeipapi','FreeIPAPI','https://free.freeipapi.com/api/v1/json/','countryCode'],['iplocation','IPLocation.net','https://api.iplocation.net/v2/ip-country','country_code2'],['abema','ABEMA','https://api.abema.io/v1/ip/check','isoCountryCode']];
const countryCodes=new Set('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' '));
const $=id=>document.getElementById(id), key='site-status-v1:'+location.pathname.replace(/(?:index\.html)?$/,'');
const names=new Intl.DisplayNames(['en'],{type:'region'});
const countryNames=new Map([...countryCodes].map(c=>[names.of(c).toUpperCase(),c]));
for(const [n,c] of [['KOREA','KR'],['REPUBLIC OF KOREA','KR'],['UNITED STATES OF AMERICA','US'],['RUSSIAN FEDERATION','RU'],['VIET NAM','VN']])countryNames.set(n,c);
const flag=c=>c?String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0)))+' '+c:'—';
const countryLabel=c=>c?flag(c)+' · '+names.of(c):'—';
const time=t=>t?new Date(t).toLocaleTimeString():'—';
const iso=()=>new Date().toISOString();
const load=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}};
const saved=load(), ids=providers.map(p=>p[0]);
let enabled=new Set(Array.isArray(saved.enabled)?saved.enabled.filter(x=>ids.includes(x)):ids);
if(!enabled.size)enabled.add('ipwhois');
let defaultId=enabled.has(saved.defaultId)?saved.defaultId:[...enabled][0], auto=saved.auto===true;
let repoList='', localList=null, sites=[], geoRows=new Map(), extraRows=new Map(), siteRows=new Map(), busyGeo=false,busySite=false,busyExtra=false,busyCustom=false,ready=false, geoCompleted=false, geoStamp=0;
const blockedUntil=new Map();
if(saved.blocked && typeof saved.blocked==='object')for(const p of [...providers,...extras]){const n=saved.blocked[p[0]];if(Number.isFinite(n)&&n>Date.now()&&n<Date.now()+8*86400000)blockedUntil.set(p[0],n)}
function persist(){try{localStorage.setItem(key,JSON.stringify({enabled:[...enabled],defaultId,auto,localList,blocked:Object.fromEntries(blockedUntil)}));return true}catch{return false}}
function domain(value){const s=value.trim().toLowerCase().replace(/\.$/,'');if(s.length>253||/^0x[0-9a-f]*$/.test(s.split('.').at(-1))||!s.includes('.')||!/[a-z]/.test(s.split('.').at(-1))||/\.(local|localhost|internal|lan|home|test|invalid|onion|example)$/.test(s)||!s.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x)))throw Error('Use a public DNS domain only (no URL, port, path or IP literal).');return s}
function parseList(raw){if(typeof raw!=='string'||raw.length>12000)throw Error('List is too large.');const seen=new Set(), out=[];for(const line of raw.replace(/^\uFEFF/,'').split(/\r?\n/)){if(!line.trim()||line.trimStart().startsWith('#'))continue;const fields=line.split('\t');if(fields.length!==2||!fields[0].trim()||fields[0].trim().length>80)throw Error('Each line needs a name (1–80 characters), a tab and a domain.');const host=domain(fields[1]);if(seen.has(host))throw Error('Duplicate domain: '+host);seen.add(host);out.push({name:fields[0].trim(),host});if(out.length>20)throw Error('Maximum 20 sites.')}return out}
function normalizeIP(v){if(typeof v!=='string')return null;const s=v.trim();if(/^\d{1,3}(\.\d{1,3}){3}$/.test(s)){const n=s.split('.').map(Number);if(n.some(x=>x>255)||n[0]===0||n[0]===10||n[0]===127||n[0]>=224||n[0]===169&&n[1]===254||n[0]===172&&n[1]>=16&&n[1]<=31||n[0]===192&&n[1]===168||n[0]===100&&n[1]>=64&&n[1]<=127||n[0]===192&&n[1]===0&&[0,2].includes(n[2])||n[0]===198&&[18,19].includes(n[1])||n[0]===198&&n[1]===51&&n[2]===100||n[0]===203&&n[1]===0&&n[2]===113)return null;return n.join('.')}
 if(!/^[0-9a-f:.]+$/i.test(s)||!s.includes(':'))return null;try{const ip=new URL('https://['+s+']/').hostname.slice(1,-1);return /^[23][0-9a-f]{3}:/i.test(ip)&&!/^2001:db8(?::|$)/i.test(ip)?ip:null}catch{return null}}
function code(v){const c=typeof v==='string'?v.trim().toUpperCase():'';return countryCodes.has(c)?c:null}
function decode(p,raw){let obj;if(p[0]==='cloudflare'){obj={};for(const l of raw.split('\n')){const i=l.indexOf('=');if(i>0&&['ip','loc'].includes(l.slice(0,i))){const k=l.slice(0,i);if(Object.hasOwn(obj,k))throw Error('Duplicate field');obj[k]=l.slice(i+1).trim()}}}else obj=JSON.parse(raw);
 if(!obj||typeof obj!=='object'||Array.isArray(obj)||p[0]==='ipwhois'&&obj.success!==true)throw Error('Invalid response');
 const ip=normalizeIP(obj.ipAddress??obj.ip), rawCountry=p[3].split('.').reduce((a,k)=>a?.[k],obj)??(p[0]==='ipapi_is'?obj.country:null);
 const country=code(rawCountry)||(p[0]==='ipapi_is'&&typeof rawCountry==='string'?countryNames.get(rawCountry.trim().toUpperCase())||null:null);
 return {ip,country,result:!p[3]?(ip?'Observed':'Missing IP'):country&&ip?'Reported':country?'IP unverified':'Unknown'};
}
function httpResult(n){if(n>=200&&n<300)return 'Success';if(n>=300&&n<400)return 'Redirect';return ({401:'Authentication required',403:'Access denied',404:'Not found',429:'Rate limited'})[n]||(n>=500?'Server error':'HTTP error')}
async function limitedText(r){const reader=r.body?.getReader();if(!reader)throw Error('Missing body');let size=0,parts=[];try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>32768)throw Error('Response too large');parts.push(value)}}finally{reader.cancel().catch(()=>{})}const bytes=new Uint8Array(size);let pos=0;for(const part of parts){bytes.set(part,pos);pos+=part.length}return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
async function request(url,{provider=null,reference=null,body=null}={}){const seconds = provider?.[0] === 'myip' ? 15 : 8;
 const timeout = 'Timeout · ' + seconds + ' s';
 const start=performance.now(), ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),seconds*1000);let status=null;
 const row=(result,other={})=>({status,result,ms:Math.round(performance.now()-start),at:iso(),...other});
 try{const r=await fetch(url,{method:body?'POST':'GET',...(body?{body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{}),mode:'cors',credentials:'omit',cache:'no-store',redirect:'manual',referrerPolicy:'no-referrer',signal:ctrl.signal});
  if(r.type==='opaqueredirect'){r.body?.cancel().catch(()=>{});return row('Redirect · code hidden')}
  if(!r.status){r.body?.cancel().catch(()=>{});return row('HTTP status unavailable')}
  status=r.status;
  if(provider&&status===429){const h=r.headers.get('Retry-After');let sec=h&&/^\d+$/.test(h)?Number(h):h?(Date.parse(h)-Date.now())/1000:NaN;sec=Number.isFinite(sec)?Math.min(604800,Math.max(60,sec)):600;blockedUntil.set(provider[0],Date.now()+sec*1000);persist()}
  if(!provider||status!==200){r.body?.cancel().catch(()=>{});return row(httpResult(status))}
  try{const data=decode(provider,await limitedText(r));if(reference&&data.ip!==reference)data.result='Reference mismatch';return row(data.result,data)}catch(e){if(ctrl.signal.aborted)return row(timeout);return row('Invalid response')}
 }catch(e){return row(ctrl.signal.aborted?timeout:unreadable)}finally{clearTimeout(timer)}
}
async function providerCheck(p,reference=null){
 const remaining=(blockedUntil.get(p[0])||0)-Date.now();
 if(remaining>0)return {result:'Rate-limit cooldown · '+Math.ceil(remaining/1000)+' s',at:iso()};
 if(p[0]==='ifconfig'){
   // Respect the provider's minimum interval even if the response is unreadable.
   blockedUntil.set(p[0],Date.now()+60000);
   persist();
 }
 let url=p[2],body=null;if(p[0]==='freeipapi')url+=encodeURIComponent(reference);if(p[0]==='iplocation')body={ip:reference};return request(url,{provider:p,reference,body})}
async function pool(items,fn){let i=0;await Promise.all(Array.from({length:Math.min(3,items.length)},async()=>{while(i<items.length){const x=items[i++];await fn(x)}}))}
function groups(){const map=new Map();for(const p of providers){const r=geoRows.get(p[0]);if(!enabled.has(p[0])||r?.result!=='Reported')continue;if(!map.has(r.ip))map.set(r.ip,new Map());const m=map.get(r.ip);m.set(r.country,(m.get(r.country)||0)+1)}return map}
function observed(family){const set=new Set();for(const p of [...probes,...providers]){if(ids.includes(p[0])&&!enabled.has(p[0]))continue;const ip=geoRows.get(p[0])?.ip;if(ip&&(ip.includes(':')?6:4)===family)set.add(ip)}return [...set]}
function agreedIPv4(){const all=observed(4);if(!geoCompleted||all.length!==1)return null;const ip=all[0];return [...geoRows.entries()].filter(([k,r])=>enabled.has(k)&&r.ip===ip&&r.result==='Reported').length>=2?ip:null}
function statusClass(s){return ['Reported','Observed','Success'].includes(s)?'status-ok':/error|denied|Invalid|Timeout|Not found/.test(s)?'status-bad':s==='Pending'||s==='Not checked'||s==='Disabled'?'':'status-warn'}
function addRow(parent,labels,values,opts={}){const tr=document.createElement('tr');if(opts.default)tr.className='default';values.forEach((v,i)=>{const td=document.createElement('td');td.dataset.label=labels[i];if(v instanceof Node)td.append(v);else td.textContent=v??'—';if(i===opts.resultIndex&&statusClass(String(v)))td.classList.add(statusClass(String(v)));if(i===2&&opts.different)td.classList.add('different');tr.append(td)});parent.append(tr)}
const gl=['Provider','Observed IP','Country','HTTP','Result','Time'], sl=['Site','Domain','HTTP','Result','Elapsed','Checked'];
function providerLink(p) {
  const a=document.createElement('a');
  a.href=p[2];
  a.target='_blank';
  a.rel='noopener noreferrer';
  a.textContent=p[1]+(p[0]===defaultId?' · Default':'');
  a.title='Open API in a new tab';
  return a;
}
function summary(rows) {
  const results = [...rows.values()];
  const count = test => results.filter(test).length;
  const readable = count(r => r.status > 0);
  const hidden = count(r => r.result===unreadable);
  const timedOut = count(r => r.result.startsWith('Timeout'));
  const parts = ['HTTP codes available ' + readable + '/' + results.length];
  if (hidden) parts.push(hidden + (extensionMode ? ' failed' : ' unreadable (CORS or network)'));
  if (timedOut) parts.push(timedOut + ' timed out');
  return parts.join(' · ') + ' · ' + new Date().toLocaleString();
}
function renderGeo(){const el=$('geoRows');el.replaceChildren();const d=geoRows.get(defaultId);for(const p of [...providers,...probes]){const r=geoRows.get(p[0])||{result:ids.includes(p[0])&&!enabled.has(p[0])?'Disabled':'Not checked'};const diff=d?.result==='Reported'&&r.result==='Reported'&&d.ip===r.ip&&d.country!==r.country;addRow(el,gl,[providerLink(p),r.ip,countryLabel(r.country),r.status,r.result+(diff?' · Different country':''),time(r.at)],{default:p[0]===defaultId,different:diff,resultIndex:4})}
 for(const [id,f] of [['v4',4],['v6',6]]){const a=observed(f);$(id).textContent=a.length===0?'—':a.join(' / ')}$('country').textContent=d?.result==='Reported'?countryLabel(d.country):geoCompleted?'Unknown':'—';$('defaultName').textContent=providers.find(p=>p[0]===defaultId)[1];const g=groups();$('groups').textContent=g.size?[...g].map(([ip,m])=>ip+': '+[...m].map(([c,n])=>flag(c)+' × '+n).join(' · ')).join(' | '):'No comparable country reports yet.';renderExtras();controls()}
function renderExtras(){const el=$('extraRows');el.replaceChildren();for(const p of extras){const r=extraRows.get(p[0])||{result:'Not checked'};addRow(el,gl,[p[1],r.ip,countryLabel(r.country),r.status,r.result,time(r.at)],{resultIndex:4})}}
function link(host){const a=document.createElement('a');a.href='https://'+host+'/';a.textContent=host;a.target='_blank';a.rel='noopener noreferrer';return a}
function renderSites(){const el=$('siteRows');el.replaceChildren();for(const s of sites){const r=siteRows.get(s.host)||{result:'Not checked'};addRow(el,sl,[s.name,link(s.host),r.status,r.result,r.ms==null?'—':r.ms+' ms',time(r.at)],{resultIndex:3})}}
function controls(){const g=busyGeo||busyExtra;
 if(extensionMode) $('revoke').disabled=!ready||g||busySite||busyCustom;
 for(const id of ['geo','default','auto'])$(id).disabled=!ready||g;for(const el of $('providerOptions').querySelectorAll('input'))el.disabled=!ready||g;$('lookup').disabled=!ready||g||!agreedIPv4();$('service').disabled=!ready||g;for(const id of ['sites','save','reset','list'])$(id).disabled=!ready||busySite;$('custom').disabled=!ready||busyCustom;$('all').disabled=!ready||g||busySite}
function renderSettings(){const select=$('default');select.replaceChildren();for(const p of providers.filter(p=>enabled.has(p[0]))){const o=document.createElement('option');o.value=p[0];o.textContent=p[1];select.append(o)}select.value=defaultId;$('auto').checked=auto;const box=$('providerOptions');box.replaceChildren();for(const p of providers){const label=document.createElement('label');label.className='check';const c=document.createElement('input');c.type='checkbox';c.checked=enabled.has(p[0]);c.addEventListener('change',()=>{if(!c.checked&&enabled.size===1){c.checked=true;return}if(c.checked)enabled.add(p[0]);else{enabled.delete(p[0]);geoRows.delete(p[0]);if(defaultId===p[0])defaultId=[...enabled][0]}geoCompleted=false;extraRows.clear();$('geoMsg').textContent='Provider list changed. Refresh GeoIP for a new comparison.';if(!persist())$('geoMsg').textContent+=' Settings could not be saved.';renderSettings();renderGeo()});label.append(c,document.createTextNode(p[1]));box.append(label)}controls()}
async function runGeo(){if(busyGeo||busyExtra)return;busyGeo=true;geoCompleted=false;geoStamp=0;geoRows.clear();extraRows.clear();const active=[...providers.filter(p=>enabled.has(p[0])),...probes];for(const p of active)geoRows.set(p[0],{result:'Pending'});$('geoMsg').textContent='Checking '+active.length+' endpoints…';renderGeo();try{await pool(active,async p=>{geoRows.set(p[0],await providerCheck(p));renderGeo()});geoCompleted=true;geoStamp=Date.now();$('geoMsg').textContent=summary(geoRows)+' · Refresh after changing VPN or network.'}finally{busyGeo=false;renderGeo()}}
async function runSites(){if(busySite)return;busySite=true;siteRows.clear();for(const s of sites)siteRows.set(s.host,{result:'Pending'});$('siteMsg').textContent='Checking '+sites.length+' sites…';renderSites();controls();try{await pool(sites,async s=>{siteRows.set(s.host,await request('https://'+s.host+'/'));renderSites()});$('siteMsg').textContent=summary(siteRows)}finally{busySite=false;controls()}}
async function runExtra(service){if(busyGeo||busyExtra)return;const ip=agreedIPv4();if(!service&&(!ip||Date.now()-geoStamp>120000)){ $('geoMsg').textContent='Refresh GeoIP before database lookups (maximum age 2 minutes).';return }busyExtra=true;const list=service?[extras[2]]:extras.slice(0,2);for(const p of list)extraRows.set(p[0],{result:'Pending'});renderExtras();controls();try{await pool(list,async p=>{extraRows.set(p[0],await providerCheck(p,service?null:ip));renderExtras()})}finally{busyExtra=false;controls()}}
function applyList(raw,local){const parsed=parseList(raw);sites=parsed;localList=local?raw:null;siteRows.clear();$('list').value=raw;$('siteMsg').textContent='List changed. Check sites to refresh.';renderSites();$('listMsg').textContent=persist()?'Saved.':'Applied for this session; browser storage unavailable.'}
// Request only the origins about to be checked, from a user gesture.
// No page messaging, content scripts, remote code or automatic permission prompts.
async function withAccess(urls, action, automatic=false) {
  if (!extensionMode) return action();
  if (!ready) return;
  const origins=[...new Set(urls.map(url=>new URL(url).origin+'/*'))];
  const message=$('accessMsg');
  message.textContent='';
  if (!origins.length) return action();
  ready=false;
  controls();
  let granted=false;
  try {
    granted=automatic
      ? await chrome.permissions.contains({origins})
      : await chrome.permissions.request({origins});
    if (!granted) message.textContent=automatic
      ? 'Automatic check skipped. Click Check all to allow access to the selected hosts.'
      : 'Access declined. No new check was run. Any results below are from an earlier check.';
  } catch {
    message.textContent='Host permissions unavailable. No new check was run.';
  } finally {
    ready=true;
    controls();
  }
  if (granted) return action();
  if (!automatic) message.scrollIntoView?.({block:'nearest'});
}
function geoURLs() {
  return [...providers.filter(p=>enabled.has(p[0])),...probes]
    .map(p=>p[2]);
}
const siteURLs=()=>sites.map(s=>'https://'+s.host+'/');
const checkAll=(automatic=false)=>withAccess([...geoURLs(),...siteURLs()],
  ()=>Promise.all([runGeo(),runSites()]), automatic);
$('geo').onclick=()=>withAccess(geoURLs(),runGeo);
$('sites').onclick=()=>withAccess(siteURLs(),runSites);
$('all').onclick=()=>checkAll();
$('lookup').onclick=()=>withAccess(extras.slice(0,2).map(p=>p[2]),()=>runExtra(false));
$('service').onclick=()=>withAccess([extras[2][2]],()=>runExtra(true));
if(extensionMode) {
  $('mode').textContent='Local extension';
  $('accessPanel').hidden=false;
  $('siteHelp').textContent='Checks use granted host access. A redirect may hide the code. Open the domain in a tab to check it manually.';
  $('geoHelp').textContent='Select a provider to open its API in a new tab. Manual visits can use cookies and count toward rate limits.';
  $('revoke').onclick=async()=>{
    ready=false;
    controls();
    try {
      const {origins=[]}=await chrome.permissions.getAll();
      const removed=!origins.length || await chrome.permissions.remove({origins});
      $('accessMsg').textContent=removed?'Host permissions removed.':'Some permissions could not be removed.';
    } catch {
      $('accessMsg').textContent='Could not remove permissions. Check extension settings.';
    } finally {
      ready=true;
      controls();
    }
  };
}
$('default').onchange=()=>{defaultId=$('default').value;if(!persist())$('geoMsg').textContent='Settings could not be saved.';renderGeo()};$('auto').onchange=()=>{auto=$('auto').checked;if(!persist())$('geoMsg').textContent='Settings could not be saved.'};
$('save').onclick=()=>{try{applyList($('list').value,true)}catch(e){$('listMsg').textContent=e.message}};$('reset').onclick=()=>{try{applyList(repoList,false)}catch(e){$('listMsg').textContent=e.message}};
$('customForm').onsubmit=async e=>{e.preventDefault();if(busyCustom||!ready)return;let host;try{host=domain($('domain').value)}catch(e){$('customResult').textContent=e.message;return}const url='https://'+host+'/';return withAccess([url],async()=>{busyCustom=true;controls();$('customResult').textContent='Checking '+host+'…';try{const r=await request(url);$('customResult').textContent=host+' · '+(r.status??'HTTP unknown')+' · '+r.result+' · '+r.ms+' ms · '+time(r.at)}finally{busyCustom=false;controls()}})};
(async()=>{try{const r=await fetch('site-list.tsv',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);repoList=await r.text();parseList(repoList)}catch(e){repoList='Search\twww.google.com\nVideo\twww.youtube.com\nDocumentation\tdocs.oracle.com\nNavitime\twww.navitime.co.jp\nNamuWiki\tnamu.wiki\nJRE\twww.jreast.co.jp\nYahooJP\tyahoo.co.jp\n';$('listMsg').textContent='Repository list unavailable; using packaged defaults.'}try{if(typeof saved.localList==='string'){sites=parseList(saved.localList);localList=saved.localList}else sites=parseList(repoList)}catch{sites=parseList(repoList);localList=null;$('listMsg').textContent='Invalid saved list; using repository defaults.'}$('list').value=localList??repoList;ready=true;renderSettings();renderGeo();renderSites();controls();if(auto)await checkAll(true)})();
