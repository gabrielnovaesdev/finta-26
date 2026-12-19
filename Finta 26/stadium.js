// Pre-render the stands and architecture once. Keep moving lights and play objects separate.
const Stadium=(()=>{
 const colors={
    neon:['#11164b','#6339c6','#ff609c','#25195b','#24227b','#45e7ff'],
    sky:['#177bd4','#59d8ed','#fff09f','#10688c','#175a78','#fdd44c'],
    industrial:['#482657','#e64a56','#ffbd69','#562348','#713242','#ff9162']
 };
 const cache={};
 function backdrop(theme){
    const el=document.createElement('canvas');el.width=1120;el.height=630;
    const c=el.getContext('2d'),[top,mid,low,far,near,light]=colors[theme];
    let seed=734;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const line=(d,col,w)=>{c.beginPath();d.forEach(([x,y])=>c.lineTo(x,y));c.lineWidth=w;c.strokeStyle=col;c.stroke()};
    const grad=(a,b,y,h)=>{const g=c.createLinearGradient(0,y,0,h);g.addColorStop(0,a);g.addColorStop(1,b);return g};
    const sky=grad(top,low,0,340);sky.addColorStop(.55,mid);rect(0,0,1120,630,sky);
    const x=theme==='industrial'?337:773;
    c.save();c.beginPath();c.arc(x,159,81,0,7);c.clip();
    rect(x-82,77,164,164,grad('#fff7be',theme==='neon'?'#fc4a8c':'#ffc257',77,240));
    for(let i=0;i<9;i++)rect(x-82,152+i*10,164,1+i*.68,mid+'93');
    c.restore();
    for(let i=0;i<105;i++){
        let x=rand()*1120,y=rand()*205;
        if(theme==='neon')rect(x,y,1+rand()*2,2,'#ffffff80');
        else {c.fillStyle='#fff3ce2b';c.beginPath();c.ellipse(x,y,rand()*125,rand()*6,-.07,0,7);c.fill()}
    }
    if(theme==='sky'){
        for(let j=0;j<3;j++){
            c.beginPath();c.moveTo(0,360);
            for(let i=0;i<=1120;i+=5)c.lineTo(i,201+45*j+Math.sin(i/88+j)*45+Math.sin(i/38)*17+Math.sin(i/15)*4);
            c.lineTo(1120,360);c.fillStyle=['#56abc5','#268aa6','#186e89'][j];c.fill()
        }
        rect(0,293,1120,76,'#21aec9');
        for(let i=0;i<160;i++)rect(rand()*1120,294+rand()*58,rand()*42,2,'#a0efff66');
        for(let x of [155,930,991]){
            c.save();c.translate(x,342);c.rotate(x>500?-.16:.17);c.fillStyle=far;
            c.fill(new Path2D('M-9 0Q7 -106 -6 -184H0Q18 -93 8 0Z'));
            c.translate(-4,-184);
            for(let i=0;i<8;i++){c.rotate(.81);c.fill(new Path2D('M0 0Q-40 -51 -104 -4Q-73 -15 -52 -8L-58 -18L-41 -7L-41 -14Z'))}
            c.restore()
        }
    }else{
        for(let j=0;j<2;j++)for(let i=0;i<1120;){
            let w=20+rand()*53,h=rand()*(theme==='neon'?160:91)+45,y=281-h+j*72;
            const col=j?far:far+'88';
            rect(i,y,w,360-y,col);rect(i+5,y-7,w*.66,8,col);
            if(rand()>.6)rect(i+w*.4,y-29,2,29,col);
            for(let k=y+6;k<335;k+=10)for(let l=i+5;l<i+w-5;l+=9)if(rand()>.57)rect(l,k,5,3,rand()>.5?'#fff29c66':light+'55');
            if(theme==='neon'){rect(i,y,2,h,light+'88');rect(i,y,w,2,'#fd64f3ab')}
            i+=w+rand()*6
        }
        if(theme==='industrial'){
            for(let x of [228,820]){
                for(let i=0;i<3;i++){
                    const a=x+i*49,h=106+i*24;
                    rect(a,h,23,235,'#492349');rect(a+4,h,5,225,'#ab4750');
                    for(let j=0;j<3;j++)rect(a-2,h+j*16,27,6,'#ffc072');
                    for(let j=0;j<12;j++){c.beginPath();c.arc(a+11+j*7,h-7-j*9,6+j*1.6,0,7);c.fillStyle='#4d245435';c.fill()}
                }
            }
            for(let i=0;i<1120;i+=52)line([[i,304],[i+26,262],[i+52,304]],near,5);
            rect(0,259,1120,6,near);rect(0,301,1120,8,near)
        }
    }
    // Cantilevered stadium roofs and banks of floodlights.
    for(let a of [1,-1]){
        c.save();if(a<0){c.translate(1120,0);c.scale(-1,1)}
        c.fillStyle='#101937';c.fill(new Path2D('M0 0H93L270 66L260 84L60 59L0 142Z'));
        line([[0,116],[75,48],[255,77]],light,4);
        for(let i=0;i<7;i++)line([[i*35,43+i*4],[i*35+20,14+i*7],[i*35+35,48+i*4]],'#385482',4);
        c.translate(54,61);c.rotate(.15);c.shadowColor=light;c.shadowBlur=13;
        for(let i=0;i<12;i++)for(let j=0;j<2;j++)rect(i*16,j*10,12,7,'#ddf8ff');
        c.restore()
    }
    for(let j=0;j<3;j++){
        const y=307+j*57;
        const curve=x=>y-72*((x-560)/560)**2;
        for(let x=0;x<1120;x++){
            const top=curve(x);rect(x,top,1,170,near);rect(x,top,1,8,'#162249');rect(x,top,1,2,light);
        }
        for(let k=0;k<6;k++)for(let x=rand()*6;x<1120;x+=6){
            if(x%140<12)continue;
            let y=curve(x)+11+k*8+rand()*4;
            rect(x,y,4,5,[light,'#ffb67a','#dde8ff','#131835','#486cd8'][Math.floor(rand()*5)]+'8d')
        }
    }
    rect(0,0,1120,505,grad('#080e2500','#070e32a8',20,475));
    rect(0,456,1120,84,'#0b1530');rect(0,457,1120,3,light);
    for(let i=0;i<1120;i+=56){
        line([[i,493],[i+20,466],[i+48,466]],'#18284b',5);
    }
    rect(0,502,1120,128,grad('#12616a','#074159',502,630));
    for(let i=0;i<14;i++)rect(i*80,502,40,128,'#0d223b33');
    rect(0,540,1120,90,grad('#114b53','#0c293e',540,630));
    rect(0,538,1120,4,'#b7ffc8');rect(559,540,2,90,'#c1ffef77');
    c.beginPath();c.ellipse(560,546,116,49,0,0,7);c.strokeStyle='#d5ffea77';c.lineWidth=3;c.stroke();
    for(let a of [1,-1]){
        c.save();if(a<0){c.translate(1120,0);c.scale(-1,1)}
        line([[0,611],[198,611],[170,542]],'#c1ffef77',3);
        const col=a>0?'#47f3fa':'#ff6289';
        rect(0,365,70,175,'#081937cb');
        for(let i=0;i<72;i+=10)rect(i,365,1,174,col+'73');
        for(let i=365;i<540;i+=11)rect(0,i,70,1,col+'73');
        c.shadowColor=col;c.shadowBlur=10;
        line([[0,365],[70,365],[70,540]],col,8);line([[0,364],[69,364],[69,539]],'#fcfbdd',2);
        c.restore()
    }
    return el
 }
 function draw(c,map,t){
    const theme=map.bgStyle;
    if(!cache[theme])cache[theme]=backdrop(theme);
    c.drawImage(cache[theme],0,0);
    c.save();
    for(const a of [1,-1]){
        c.save();c.translate(a>0?150:970,80);c.rotate(a*(-.45+Math.sin(t*.0008)*.25));
        const g=c.createLinearGradient(0,0,0,395);g.addColorStop(0,'#a6dbff33');g.addColorStop(1,'#a6dbff00');
        c.fillStyle=g;c.fill(new Path2D('M-42 0H42L173 395H-173Z'));c.restore()
    }
    for(let i=0;i<52;i++){c.fillStyle='rgba(238,245,255,'+(.36+.34*Math.sin(i+t*.004))+')';c.fillRect((i*437)%1120,334+((i*73)%112),3,3)}
    for(const p of map.platforms){
        const color=colors[theme][5];
        c.fillStyle='#06102a';c.fillRect(p.x-3,p.y-2,p.width+6,p.height+6);
        c.fillStyle=color;c.fillRect(p.x,p.y,p.width,p.height);
        c.fillStyle='#fffbd9';c.fillRect(p.x,p.y,p.width,4);
        c.fillStyle='#442446';c.fillRect(p.x+10,p.y+8,p.width-20,5);
        c.fillStyle='#fffcdb';c.fillRect(p.x+3,p.y+6,4,5);c.fillRect(p.x+p.width-7,p.y+6,4,5);
    }
    c.restore()
 }
 return {draw,backdrop}
})();
