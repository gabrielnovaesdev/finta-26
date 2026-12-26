// Run with node tests/publicado.cjs. Without ?fatia=1 the game must stay the published one. Whole matches are played
// twice, by the files of the published commit and by the files here, with the same keys, clock and random numbers.
// Every drawing call, every audio node, every saved value and the state of the match must be equal in each frame.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {execFileSync,fork}=require('node:child_process');
const PUBLISHED='b135a6f',root=path.join(__dirname,'..');
const MATCHES=[[0,'easy'],[1,'normal'],[2,'pro']];

function play(old,map,level){
    const read=file=>old?execFileSync('git',['show',PUBLISHED+':./'+file],{cwd:root,encoding:'utf8',maxBuffer:1e8}):fs.readFileSync(path.join(root,file),'utf8');
    let log=[],now=0,seed=7;
    const say=(...a)=>log.push(a.map(x=>x===null||typeof x!=='object'?typeof x==='number'?+x.toFixed(6):String(x):Array.isArray(x)?x.join():'{}').join(' '));
    const recorder=tag=>new Proxy({},{
        get:(t,k)=>k in t?t[k]:k==='canvas'?{width:1120,height:630}:k==='getTransform'?()=>({a:1,b:0,c:0,d:1,e:0,f:0}):
            (...a)=>{say(tag,k,...a);return /Gradient|Pattern/.test(k)?{addColorStop:(o,c)=>say('stop',o,c)}:k==='measureText'?{width:10}:k==='getImageData'?{data:[]}:undefined},
        set:(t,k,v)=>{if(v===null||typeof v!=='object')say(tag,k,'=',v);t[k]=v;return true}});
    const param=name=>{let v=0;return {get value(){return v},set value(x){v=x;say('audio',name,'=',x)},...Object.fromEntries(['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','setTargetAtTime'].map(k=>[k,(...a)=>say('audio',name,k,...a)]))}};
    class AudioContext{
        constructor(){this.sampleRate=100;this.state='running';this.destination={}}
        get currentTime(){return now/1000}
        createBuffer(){const data=new Float32Array(300);return {getChannelData:()=>data}}
        resume(){}
    }
    for(const kind of ['Gain','DynamicsCompressor','BufferSource','BiquadFilter','Oscillator','WaveShaper','StereoPanner'])AudioContext.prototype['create'+kind]=()=>{
        say('audio',kind);
        const node={connect(to){say('audio connect');return to},start:(...a)=>say('audio start',...a),stop:(...a)=>say('audio stop',...a)};
        for(const p of ['gain','frequency','Q','detune','pan'])node[p]=param(p);
        return new Proxy(node,{set(t,k,v){say('audio set',k,typeof v==='object'?'{}':v);t[k]=v;return true}});
    };
    const els={},el=id=>els[id]||=({id,animate(){},addEventListener(){},append(){},prepend(){},after(){},before(){},remove(){},replaceChildren(){},setAttribute(){},removeAttribute(){},focus(){},querySelector:()=>el(id+'>'),querySelectorAll:()=>[],
        style:{setProperty(){}},dataset:{},children:[],width:1120,height:630,clientWidth:1120,getContext(){return this.pen||=recorder('draw')},classList:{remove(){},add(){},toggle(){},contains:()=>false},
        value:id==='map-choice'?String(map):id==='game-time-select'?'60':'',play:()=>Promise.resolve()});
    let frames=[],timers=[];
    const later=(run,ms,every)=>{const t={run,at:now+(ms||0),every:every&&ms};timers.push(t);return t},cancel=t=>{timers=timers.filter(x=>x!==t)};
    const math=Object.create(Math,{random:{value:()=>(seed=seed*16807%2147483647)/2147483647}});
    const context={Math:math,location:{search:''},URLSearchParams,console,performance:{now:()=>now},Date:{now:()=>12345},AudioContext,
        document:{hidden:false,getElementById:el,querySelector:s=>el('?'+s),querySelectorAll:()=>[],addEventListener(){},createElement:tag=>({...el('new '+tag),pen:recorder('draw')}),body:el('body'),head:el('head'),documentElement:el('html')},
        localStorage:{getItem:()=>null,setItem:(k,v)=>say('save',k,v),removeItem:k=>say('forget',k)},
        reducedMotion:{matches:false},matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},scrollTo(){},
        Path2D:function(d){say('path',d);return recorder('path')},Image:function(){return el('img')},
        MutationObserver:class{observe(){}},ResizeObserver:class{observe(){}},
        requestAnimationFrame:run=>frames.push(run),cancelAnimationFrame(){frames=[]},
        setInterval:(run,ms)=>later(run,ms,true),clearInterval:cancel,setTimeout:(run,ms)=>later(run,ms),clearTimeout:cancel};
    context.window=context;
    vm.createContext(context);
    const run=code=>vm.runInContext(code,context);
    const files=[...read('index.html').matchAll(/<script src="([^":]+\.js)"/g)].map(m=>m[1]);
    run(files.map(read).join('\n;'));
    // What the new files prepare while loading is theirs; from the kick-off on nothing may differ.
    log=[];seed=7;
    run(`gameCanvas=document.getElementById('game-canvas');gameCtx=gameCanvas.getContext('2d');AudioSynth.init();soccerState.difficulty='${level}';startHeadSoccerGame()`);
    const out=[];let lines=0,audio=0;
    for(let n=1;run('soccerState.active')&&n<4800;n++){
        now+=1000/60;
        for(const t of [...timers])if(t.at<=now&&timers.includes(t)){if(t.every)t.at+=t.every;else cancel(t);t.run()}
        run(`keys={};if(${n}%170<105)keys.KeyD=true;else if(${n}%170<150)keys.KeyA=true;if(${n}%47===0)bufferJump();if(${n}%31===0)triggerKick('player')`);
        for(const f of frames.splice(0))f(now);
        say(run('JSON.stringify([soccerState.ball,soccerState.player.x,soccerState.player.y,soccerState.bot.x,soccerState.bot.y,soccerState.playerScore,soccerState.botScore,soccerState.timer,Powers.state.bars])'));
        lines+=log.length;audio+=log.filter(l=>l.startsWith('audio')).length;
        out.push(crypto.createHash('sha1').update(log.join('\n')).digest('base64'));
        if(n===+process.env.FRAME)fs.writeFileSync(process.env.DUMP+(old?'.published':'.here'),log.join('\n'));
        log=[];
    }
    return {out,lines,audio,score:run("soccerState.playerScore+' x '+soccerState.botScore"),place:run('maps[currentMapIndex].name')};
}
if(process.send)process.on('message',([old,map,level])=>process.send(play(old,map,level),()=>process.exit()));
else(async()=>{
    const game=(old,map,level)=>new Promise((done,fail)=>{const child=fork(__filename);child.once('message',done);child.once('error',fail);child.once('exit',code=>code&&fail(Error('exit '+code)));child.send([old,map,level])});
    await Promise.all(MATCHES.map(async([map,level])=>{
        const [a,b]=await Promise.all([game(true,map,level),game(false,map,level)]);
        const at=a.out.findIndex((x,i)=>x!==b.out[i]);
        if(at>=0||a.out.length!==b.out.length){console.log(`FAIL ${a.place}: frame ${at+1} differs`);process.exitCode=1;return}
        console.log(`PASS ${a.place}, ${level}, ${a.score}: ${a.out.length} frames, ${a.lines} calls (${a.audio} of audio) equal to ${PUBLISHED}`);
    }));
})();
