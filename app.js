'use strict';
const unreadable = 'Unreadable · CORS or network';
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
let repoList=null, localList=null, sites=[], geoRows=new Map(), extraRows=new Map(), busyGeo=false,busySite=false,busyExtra=false,ready=false, geoCompleted=false, geoStamp=0;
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
const gl=['Provider','Observed IP','Country','HTTP','Result','Time'];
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
  if (hidden) parts.push(hidden + ' unreadable (CORS or network)');
  if (timedOut) parts.push(timedOut + ' timed out');
  return parts.join(' · ') + ' · ' + new Date().toLocaleString();
}
function renderGeo(){compareReport();const el=$('geoRows');el.replaceChildren();const d=geoRows.get(defaultId);for(const p of [...providers,...probes]){const r=geoRows.get(p[0])||{result:ids.includes(p[0])&&!enabled.has(p[0])?'Disabled':'Not checked'};const diff=d?.result==='Reported'&&r.result==='Reported'&&d.ip===r.ip&&d.country!==r.country;addRow(el,gl,[providerLink(p),r.ip,countryLabel(r.country),r.status,r.result+(diff?' · Different country':''),time(r.at)],{default:p[0]===defaultId,different:diff,resultIndex:4})}
 for(const [id,f] of [['v4',4],['v6',6]]){const a=observed(f);$(id).textContent=a.length===0?'—':a.join(' / ')}$('country').textContent=d?.result==='Reported'?countryLabel(d.country):geoCompleted?'Unknown':'—';$('defaultName').textContent=providers.find(p=>p[0]===defaultId)[1];const g=groups();$('groups').textContent=g.size?[...g].map(([ip,m])=>ip+': '+[...m].map(([c,n])=>flag(c)+' × '+n).join(' · ')).join(' | '):'No comparable country reports yet.';renderExtras();controls()}
function renderExtras(){const el=$('extraRows');el.replaceChildren();for(const p of extras){const r=extraRows.get(p[0])||{result:'Not checked'};addRow(el,gl,[p[1],r.ip,countryLabel(r.country),r.status,r.result,time(r.at)],{resultIndex:4})}}
function link(host){const a=document.createElement('a');a.href='https://'+host+'/';a.textContent=host;a.target='_blank';a.rel='noopener noreferrer';return a}
// The UA only selects a suggested platform. It is never part of a command.
const platforms = {
  windows: ['Windows PowerShell', 'Paste into Windows PowerShell 5.1 or PowerShell 7 and press Enter. Requires curl.exe.'],
  linux: ['Linux · Shell', 'Paste into a Linux shell. If curl is missing, review the proposed install command. Only installation may require sudo or doas.'],
  android: ['Android · Termux', 'Paste into a regular Termux session. If curl is missing, confirm the proposed installation. No root access is needed.']
};
function recommend(ua, hint) {
  if (/android/i.test(hint)) return 'android';
  if (/windows/i.test(hint)) return 'windows';
  if (/linux/i.test(hint)) return 'linux';
  if (/android/i.test(ua)) return 'android';
  if (/windows (nt|phone)/i.test(ua)) return 'windows';
  if (/linux/i.test(ua)) return 'linux';
  return null;
}
const uaText=navigator.userAgent || '';
const suggested=recommend(uaText,navigator.userAgentData?.platform || '');
let selected=suggested || 'linux';
let oneHost=null;
$('ua').textContent=uaText || 'Unavailable';
$('uaHint').textContent=suggested
  ? 'Suggested for this browser. Choose any platform to switch scripts.'
  : 'Platform unknown. Choose the terminal you will use.';
if (suggested) $(suggested+'Hint').hidden=false;

// Only normalized, validated ASCII DNS names are interpolated, never labels or raw TSV.
function makeScript(platform, hosts) {
  if (!hosts.length) return '';
  const safe=hosts.map(host=>domain(host));
  if (platform==='windows') {
    return `& {
  if (!(Get-Command curl.exe -CommandType Application -ErrorAction SilentlyContinue)) { Write-Warning 'curl.exe is required.'; return }
  $targets = @(
${safe.map(host=>"    '"+host+"'").join('\n')}
  )
  $report = [System.Collections.Generic.List[string]]::new()
  function Write-SiteStatusLine([string]$text) {
    $report.Add($text)
    $text
  }
  Write-SiteStatusLine 'Site Status report v2'
  Write-SiteStatusLine ('Checked  ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz'))
  $publicIP = 'Unknown'
  $country = 'Unknown'
  $trace = curl.exe -q -fsS --max-time 5 --max-filesize 8192 https://www.cloudflare.com/cdn-cgi/trace
  if ($LASTEXITCODE -eq 0) {
    foreach ($item in $trace) {
      if ($item -cmatch '^ip=([0-9a-fA-F:.]+)$') {
        $address = $null
        if ([System.Net.IPAddress]::TryParse($Matches[1], [ref]$address)) { $publicIP = $address.ToString() }
      }
      if ($item -cmatch '^loc=([A-Z]{2})$' -and $Matches[1] -ne 'XX') { $country = $Matches[1] }
    }
  }
  if ($publicIP -eq 'Unknown') { $country = 'Unknown' }
  Write-SiteStatusLine "Public IP  $publicIP  |  Country  $country  |  Cloudflare Trace"
  Write-SiteStatusLine 'HTTP  Seconds   Curl  Domain | Server | Remote IP | HTTP version | CF'
  foreach ($site in $targets) {
    $server = $remote = $protocol = $cf = $seconds = '-'
    $status = '000'
    $headers = $false
    $format = '\\n@%{http_code} %{time_total} %{remote_ip}\\n'
    curl.exe -q -sS --max-time 8 -D - -o NUL -w $format -- "https://$site/" | ForEach-Object {
      if ($_ -match '^HTTP/(\\d(?:\\.\\d)?)\\s') {
        $protocol = $Matches[1]
        $server = $cf = '-'
        $headers = $true
      } elseif ($_ -match '^@(\\d{3}) ([0-9.,]+) *([0-9a-fA-F:.]*)$') {
        $status = $Matches[1]
        $seconds = $Matches[2]
        if ($Matches[3]) { $remote = $Matches[3] }
      } elseif ($_ -eq '') {
        $headers = $false
      } elseif ($headers -and $_ -match '^Server:\\s*(.*)$') {
        $value = $Matches[1].Trim()
        if ($value -cmatch '^[\\x20-\\x7b\\x7d-\\x7e]{1,128}$') { $server = $value }
      } elseif ($headers -and $_ -match '^cf-mitigated:\\s*challenge\\s*$') {
        $cf = 'challenge'
      }
    }
    $rc = $LASTEXITCODE
    if ($status -eq '000') { $server = $cf = $protocol = '-' }
    Write-SiteStatusLine ("$status  $seconds  $rc  $site | $server | $remote | $protocol | $cf")
  }
  $reportText = $report -join [Environment]::NewLine
  try {
    Set-Clipboard -Value $reportText -ErrorAction Stop
    'Results copied. Select Paste results on the page.'
  } catch {
    'Copy unavailable. Copy the block below and paste it into Terminal results.'
    '========== BEGIN REPORT =========='
    $reportText
    '========== END REPORT =========='
  }
}`;
  }
  // Keep installation separate from the domain list. Only fixed package names
  // and commands can reach the optional privilege helper.
  const install = platform==='android'
    ? `    case "\${PREFIX:-}" in
      */files/usr) ;;
      *) [ -n "\${TERMUX_VERSION:-}" ] || { echo 'Open this script in Termux.' >&2; exit 1; } ;;
    esac
    if [ "$(id -u)" = 0 ]; then echo 'Open a regular Termux session without root.' >&2; exit 1; fi
    if command -v apt >/dev/null 2>&1; then set -- apt install curl
    elif command -v pkg >/dev/null 2>&1; then set -- pkg install curl
    else echo 'Termux package tools are missing. Check your Termux installation.' >&2; exit 1
    fi`
    : `    if [ -n "\${TERMUX_VERSION:-}" ]; then
      echo 'Use the Android script inside Termux.' >&2
      exit 1
    fi
    for manager in apk zypper apt-get dnf microdnf yum pacman xbps-install apt; do
      if command -v "$manager" >/dev/null 2>&1; then break; fi
      manager=
    done
    case "$manager" in
      apk) set -- apk add curl ;;
      zypper|apt-get|apt|dnf|microdnf|yum) set -- "$manager" install curl ;;
      pacman) set -- pacman -S --needed curl ;;
      xbps-install) set -- xbps-install curl ;;
      *) echo 'Unknown package manager. Install curl from your distribution first.' >&2; exit 1 ;;
    esac
    if [ "$(id -u)" != 0 ]; then
      if command -v sudo >/dev/null 2>&1; then set -- sudo "$@"
      elif command -v doas >/dev/null 2>&1; then set -- doas "$@"
      else echo "Ask an administrator to run $*" >&2; exit 1
      fi
    fi`;
  const clipboard = platform==='android'
    ? `    command -v termux-clipboard-set >/dev/null 2>&1 || return 1
    command -v timeout >/dev/null 2>&1 || return 1
    command timeout 5 termux-clipboard-set`
    : `    if [ -n "\${WAYLAND_DISPLAY:-}" ] && command -v wl-copy >/dev/null 2>&1; then
      command wl-copy
    elif [ -n "\${DISPLAY:-}" ] && command -v xclip >/dev/null 2>&1; then
      command xclip -selection clipboard
    elif [ -n "\${DISPLAY:-}" ] && command -v xsel >/dev/null 2>&1; then
      command xsel --clipboard --input
    elif [ -n "\${WSL_DISTRO_NAME:-}" ] && command -v clip.exe >/dev/null 2>&1; then
      command clip.exe
    else
      return 1
    fi`;
  const targets = safe.map(host=>"'"+host+"'").join(" "+String.fromCharCode(92)+"\n      ");
  return `(
  if ! command -v curl >/dev/null 2>&1; then
${install}
    echo "curl is missing. Proposed command: $*"
    if [ ! -t 0 ]; then echo 'Run the command above in an interactive terminal.' >&2; exit 1; fi
    printf 'Install curl now? [y/N] '
    IFS= read -r answer || exit 1
    case "$answer" in
      y|Y|yes|YES|Yes) command "$@" || { echo 'Installation failed. Check package indexes and permissions.' >&2; exit 1; } ;;
      *) echo 'Installation cancelled. No checks ran.'; exit 1 ;;
    esac
  fi
  command curl -q --version >/dev/null 2>&1 || { echo 'curl could not start. Check the installation.' >&2; exit 1; }
  report='Site Status report v2'
  echo "$report"
  emit_line() {
    printf '%s\\n' "$1"
    report="$report
$1"
  }
  emit_line "Checked  $(date '+%Y-%m-%d %H:%M:%S %z')"
  ip=Unknown
  country=Unknown
  if trace=$(command curl -q -fsS --max-time 5 --max-filesize 8192 https://www.cloudflare.com/cdn-cgi/trace); then
    while IFS='=' read -r field value; do
      case "$field" in
        ip) case "$value" in *[!0-9a-fA-F.:]*|'') ;; *:*|*.*.*.*) ip=$value ;; esac ;;
        loc) case "$value" in XX) ;; [A-Z][A-Z]) country=$value ;; esac ;;
      esac
    done <<TRACE_END
$trace
TRACE_END
  fi
  if [ "$ip" = Unknown ]; then country=Unknown; fi
  emit_line "Public IP  $ip  |  Country  $country  |  Cloudflare Trace"
  emit_line 'HTTP  Seconds   Curl  Domain | Server | Remote IP | HTTP version | CF'
  # Stream the header blocks through a filter. Keep only the final response.
  read_result() {
    LC_ALL=C
    export LC_ALL
    cr=$(printf '\\r')
    http_code=000 seconds=- remote=- protocol=- server=- cf=- headers=0 rc=1
    while IFS= read -r line; do
      line=\${line%"$cr"}
      case "$line" in
        HTTP/[0-9]*' '*)
          protocol=\${line%% *}
          protocol=\${protocol#HTTP/}
          case "$protocol" in [0-9]|[0-9].[0-9]) ;; *) protocol=- ;; esac
          server=- cf=- headers=1 ;;
        '') headers=0 ;;
        @[0-9][0-9][0-9]' '*)
          read -r http_code seconds remote <<METRICS
\${line#@}
METRICS
          case "$remote" in ''|*[!0-9A-Fa-f:.]*) remote=- ;; esac ;;
        '!'[0-9]*) rc=\${line#!} ;;
        *:*)
          [ "$headers" = 1 ] || continue
          read -r value <<VALUE
\${line#*:}
VALUE
          case "\${line%%:*}" in
            [Ss][Ee][Rr][Vv][Ee][Rr])
              case "$value" in ''|*'|'*|*[![:print:]]*) ;; *)
                if [ "\${#value}" -le 128 ]; then server=$value; fi ;;
              esac ;;
            [Cc][Ff]-[Mm][Ii][Tt][Ii][Gg][Aa][Tt][Ee][Dd])
              case "$value" in [Cc][Hh][Aa][Ll][Ll][Ee][Nn][Gg][Ee]) cf=challenge ;; esac ;;
          esac ;;
      esac
    done
    if [ "$http_code" = 000 ]; then server=- cf=- protocol=-; fi
    printf '%s  %s  %s  %s | %s | %s | %s | %s\\n' "$http_code" "$seconds" "$rc" "$site" "$server" "$remote" "$protocol" "$cf"
  }
  for site in ${targets}; do
    result=$({
      rc=0
      command curl -q -sS --max-time 8 -D - -o /dev/null -w '\\n@%{http_code} %{time_total} %{remote_ip}\\n' -- "https://$site/" || rc=$?
      printf '\\n!%s\\n' "$rc"
    } | read_result)
    emit_line "$result"
  done
  copy_report() {
${clipboard}
  }
  if printf '%s\\n' "$report" | copy_report >/dev/null 2>&1; then
    echo 'Results copied. Select Paste results on the page.'
  else
    echo 'Copy unavailable. Copy the block below and paste it into Terminal results.'
    printf '%s\\n' '========== BEGIN REPORT ==========' "$report" '========== END REPORT =========='
  fi
)`;
}
// Accept only the bounded text format emitted by the local scripts.
// Never execute pasted text or fetch a host from a pasted report.
function parseReport(text) {
  const invalid=()=>{throw Error('Invalid report');};
  if (typeof text!=='string' || text.length>262144) invalid();
  // Match standalone lines only. An echoed script may include the quoted markers.
  const marker=/^[ \t]*========== (BEGIN|END) REPORT ==========[ \t]*$/gm;
  let start=null, lastBlock, blocks=0, match;
  while ((match=marker.exec(text))) {
    if (match[1]==='BEGIN') {
      if (start!==null) invalid();
      start=marker.lastIndex;
    } else {
      if (start===null) invalid();
      lastBlock=text.slice(start,match.index);
      start=null;
      blocks++;
    }
  }
  // Never silently fall back to an older report if the last block was cut off.
  if (start!==null) invalid();
  if (blocks) text=lastBlock.trim();
  if (text.length>12000) invalid();
  const lines=text.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const version=/^Site Status report v([12])$/.exec(lines.shift());
  if (!version || lines.length<4 || lines.length>23) invalid();
  const stamp=/^Checked\s+(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d [+-]\d\d:?\d\d)$/.exec(lines.shift());
  const info=/^Public IP\s+(Unknown|[0-9a-fA-F:.]{2,45})\s+\|\s+Country\s+(Unknown|[A-Z]{2})\s+\|\s+Cloudflare Trace$/.exec(lines.shift());
  const header=lines.shift().replace(/\s+/g,' ');
  const legacy=version[1]==='1';
  if (!stamp || !info || header!=='HTTP Seconds Curl Domain'+(legacy?'':' | Server | Remote IP | HTTP version | CF')) invalid();
  const seen=new Set();
  const rows=lines.map(line=>{
    const fields=line.split('|').map(v=>v.trim());
    if (fields.length!==(legacy?1:5)) invalid();
    const [base,server='-',remote='-',protocol='-',cf='-']=fields;
    const m=/^(000|[1-5]\d\d)\s+(\d{1,5}(?:[.,]\d{1,9})?|-)\s+(\d{1,3})\s+(\S+)$/.exec(base);
    if (!m || !/^[\x20-\x7e]{1,128}$/.test(server) || !/^(-|\d(?:\.\d)?)$/.test(protocol) || !/^(-|challenge)$/.test(cf)) invalid();
    if (remote!=='-') {
      if (!/^[a-fA-F0-9:.]{2,45}$/.test(remote)) invalid();
      if (remote.includes(':')) {
        try { new URL('https://['+remote+']/'); } catch { invalid(); }
      } else if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(remote) || remote.split('.').some(n=>Number(n)>255)) invalid();
    }
    const host=domain(m[4]);
    if (seen.has(host) || Number(m[3])>255) invalid();
    seen.add(host);
    return {host,status:m[1],seconds:m[2].replace(',','.'),rc:Number(m[3]),
      server:server==='-'?'—':server,remote,protocol,challenge:cf==='challenge'};
  });
  return {at:stamp[1],ip:info[1],country:code(info[2]),rows,legacy,blocks};
}
let report=null;
let pasteId=0;
function compareReport() {
  if (!report) return;
  const current=oneHost?[oneHost]:sites.map(s=>s.host);
  const notes=[];
  if (current.length!==report.rows.length || report.rows.some((r,i)=>r.host!==current[i])) {
    notes.push('The pasted domains or their order differ from the current script.');
  }
  const terminal=normalizeIP(report.ip);
  if (terminal && geoCompleted) {
    const ips=observed(terminal.includes(':')?6:4);
    if (ips.length) notes.push(ips.includes(terminal)
      ? 'The terminal IP matches a browser observation.'
      : 'The terminal IP differs from the last browser check. Refresh GeoIP and verify VPN routing.');
  }
  $('comparison').textContent=notes.join(' ');
}
function clearReport() {
  pasteId++;
  report=null;
  $('manualPaste').value='';
  $('reportView').hidden=true;
  $('forbiddenNote').hidden=true;
  $('clearReport').hidden=true;
  $('reportRows').replaceChildren();
  for (const id of ['reportMsg','comparison','reportIP','reportCountry','reportTime']) $(id).textContent='';
}
function terminalResult(row) {
  const errors={5:'Proxy DNS error',6:'DNS error',7:'Connection failed',28:'Timeout',35:'TLS error',60:'Certificate error'};
  const status=Number(row.status);
  const tone=row.challenge?'warn':status>=500 || !status?'bad':status>=400?'warn':status>=300?'redirect':status>=200?'ok':'warn';
  const http=row.challenge?'Cloudflare Challenge':status===403?'Forbidden':status===429?'Too many requests':status?httpResult(status):'No HTTP response';
  const error=errors[row.rc] || 'Transfer error';
  return {tone,result:row.rc?(row.challenge?http+' · '+error:error):http};
}
function terminalRow(row) {
  const tr=document.createElement('tr');
  const cell=(label,value,cls='')=>{
    const td=document.createElement('td');
    td.dataset.label=label;
    td.className=cls;
    if (value instanceof Node) td.append(value);
    else td.textContent=value;
    tr.append(td);
    return td;
  };
  const domainCell=cell('Domain',link(row.host));
  if (row.remote!=='-' || row.protocol!=='-') {
    const details=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent='Details';
    summary.setAttribute('aria-label','Connection details for '+row.host);
    const remote=document.createElement('div');
    remote.textContent='Remote IP · '+(row.remote==='-'?'—':row.remote);
    const protocol=document.createElement('div');
    protocol.textContent='Protocol · '+(row.protocol==='-'?'—':'HTTP/'+row.protocol);
    details.append(summary,remote,protocol);
    domainCell.append(details);
  }
  const {tone,result}=terminalResult(row);
  cell('HTTP',row.status,'status-'+tone);
  cell('Server',row.server,'server');
  cell('Seconds',row.seconds);
  cell('Curl',String(row.rc));
  cell('Result',result,'status-'+(row.rc?'bad':tone));
  $('reportRows').append(tr);
}
function displayReport(text) {
  clearReport();
  try { report=parseReport(text); }
  catch {
    $('reportMsg').textContent='No valid Site Status report found. Paste the full report or a complete BEGIN REPORT to END REPORT block.';
    return;
  }
  $('reportIP').textContent=report.ip;
  $('reportCountry').textContent=report.country?countryLabel(report.country):'Unknown';
  $('reportTime').textContent=report.at;
  report.rows.forEach(terminalRow);
  const forbidden=report.rows.filter(row=>row.status==='403').length;
  $('forbiddenNote').hidden=forbidden===0;
  const ok=report.rows.filter(r=>!r.rc && !r.challenge && r.status.startsWith('2')).length;
  const errorsCount=report.rows.filter(r=>r.rc!==0).length;
  const summary=[report.rows.length+' checked',ok+' successful'];
  if (report.blocks>1) summary.push('Showing the last of '+report.blocks+' report blocks');
  if (forbidden) summary.push(forbidden+' forbidden (403)');
  if (errorsCount) summary.push(errorsCount+' transfer errors');
  if (report.legacy) summary.push('Older report without server or connection details');
  $('reportMsg').textContent=summary.join(' · ');
  $('reportView').hidden=false;
  $('clearReport').hidden=false;
  compareReport();
}
$('clearReport').onclick=clearReport;
$('pasteReport').onclick=async()=>{
  const attempt=++pasteId;
  try {
    const text=await navigator.clipboard.readText();
    if (attempt===pasteId) displayReport(text);
  } catch {
    if (attempt!==pasteId) return;
    $('reportMsg').textContent='Clipboard access unavailable. Paste the report in the field above.';
    $('manualPaste').focus();
  }
};
$('manualPaste').onpaste=event=>{
  if (!event.clipboardData) return;
  event.preventDefault();
  displayReport(event.clipboardData.getData('text/plain'));
};
$('manualPaste').oninput=()=>{
  if ($('manualPaste').value) displayReport($('manualPaste').value);
};

function renderScript() {
  const hosts=oneHost ? [oneHost] : sites.map(s=>s.host);
  for (const name of Object.keys(platforms)) $(name).setAttribute('aria-pressed',String(name===selected));
  $('scope').textContent=oneHost?'Single domain':hosts.length+' '+(hosts.length===1?'domain':'domains');
  $('single').hidden=!oneHost;
  if (!oneHost) $('customResult').textContent='';
  $('singleLink').replaceChildren();
  if (oneHost) $('singleLink').append(link(oneHost));
  $('scriptTitle').textContent=platforms[selected][0];
  $('how').textContent=platforms[selected][1];
  const box=$('script');
  box.value=makeScript(selected,hosts);
  box.placeholder='Add a domain to generate a script.';
  box.scrollTop=0;
  box.scrollLeft=0;
  $('copy').disabled=!hosts.length;
  $('copyStatus').textContent='';
  $('clipHelp').textContent={
    windows:'Uses Set-Clipboard in PowerShell.',
    linux:'Uses wl-copy, xclip, xsel or WSL clip.exe. A remote SSH shell may have no access to your device clipboard.',
    android:'Requires termux-clipboard-set. For standard Termux, install the matching Termux:API app and run pkg install termux-api.'
  }[selected];
  compareReport();
}
for (const name of Object.keys(platforms)) {
  $(name).onclick=()=>{selected=name;renderScript();};
}
$('copy').onclick=async()=>{
  const box=$('script'), text=box.value;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    if (text===box.value) $('copyStatus').textContent='Copied. Paste the script into your terminal.';
  } catch {
    if (text!==box.value) return;
    box.focus();
    box.select();
    box.setSelectionRange(0,text.length);
    $('copyStatus').textContent='Clipboard unavailable. Use Ctrl+C or the Copy option on your device.';
  }
};
function renderSites() {
  const el=$('siteRows');
  el.replaceChildren();
  for (const site of sites) {
    const li=document.createElement('li'), name=document.createElement('strong');
    name.textContent=site.name;
    li.append(name,link(site.host));
    el.append(li);
  }
  renderScript();
}
function controls(){
  const g=busyGeo||busyExtra;
  for(const id of ['geo','default','auto']) $(id).disabled=!ready||g;
  for(const el of $('providerOptions').querySelectorAll('input')) el.disabled=!ready||g;
  $('lookup').disabled=!ready||g||!agreedIPv4();
  $('service').disabled=!ready||g;
  for(const id of ['sites','save','reset','list','custom','back']) $(id).disabled=!ready||busySite;
  $('sites').hidden=localList!==null;
}
function renderSettings(){const select=$('default');select.replaceChildren();for(const p of providers.filter(p=>enabled.has(p[0]))){const o=document.createElement('option');o.value=p[0];o.textContent=p[1];select.append(o)}select.value=defaultId;$('auto').checked=auto;const box=$('providerOptions');box.replaceChildren();for(const p of providers){const label=document.createElement('label');label.className='check';const c=document.createElement('input');c.type='checkbox';c.checked=enabled.has(p[0]);c.addEventListener('change',()=>{if(!c.checked&&enabled.size===1){c.checked=true;return}if(c.checked)enabled.add(p[0]);else{enabled.delete(p[0]);geoRows.delete(p[0]);if(defaultId===p[0])defaultId=[...enabled][0]}geoCompleted=false;extraRows.clear();$('geoMsg').textContent='Provider list changed. Refresh GeoIP for a new comparison.';if(!persist())$('geoMsg').textContent+=' Settings could not be saved.';renderSettings();renderGeo()});label.append(c,document.createTextNode(p[1]));box.append(label)}controls()}
async function runGeo(){if(busyGeo||busyExtra)return;busyGeo=true;geoCompleted=false;geoStamp=0;geoRows.clear();extraRows.clear();const active=[...providers.filter(p=>enabled.has(p[0])),...probes];for(const p of active)geoRows.set(p[0],{result:'Pending'});$('geoMsg').textContent='Checking '+active.length+' endpoints…';renderGeo();try{await pool(active,async p=>{geoRows.set(p[0],await providerCheck(p));renderGeo()});geoCompleted=true;geoStamp=Date.now();$('geoMsg').textContent=summary(geoRows)+' · Refresh after changing VPN or network.'}finally{busyGeo=false;renderGeo()}}
function showListSource() {
  const source = localList !== null ? 'Personal list · this browser only' : 'Repository list';
  $('listSource').textContent = localList === null && repoList === null
    ? 'Repository list unavailable'
    : source + ' · ' + sites.length + (sites.length === 1 ? ' site' : ' sites');
}

async function readRepositoryList() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const response = await fetch('site-list.tsv?v=' + Date.now(), {
      cache:'no-store', credentials:'omit', mode:'same-origin', signal:ctrl.signal
    });
    if (!response.ok) throw Error('HTTP ' + response.status);
    const raw = (await response.text()).replace(/\r\n?/g, '\n');
    // Validate before replacing the active list or a personal copy.
    return {raw, parsed:parseList(raw)};
  } finally {
    clearTimeout(timer);
  }
}

async function refreshRepositoryList(restore=false) {
  try {
    const {raw,parsed} = await readRepositoryList();
    const keepDraft = !restore && ($('list').value || '') !== (repoList ?? '');
    repoList=raw;
    localList=null;
    sites=parsed;
    if (!keepDraft) $('list').value=raw;
    oneHost=null;
    renderSites();
    showListSource();
    if (keepDraft) $('listMsg').textContent='Your unsaved edits are still in the editor. Scripts use the repository list.';
    return true;
  } catch (e) {
    const reason=e.name==='AbortError' ? 'Timeout' : e.message;
    $('siteMsg').textContent='Could not load site-list.tsv (' + reason + '). The active list is unchanged.';
    showListSource();
    return false;
  }
}

async function reloadList(){
  if (busySite || localList!==null) return;
  busySite=true;
  controls();
  try {
    $('siteMsg').textContent='Loading the deployed list…';
    if(await refreshRepositoryList()) $('siteMsg').textContent='List refreshed.';
  } finally {
    busySite=false;
    controls();
  }
}
async function runExtra(service){if(busyGeo||busyExtra)return;const ip=agreedIPv4();if(!service&&(!ip||Date.now()-geoStamp>120000)){ $('geoMsg').textContent='Refresh GeoIP before database lookups (maximum age 2 minutes).';return }busyExtra=true;const list=service?[extras[2]]:extras.slice(0,2);for(const p of list)extraRows.set(p[0],{result:'Pending'});renderExtras();controls();try{await pool(list,async p=>{extraRows.set(p[0],await providerCheck(p,service?null:ip));renderExtras()})}finally{busyExtra=false;controls()}}
$('geo').onclick=runGeo;
$('sites').onclick=reloadList;
$('lookup').onclick=()=>runExtra(false);
$('service').onclick=()=>runExtra(true);
$('default').onchange=()=>{defaultId=$('default').value;if(!persist())$('geoMsg').textContent='Settings could not be saved.';renderGeo()};$('auto').onchange=()=>{auto=$('auto').checked;if(!persist())$('geoMsg').textContent='Settings could not be saved.'};

$('save').onclick=()=>{
  try {
    const raw=$('list').value;
    sites=parseList(raw);
    localList=raw;
    oneHost=null;
    showListSource();
    renderSites();
    controls();
    $('siteMsg').textContent='Personal list active. Script updated.';
    $('listMsg').textContent=persist()?'Saved in this browser.':'Applied for this session only. Storage unavailable.';
  } catch(e) { $('listMsg').textContent=e.message; }
};
$('reset').onclick=async()=>{
  if (busySite) return;
  busySite=true;
  controls();
  try {
    $('listMsg').textContent='Loading the deployed list…';
    if (!await refreshRepositoryList(true)) {
      $('listMsg').textContent='Restore failed. Your list and edits are unchanged.';
      return;
    }
    $('siteMsg').textContent='Repository list active. Script updated.';
    $('listMsg').textContent=persist()?'Repository list restored.':'Applied for this session only. Storage unavailable.';
  } finally {
    busySite=false;
    controls();
  }
};
$('customForm').onsubmit=event=>{
  event.preventDefault();
  if (!ready || busySite) return;
  try {
    oneHost=domain($('domain').value);
    renderScript();
    $('customResult').textContent='Single-domain script ready. Your saved list is unchanged.';
  } catch(e) {
    $('customResult').textContent=e.message;
  }
};
$('back').onclick=()=>{
  oneHost=null;
  $('customResult').textContent='';
  renderScript();
};
(async()=>{
  if (typeof saved.localList==='string') {
    try {
      sites=parseList(saved.localList);
      localList=saved.localList;
      $('list').value=localList;
    } catch {
      $('listMsg').textContent='Invalid saved list. Check the deployed list.';
    }
  }
  if (localList===null) await refreshRepositoryList();
  ready=true;
  showListSource();
  renderSettings();
  renderGeo();
  renderSites();
  controls();
  if (auto) await runGeo();
})();
