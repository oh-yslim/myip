"""Offline browser regression tests. Requires Chromium and Python Playwright (test only)."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':900})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    # Browser network is deliberately replaced with deterministic responses.
    # The actual DOM, CSS, event handlers and application script run in Chromium.
    import re
    html=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>','',(root/'index.html').read_text())
    html=html.replace('<link rel="stylesheet" href="style.css?v=1.3.2">','').replace('<script src="app.js?v=1.3.2" defer></script>','')
    def boot(storage=None):
        page.goto('about:blank');page.set_content(html);page.add_style_tag(content=(root/'style.css').read_text())
        page.evaluate("""({storage,list})=>{
          window.calls=[];window.store=storage||{};
          Object.defineProperty(window,'localStorage',{value:{getItem:k=>window.store[k]??null,setItem:(k,v)=>window.store[k]=v}});
          window.fetch=async (url,opts)=>{
            if(url.startsWith('site-list.tsv?'))return new Response(list);
            window.calls.push(url);
            const r=(x,status=200)=>new Response(JSON.stringify(x),{status});
            if(url.includes('api6.ipify.org'))return r({ip:'2001:4860:4860::8888'});
            if(url.includes('api.ipify.org'))return r({ip:'8.8.8.8'});
            if(url.includes('ipwho.is'))return r({success:true,ip:'8.8.8.8',country_code:'JP'});
            if(url.includes('country.is'))return r({ip:'8.8.8.8',country:'US'});
            if(url.includes('geojs.io'))return r({ip:'8.8.8.8',country_code:'JP'});
            if(url.includes('api.ip.sb'))return r({},429);
            if(url.includes('www.google.com'))return r({});
            if(url.includes('redirect.example.com'))return {type:'opaqueredirect',status:0,body:null};
            if(url.includes('www.youtube.com'))return r({},403);
            if(url.includes('free.freeipapi.com'))return r({ipAddress:'8.8.8.8',countryCode:'JP'});
            if(url.includes('api.iplocation.net'))return r({ip:'8.8.8.8',country_code2:'US'});
            if(url.includes('api.abema.io'))return r({},403);
            throw new TypeError('Simulated network error');
          };
        }""",{'storage':storage,'list':(root/'site-list.tsv').read_text()})
        page.add_script_tag(content=(root/'app.js').read_text())
        page.wait_for_function('!document.querySelector("#geo").disabled')
    boot()
    assert not page.evaluate("window.calls.length"), 'No third-party calls before first click'
    page.click('#geo');page.wait_for_function('!document.querySelector("#geo").disabled')
    assert page.locator('#v4').inner_text()=='8.8.8.8'
    assert page.locator('#v6').inner_text()=='2001:4860:4860::8888'
    assert 'JP' in page.locator('#country').inner_text()
    assert 'Different country' in page.locator('#geoRows tr').filter(has_text='Country.is').inner_text()
    assert 'Rate limited' in page.locator('#geoRows tr').filter(has_text='IP.SB').inner_text()
    assert page.locator('#siteRows a').count()==7
    assert page.locator('#siteRows a').nth(3).get_attribute('href')=='https://www.navitime.co.jp/'
    page.click('#windows')
    assert 'curl.exe -q' in page.locator('#script').input_value()
    page.click('#android')
    assert 'apt install curl' in page.locator('#script').input_value()
    page.click('#linux')
    assert '/dev/null' in page.locator('#script').input_value()
    assert page.evaluate('window.calls.length')==16
    page.get_by_text('IP database lookups & service-specific results').click()
    page.click('#lookup');page.wait_for_function('!document.querySelector("#lookup").disabled')
    assert 'JP' in page.locator('#extraRows tr').filter(has_text='FreeIPAPI').inner_text()
    page.click('#service');page.wait_for_function('!document.querySelector("#service").disabled')
    assert 'Access denied' in page.locator('#extraRows tr').filter(has_text='ABEMA').inner_text()
    page.locator('#settings summary').click();page.select_option('#default','country_is')
    assert 'US' in page.locator('#country').inner_text()
    page.get_by_text('Saved site list',exact=True).click();page.fill('#list','Test\twww.google.com\n');page.click('#save')
    assert page.locator('#siteRows li').count()==1
    page.fill('#list','Bad\t127.0.0.1\n');page.click('#save');assert 'public DNS' in page.locator('#listMsg').inner_text()
    boot(page.evaluate("window.store"))
    assert page.locator('#default').input_value()=='country_is'
    assert page.locator('#siteRows li').count()==1
    page.get_by_text('Saved site list',exact=True).click();page.click('#reset');page.wait_for_function('!document.querySelector("#reset").disabled');assert page.locator('#siteRows li').count()==7
    page.click('#geo');page.wait_for_function('!document.querySelector("#geo").disabled')
    assert 'cooldown' in page.locator('#geoRows tr').filter(has_text='IP.SB').inner_text()
    page.get_by_text('Check a single domain',exact=True).click()
    page.fill('#domain','www.youtube.com');page.click('#custom')
    assert 'www.youtube.com' in page.locator('#script').input_value()
    assert 'namu.wiki' not in page.locator('#script').input_value()
    page.click('#back')
    assert 'namu.wiki' in page.locator('#script').input_value()
    page.locator('#settings summary').click();page.select_option('#default','ip_pe_kr');assert page.locator('#country').inner_text()=='Unknown';page.locator('#settings summary').click()
    page.locator('#settings summary').click();page.check('#auto');boot(page.evaluate("window.store"));assert page.evaluate("window.calls.length")>0
    page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    report='''Site Status report v2
Checked  2026-12-21 11:12:13 +0900
Public IP  192.0.2.9  |  Country  JP  |  Cloudflare Trace
HTTP  Seconds   Curl  Domain | Server | Remote IP | HTTP version | CF
403  0.242000  0  denied.example.org | AkamaiGHost | 192.0.2.2 | 1.1 | -
403  0.120000  0  verify.example.org | cloudflare | 2001:db8::1 | 2 | challenge'''
    page.fill('#manualPaste',report)
    assert page.locator('#forbiddenNote:visible').count()==1
    assert page.locator('#reportRows tr').count()==2
    assert 'Cloudflare Challenge' in page.locator('#reportRows').inner_text()
    assert page.locator('#reportRows a').first.get_attribute('href')=='https://denied.example.org/'
    page.locator('#reportRows summary').first.click()
    assert '192.0.2.2' in page.locator('#reportRows').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.click('#clearReport')
    assert not page.locator('#forbiddenNote').is_visible()
    transcript=page.locator('#script').input_value()+'\ncurl: (28) timeout\nCopy unavailable.\n========== BEGIN REPORT ==========\n'+report+'\n========== END REPORT ==========\n$ '
    count=page.evaluate('window.calls.length')
    page.fill('#manualPaste',transcript)
    assert page.locator('#reportRows tr').count()==2
    assert page.locator('#manualPaste').input_value()==''
    assert page.evaluate('window.calls.length')==count
    assert 'curl: (28)' not in page.locator('#reportView').inner_text()
    assert not errors,errors
    browser.close()
print('PASS: offline Chromium UI, mocked GeoIP/HTTP, cooldown, settings, list, custom check, mobile width, auto-check.')
