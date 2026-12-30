const {chromium}=require('playwright');
(async()=>{let b=await chromium.launch({channel:'msedge'});try{
let p=await b.newPage({viewport:{width:1370,height:940}});p.on('pageerror',console.log);await p.goto('file://'+__dirname+'/index.html')
console.log(await p.evaluate(()=>{let results=[];for(let i=0;i<steps.length;i++){go(i);zero=true;place();$('range').value=s.scale;if(s.type&&s.type!='ohm'&&!bench)attach();if(s.jp)linked=true;if(s.scale)toggle();drive=50;update();if(!ok)throw Error(s.name+' '+$('notice').textContent);results.push($('reading').textContent);mode(1);if(!amps&&s.scale)mode(2);mode(0)}return results}))
await p.evaluate(()=>{go(steps.findIndex(a=>a.r==='JP601.1'));place();attach();linked=true;toggle();drive=100;update()})
await p.waitForTimeout(1100);await p.screenshot({path:'/tmp/newr12.png',fullPage:true})
for(let k of ['amps','input','diff','ripple','rc','res','pwm']){
await p.evaluate(k=>demo(k),k);console.log(k,await p.locator('#reading').innerText())
}
await p.setViewportSize({width:390,height:840});await p.locator('#meter').screenshot({path:'/tmp/scope.png'})
}finally{await b.close()}})()
