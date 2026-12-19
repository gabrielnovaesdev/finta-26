const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');

function drawMatchBall(c,r){
    c.save();
    c.scale(r/100,r/100);
    c.beginPath();c.arc(0,0,99,0,Math.PI*2);
    const g=c.createRadialGradient(-35,-48,13,0,0,100);
    g.addColorStop(0,'#fff');g.addColorStop(.72,'#f5faff');g.addColorStop(1,'#98c2eb');
    c.fillStyle=g;c.fill();c.strokeStyle='#071129';c.lineWidth=12;c.stroke();c.clip();
    c.fillStyle='#0a1637';c.lineWidth=3;
    for(let j=0;j<5;j++){
        c.rotate(Math.PI*2/5);
        c.stroke(new Path2D('M0 -32L0 -76M-58 -74L-25 -89L25 -89L58 -74'));
        c.fill(new Path2D('M0 -70L-32 -88L-24 -104L24 -104L32 -88Z'));
        c.fill(new Path2D('M0 0L0 -36L35 -11Z'));
        c.fill(new Path2D('M0 0L0 -36L-35 -11Z'));
    }
    c.restore()
}

(()=>{
    const canvas=document.getElementById('cover'),c=canvas.getContext('2d');
    const menu=document.getElementById('screen-menu');
    const star={body:1,hair:1,hairColor:'#233259',eyes:0,mouth:1,clothes:1,shoes:6};
    const city=Stadium.backdrop('neon');
    let id;
    function draw(now){
        if(!menu.classList.contains('active'))return;
        const t=reducedMotion.matches?0:now/1000;
        const H=800,W=H*canvas.clientWidth/canvas.clientHeight;
        const d=Math.min(2,devicePixelRatio)*canvas.clientHeight/H;
        if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){
            canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)
        }
        c.setTransform(d,0,0,d,0,0);
        c.drawImage(city,0,0,W,H);
        const fade=c.createLinearGradient(0,0,W,0);
        fade.addColorStop(0,'#050e2b');fade.addColorStop(.4,'#061949ee');fade.addColorStop(.88,'#162aaa42');
        c.fillStyle=fade;c.fillRect(0,0,W,H);
        c.save();c.translate(W*.736,393);
        const scale=Math.min(1,W/1370);
        c.scale(scale,scale);
        c.rotate(-.21);
        const stripe=(x,y,w,h,f)=>{
            c.fillStyle=f;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w-52,y+h);c.lineTo(x-52,y+h);c.fill()
        };
        for(let j=0;j<14;j++)stripe(-240+(j*113)%290, -355+j*54,775,12+(j%3)*12,j%3?'#1763ffbb':'#10ebeb90');
        c.beginPath();c.arc(0,0,296,0,7);c.fillStyle='#2653ef';c.fill();
        c.lineWidth=6;c.strokeStyle='#70f8ff';c.stroke();
        c.setLineDash([4,14]);c.lineWidth=11;c.beginPath();c.arc(0,0,316,0,7);c.strokeStyle='#fff8';c.stroke();c.setLineDash([]);
        for(let i=0;i<480;i++){
            const x=(i%30)*22-316,y=Math.floor(i/30)*22-178;
            if(x*x+y*y>82000)continue;
            c.fillStyle='#10289980';c.beginPath();c.arc(x,y,1+i/110,0,7);c.fill()
        }
        stripe(-290,112,712,36,'#c7fa33');stripe(-160,166,562,8,'#fff');
        c.restore();
        c.save();c.translate(W*.733,375+9*Math.sin(t*2.45));c.scale(-scale,scale);
        c.rotate(.26+.023*Math.sin(t*2.45));c.scale(2.28,2.28);c.translate(-128,-128);
        c.shadowColor='#091337';c.shadowOffsetY=7*d;
        Kit.paint(c,star,'front',{jump:.7,kick:1.36,tilt:-.17,cheer:.45,stride:.35});
        c.restore();
        c.save();c.translate(W*.529,552+16*Math.sin(t*2.45+.3));c.scale(scale,scale);
        for(let i=0;i<13;i++){c.rotate(.483);c.fillStyle=i%2?'#ceff38':'#fff';c.fillRect(-4,117,7,15+i%4*8)}
        c.rotate(t*.89);drawMatchBall(c,109);c.restore();
        for(let i=0;i<40;i++){
            const y=(i*367+t*(18+i%8*5))%820;
            c.save();c.translate(W*(.46+(i*67%55)/100),y);
            c.rotate(i+t*1.4);c.fillStyle=['#d7ff3e','#fff','#42ecff','#ff5a80'][i%4];c.fillRect(0,0,5,12);c.restore()
        }
        if(!reducedMotion.matches)id=requestAnimationFrame(draw)
    }
    function refresh(){cancelAnimationFrame(id);id=requestAnimationFrame(draw)}
    new MutationObserver(refresh).observe(menu,{attributes:true,attributeFilter:['class']});
    window.addEventListener('resize',refresh);
    reducedMotion.addEventListener('change',refresh);
})();