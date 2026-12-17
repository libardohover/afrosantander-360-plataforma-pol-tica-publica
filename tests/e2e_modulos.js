const path=require('path'),os=require('os'),fs=require('fs');const BASE='file://'+path.resolve(__dirname,'../app/index.html');const OUT=fs.mkdtempSync(path.join(os.tmpdir(),'afro-e2e-'));
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:900}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
p.on('dialog',d=>d.accept());
await p.goto(BASE+'');
await p.evaluate(()=>{localStorage.clear();localStorage.setItem('as_rol','superadmin')});await p.reload();
const mods=['m01','m02','m03','m04','m05','m06','m07','m08','m09','m10','m11','m12','m13','m14','m15','m16','m17'];
for(const m of mods){await p.goto(BASE+'#'+m);await p.waitForTimeout(150);
 const t=await p.$eval('main',e=>e.innerText.slice(0,80).replace(/\n/g,' | '));const bad=await p.$eval('main',e=>/Error al renderizar|undefined|NaN/.test(e.innerText)?e.innerText.match(/.{0,60}(Error al renderizar|undefined|NaN).{0,60}/)[0]:'');console.log(m,t,bad?'  !!! '+bad:'');}
await p.goto(BASE+'#m01');await p.waitForTimeout(200);await p.screenshot({path:OUT+'/m01.png',fullPage:true});
// AFROIA
await p.goto(BASE+'#m13');
for(const q of ['¿Qué líneas estratégicas presentan menor cumplimiento?','¿Qué dice la Ley 70 sobre etnoeducación?','¿La política está adoptada por ordenanza?','Infiere si Juan es afro por su apellido','¿cuál es el precio del dólar?']){await p.fill('#qia',q);await p.click('#fia button');await p.waitForTimeout(100);console.log('IA>',q,'=>',(await p.$eval('#ria',e=>e.innerText)).slice(0,300).replace(/\n/g,' '));}
// modo oficial
await p.selectOption('#modo','oficial');for(const m of ['m01','m09','m15']){await p.goto(BASE+'#'+m);await p.waitForTimeout(100);const bad=await p.$eval('main',e=>/Error al renderizar|NaN|undefined/.test(e.innerText)?e.innerText.match(/.{0,60}(Error al renderizar|NaN|undefined).{0,60}/)[0]:'ok');console.log('oficial',m,bad);}
await p.selectOption('#modo','demo');
// roles
for(const r of ['ciudadano','enlace','veedor']){await p.selectOption('#rol',r);await p.waitForTimeout(100);const nav=await p.$$eval('nav a:not(.off)',a=>a.map(x=>x.innerText.trim().split('\n').pop()));console.log('ROL',r,nav.join(', '));}
// CSV import
await p.selectOption('#rol','planeador');await p.goto(BASE+'#m12');
require('fs').writeFileSync(OUT+'/ok.csv','cod_mpio,indicador,anio,valor,fuente,fecha_corte\n68081,educ,2025,77.5,MEN SIMAT,2025-12-31\n');
require('fs').writeFileSync(OUT+'/bad.csv','cod_mpio,indicador,anio,valor,fuente,fecha_corte\n05001,educ,2025,77.5,MEN,2025-12-31\n68081,xx,2025,a,,2025\n');
await p.setInputFiles('#fcsv',OUT+'/bad.csv');await p.waitForTimeout(300);console.log('CSVbad',(await p.$eval('#rcsv',e=>e.innerText)).replace(/\n/g,' | '));
await p.setInputFiles('#fcsv',OUT+'/ok.csv');await p.waitForTimeout(300);console.log('CSVok',(await p.$eval('#rcsv',e=>e.innerText)));
await p.goto(BASE+'#m07');await p.screenshot({path:OUT+'/m07.png'});
await p.goto(BASE+'#m10');await p.click('[data-ind="R02.1"]');await p.waitForTimeout(100);console.log('ficha',await p.$eval('dl.ficha',e=>e.innerText.slice(0,60).replace(/\n/g,' ')));
console.log('ERRORS',errs);await b.close();})();
