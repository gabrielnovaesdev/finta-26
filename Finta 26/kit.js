// Original vector kit. All poses use the same 256-unit skeleton.
const Kit = (() => {
    const ink='#0c142e', white='#fffdf1';
    const palette=[
        ['#e9eefb','#6c7da4','#273855'],
        ['#ffda27','#008760','#1247be'],['#f9fdff','#62c9ff','#162647'],
        ['#2345bd','#ffffff','#ed3348'],['#dc2046','#08765a','#ffc947'],
        ['#fffdfa','#e93549','#172950'],['#ea242f','#ffbd21','#192764'],
        ['#6cd4ff','#ffffff','#10182c'],['#f7faff','#e53447','#193eae'],
        ['#142e61','#fa414d','#f2f6ff'],['#029765','#99224b','#f2f4df'],['#41162a','#ff6635','#220d20'],['#45318d','#d2aeff','#170e34'],['#101828','#45ffe1','#0f1724'],['#0b0d18','#f2c55c','#05060b']
    ];
    const boots=['#45516c','#ffc832','#182138','#ff3f9d','#a7ed21','#2874ff','#ff6926','#b1c8dd','#8f5af7','#faf8ef','#ff373b','#ff4d15','#60ebff','#fe6edf','#6effe3','#f2c55c'];
    const gold='#f2c55c', halo='#45ffe1';
    // DEUS · Eclipse Solar crown (reference sheet): a thin gold halo with a sun at the front.
    // Kick in three phases: wind-up (1-3) the halo opens into gold ribbons around the body,
    // strike (4-8) two tilted rings close on the torso and a burst flashes at the foot,
    // follow-through (9-13) the rings fade and the halo returns above the head.
    function crownAlpha(f){return !f||f>=13?1:f<=2?1-f/2:f>=9?(f-8)/5:0}
    function sun(c,x,y,r,glow){
        c.save();c.translate(x,y);c.shadowColor=gold;c.shadowBlur=glow;
        c.fillStyle=gold;c.strokeStyle=gold;c.lineWidth=r*.28;
        for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();c.moveTo(Math.cos(a)*r*1.2,Math.sin(a)*r*1.2);c.lineTo(Math.cos(a)*r*1.85,Math.sin(a)*r*1.85);c.stroke()}
        c.beginPath();c.arc(0,0,r,0,7);c.fill();
        c.shadowBlur=0;c.fillStyle='#05060b';c.beginPath();c.arc(0,0,r*.62,0,7);c.fill();
        c.restore()
    }
    function aura(c,f,layer,fade=1){
        if(!f||f>=13)return;
        c.save();c.lineCap='round';
        const cx=128,cy=128;
        if(f<=3){
            // Wind-up: ribbons spiral out of the halo.
            const k=f/3;
            for(let i=0;i<4;i++){
                const a=f*.9+i*Math.PI/2,front=Math.sin(a+.8)>0;
                if(front!==(layer==='front'))continue;
                c.strokeStyle=i%2?halo:gold;c.globalAlpha=.85*k*fade;c.lineWidth=5-i*.6;
                c.shadowColor=c.strokeStyle;c.shadowBlur=10;
                c.beginPath();c.ellipse(cx,cy-60+60*k,80*k+20,34*k+8,-.3+i*.2,a,a+1.4);c.stroke()
            }
        }else{
            // Strike and follow-through: tilted rings around the torso.
            const k=f<=8?1:(13-f)/5;
            for(const [tilt,col,w] of [[-.35,gold,5],[.3,halo,3.5]]){
                c.strokeStyle=col;c.globalAlpha=.9*k*fade;c.lineWidth=w;c.shadowColor=col;c.shadowBlur=12;
                c.beginPath();
                if(layer==='back')c.ellipse(cx,cy,74,24,tilt,Math.PI,2*Math.PI);
                else c.ellipse(cx,cy,74,24,tilt,0,Math.PI);
                c.stroke()
            }
        }
        c.restore()
    }
    function burst(c,x,y,f){
        if(f<4||f>6)return;
        const k=f===5?1:.7;
        c.save();c.translate(x,y);c.globalAlpha=.9;c.shadowColor=halo;c.shadowBlur=16;
        for(let i=0;i<10;i++){
            const a=i*Math.PI/5+f,len=(i%2?18:30)*k;
            c.strokeStyle=i%2?halo:gold;c.lineWidth=i%2?2.5:3.5;
            c.beginPath();c.moveTo(Math.cos(a)*14,Math.sin(a)*14);c.lineTo(Math.cos(a)*(14+len),Math.sin(a)*(14+len));c.stroke()
        }
        c.restore()
    }
    const cuts=['','M62 81Q44 52 70 32L59 17L97 21L111 4L129 15L167 3L158 20L204 16L189 40Q208 55 193 82L178 55Q125 74 80 53Z',
    'M60 92Q42 30 91 23Q148 -6 196 29L183 32Q204 49 195 83L178 56Q169 72 118 74L130 60Q112 73 80 66Z',
    'M60 82Q40 25 99 25Q131 25 181 4L178 21Q199 22 198 56L191 77L175 50Q122 69 76 53Z',
    'M60 84Q49 17 128 16Q205 17 195 84L177 61L165 46Q126 55 88 46L77 62Z',
    'M58 94Q24 18 105 16Q176 -7 205 52L194 105L172 51L155 84L125 49L93 83L78 58Z',
    'M58 87Q46 40 75 28Q128 -12 184 17Q209 31 185 54L193 83L177 56Q149 64 112 52L79 50Z',
    'M58 96Q42 37 74 24Q141 -10 190 31L210 103L171 61Q157 38 128 35L98 61L83 54Z',
    'M59 81Q25 34 71 19Q103 -4 134 13Q192 -2 204 48L194 88L169 52Q151 72 113 53Q70 42 73 75Z',
    'M58 88Q43 7 126 15Q192 7 199 76L176 64L174 82L144 51L114 76L100 56L80 73L74 58Z',
    'M62 79L62 53L99 39L109 12L123 21L138 3L153 19L169 12L164 39L194 56L193 82L171 58L144 57L130 77L107 57L80 58Z'];
    const lips=['','M111 124Q128 120 145 124','M111 126Q131 133 147 117','M114 123Q125 113 143 125Q131 143 114 123','M110 130Q128 114 146 130','M111 119L146 121L141 130L115 131Z','M114 125Q134 140 144 124','M109 116Q129 122 147 116Q132 155 109 116Z','M110 128L147 119','M111 124Q115 118 128 124T147 122','M117 115Q140 111 139 126Q120 145 117 115Z'];
    const shortsTone=(n,main,shorts,pulse)=>[
        [shorts,'#17243b','#eceff7','#1046ae','#de2442','#324761','#186f65','#35216e','#ff9d26','#161722','#631b26','#181f49','#080d1e','#07080f'][n],
        [main,white,ink,'#7cdbff',white,'#7795b1','#66ffc2','#db92ff',ink,'#ffca56','#ff6b25','#84fcff',pulse,gold][n]];
    const irisTone=(gaze,a,pulse)=>[ink,'#594536','#497190','#882e22','#159864','#ef9533',a>0?'#529be5':'#ae6c30','#65e5ff','#ed5c23','#ffca40','#ff4374','#ac92ff',pulse,ink][gaze];
    // Shared joint angles for the renderer and the contact point on the instep.
    function leg(frame) {
        const poses=[[0,0,0],[3,.34,1.4],[4,-.78,.74],[5,-1.12,.34],
                     [6,-1.42,.1],[7,-1.72,.04],[9,-1.85,.14],[13,-.53,.51],[16,0,0]];
        const k=poses.findIndex(([n])=>n>=frame);
        if(k<=0)return [0,0];
        const [a,b,c]=poses[k-1], [d,e,f]=poses[k], t=(frame-a)/(d-a);
        return [b+(e-b)*t,c+(f-c)*t];
    }
    function foot(char,frame) {
        const [hip,knee]=leg(frame),angle=hip+knee;
        const x=20-41*Math.sin(hip)-43*Math.sin(angle)+16*Math.cos(angle);
        const y=159+41*Math.cos(hip)+43*Math.cos(angle)+16*Math.sin(angle);
        const k=char.scale||.397;
        return {x:char.x+char.width/2+char.facing*x*k,y:char.y+char.height+(y-251)*k*.9};
    }
    function paint(c,s,view='front',pose={},part='all'){
        c.save();
        c.lineJoin=c.lineCap='round';
        const back=view==='back', profile=view==='side', side=profile||view==='play'||view==='quarter', dir=side?1:0;
        const skin=tones[s.skin]||tones[0],gaze=s.gaze||0,hat=s.hat||0;
        const t=typeof reducedMotion!=='undefined'&&reducedMotion.matches?0:performance.now()/1000;
        const pulse='hsl('+((t*72+155)%360)+' 94% 68%)';
        if(part==='all'){c.translate(0,251);c.scale(1,.9);c.translate(0,-251)}
        const deusKick=part==='all'&&hat===13&&side&&pose.frame?pose.frame:0;
        const base=c.getTransform();
        if(deusKick)aura(c,deusKick,'back');
        const [main,trim,shorts]=palette[s.clothes]||palette[0];
        const [p1,p2,p3]=palette[s.body]||palette[0];
        const hair=s.hairColor||ink;
        const shape=(d,f,b=ink,w=4)=>{
            const q=typeof d==='string'?new Path2D(d):d;
            if(f){c.fillStyle=f;c.fill(q)}
            if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke(q)}
        };
        const oval=(x,y,w,h,f,b=ink,l=4)=>{
            const q=new Path2D();q.ellipse(x,y,w,h,0,0,Math.PI*2);shape(q,f,b,l)
        };
        const box=(x,y,w,h,f,r=0,b=null,l=3)=>{
            const q=new Path2D();q.roundRect(x,y,w,h,r);shape(q,f,b,l)
        };
        const light='#ffffff55',shade='#1a164440';
        const gradient=(x,y,w,h,...colors)=>{
            const g=c.createLinearGradient(x,y,x+w,y+h);
            colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
        };
        const stride=pose.stride||0, kick=pose.kick||0, jump=pose.jump||0;
        if(part==='all'||part==='shoes'){
            for(const a of [-1,1]){
                c.save();
                const strike=a>0&&pose.frame;
                const [hip,knee]=strike?leg(pose.frame):[
                    (side?-1:1)*a*stride*.62-a*jump*.52-(a>0?kick:0)*1.34,
                    Math.max(0,-stride*a)*.71+jump*.45
                ];
                c.translate(128+a*(profile?8:20),159);
                c.rotate(hip);
                box(-11,0,22,48,skin,9,ink,4);
                c.translate(0,41);c.rotate(knee);
                box(-10,-4,20,45,s.clothes===14?'#0b0d18':white,8,ink,4);
                box(-9,1,18,6,trim);box(-9,10,18,2,s.clothes===14?halo:trim);
                c.translate(0,5);
                if(!side)c.scale(a,1);
                const n=s.shoes||0, accent=n===14?pulse:boots[n]||boots[0];
                const boot=n===15?gradient(0,28,0,20,'#1c2233','#0b0d18',ink):gradient(0,28,0,20,n>=11?'#11132c':accent,accent,ink);
                if(strike&&pose.frame>=4&&pose.frame<8&&n>=11){
                    for(let j=0;j<3;j++){
                        const y=35+j*4;
                        shape('M-6 '+y+'q-18 '+(j-1)*9+' -'+(26+j*6)+' '+(j*8-7),null,accent,3-j*.65);
                        if(n===12)shape("M-8 36L-35 34L-27 42L-55 38",null,accent,2);
                        if(n>=13)oval(-40-j*5,y+j*5,2,2,j===1?'#ffb954':accent,null)
                    }
                }
                shape('M-13 32L1 28Q9 27 15 33L26 36Q35 39 30 47H-11Q-16 42 -13 32Z',boot);
                shape('M-11 42Q9 45 31 41L30 47H-11Z',ink,null);
                box(-7,46,6,5,ink,1);box(18,46,6,5,ink,1);
                shape(['M-7 35L0 39L14 35','M-9 40l8 -7m-2 8l8 -7m-2 8l8 -7','M-8 35L6 38L17 35','M-9 40L1 33L3 39L14 34'][n%4],null,n>=11?ink:white,2.5);
                if(n>=7)box(-10,44,39,2,n===15?gold:n>=11?accent:'#b2c7da');
                if(n===15){c.save();c.shadowColor=halo;c.shadowBlur=8;shape('M-6 37L8 33L22 38',null,halo,3);c.restore()}
                if(n>=11&&strike&&pose.frame>=4&&pose.frame<6)box(-12,39,40,3,'#ffde73');
                shape('M7 31L5 34M13 33L11 36',null,ink,1.7);
                c.restore()
            }
        }
        c.save();if(part==="all")c.translate(0,-46);
        c.translate(0,(pose.bob||0)-Math.abs(stride)*3);
        if(profile){c.translate(128,0);c.scale(.66,1);c.translate(-128,0)}
        if(part==='all'||part==='clothes'||part==='shorts'){
            for(const a of [-1,1]){
                if(profile)continue;
                c.save();c.translate(128+a*32,155);c.scale(a,1);c.rotate(.25*stride*a-.5*jump-1.65*(pose.cheer||0));
                shape('M-8 5L15 0L29 29Q36 46 21 49Q10 50 8 39Z',skin);
                shape('M9 35L28 27L31 34L11 42Z',white,ink,2);
                shape('M-13 -10L12 -5L26 18L0 29L-10 16Z',main);
                shape('M1 22L22 13L25 18L1 28Z',trim,null);
                c.restore()
            }
            const n=s.shorts||0;
            const [cloth,seam]=shortsTone(n,main,shorts,pulse);
            const hem=new Path2D('M90 185H166L172 218L135 220L128 209L122 220L84 217Z');
            shape(hem,gradient(90,188,0,35,cloth,n===7?'#ca55ae':cloth,ink));
            c.save();c.clip(hem);
            if(n===5)for(let i=0;i<8;i++)for(let j=0;j<4;j++)if((i+j)%2)box(85+11*i,190+9*j,11,9,seam);
            const glow=(col,blur,fn)=>{c.save();c.shadowColor=col;c.shadowBlur=blur;fn();c.restore()};
            if(n<8){
                shape('M96 191L91 215M160 191L165 215',null,seam,n===3?9:4);
                if(n===4||n===6)shape('M102 191L97 215M154 191L159 215M85 214H172',null,seam,2);
            }else if(n===8){
                // Tigre: tapered stripes entering from both sides.
                for(const a of [-1,1])for(let i=0;i<3;i++){
                    c.save();c.translate(128,0);c.scale(a,1);
                    shape('M-46 '+(192+i*9)+'Q-30 '+(194+i*9)+' -18 '+(199+i*9)+'Q-31 '+(199+i*9)+' -46 '+(198+i*9)+'Z',seam,null);
                    c.restore()
                }
            }else if(n===9){
                // Ouro: brushed gold side panels with white piping.
                for(const a of [-1,1]){
                    c.save();c.translate(128,0);c.scale(a,1);
                    shape('M-44 185H-30L-34 220H-48Z',gradient(-48,185,14,35,'#fff1b8','#ffca56','#a8701b'),null);
                    shape('M-29 186L-33 219',null,white,1.6);c.restore()
                }
            }else if(n===10){
                // Magma: glowing lava band rising from the hem.
                glow('#ff6b25',10,()=>shape('M84 220V209Q96 202 106 208T128 205T150 209T172 204V221Z',gradient(0,203,0,18,'#ffd36b','#ff6b25','#9b1c1c'),null));
                shape('M108 186L112 196L107 203M149 186L145 195L150 202',null,'#ff8a3d',2.2);
            }else if(n===11){
                // Íon: solid electric bolts on each leg.
                for(const a of [-1,1]){
                    c.save();c.translate(128,0);c.scale(a,1);
                    glow('#84fcff',9,()=>shape('M-36 187L-26 187L-31 199L-23 199L-37 219L-33 204L-41 204Z','#84fcff','#0c142e',1.5));
                    c.restore()
                }
                box(86,185,84,4,'#84fcff');
            }else if(n===12){
                // Cosmos: nebula field, fixed stars and a glowing side stripe.
                const neb=c.createRadialGradient(112,203,2,112,203,40);
                neb.addColorStop(0,'#b07bffaa');neb.addColorStop(.5,'#3b2a8a66');neb.addColorStop(1,'#08061e00');
                box(84,185,88,36,neb);
                for(const [x,y,r] of [[98,195,1.6],[118,212,1.2],[140,193,1.4],[155,206,1.8],[106,206,1],[132,215,1.1],[162,193,1]])oval(x,y,r,r,white,null);
                for(const a of [-1,1])glow(pulse,8,()=>shape(a<0?'M94 186L89 217':'M162 186L167 217',null,pulse,3));
            }else{
                // DEUS: obsidian with gold panels and a turquoise slit of light.
                for(const a of [-1,1]){
                    c.save();c.translate(128,0);c.scale(a,1);
                    shape('M-42 185H-33L-37 220H-46Z',gradient(-46,185,13,35,'#fff1b8',gold,'#8a5a14'),null);c.restore()
                }
                box(86,185,84,3,gold);
                shape('M84 214L122 216L128 209L135 216L172 214L172 220L84 220Z',gold,null);
                sun(c,104,200,3.2,5);
            }
            c.restore();
            if(part==='shorts'){c.restore();c.restore();return}
            const top=new Path2D('M97 140Q128 129 159 140L166 193Q133 203 90 193Z');
            shape(top,main);
            c.save();c.clip(top);
            if(s.clothes===2)for(let x=83;x<175;x+=23)box(x,137,12,64,trim);
            if(s.clothes===8)for(let i=0;i<6;i++)for(let j=0;j<5;j++)if((i+j)%2)box(89+13*i,138+13*j,13,13,trim);
            if(s.clothes===4)shape('M89 195L166 146V162L91 211Z',trim,null);
            if(s.clothes===5)shape('M99 140V200M91 163H166',null,trim,5);
            if(s.clothes===9)shape('M88 155L127 172L167 155M88 169L127 186L167 169',null,trim,6);
            if(s.clothes===3)for(let i=0;i<3;i++)box(95+6*i,143,6,59,[shorts,white,'#326afc'][i]);
            if(s.clothes===6||s.clothes===10)for(let i=0;i<6;i++)shape('M86 '+(153+i*9)+'l20 -10 20 10 20 -10 25 10',null,'#ffffff36',3);
            if(s.clothes===1||s.clothes===7)shape('M88 144L128 170L168 144M87 161L128 187L170 161',null,'#ffffff38',5);
            if(s.clothes>=11&&s.clothes<=13)for(let i=0;i<6;i++){
                c.save();c.translate(86+i*16,196);
                shape(['M0 0l10 -36 -1 18 9 -8 -10 26Z','M0 0l19 -54 -9 54Z','M0 0l13 -28 -9 1 16 -28'][s.clothes-11],s.clothes===13?null:trim,s.clothes===13?pulse:null,2);c.restore()
            }
            if(s.clothes===14){
                // Eclipse Solar: turquoise light seams and a gold eclipse on the chest.
                c.save();c.shadowColor=halo;c.shadowBlur=9;
                shape('M100 146Q104 170 98 198M156 146Q152 170 158 198',null,halo,2.6);c.restore();
            }
            shape('M89 143L109 198H85M169 141L148 200H170',shade,null);
            shape('M92 190Q128 199 165 190',null,trim,4);
            shape('M108 138Q128 176 148 138',null,trim,7);
            for(let j=94;j<164;j+=4)box(j,140,1,61,'#0000000d');
            const fold=c.createLinearGradient(90,140,166,153);
            fold.addColorStop(0,'#00112c55');fold.addColorStop(.25,'#ffffff12');
            fold.addColorStop(.78,'#0c162912');fold.addColorStop(1,'#01132572');
            box(88,136,82,65,fold);
            shape('M96 147L102 155L96 182M160 147L153 159L161 185M103 188L115 185M152 189L140 186',null,shade,3);
            shape('M99 147L101 158M158 147L156 158M97 188L111 185',null,light,1.5);
            c.restore();
            if(profile){
                c.save();c.translate(122,149);c.rotate(.25+.5*stride-.8*jump);box(-12,4,27,51,skin,12,ink,4);box(-16,-6,35,32,main,9,ink,4);box(-15,18,32,6,trim);box(-12,39,27,7,white);c.restore();
                if(s.clothes===14)sun(c,116,160,5,4)
            }else if(!back&&s.clothes===14){
                sun(c,128,174,10,7);
                oval(128,174,9,9,null,halo,1.2);
            }else if(!back){shape('M142 158H155V167L148 172L142 167Z',shorts,white,1.6);shape('M144 166L151 160M146 168L153 162',null,main,1.4)}
            c.save();
            if(c.getTransform().a<0){c.translate(256,0);c.scale(-1,1)}
            c.fillStyle=white;c.font='900 '+(back?37:22)+'px Arial';c.textAlign='center';
            c.lineWidth=3;c.strokeStyle=ink;if(!profile&&(back||s.clothes!==14)){c.strokeText('10',128,189);c.fillText('10',128,189);}
            c.restore();
        }
        c.restore();
        if(part==='all'){
            c.translate(128,108+(pose.bob||0)-Math.abs(stride)*3);
            c.scale(.66,.66);
            c.translate(-128,-145);
        }
        if(part==='clothes'||part==='shoes'){c.restore();return}
        c.save();c.translate(128,137);c.rotate(pose.tilt||0);c.translate(-128,-137);
        if(['all','body','skin','gaze','mouth'].includes(part)){
            if(part==='skin')s={...s,body:0,gaze:0};
            if(!profile)for(const a of [-1,1]){oval(128+a*66,98,15,18,skin);oval(128+a*69,99,5,8,'#5e221a6b',null)}
            shape('M60 87Q60 23 127 24Q195 23 196 87L194 110Q191 149 129 151Q66 150 62 111Z',skin);
            shape('M64 81Q78 136 137 137Q179 137 193 110Q185 150 127 149Q66 147 64 105Z','#43151b47',null);
            oval(136,129,12,3,'#ffffff40',null);
            if(profile){
                oval(112,97,15,19,skin);oval(111,99,6,9,'#5e221a6b',null);
                shape('M192 88Q218 106 191 110',skin);
            }
        }
        c.translate(dir*14,0);
        if(!back&&['body','all','skin','gaze'].includes(part)){
            for(const a of profile?[1]:[-1,1]){
                const x=profile?151:128+a*(side?29:34);
                const iris=irisTone(gaze,a,pulse);
                if(pose.blink||pose.frame===5||gaze===2)shape('M'+(x-11)+' 94q10 -5 21 0',null,ink,5);
                else {
                    oval(x,92,14,gaze===1||gaze===8?8:12,gaze>=10?ink:white,ink,3);
                    oval(x+2,92,9,gaze===1||gaze===8?7:10,iris,null);
                    oval(x+3,93,gaze>=8?2:5,7,ink,null);oval(x+5,88,2,3,white,null);
                    if(gaze===3&&a===1)shape('M'+(x+7)+' 74l-6 9m-3 18l-5 9',null,'#973d35',3);
                    if(gaze===13){oval(x+2,92,8,9,'#2fd39a',null);c.shadowColor=gold;c.shadowBlur=8;oval(x+2,92,8,9,null,gold,3);c.shadowBlur=0;oval(x+3,93,4,5,'#05060b',null);oval(x+5,88,2,2,white,null)}
                    else if(gaze>=9)shape('M'+(x-12)+' 99l-5 -6 3 -7',null,iris,2)
                }
                shape('M'+(x-13)+' '+(71+a*4)+'l26 '+(-a*(gaze===1?13:7)),null,ink,5);
                if(s.skin===12){
                    shape('M'+(x-11)+' 108l8 4 -3 6 7 4',null,pulse,2)
                }
                if(s.body>=11){
                    c.save();c.translate(profile?128:x,115);c.scale(a,1);
                    shape(['M-10 -6L13 0L-8 6L-3 0Z','M-11 6L-5 -5L7 -3L11 -9','M-12 1L-3 -6L2 0L11 -5L4 7Z'][s.body-11],ink,s.body===13?pulse:p2,3);c.restore()
                }else if(s.body){
                    c.save();c.translate(profile?129:x+a*6,115);c.rotate(-a*.12);
                    box(-12,-5,24,11,p1,2,ink,1.4);
                    box(-12,-1,24,4,p2);box(-12,3,24,3,p3);
                    if(s.body===8)for(let i=0;i<4;i++)box(-12+i*6,i%2?0:-5,6,5,ink);
                    if([3,4,10].includes(s.body)){box(-12,-5,8,11,p2);box(-4,-5,8,11,p1);box(4,-5,8,11,p3)}
                    c.restore()
                }
            }
        }
        if(!back&&s.mouth&&(part==='all'||part==='mouth')){
            c.save();
            if(profile){c.translate(78,0);c.scale(.68,1)}
            if(s.mouth>=11){shape('M111 119Q125 124 148 117Q129 145 111 119',ink);shape('M117 122L124 123L121 130Z',s.mouth===12?'#ffd665':white,null)}else shape(lips[s.mouth]||lips[1],[1,3,5,7,10].includes(s.mouth)?(s.mouth===7?ink:white):null,ink,3.5);
            if([7,10].includes(s.mouth))oval(129,130,6,3,'#ff566b',null)
            c.restore();
        }
        if(!back&&s.eyes&&(part==='all'||part==='eyes')){
            const n=s.eyes,col=n===12?pulse:boots[n]||ink;
            shape(profile?'M100 85H179':'M68 85H188',null,ink,7);
            for(const a of profile?[1]:[-1,1]){
                c.save();c.translate(profile?152:128+a*(side?28:32),91);c.scale(a,1);
                if(n%3===0)oval(0,0,24,21,ink,col,5);
                else if(n%3===1)shape('M-28 -13H28L22 7Q19 17 -11 14Q-23 15 -28 -13Z',ink,col,4);
                else box(-25,-16,51,34,ink,8,col,5);
                if(n>=7)box(-19,-10,38,21,gradient(-19,-10,38,21,col,ink,n>=11?pulse:col),9);
                shape('M-18 6L-5 -10H6L-9 6ZM-4 7L12 -10H16L1 7Z',light,null);
                shape('M-20 -9H18',null,white,2);
                c.restore()
            }
        }
        c.translate(-dir*14,0);
        const h=s.hair,cap=[2,3,5,6].includes(hat);
        if(h&&(part==='hair'||part==='all')){
            c.save();
            if(back&&h!==10)oval(128,79,70,64,hair);
            if(cap&&part==='all') { c.beginPath();c.rect(20,51,220,90);c.clip() }
            const sway=pose.frame?Math.sin(Math.max(0,pose.frame-3)*.45)*6:0;
            const gloss=gradient(0,6,0,75,hair,hair,ink);
            if(h===10){
                const ridge=profile||side?'M54 77L48 39L62 46L66 17L79 27L93 0L108 15L126 -6L141 13L161 1L164 22L184 18L181 48Q121 21 54 77Z':'M103 46L97 8L113 17L128 -8L143 17L159 8L151 46L128 57Z';
                shape(ridge,gloss);
                shape(profile||side?'M71 45L96 25L92 37L132 15L128 27L162 21':'M113 23L127 40L140 19L128 49Z',light,null);
                if(back)shape('M105 42L128 125L151 42',gloss)
            }else if([7,8,9,11,15].includes(h)){
                oval(128,42,68,30,gloss);
                if(h===8){oval(128,34,88,46,hair);for(let i=0;i<9;i++)oval(57+18*i,7+1.4*(i-4)**2,19,18,hair,ink,2)}
                if(h===11)for(let i=0;i<6;i++)shape('M'+(82+i*17)+' 60q-22 -24 8 -42',null,ink,5);
                for(let i=0;i<11;i++){
                    const x=53+15*i,y=26+.004*(x-128)**2;
                    if(h===8||h===9){
                        const r=h===8?24:14;
                        oval(x,y,r,r,hair,ink,3);
                        if(h===9)shape('M'+(x-7)+' '+y+'q-1 -11 8 -8t0 11',null,shade,3);
                        oval(x-4,y-6,r*.42,r*.32,light,null);
                    }else{
                        const long=i<2||(!profile&&i>8)||back||(h===15&&i%3===0);
                        const count=long?(h===11?8:h===7?6:h===15&&i>=2&&i<=8?3:4):2;
                        for(let j=0;j<count;j++){
                            const bx=x+(j%2?2:-2)+sway*j/7,by=y+j*11;
                            oval(bx,by,9,10,j===count-1&&long&&h!==15?'#f5bb52':hair,ink,2);
                            shape('M'+(bx-4)+' '+by+'l6 -4',null,light,2)
                        }
                    }
                }
            }else if(h===19){
                // Swept plasma locks with a gold rim and a bright central part.
                const flame=gradient(0,-15,0,78,'#fff2ae','#6affed','#17b6b8','#083449');
                shape('M59 91Q38 58 50 22L70 37Q60 12 89 0L94 23Q112 9 143 -13Q136 7 157 18L165 1Q189 18 181 38L202 18Q216 55 190 88L171 52Q148 48 129 61Q103 43 78 59Z',flame);
                for(const [x,y,a,k] of [[79,61,-.87,.78],[99,52,-.56,.79],[118,54,-.28,.85],[174,59,.75,.82],[151,53,.48,.73],[130,61,.09,1]]){
                    c.save();c.translate(x,y);c.rotate(a+.035*Math.sin(4*t+x));c.scale(k,k);
                    shape('M0 0Q-34 -32 14 -72Q9 -57 17 -44Q26 -31 0 0Z',gradient(0,-72,0,74,'#fff9cc','#8afdeb','#16babb','#126075'),'#134455',2);
                    shape('M-5 -9Q-26 -36 14 -72Q-7 -40 -5 -9Z','#ffe292',null);
                    shape('M3 -14Q14 -40 7 -48Q23 -32 3 -14Z','#e4ffeb',null);c.restore()
                }
            }else if(h>=16){
                const glow=h===16?'#82faff':h===17?'#ff9236':pulse;
                for(let i=0;i<7;i++){
                    c.save();c.translate(67+i*20,46+Math.abs(3-i)*4);
                    c.rotate((i-3)*.17+.05*Math.sin(t*4+i));
                    shape(h===17?'M-16 5Q-22 -15 3 -45Q-2 -25 11 -30Q25 0 12 8Z':h===18?'M-19 2Q-1 -35 35 -33Q8 -9 10 10Z':'M-15 0L-9 -29L5 -48L13 -13L10 7Z',gradient(0,-46,0,52,glow,hair,ink),ink,3);
                    shape('M4 -43L2 -17L-10 -3Z',light,null);c.restore()
                }
            }else{
                if(h===5||h===12){
                    oval(profile?59:128,profile?41:9,26,23,gloss);
                    if(h===5&&(profile||back))shape('M61 30Q10 42 32 '+(126+sway)+'L57 108Q36 62 75 50Z',gloss)
                }
                if(h===13)shape('M64 52L39 126L54 115L63 134L83 83Z',gloss);
                const cut=new Path2D(h===13?'M58 89Q36 29 91 26Q128 1 185 29L205 55L165 47L174 60L123 46L85 57Z':h===12?'M55 71Q36 25 124 14Q216 19 199 71L174 48L128 61L74 48Z':h===3?'M59 78Q45 21 108 22Q155 17 178 -2Q217 18 186 60L176 45Q139 73 79 48Z':h===6?'M57 78Q29 26 91 19Q155 -12 190 13Q226 49 165 56L78 51Z':h===14?'M55 81L58 13Q128 4 198 13L200 79L174 48H80Z':cuts[({5:4,12:6,13:2})[h]||h]);
                shape(cut,gloss);c.save();c.clip(cut);
                for(let i=0;i<10;i++)shape('M'+(48+i*14)+' 67q-4 -29 26 -47',null,i%3?shade:light,2);
                shape('M56 44Q113 17 173 22Q102 29 56 44',light,null);
                if(h===4)shape('M59 57L98 32M59 67L96 42',null,skin,4);
                c.restore()
            }
            c.restore()
        }
        if(hat&&(part==='all'||part==='hat')){
            const color=['',trim,'#e73737','#145a81','#00bc96','#842638','#d49b54','#21263d','#9ae4ff','#ffbf37','#c4a2ff','#ec4566',pulse,gold][hat];
            const fabric=gradient(0,6,0,51,color,color,ink);
            if(cap){
                shape('M51 56Q49 8 126 6Q207 6 205 56Z',fabric);
                shape('M130 8Q165 11 167 53',null,shade,3);
                if(hat===3){oval(128,6,14,13,color);box(48,40,160,22,color,8,ink);for(let i=0;i<15;i++)box(56+i*10,42,3,17,shade)}
                if(hat===5)oval(112,29,81,25,fabric);
                if(hat===6)shape('M57 40H201L224 63Q128 51 32 63Z',color);
            }
            if([1,4,8].includes(hat))box(52,39,152,19,color,7,ink);
            if((hat===2||hat===4)&&!back)shape(profile||side?'M127 47Q217 38 230 56L153 61Z':'M60 51Q128 35 196 51L180 61Q128 54 76 61Z',color);
            if(hat===7){
                shape('M55 88Q37 -8 129 1Q209 2 202 89',null,ink,13);
                for(const x of profile?[88]:[55,201]){box(x-16,66,32,46,color,13,ink);oval(x,88,10,14,trim)}
            }
            if(hat===9||hat===8){
                shape('M62 52L51 7L91 30L128 -4L166 30L203 7L194 52Z',fabric);
                for(let i=0;i<5;i++)oval(78+i*25,42,5,6,i===2?'#ed315b':white,ink,2)
            }
            if(hat===11)for(const a of [-1,1]){
                c.save();c.translate(128,0);c.scale(a,1);
                shape('M41 45Q106 53 90 -6Q80 15 47 13Z',fabric);c.restore()
            }
            if(hat===13){
                const show=crownAlpha(pose.frame||0);
                if(show>0){
                    c.save();c.globalAlpha=show;c.translate(128,-14+2*Math.sin(t*2.4)-(1-show)*30);
                    c.shadowColor=gold;c.shadowBlur=12;
                    oval(0,0,80,15,null,ink,9);oval(0,0,80,15,null,gold,4.5);
                    for(let i=0;i<9;i++){const a2=Math.PI*(.15+i*.0875);const x=-Math.cos(a2)*80,y=Math.sin(a2)*15;
                        shape('M'+(x-4)+' '+(y-2)+'L'+x+' '+(y-13-(i%2?0:5))+'L'+(x+4)+' '+(y-2)+'Z',gold,null)}
                    c.shadowBlur=0;sun(c,0,12,9,14);
                    c.restore()
                }
            }
            if(hat===10||hat===12){
                c.save();c.translate(128,-11+2*Math.sin(t*3));c.rotate(.09);
                oval(0,0,74,13,null,ink,11);oval(0,0,74,13,null,color,6);
                if(hat===12)oval(0,0,57,8,null,color,2);
                for(let i=0;i<6;i++)oval(78*Math.cos(t+i),17*Math.sin(t+i),5,5,color,ink,2);
                c.restore()
            }
        }
        if(part==='all'){
            const key=c.createLinearGradient(57,0,200,0);
            key.addColorStop(0,'#ffdb901f');key.addColorStop(.56,'#0f1d3200');key.addColorStop(1,'#11142688');
            c.globalCompositeOperation='source-atop';
            c.beginPath();c.ellipse(128,88,66,60,0,0,7);c.fillStyle=key;c.fill()
        }
        if(deusKick){
            c.save();c.setTransform(base);c.globalCompositeOperation='source-over';
            aura(c,deusKick,'front');
            const [hip,knee]=leg(deusKick),angle=hip+knee;
            burst(c,148-41*Math.sin(hip)-43*Math.sin(angle)+16*Math.cos(angle),159+41*Math.cos(hip)+43*Math.cos(angle)+16*Math.sin(angle),deusKick);
            c.restore()
        }
        c.restore();c.restore()
    }
    function canvas(s,view='front',part='all',size=512,pose={}){
        const el=document.createElement('canvas');el.width=el.height=size;
        const c=el.getContext('2d');
        const [x,y,w]=({hat:[18,-64,220],shorts:[69,145,118],skin:[34,0,188],gaze:[48,16,160],body:[34,5,188],hair:[6,-62,244],eyes:[52,19,152],mouth:[82,80,92],clothes:[46,103,164],shoes:[66,162,124]})[part]||[0,0,256];
        c.save();c.scale(size/w,size/w);c.translate(-x,-y);api.paint(c,s,part==='hair'&&s.hair===10?'side':view,pose,part);c.restore();return el
    }
    const api={paint,canvas,foot,palette,boots,lips,shortsTone,irisTone,crownAlpha,sun,aura,burst};
    return api
})();
