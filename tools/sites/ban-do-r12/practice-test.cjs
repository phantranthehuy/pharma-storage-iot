const {chromium}=require('playwright');
(async()=>{let b=await chromium.launch({channel:'msedge'});try{
let p=await b.newPage();p.setDefaultTimeout(3000);p.on('pageerror',console.log);await p.goto('file://'+__dirname+'/index.html')
for(let width of [1360,390]){
await p.setViewportSize({width,height:820})
await p.evaluate(()=>go(0));await p.click('#faultLab');await p.click('#spot');await p.click('#prior');await p.click('#leave')
console.log(await p.evaluate(()=>{let errs=new Set;for(let i=-1;i<steps.length;i++){go(Math.max(0,i));practice(i===-1);while(tourAt<tour.length-1){let j=tourAt,e=document.querySelector(tour[j].selector);if(!e||!e.getClientRects().length||e.disabled&&tour[j].action)errs.add(i+' '+tour[j].selector);let a=$('spot').getBoundingClientRect(),b=$('coach').getBoundingClientRect();if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)errs.add('Overlap '+i+' '+j+' '+tour[j].selector);tourMove(1)}if(!hasRead||powerOn)errs.add('incomplete '+i);tourEnd()}return [...errs]}))
await p.evaluate(()=>{go(17);practice();while(!tour[tourAt].check)tourMove(1)})
await p.screenshot({path:'/tmp/practice'+width+'.png'})
await p.click('#wrong');await p.click('#advance');await p.click('#leave')
console.log(await p.evaluate(()=>{go(0);practice();let n=0;while(learning&&n<650){tourMove(1);n++}return [n,Object.keys(finished).length,learning]}))
}
}finally{await b.close()}})()
