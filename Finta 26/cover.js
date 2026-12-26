const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');

// Slice ball: the panels turn and the light stays still. Gold seams mark a DEUS shot.
function drawLitBall(c,r,spin,deus){
    c.save();c.scale(r/100,r/100);
    c.beginPath();c.arc(0,0,99,0,Math.PI*2);c.fillStyle='#f4f8ff';c.fill();
    c.save();c.clip();c.rotate(spin);
    c.fillStyle='#0a1637';c.strokeStyle=deus?'#f2c55c':'#0a1637';c.lineWidth=deus?8:4;
    for(let j=0;j<5;j++){
        c.rotate(Math.PI*2/5);
        c.stroke(new Path2D('M0 -32L0 -76M-58 -74L-25 -89L25 -89L58 -74'));
        c.fill(new Path2D('M0 -70L-32 -88L-24 -104L24 -104L32 -88Z'));
        c.fill(new Path2D('M0 0L0 -36L35 -11Z'));c.fill(new Path2D('M0 0L0 -36L-35 -11Z'));
    }
    c.restore();
    const g=c.createRadialGradient(0,-46,8,0,-14,116);
    g.addColorStop(0,'#ffffff8c');g.addColorStop(.4,'#ffffff00');g.addColorStop(.68,'#14265a14');g.addColorStop(1,'#14265aa6');
    c.beginPath();c.arc(0,0,99,0,Math.PI*2);c.fillStyle=g;c.fill();
    c.strokeStyle='#071129';c.lineWidth=12;c.stroke();
    c.restore()
}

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
    const star={body:0,skin:3,hairColor:'#45ffe1',eyes:0,mouth:2,...DEUS};
    const sheet=document.getElementById('solar-sheet');
    document.getElementById('solar-info').addEventListener('click',()=>{
        AudioSynth.play('tap');
        sheet.querySelector('p').textContent=Progress.open(7)
          ? 'Coleção desbloqueada. Use Vestir DEUS no vestiário para equipar as seis peças.'
          : 'Experimente no vestiário com Provar DEUS. Vença o Profissional para liberar as seis peças.';
        sheet.showModal();
    });
    const city=SLICE?null:Stadium.backdrop('neon');
    let id,look=star;
    function draw(now){
        if(!menu.classList.contains('active')||!canvas.clientHeight)return;
        const t=reducedMotion.matches?1:now/1000;
        const H=800,W=H*canvas.clientWidth/canvas.clientHeight;
        const d=Math.min(2,devicePixelRatio)*canvas.clientHeight/H;
        if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){
            canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)
        }
        c.setTransform(d,0,0,d,0,0);c.drawImage(city,0,0,W,H);
        const fade=c.createLinearGradient(0,0,W,0);
        fade.addColorStop(0,'#060a13');fade.addColorStop(.36,'#08131dfc');fade.addColorStop(.78,'#143339ed');fade.addColorStop(1,'#07111dec');
        c.fillStyle=fade;c.fillRect(0,0,W,H);
        const scale=Math.min(1,W/1390);
        c.save();c.translate(W*.739,399);c.scale(scale,scale);
        c.save();c.translate(20,-35);
        const glow=c.createRadialGradient(0,0,0,0,0,460);
        for(const [stop,tint] of [[0,'#16424c'],[.48,'#071722'],[.56,'#0e2630'],[.575,'#ffdd89'],[.586,'#fff3c2'],[.61,'#ffa546ab'],[.68,'#27e8d54d'],[1,'#0fffe000']])glow.addColorStop(stop,tint);
        c.fillStyle=glow;c.fillRect(-460,-460,920,920);
        c.rotate(t*.045);
        for(let i=0;i<144;i++){
            c.rotate(Math.PI/72);
            c.fillStyle=i%12?'#fed79066':'#ffdd85';
            c.fillRect(284,-1,i%12?5:19,1.6)
        }
        for(let i=0;i<3;i++){
            c.rotate(2*Math.PI/3);
            c.beginPath();c.arc(0,0,317,0,1.74);c.strokeStyle='#9afde788';c.lineWidth=1;c.stroke();
            c.fillStyle='#f7ce83';c.fillRect(314,-3,6,6)
        }
        c.restore();
        for(let i=0;i<68;i++){
            const x=(i*103)%730-365,y=390-((i*73+t*(15+i%20))%790);
            c.fillStyle=i%3?'#a3f6ff88':'#ffda90';c.fillRect(x,y,1+i%3,1+i%3)
        }
        for(let i=0;i<2;i++){
            c.beginPath();c.ellipse(0,293,183+i*75,20+i*11,0,0,Math.PI*2);
            c.strokeStyle=i===1?'#50eedbaa':'#89cdff55';c.lineWidth=2;c.stroke()
        }
        c.fillStyle='#05112aa8';c.beginPath();c.ellipse(18,292,151,19,0,0,7);c.fill();
        const phase=t%2;
        const frame=phase<.42?6+phase*25:phase>1.82?(phase-1.82)*33.33:0;
        const u=phase/2;
        c.save();c.translate(30,292);c.scale(-2.49,2.49);c.translate(-128,-255);
        Kit.paint(c,look,'quarter',{frame,tilt:-.04+Math.sin(t*Math.PI)*.04,bob:Math.sin(t*Math.PI)*3,blink:phase>1.45&&phase<1.55});c.restore();
        c.save();c.translate(-267+32*Math.sin(Math.PI*u),28-338*4*u*(1-u));
        if(SLICE)drawLitBall(c,54,t*2.3,true);else{c.rotate(t*2.3);drawMatchBall(c,54)}c.restore();
        c.restore();
        if(!reducedMotion.matches)id=requestAnimationFrame(draw)
    }
    function refresh(){
        if(SLICE)return; // hub.js draws the menu
        try{look=JSON.parse(localStorage.getItem('finta26.character'))||star}catch{look=star}
        cancelAnimationFrame(id);id=requestAnimationFrame(draw)
    }
    new MutationObserver(refresh).observe(menu,{attributes:true,attributeFilter:['class']});
    window.addEventListener('resize',refresh);
    reducedMotion.addEventListener('change',refresh);
})();
