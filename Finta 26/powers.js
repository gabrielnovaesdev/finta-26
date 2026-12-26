// Match rules. Durations are fixed 60 Hz simulation steps.
const Powers = (() => {
    const catalog = {
        giant: ['Gol gigante',360,'M-12 8V-2H12V8M0 -4V-15M-5 -10L0 -15L5 -10'],
        fort: ['Fortaleza',360,'M0 -14L12 -9V1Q10 9 0 14Q-10 9 -12 1V-9ZM-5 0H5'],
        elastic: ['Bola elástica',480,'M-14 -10L-3 10L11 -12M3 -10L11 -12L12 -4M-13 14H13'],
        drop: ['Folha seca',300,'M-13 4Q0 -24 9 9L1 5M9 9L13 1'],
        wall: ['Barreira',420,'M-13 -10H13V10H-13ZM-13 0H13M0 -10V0M-6 0V10M6 0V10'],
        fire: ['Bola de fogo',300,'M-2 -14Q13 -4 10 6Q0 21 -10 6L-11 -4L-5 1Z'],
        jump: ['Super salto',360,'M-11 3L0 -8L11 3M-11 12L0 1L11 12M-9 -14H9'],
        moon: ['Gravidade lunar',300,'M4 -13A14 14 0 1 0 13 6Q-5 8 4 -13Z']
    };
    const types = Object.keys(catalog);
    const sides = ['player','bot'];
    const other = side => side==='player'?'bot':'player';
    const colors = {player:'#57e8ff',bot:'#ff8291'};
    const state = {};
    const clamp = (x,min,max)=>Math.max(min,Math.min(max,x));
    function reset(full=false) {
        if(full) Object.assign(state,{tick:0,serial:0,slot:0,deck:[],stats:{player:[0,0,0],bot:[0,0,0]}});
        Object.assign(state,{item:null,credit:null,last:null,flight:null,owner:null,freeze:0,
            buffs:{},bars:{player:175,bot:175},next:state.tick+480});
        soccerState.ball.elasticity=.8;
        hud();
    }
    function hud(){
        for(const side of sides){
            const box=document.getElementById('power-'+side), buff=state.buffs[side];
            if(!box)continue;
            const type=buff?.type||'';
            if(box.dataset.type!==type){
                box.dataset.type=type;
                box.replaceChildren();
                if(type){
                    const icon=document.createElement('canvas');icon.width=icon.height=36;
                    const c=icon.getContext('2d');c.translate(18,18);glyph(c,type,colors[side]);
                    box.append(icon,document.createElement('span'));
                }
            }
            if(buff){
                const remaining=buff.end-state.tick;
                box.lastChild.textContent=catalog[type][0]+' · '+Math.ceil(remaining/60)+'s';
                box.style.setProperty('--time',100*remaining/catalog[type][1]+'%');
            }
        }
    }
    function glyph(c,type,color){
        c.strokeStyle=color;c.lineWidth=2.8;c.lineCap=c.lineJoin='round';
        c.stroke(new Path2D(catalog[type][2]));
    }
    function spawn(){
        if(!state.deck.length){
            state.deck=types.slice();
            for(let i=7;i>0;i--){
                const n=Math.floor(Math.random()*(i+1));
                [state.deck[n],state.deck[i]]=[state.deck[i],state.deck[n]];
            }
        }
        const x=[560,420,700,495,625][state.slot++%5];
        state.item={type:state.deck.pop(),x,y:393,r:24,ready:state.tick+60,end:state.tick+540};
        state.next=state.tick+540+Math.floor(Math.random()*180);
    }
    function contact(by){
        state.credit=null;
        if(by){
            state.owner=by;
            if(state.flight && state.flight.side!==by){
                if(state.flight.type==='elastic')delete state.buffs[state.flight.side];
                state.flight=null;
            }
        }
    }
    function gain(side,type){
        const arena=['giant','fort','wall'].includes(type);
        const target=type==='giant'?other(side):side;
        const opposite=state.buffs[other(side)];
        delete state.buffs[side];
        if(state.flight?.side===side)state.flight=null;
        if(['giant','fort'].includes(type)&&opposite?.target===target&&['giant','fort'].includes(opposite.type)){
            delete state.buffs[other(side)];
        }else{
            const start=state.tick+(arena?30:0);
            state.buffs[side]={type,target,start,end:start+catalog[type][1],hits:2};
            if(type==='elastic')state.flight={side,type,start,end:state.buffs[side].end};
        }
        state.stats[side][2]++;
        AudioSynth.play(SLICE&&side==='bot'?"stolen":"power");
        state.item=state.credit=null;
        hud();
        try{
            AudioSynth.init();
            const ctx=AudioSynth.ctx,o=ctx.createOscillator(),g=ctx.createGain();
            o.frequency.value=330+types.indexOf(type)*67;
            o.frequency.linearRampToValueAtTime(o.frequency.value*1.5,ctx.currentTime+.16);
            g.gain.value=.065;g.gain.linearRampToValueAtTime(0,ctx.currentTime+.25);
            o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.26);
        }catch{/* Audio may be unavailable. */}
    }
    function barBuff(side){
        return Object.values(state.buffs).find(v=>v.target===side&&['giant','fort'].includes(v.type));
    }
    function tick(){
        const t=++state.tick, b=soccerState.ball;
        if(state.owner)state.stats[state.owner][1]++;
        for(const side of sides){
            if(state.buffs[side]?.end<=t)delete state.buffs[side];
        }
        if(state.flight?.end<=t)state.flight=null;
        if(state.credit?.until<t)state.credit=null;
        if(state.item?.end<=t&&!state.credit)state.item=null;
        if(!state.item&&t>=state.next&&soccerState.timer>11)spawn();
        for(const side of sides){
            const buff=barBuff(side), h=state.bars[side];
            const target=buff&&buff.start<=t ? (buff.type==='giant'?230:130):175;
            const dist=side==='player'?b.x:GAME_WIDTH-b.x;
            if(dist>GOAL_WIDTH+60+b.radius){
                const step=(h<175||target<175?45:55)/24;
                state.bars[side]+=clamp(target-h,-step,step);
            }
        }
        if(t%6===0)hud();
    }
    function gravity(b,f,age){
        if(f?.type==='moon')return b.gravity*.48;
        if(f?.type==='drop'&&age>=17)return b.gravity*3.9;
        return b.gravity;
    }
    function freeStep(b,f,age){
        b.vy+=gravity(b,f,age);b.vx*=.992;b.vy*=.995;
        const k=Math.min(1,22/(Math.hypot(b.vx,b.vy)||1));
        b.vx*=k;b.vy*=k;b.x+=b.vx;b.y+=b.vy;
    }
    // Slice: at full speed the ball covers 22 px in one step, enough to jump over the bar or a platform. It walks the
    // same step in short stretches and meets the frame, and what the match adds, on the way.
    function travel(b,f,age,meet){
        const {x,y}=b;
        freeStep(b,f,age);
        if(!SLICE)return;
        const n=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy)/6));
        b.x=x;b.y=y;
        for(let k=0;k<n;k++){b.x+=b.vx/n;b.y+=b.vy/n;meet?.(b);frameBounce(b,meet&&ring)}
    }
    function segment(x,y,b,i){
        const dx=b.x-x,dy=b.y-y;
        const u=clamp(((i.x-x)*dx+(i.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
        return Math.hypot(x+u*dx-i.x,y+u*dy-i.y)<=b.radius+i.r;
    }
    function predicts(ball,item,flight){
        const b={...ball};
        if((item.x-b.x)*b.vx<=0||Math.hypot(item.x-b.x,item.y-b.y)<=item.r+b.radius)return false;
        for(let n=1;n<=60;n++){
            const {x,y}=b;
            freeStep(b,flight,n);
            if(b.y+b.radius>=PITCH_GROUND_Y||b.y<=b.radius||b.x<b.radius||b.x>GAME_WIDTH-b.radius)return false;
            if(segment(x,y,b,item))return true;
        }
        return false;
    }
    function shoot(side,ball,tied=false){
        const t=state.tick, last=state.last, buff=state.buffs[side],i=state.item;
        const disputed=tied||(last&&last.side!==side&&t-last.tick<=2);
        contact(side);state.stats[side][0]++;
        state.last={id:++state.serial,side,tick:t};
        state.flight=null;
        if(buff&&['elastic','fire','moon','drop'].includes(buff.type)){
            const type=buff.type;
            state.flight={side,type,start:t,end:type==='elastic'?buff.end:t+180};
            if(type!=='elastic')delete state.buffs[side];
            if(type==='fire'){ball.vx*=1.38;ball.vy*=.86}
            if(type==='drop'){
                const sim={...ball};
                for(let n=1;n<100;n++){
                    freeStep(sim,state.flight,n);
                    if(sim.y+sim.radius>=PITCH_GROUND_Y){state.flight.land=sim.x;break}
                }
            }
        }
        if(!disputed&&i&&t>=i.ready&&t<i.end){
            if(side==='bot'&&(i.x-ball.x)*ball.vx>0){
                const noise=(BOT_LEVELS[soccerState.difficulty]||BOT_LEVELS.normal).shot;
                for(const y of [-8.2,-7,-9,-6,-10]){
                    if(predicts({...ball,vy:y},i,state.flight)){
                        ball.vy=y+(botRandom()-.5)*noise;break;
                    }
                }
            }
            if(predicts(ball,i,state.flight))state.credit={...state.last,until:t+60,item:i};
        }
    }
    function collect(x,y,b){
        const q=state.credit,i=state.item;
        if(!q||q.id!==state.last.id||i!==q.item||q.until<state.tick)return;
        if(segment(x,y,b,i))q.crossed=true;
        if(q.crossed&&state.tick-q.tick>2)gain(q.side,i.type);
    }
    function bounce(value){return state.flight?.type==='elastic' ? .96 : value}
    function arena(b){
        const left=b.x<GAME_WIDTH/2,side=left?'player':'bot',sign=left?1:-1;
        const d=left?b.x:GAME_WIDTH-b.x,r=b.radius;
        const wall=state.buffs[side];
        if(wall?.type==='wall'&&state.tick>=wall.start+24&&Math.abs(d-133)<r+10&&b.y+r>PITCH_GROUND_Y-102&&sign*b.vx<0&&d>124){
            contact();
            AudioSynth.play('barrier',Math.abs(b.vx)/14);
            if(state.flight?.type==='fire')delete state.buffs[side];
            else{
                b.x=left?134+r+10:GAME_WIDTH-134-r-10;b.vx=-b.vx*bounce(.8);
                if(--wall.hits===0)delete state.buffs[side];
                return;
            }
        }
        frameBounce(b,SLICE?ring:contact);
    }
    // Slice: the frame rings by how hard the ball meets it. The boards behind the goal stay silent.
    function ring(){
        const b=soccerState.ball,d=b.x<GAME_WIDTH/2?b.x:GAME_WIDTH-b.x;
        contact();
        const speed=Math.abs(d>=GOAL_WIDTH?b.vx:b.vy);
        if(d>=b.radius&&speed>1.2)AudioSynth.play('post',speed/11);
    }
    // AI trajectory forecasts use the same goal frame without mutating credit.
    function frameBounce(b,onHit){
        const left=b.x<GAME_WIDTH/2,side=left?'player':'bot',sign=left?1:-1;
        const d=left?b.x:GAME_WIDTH-b.x,r=b.radius,top=PITCH_GROUND_Y-state.bars[side];
        if(d<r&&b.y<top){onHit?.();b.x=left?r:GAME_WIDTH-r;b.vx=sign*Math.abs(b.vx)*bounce(.8)}
        if(d<GOAL_WIDTH+r+4&&Math.abs(b.y-top)<r+3){
            onHit?.();
            if(d>=GOAL_WIDTH&&Math.abs(b.y-top)<r*.85){
                b.x=left?GOAL_WIDTH+r+4:GAME_WIDTH-GOAL_WIDTH-r-4;b.vx=sign*Math.max(.6,Math.abs(b.vx)*bounce(.75));
            }else{
                const dir=b.y<top?-1:1;b.y=top+dir*(r+3);b.vy=dir*Math.abs(b.vy)*bounce(.75);
                if(Math.abs(b.vx)<.6)b.vx=sign*.6;
            }
        }
    }
    function stats(){
        const a=state.stats.player,b=state.stats.bot;
        const pct=a[1]+b[1]?Math.round(100*a[1]/(a[1]+b[1])):50;
        const panel=document.getElementById('stats');
        panel.replaceChildren();
        for(const [label,x,y] of [['Chutes',a[0],b[0]],['Posse',pct+'%',(100-pct)+'%'],['Poderes',a[2],b[2]]]){
            for(const value of [x,label,y]){
                const cell=document.createElement('span');
                cell.textContent=value;
                panel.append(cell);
            }
        }
    }
    function draw(c){
        const t=state.tick,b=soccerState.ball,i=state.item,f=state.flight;
        const pulse=reducedMotion.matches?0:Math.sin(t*.13);
        c.save();
        for(const side of sides){
            const left=side==='player',v=barBuff(side),w=state.buffs[side];
            const h=state.bars[side],y=PITCH_GROUND_Y-h,col=colors[side];
            c.save();
            if(!left){c.translate(GAME_WIDTH,0);c.scale(-1,1)}
            if(SLICE)Show.frame(c,y,h,col,v&&{col:colors[v.type==='giant'?other(side):side],giant:v.type==='giant',soon:v.start>t});
            else{
            c.fillStyle='#071932cd';c.fillRect(0,y,70,h);
            c.fillStyle=col+'65';
            for(let j=0;j<70;j+=10)c.fillRect(j,y,1,h);
            for(let j=y;j<540;j+=10)c.fillRect(0,j,70,1);
            c.strokeStyle=col;c.lineWidth=7;c.shadowColor=col;c.shadowBlur=10;
            c.beginPath();c.moveTo(0,y);c.lineTo(70,y);c.lineTo(70,540);c.stroke();
            c.shadowBlur=0;c.strokeStyle='white';c.lineWidth=2;
            if(v){c.strokeStyle=colors[v.type==='giant'?other(side):side];c.lineWidth=4;c.setLineDash([10,10])}
            c.stroke();c.setLineDash([]);
            if(v&&v.start>t){
                c.fillStyle=colors[v.type==='giant'?other(side):side];
                c.fillRect(0,v.type==='giant'?310:410,70,5);
            }
            }
            if(w?.type==='wall'){
                c.globalAlpha=t<w.start ? .38 : 1;
                c.translate(133,540);c.scale(1,clamp((t-w.start)/24,.1,1));
                c.fillStyle='#101e3f';c.strokeStyle=colors[side];c.lineWidth=3;
                for(let j of [-9,9]){
                    c.beginPath();c.arc(j,-92,9,0,Math.PI*2);c.fill();c.stroke();
                    c.save();c.translate(j,0);
                    const outline=new Path2D('M-5 -81H5Q13 -78 11 -67L8 -44L5 -42L8 -2H2L0 -34L-2 -2H-8L-5 -42L-8 -44L-11 -67Q-13 -78 -5 -81Z');
                    c.fill(outline);c.stroke(outline);c.restore();
                }
                if(w.hits===1){c.strokeStyle='#ffbd37';c.stroke(new Path2D('M-16 -73L9 -58L-9 -43L15 -24'))}
            }
            c.restore();
            if(w){
                const a=soccerState[side];
                c.save();c.translate(a.x+47,a.y+96);c.strokeStyle=colors[side];c.lineWidth=3;
                c.beginPath();c.ellipse(0,0,31+pulse*2,5,0,0,Math.PI*2);c.stroke();c.restore()
            }
        }
        if(i){
            c.save();c.translate(i.x,i.y);
            const col=t<i.ready?'#dbe8fa':'#ffda69';
            c.fillStyle='#071329';c.beginPath();c.arc(0,0,i.r,0,7);c.fill();
            c.lineWidth=3;c.strokeStyle=col;c.shadowBlur=9;c.shadowColor=col;
            c.globalAlpha=t<i.ready ? .55 : (i.end-t<120 ? .7+.29*pulse : 1);
            c.stroke();c.shadowBlur=0;
            c.beginPath();c.arc(0,0,i.r+5,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp((i.end-t)/480,0,1));c.stroke();
            glyph(c,i.type,col);
            const overhead=maps[currentMapIndex].platforms.some(p=>i.x+76>p.x&&i.x-76<p.x+p.width);
            const labelY=overhead?35:-54;
            c.font='bold 13px Arial';c.textAlign='center';c.fillStyle='#08152c';c.fillRect(-74,labelY,148,20);
            c.fillStyle=col;c.fillText(catalog[i.type][0].toUpperCase(),0,labelY+15);
            c.restore();
        }
        if(f){
            c.save();c.translate(b.x,b.y);c.lineWidth=3;
            c.strokeStyle={fire:'#ff7534',moon:'#9ebaff',drop:'#5effb4',elastic:'#e6ff59'}[f.type];
            c.shadowColor=c.strokeStyle;c.shadowBlur=10;
            c.beginPath();c.arc(0,0,20+2*pulse,0,7);c.stroke();
            if(f.type==='fire'||f.type==='drop'){
                for(let j=1;j<=8;j++){
                    c.globalAlpha=1-j/9;c.beginPath();
                    c.arc(-b.vx*j*.65,-b.vy*j*.65+(f.type==='drop'?9*Math.sin(t+j):0),16-j,0,7);c.stroke()
                }
            }
            c.restore();
            if(f.land&&t-f.start<18){c.fillStyle='#5effb4';c.fillRect(f.land-17,535,34,4)}
        }
        c.restore()
    }
    return {state,catalog,reset,tick,contact,shoot,collect,arena,frameBounce,bounce,freeStep,travel,stats,draw};
})();

