// Offline HTTPS integration. Use a private CA, simulated clipboard and local-only curl routes.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const https=require('node:https');
const {execFileSync,execFile}=require('node:child_process');
const run=require('node:util').promisify(execFile);
const app=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const functions=app.slice(app.indexOf('function domain('),app.indexOf('function parseList('))+
  app.slice(app.indexOf('function makeScript('),app.indexOf('let report=null'));
const {makeScript,parseReport}=vm.runInNewContext(functions+'\n({makeScript,parseReport})',{URL,code:x=>x});
const hosts=['ok','deny','challenge','move','missing','rate','error','slow','last'].map(n=>n+'.example.org');
const tmp=fs.mkdtempSync('/tmp/status-https-');
async function main(){
  execFileSync('openssl',['req','-x509','-nodes','-newkey','rsa:2048','-days','1','-subj','/CN=*.example.org',
    '-addext','subjectAltName=DNS:*.example.org,DNS:www.cloudflare.com','-keyout','key','-out','cert'],{cwd:tmp,stdio:'ignore'});
  const calls=[];
  const server=https.createServer({key:fs.readFileSync(tmp+'/key'),cert:fs.readFileSync(tmp+'/cert')},(req,res)=>{
    const host=req.headers.host;
    calls.push(host);
    if(host==='www.cloudflare.com')return res.end('ip=2001:db8::1\nloc=JP\n');
    const pos=hosts.indexOf(host);
    if(pos===7)return;
    res.statusCode=[200,403,403,302,200,429,503,0,200][pos];
    res.setHeader('Set-Cookie','token=private-cookie');
    res.setHeader('X-Debug','never-record');
    if(pos===0)res.setHeader('Server','nginx/1.0 (Local)');
    if(pos===1)res.setHeader('Server','AkamaiGHost');
    if(pos===2){
      res.setHeader('sErVeR','cloudflare');
      res.setHeader('CF-Mitigated','challenge');
    }
    if(pos===3)res.setHeader('Location','https://last.example.org/');
    if(pos===5)res.setHeader('Server','x'.repeat(150));
    if(pos===6)res.setHeader('Server','bad | header');
    res.end('private-body');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const curl=execFileSync('sh',['-c','command -v curl'],{encoding:'utf8'}).trim();
    const write=(name,body)=>fs.writeFileSync(tmp+'/'+name,'#!/bin/sh\n'+body+'\n',{mode:0o700});
    write('curl','test "$1" = "-q" || exit 98\nshift\nexec "'+curl+'" -q --noproxy "*" --connect-to "::127.0.0.1:'+server.address().port+'" --cacert "'+tmp+'/cert" "$@"');
    for (const name of ['wl-copy','termux-clipboard-set'])write(name,'cat > "'+tmp+'/report"');
    for(const [platform,shell] of [['linux','dash'],['android','bash']]){
      calls.length=0;
      fs.writeFileSync(tmp+'/check',makeScript(platform,hosts));
      const {stdout}=await run(shell,[tmp+'/check'],{timeout:20000,env:{...process.env,PATH:tmp+':'+process.env.PATH,WAYLAND_DISPLAY:'test'}});
      assert.deepEqual(calls,['www.cloudflare.com',...hosts]);
      assert.match(stdout,/Results copied/);
      const saved=fs.readFileSync(tmp+'/report','utf8');
      assert.equal(saved,stdout.split('Results copied')[0]);
      assert.doesNotMatch(saved,/private-|never-record|Set-Cookie/);
      const report=parseReport(saved);
      assert.equal(report.country,'JP');
      assert.equal(report.ip,'2001:db8::1');
      assert.deepEqual(Array.from(report.rows,r=>r.status),['200','403','403','302','200','429','503','000','200']);
      assert.deepEqual(Array.from(report.rows,r=>r.server),['nginx/1.0 (Local)','AkamaiGHost','cloudflare','—','—','—','—','—','—']);
      assert.equal(report.rows[0].remote,'127.0.0.1');
      assert.equal(report.rows[0].protocol,'1.1');
      assert.equal(report.rows[1].challenge,false);
      assert.equal(report.rows[2].challenge,true);
      assert.equal(report.rows[7].rc,28);
      console.log('PASS: '+platform+' local HTTPS, one GET per host, selective headers, timeout and clipboard import.');
    }
  } finally {server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>fs.rmSync(tmp,{recursive:true,force:true}));
