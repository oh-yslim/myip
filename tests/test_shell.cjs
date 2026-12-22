// Linux-only integration tests. Use a private PATH containing only test doubles.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const app = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
const code = app.slice(app.indexOf('function domain('),app.indexOf('function parseList('))+
  app.slice(app.indexOf('function makeScript('),app.indexOf('function parseReport('));
const make = vm.runInNewContext(code+'\nmakeScript');
const targets=['www.example.org','second.example.org'];
const fakeCurl = `case "$*" in
  *--version*) exit 0 ;;
  *cdn-cgi/trace*) case "$TRACE" in
    fail) exit 28 ;;
    invalid) echo 'Not a valid response' ;;
    *) echo 'ip=192.0.2.9'; echo 'loc=JP' ;;
  esac ;;
  *%header*|*%{header_json}*) exit 2 ;;
  *second.example.org*)
    printf 'HTTP/1.1 200 Connection established\\r\\nServer: ProxySecret\\r\\n\\r\\nHTTP/2 403 \\r\\nsErVeR: cloudflare\\r\\nCF-Mitigated: Challenge\\r\\nSet-Cookie: never-copy\\r\\n\\r\\n@403 0.100000 2001:db8::21\\n' ;;
  *) printf 'HTTP/1.1 103 Early Hints\\r\\ncf-mitigated: challenge\\r\\n\\r\\nHTTP/1.1 403 Forbidden\\r\\nServer: AkamaiGHost\\r\\nSet-Cookie: never-copy\\r\\n\\r\\n@403 0.123456 192.0.2.1\\n' ;;
esac`;
function run({manager,helper='',uid=1000,answer='y',interactive=true,android=false,
              installed=false,fail=false,trace='',clipboard='',clipFailure=false,shell='/bin/dash',termux=android}={}) {
  const dir = fs.mkdtempSync('/tmp/site-check-test-');
  const stub = (name,body)=>fs.writeFileSync(path.join(dir,name),'#!/bin/sh\n'+body+'\n',{mode:0o700});
  try {
    stub('id','echo '+uid);
    stub('date','echo 2026-12-21 11:12:00 +0900');
    if(clipboard){
      stub(clipboard,clipFailure?'exit 1':'/bin/cat > "$PATH/copied"');
      stub('timeout','shift; exec "$@"');
    }
    stub('fake-curl',fakeCurl);
    if(installed) fs.linkSync(dir+'/fake-curl',dir+'/curl');
    if(helper) stub(helper,'echo "privilege $*" >> "$PATH/log"\nexec "$@"');
    if(manager) stub(manager,'echo "install $*" >> "$PATH/log"\n'+(fail?'exit 3':'/bin/ln "$PATH/fake-curl" "$PATH/curl"'));
    fs.writeFileSync(dir+'/check', make(android?'android':'linux',targets));
    const env={PATH:dir,DISPLAY:':0',WAYLAND_DISPLAY:'wayland-1',WSL_DISTRO_NAME:'Test',SHELL:'/bin/sh',TRACE:trace,TERMUX_VERSION:termux?'test':''};
    const result = interactive
      ? spawnSync('/usr/bin/script',['-qec',shell+' "$PATH/check"','/dev/null'],{env,input:answer+'\n',encoding:'utf8',timeout:4000})
      : spawnSync(shell,[dir+'/check'],{env,input:'y\n',encoding:'utf8',timeout:4000});
    if (result.error) throw result.error;
    const log=fs.existsSync(dir+'/log')?fs.readFileSync(dir+'/log','utf8'):'';
    const copied=fs.existsSync(dir+'/copied')?fs.readFileSync(dir+'/copied','utf8'):'';
    return {log,output:result.stdout+result.stderr,status:result.status,copied};
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
}
for (const [manager,params] of Object.entries({
  'apt-get':'install curl',apt:'install curl',dnf:'install curl',microdnf:'install curl',
  yum:'install curl',zypper:'install curl',pacman:'-S --needed curl',apk:'add curl','xbps-install':'curl'
})) {
  const r=run({manager,helper:'sudo'});
  assert.equal(r.status,0,r.output);
  assert.equal(r.log,'privilege '+manager+' '+params+'\ninstall '+params+'\n');
  assert.match(r.output,/192\.0\.2\.9.*JP/);
  assert.match(r.output,/403.*second.example.org/);
}
for(const manager of ['apt','pkg']){
  const r=run({manager,android:true,shell:'/bin/bash'});
  assert.equal(r.status,0,r.output);
  assert.equal(r.log,'install install curl\n');
}
assert.equal(run({manager:'dnf',uid:0}).log,'install install curl\n');
assert.match(run({manager:'apk',helper:'doas'}).log,/privilege apk add curl/);
for (const options of [{answer:'n'}, {answer:''}, {interactive:false}, {helper:''},
  {manager:null}, {android:true,uid:0}, {android:true,termux:false}, {termux:true}]) {
  const r=run({manager:'apt',helper:'sudo',...options});
  assert.notEqual(r.status,0,r.output);
  assert.equal(r.log,'');
  assert.doesNotMatch(r.output,/Public IP/);
}
const failed=run({manager:'dnf',helper:'sudo',fail:true});
assert.notEqual(failed.status,0);
assert.match(failed.output,/Installation failed/);
assert.doesNotMatch(failed.output,/Public IP/);
for(const trace of ['invalid','fail']){
  const r=run({installed:true,manager:'apt-get',helper:'sudo',trace});
  assert.equal(r.log,'');
  assert.doesNotMatch(r.output,/Install curl now/);
  assert.match(r.output,/Public IP  Unknown.*Country  Unknown/);
  assert.match(r.output,/403.*second.example.org/);
}
const parse=vm.runInNewContext(app.slice(app.indexOf('function domain('),app.indexOf('function parseList('))+
  'function code(x){return x;}'+app.slice(app.indexOf('function parseReport('),app.indexOf('let report=null'))+'\nparseReport',{URL});
for (const clipboard of ['wl-copy','xclip','xsel','clip.exe','termux-clipboard-set']) {
  const android=clipboard==='termux-clipboard-set';
  const r=run({installed:true,clipboard,android,shell:android?'/bin/bash':'/bin/dash',interactive:false});
  assert.equal(r.status,0,r.output);
  assert.match(r.output,/Results copied/);
  assert.equal(r.copied,r.output.slice(0,r.output.indexOf('Results copied')));
  const report=parse(r.copied);
  assert.equal(report.ip,'192.0.2.9');
  assert.equal(report.country,'JP');
  assert.equal(report.rows.length,2);
  assert.equal(report.rows[1].host,targets[1]);
  assert.doesNotMatch(r.output,/ProxySecret|never-copy|Set-Cookie/);
  assert.equal(report.rows[0].server,'AkamaiGHost');
  assert.equal(report.rows[0].challenge,false);
  assert.equal(report.rows[0].remote,'192.0.2.1');
  assert.equal(report.rows[0].protocol,'1.1');
  assert.equal(report.rows[1].server,'cloudflare');
  assert.equal(report.rows[1].challenge,true);
  assert.equal(report.rows[1].protocol,'2');
  assert.equal(report.rows[1].remote,'2001:db8::21');
}
for (const android of [false,true]) {
  const options={installed:true,android,shell:android?'/bin/bash':'/bin/dash',interactive:false};
  const clipboard=android?'termux-clipboard-set':'wl-copy';
  const success=run({...options,clipboard});
  assert.doesNotMatch(success.output,/BEGIN REPORT|END REPORT/);
  for (const failure of [{},{clipboard,clipFailure:true}]) {
    const r=run({...options,...failure});
    assert.equal(r.status,0);
    assert.match(r.output,/Copy unavailable/);
    assert.doesNotMatch(r.output,/Results copied|ProxySecret|never-copy|Set-Cookie/);
    const block='========== BEGIN REPORT ==========\n'+success.copied+'========== END REPORT ==========\n';
    assert.ok(r.output.endsWith(block),r.output);
    assert.equal(parse(r.output).rows.length,2);
    assert.equal(parse(block).rows[0].server,'AkamaiGHost');
  }
}
console.log('PASS: isolated package manager, privilege, confirmation, failure, and trace tests.');
