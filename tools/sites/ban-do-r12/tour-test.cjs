const {chromium}=require('playwright');
(async()=>{let b=await chromium.launch({channel:'msedge'});try{
let p=await b.newPage();p.setDefaultTimeout(3000);p.on('pageerror',console.log);await p.goto('file://'+__dirname+'/index.html')
for(let width of [1360,390]){
await p.setViewportSize({width,height:820})
await p.click('#quick button');await p.click('#help')
for(let i=0;i<9;i++)await p.click('#advance')
await p.screenshot({path:'/tmp/tour'+width+'.png'})
await p.keyboard.press('Escape')
console.log(await p.evaluate(()=>{let errs=new Set;for(let i=0;i<steps.length;i++){go(i);tourStart();for(let j=0;j<tour.length;j++){let e=document.querySelector(tour[j].selector);if(!e)errs.add(tour[j].selector);let a=$('spot').getBoundingClientRect(),b=$('coach').getBoundingClientRect();if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)errs.add('Overlap '+j+' '+tour[j].selector);tourMove(1)}}return [...errs]}))
}
}finally{await b.close()}})()
