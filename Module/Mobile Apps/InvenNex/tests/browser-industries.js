'use strict';
// Optional browser smoke: requires playwright and Chromium installed on the testing PC.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'inven-browser-')),port=19038,url='http://127.0.0.1:'+port;
const child=spawn(process.execPath,[path.join(__dirname,'../server.js')],{env:{...process.env,PORT:String(port),BNX_MODE:'demo',BNX_DATA_DIR:dir},stdio:'inherit'});
let browser;
(async()=>{try{
 for(let i=0;i<100;i++){try{if((await fetch(url+'/api/info')).ok)break}catch{}await new Promise(r=>setTimeout(r,50))}
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()===404&&r.url().includes(url))errors.push('404 '+r.url())});
 await page.goto(url+'/demo.html');await page.getByRole('article').filter({hasText:'Business Owner'}).getByRole('link',{name:'Open local demo'}).click();
 await page.locator('#demo-industry-select').waitFor();await page.locator('#demo-industry-select').selectOption('electronics');
 await page.getByText('Matching stock lines: 100',{exact:true}).waitFor();assert.equal(await page.locator('#stocklist tbody tr').count(),100);
 await page.getByLabel('Category',{exact:true}).selectOption('Mobile');assert.equal(await page.locator('#stocklist tbody tr').count(),30);
 await page.getByLabel('Category',{exact:true}).selectOption('');await page.getByLabel('Stock status').selectOption('Out of stock');assert.ok((await page.locator('#stocklist tbody tr').count())>0);await page.getByLabel('Stock status').selectOption('All');
 await page.getByRole('button',{name:'Add product',exact:true}).click();let dialog=page.locator('#dialog');
 await dialog.locator('[name=name]').fill('Browser sample product');await dialog.locator('[name=sku]').fill('BROWSER-SKU');await dialog.locator('[name=category]').fill('Browser category');await dialog.locator('[name=qty]').fill('8');await dialog.locator('[name=cost]').fill('30');await dialog.locator('[name=price]').fill('45');await dialog.getByRole('button',{name:'Save',exact:true}).click();
 await page.getByText('Matching stock lines: 101',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Demo Tally sync',exact:true}).click();await dialog.getByText('SIMULATION', {exact:false}).waitFor();await dialog.getByRole('button',{name:'Confirm demo sync'}).click();await page.getByText('Matching stock lines: 111',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Demo Tally sync',exact:true}).click();await dialog.getByRole('button',{name:'Confirm demo sync'}).click();await page.waitForFunction(()=>!document.querySelector('#dialog').open);assert.equal(await page.locator('#stocklist tbody tr').count(),111);
 await page.locator('#demo-industry-select').selectOption('restaurant');await page.getByText('Matching stock lines: 100',{exact:true}).waitFor();assert.ok(await page.getByText('Basmati rice', {exact:false}).count()>0);
 await page.locator('#demo-industry-select').selectOption('electronics');await page.getByText('Matching stock lines: 111',{exact:true}).waitFor();assert.ok(await page.getByText('Browser sample product',{exact:true}).count()>0);
 if(process.env.BNX_SCREENSHOT_DIR){await page.screenshot({path:path.join(process.env.BNX_SCREENSHOT_DIR,'desktop.png')});}
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Grid',exact:true}).click();assert.equal(await page.locator('#stocklist .tile').count(),111);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'mobile page overflows horizontally');
 if(process.env.BNX_SCREENSHOT_DIR){await page.screenshot({path:path.join(process.env.BNX_SCREENSHOT_DIR,'mobile.png')});}
 assert.deepEqual(errors,[]);
 console.log('PASS: Chromium desktop/mobile, demo centre → owner login → industry loading, category/status filtering, manual product, simulated Tally repeat, preserved stock, mobile width, no JS exceptions or missing assets.');
}catch(e){console.error(e);process.exitCode=1}finally{if(browser)await browser.close();child.kill();fs.rmSync(dir,{recursive:true,force:true})}})();
