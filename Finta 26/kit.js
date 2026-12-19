// Original vector kit. All poses use the same 256-unit skeleton.
const Kit = (() => {
    const ink='#0c142e', white='#fffdf1', skin='#f6ad72';
    const palette=[
        ['#e9eefb','#6c7da4','#273855'],
        ['#ffda27','#008760','#1247be'],['#f9fdff','#62c9ff','#162647'],
        ['#2345bd','#ffffff','#ed3348'],['#dc2046','#08765a','#ffc947'],
        ['#fffdfa','#e93549','#172950'],['#ea242f','#ffbd21','#192764'],
        ['#6cd4ff','#ffffff','#10182c'],['#f7faff','#e53447','#193eae'],
        ['#142e61','#fa414d','#f2f6ff'],['#029765','#99224b','#f2f4df']
    ];
    const boots=['#45516c','#ffc832','#182138','#ff3f9d','#a7ed21','#2874ff','#ff6926','#b1c8dd','#8f5af7','#faf8ef','#ff373b'];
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
    function paint(c,s,view='front',pose={},part='all'){
        c.save();
        c.lineJoin=c.lineCap='round';
        const back=view==='back', profile=view==='side', side=profile||view==='play', dir=side?1:0;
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
        const stride=pose.stride||0, kick=pose.kick||0, jump=pose.jump||0;
        if(part==='all'||part==='shoes'){
            for(const a of [-1,1]){
                c.save();
                c.translate(128+a*20,202);
                const lift=a>0?kick:0;
                c.rotate((side?-1:1)*a*stride*.76-lift*1.36+a*jump*.48);
                if(!side)c.scale(a,1);
                box(-9,0,18,38,white,7,ink,4);box(-8,17,16,5,trim);
                const boot=boots[s.shoes]||boots[0];
                shape('M-13 32L1 28Q9 27 15 33L26 36Q35 39 30 47H-11Q-16 42 -13 32Z',boot);
                shape('M-11 42Q9 45 31 41L30 47H-11Z',ink,null);
                box(-7,46,6,5,ink,1);box(18,46,6,5,ink,1);
                shape('M-7 35L0 39L14 35',null,white,3);
                shape('M7 31L5 34M13 33L11 36',null,ink,1.7);
                c.restore()
            }
        }
        c.translate(0,(pose.bob||0)-Math.abs(stride)*3);
        if(part==='all'||part==='clothes'){
            for(const a of [-1,1]){
                c.save();c.translate(128+a*32,155);c.scale(a,1);c.rotate(.25*stride*a-.5*jump-1.65*(pose.cheer||0));
                shape('M-8 5L15 0L29 29Q36 46 21 49Q10 50 8 39Z',skin);
                shape('M9 35L28 27L31 34L11 42Z',white,ink,2);
                shape('M-13 -10L12 -5L26 18L0 29L-10 16Z',main);
                shape('M1 22L22 13L25 18L1 28Z',trim,null);
                c.restore()
            }
            shape('M90 185H166L172 218L135 220L128 209L122 220L84 217Z',shorts);
            shape('M96 191L91 215M160 191L165 215',null,main,5);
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
            shape('M89 143L109 198H85M169 141L148 200H170',shade,null);
            shape('M92 190Q128 199 165 190',null,trim,4);
            shape('M108 138Q128 176 148 138',null,trim,7);
            c.restore();
            if(!back){shape('M142 158H155V167L148 172L142 167Z',shorts,white,1.6);oval(148,164,3,3,main,null)}
            c.save();
            if(c.getTransform().a<0){c.translate(256,0);c.scale(-1,1)}
            c.fillStyle=white;c.font='900 '+(back?37:22)+'px Arial';c.textAlign='center';
            c.lineWidth=3;c.strokeStyle=ink;c.strokeText('10',128,189);c.fillText('10',128,189);
            c.restore();
        }
        if(part==='clothes'||part==='shoes'){c.restore();return}
        c.save();c.translate(128,137);c.rotate(pose.tilt||0);c.translate(-128,-137);
        if(part==='all'||part==='body'){
            if(!profile)for(const a of [-1,1]){oval(128+a*66,98,15,18,skin);oval(128+a*69,99,5,8,'#cd694e',null)}
            shape('M60 87Q60 23 127 24Q195 23 196 87L194 110Q191 149 129 151Q66 150 62 111Z',skin);
            shape('M64 81Q78 136 137 137Q179 137 193 110Q185 150 127 149Q66 147 64 105Z','#d67450',null);
            oval(136,129,12,3,'#ffd898',null);
            if(profile){
                oval(112,97,15,19,skin);oval(111,99,6,9,'#cd694e',null);
                shape('M192 88Q218 106 191 110',skin);
            }
        }
        c.translate(dir*14,0);
        if(!back&&(part==='body'||part==='all')){
            for(const a of profile?[1]:[-1,1]){
                const x=profile?151:128+a*(side?29:34);
                if(pose.blink)shape('M'+(x-10)+' 94q10 -9 20 0',null,ink,5);
                else {
                    oval(x,92,12,17,white,ink,3);
                    oval(x+3,94,8,14,ink,null);oval(x+5,88,3,4,white,null);
                }
                shape('M'+(x-13)+' '+(69+a*4)+'l26 '+(-a*8),null,ink,5);
                if(s.body){
                    c.save();c.translate(profile?129:x+a*6,115);c.rotate(-a*.12);
                    box(-12,-5,24,11,p1,2,ink,1.4);
                    box(-12,-1,24,4,p2);box(-12,3,24,3,p3);
                    if([3,4,10].includes(s.body)){box(-12,-5,8,11,p2);box(-4,-5,8,11,p1);box(4,-5,8,11,p3)}
                    c.restore()
                }
            }
        }
        if(!back&&s.mouth&&(part==='all'||part==='mouth')){
            c.save();
            if(profile){c.translate(78,0);c.scale(.68,1)}
            const lips=['','M106 117Q128 126 150 114Q129 151 106 117Z','M111 126Q131 133 147 117','M114 123Q125 113 143 125Q131 143 114 123','M110 130Q128 114 146 130','M111 119L146 121L141 130L115 131Z','M114 125Q134 140 144 124','M109 116Q129 122 147 116Q132 155 109 116Z','M110 128L147 119','M111 124Q115 118 128 124T147 122','M117 115Q140 111 139 126Q120 145 117 115Z'];
            shape(lips[s.mouth]||lips[1],[1,3,5,7,10].includes(s.mouth)?(s.mouth===7?ink:white):null,ink,3.5);
            if([7,10].includes(s.mouth))oval(129,130,6,3,'#ff566b',null)
            c.restore();
        }
        if(!back&&s.eyes&&(part==='all'||part==='eyes')){
            const n=s.eyes,col=boots[n]||ink;
            shape(profile?'M100 85H179':'M68 85H188',null,ink,7);
            for(const a of profile?[1]:[-1,1]){
                c.save();c.translate(profile?152:128+a*(side?28:32),91);c.scale(a,1);
                if(n%3===0)oval(0,0,24,21,ink,col,5);
                else if(n%3===1)shape('M-28 -13H28L22 7Q19 17 -11 14Q-23 15 -28 -13Z',ink,col,4);
                else box(-25,-16,51,34,ink,8,col,5);
                shape('M-18 6L-5 -10H6L-9 6ZM-4 7L12 -10H16L1 7Z',light,null);
                shape('M-20 -9H18',null,white,2);
                c.restore()
            }
        }
        c.translate(-dir*14,0);
        if(s.hair&&(part==='hair'||part==='all')){
            const cut=new Path2D(cuts[s.hair]||cuts[1]);
            if(back){oval(128,79,70,64,hair);shape('M66 80Q122 144 190 80L184 117Q132 161 71 119Z',shade,null)}
            shape(cut,hair);c.save();c.clip(cut);
            shape('M52 41Q131 79 200 24L192 92L135 86L53 106Z',shade,null);
            shape('M67 40Q96 14 136 26L115 31L154 28Q106 49 67 40',light,null);
            for(let j=0;j<4;j++)shape('M'+(86+j*26)+' 65q19 -5 26 -26',null,shade,3);
            c.restore()
        }
        c.restore();c.restore()
    }
    function canvas(s,view='front',part='all',size=512,pose={}){
        const el=document.createElement('canvas');el.width=el.height=size;
        const c=el.getContext('2d');
        const [x,y,w]=({body:[34,5,188],hair:[35,-39,186],eyes:[52,19,152],mouth:[82,80,92],clothes:[46,103,164],shoes:[66,162,124]})[part]||[0,0,256];
        c.scale(size/w,size/w);c.translate(-x,-y);paint(c,s,view,pose,part);return el
    }
    return {paint,canvas}
})();
