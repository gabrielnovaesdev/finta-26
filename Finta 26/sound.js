// Stadium bus. One reusable noise buffer, short envelopes, no network or autoplay.
const AudioSynth=(()=>{
    let ctx,bus,noise,crowd,last=0;
    let enabled=localStorage.getItem('finta26.sound')!=='off';
    const control=document.getElementById('sound');
    function sync(){
        control.textContent=enabled?'SOM LIGADO':'SOM DESLIGADO';
        control.setAttribute('aria-pressed',enabled);
        if(bus)bus.gain.setTargetAtTime(enabled&&!document.hidden ? .64:0,ctx.currentTime,.02);
    }
    function init(){
        if(!enabled||!window.AudioContext)return;
        if(!ctx){
            ctx=new AudioContext();
            bus=ctx.createGain();const limiter=ctx.createDynamicsCompressor();
            bus.connect(limiter).connect(ctx.destination);
            noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
            const data=noise.getChannelData(0);
            for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
            crowd=ctx.createGain();crowd.gain.value=.065;
            const hum=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
            hum.buffer=noise;hum.loop=true;filter.type='bandpass';filter.frequency.value=620;filter.Q.value=1.6;
            hum.connect(filter).connect(crowd).connect(bus);hum.start();
            const swell=ctx.createOscillator(),depth=ctx.createGain();
            swell.frequency.value=.24;depth.gain.value=.025;swell.connect(depth).connect(crowd.gain);swell.start();sync();
        }
        if(ctx.state==='suspended')ctx.resume();
    }
    function sound(hz,end,duration,volume,delay=0,type='sine',attack=.006){
        const t=ctx.currentTime+delay,g=ctx.createGain();
        let src,osc;
        if(type==='noise'){
            src=ctx.createBufferSource();src.buffer=noise;
            osc=ctx.createBiquadFilter();osc.type='bandpass';osc.Q.value=.85;src.connect(osc);
        }else{osc=src=ctx.createOscillator();osc.type=type}
        osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
        g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+attack);
        g.gain.exponentialRampToValueAtTime(.0001,t+duration);
        osc.connect(g).connect(bus);src.start(t);src.stop(t+duration+.01);
    }
    function play(id,level=1){
        if(!enabled||!ctx||document.hidden)return;
        if(id==='hover'){if(ctx.currentTime-last<.1)return;last=ctx.currentTime;sound(1050,520,.16,.09,0,'noise')}
        if(id==='tap'||id==='hit'){
            const hard=id==='hit';
            sound(190,hard?47:81,hard ? .29 : .125,hard ? .8 : .36);
            sound(2600,300,.12,hard ? .4 : .16,0,'noise');
            if(hard)sound(330,118,.15,.23,.015,'triangle');
        }
        if(id==='bounce'){
            sound(126,57,.19,.38*level);sound(1350,270,.075,.2*level,0,'noise')
        }
        if(id==='jump')sound(310,910,.21,.095,0,'noise',.04);
        if(id==='air')sound(430,2200,.135,.18,0,'noise',.05);
        if(id==='count')sound(490,470,.16,.2);
        if(id==='back')sound(300,124,.2,.17,0,'triangle');
        if(['save','random','power'].includes(id)){
            const notes={save:[392,587],random:[330,440,554],power:[494,740,988,1480]}[id];
            notes.forEach((n,i)=>sound(n,n,.32,.15,i*.057,'triangle'));
        }
        if(id==='goal'||id==='start'){
            const goal=id==='goal';
            sound(580,970,goal?2.7:1.5,.66,0,'noise',.21);
            sound(1360,950,1.8,.25,.17,'noise',.27);
            if(goal)[196,294,392,494].forEach((n,i)=>sound(n*.97,n,1.28,.22,i*.092,'triangle',.06));
            else for(const n of [1830,1860])sound(n,2070,.47,.075,.015);
        }
    }
    window.addEventListener('DOMContentLoaded',()=>{
        if(SLICE)return; // audio.js takes over
        sync();
        control.addEventListener('click',()=>{
            enabled=!enabled;localStorage.setItem('finta26.sound',enabled?'on':'off');init();sync();play('save');
        });
        for(const ev of ['pointerdown','keydown'])document.addEventListener(ev,init,true);
        document.addEventListener('pointerover',e=>{if(e.target.closest('button'))play('hover')});
        document.addEventListener('visibilitychange',sync);
    });
    return {init,play,playKick:()=>play('air'),playGoalSFX:()=>play('goal')};
})();
