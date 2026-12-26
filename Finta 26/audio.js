// Sound of the slice: everything is synthesised here, no samples. Each event of the match has its own material:
// leather for the kick, bone for the header, steel for the frame, glass for powers, voices for the goal.
const Sound = (() => {
    const KEY = 'finta26-som', OLD = 'finta26.sound';
    const whole = n => Number.isFinite(n) && n >= 0 && n <= 1;
    const prefs = { volume: .8, crowd: .6, muted: false };
    function load() {
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
        for (const k of ['volume', 'crowd']) if (whole(saved?.[k])) prefs[k] = saved[k];
        // The on/off choice belongs to both versions of the game.
        try { prefs.muted = localStorage.getItem(OLD) === 'off'; } catch {}
    }
    function save() {
        try {
            localStorage.setItem(KEY, JSON.stringify({ volume: prefs.volume, crowd: prefs.crowd }));
            localStorage.setItem(OLD, prefs.muted ? 'off' : 'on');
        } catch {}
    }

    // ---- Voices. They only need a context and an output, so they can also be rendered offline and measured.
    function studio(ctx, out) {
        const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), data = noise.getChannelData(0);
        let seed = 9241;
        for (let i = 0; i < data.length; i++) data[i] = (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
        // hold keeps the level before it falls: a crowd sustains, an impact does not.
        function envelope(t, volume, attack, length, hold = 0) {
            const g = ctx.createGain();
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(volume, t + attack);
            if (hold) g.gain.setValueAtTime(volume, t + attack + hold);
            g.gain.exponentialRampToValueAtTime(.0001, t + length);
            g.connect(out);
            return g;
        }
        // hz to end over the length; type is an oscillator shape.
        function tone(hz, end, length, volume, { at = 0, type = 'sine', attack = .004, hold = 0 } = {}) {
            const t = ctx.currentTime + at, o = ctx.createOscillator();
            o.type = type;
            o.frequency.setValueAtTime(hz, t);
            o.frequency.exponentialRampToValueAtTime(end, t + length);
            o.connect(envelope(t, volume, attack, length, hold));
            o.start(t); o.stop(t + length + .02);
            return o;
        }
        function air(hz, end, length, volume, { at = 0, q = .9, attack = .003, filter = 'bandpass', hold = 0 } = {}) {
            const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
            s.buffer = noise; f.type = filter; f.Q.value = q;
            f.frequency.setValueAtTime(hz, t);
            f.frequency.exponentialRampToValueAtTime(end, t + length);
            s.connect(f).connect(envelope(t, volume, attack, length, hold));
            s.start(t, (at * 7.3 + hz * .001) % 2); s.stop(t + length + .02);
        }
        // Many throats on a vowel: three filtered bands of noise plus a few detuned voices.
        function voices(base, end, length, volume, formants, { at = 0, attack = .16, hold = .5 } = {}) {
            for (const [hz, gain] of formants) air(hz, hz * end / base, length, volume * gain, { at, q: 2.6, attack, hold });
            for (const d of [-7, 0, 5, 12]) tone(base + d, end + d * .8, length, volume * .03, { at, type: 'sawtooth', attack, hold });
        }
        const whistle = (at, length) => {
            const t = ctx.currentTime + at, lfo = ctx.createOscillator(), depth = ctx.createGain();
            lfo.frequency.value = 34; depth.gain.value = 95; lfo.connect(depth);
            for (const hz of [2180, 2320]) depth.connect(tone(hz, hz * 1.01, length, .07, { at, type: 'triangle', attack: .012 }).frequency);
            air(2300, 2350, length, .05, { at, q: 7, attack: .01 });
            lfo.start(t); lfo.stop(t + length + .02);
        };
        const notes = (list, step, length, volume, type = 'triangle', from = 0) => list.forEach((hz, i) => tone(hz, hz, length, volume, { at: from + i * step, type }));
        const BANK = {
            // Interface: short, dry and quiet, always above the crowd band.
            hover: () => air(3800, 3300, .03, .05, { q: 3 }),
            tap: () => { tone(620, 540, .05, .12, { type: 'triangle', attack: .002 }); air(3000, 2200, .022, .09, { q: 2 }); },
            back: () => { tone(440, 300, .09, .13, { type: 'triangle' }); },
            save: () => notes([523, 784], .07, .2, .13),
            random: () => notes([440, 587, 494], .05, .12, .11),
            count: () => tone(392, 388, .15, .22, { type: 'triangle' }),
            tick: () => { tone(880, 860, .07, .14, { type: 'square' }); },
            // Match.
            start: () => whistle(0, .5),
            end: () => { whistle(0, .22); whistle(.32, .22); whistle(.64, .75); },
            // The slap carries the kick on a phone, where the low thump does not exist.
            hit: v => { tone(172, 46, .24, .5 * v); tone(540, 170, .12, .6 * v, { type: 'triangle', attack: .001 }); air(2400, 800, .15, 1.7 * v, { q: .5, attack: .001 }); },
            header: v => { tone(330, 236, .15, .5 * v, { attack: .002 }); tone(742, 560, .09, .3 * v, { type: 'triangle', attack: .001 }); air(900, 600, .05, .3 * v, { q: 1.2 }); },
            body: v => { tone(124, 78, .14, .34 * v); air(420, 210, .16, .7 * v, { filter: 'lowpass', attack: .006 }); },
            post: v => { for (const [hz, len, g] of [[466, .95, .2], [1109, .7, .17], [1723, .5, .12], [2611, .32, .09], [3907, .16, .06]]) tone(hz, hz * .998, len, g * v, { attack: .001 }); air(4200, 2600, .02, .3 * v, { q: 1 }); },
            deck: v => { tone(286, 214, .17, .42 * v, { type: 'triangle', attack: .001 }); tone(655, 610, .12, .22 * v); air(900, 500, .04, .2 * v, { q: 1.2 }); },
            bounce: v => { tone(104, 58, .13, .26 * v); air(1500, 420, .12, .42 * v, { q: .5 }); },
            jump: () => air(420, 1100, .2, .2, { q: 1.1, attack: .04 }),
            air: () => air(700, 2400, .2, .42, { q: 1.6, attack: .045 }),
            barrier: v => { const o = tone(1320, 330, .26, .16 * v, { type: 'sawtooth' }); tone(1980, 495, .2, .1 * v, { type: 'square' }); o.detune.setValueAtTime(40, ctx.currentTime); },
            power: () => { notes([659, 988, 1319, 1976], .055, .34, .12, 'sine'); air(5200, 7800, .4, .06, { q: 4, attack: .12 }); },
            stolen: () => { notes([740, 622, 466], .075, .3, .12, 'sine'); air(3000, 900, .34, .06, { q: 4, attack: .05 }); },
            goal: () => {
                voices(210, 262, 3.1, .85, [[720, 1], [1150, .75], [2500, .3]], { hold: 1.1 });
                notes([262, 392, 523, 659], .09, 1.1, .1, 'sawtooth'); tone(98, 60, .4, .2);
            },
            conceded: () => { voices(196, 138, 2.1, .7, [[430, 1], [760, .5]], { attack: .1, hold: .35 }); notes([294, 220], .2, .7, .16); },
            // The result comes after the final whistle.
            win: () => notes([392, 523, 659, 784, 1047], .1, .42, .14, 'triangle', 1.45),
            loss: () => notes([392, 349, 294], .17, .42, .13, 'triangle', 1.45),
            draw: () => notes([392, 440, 392], .15, .32, .12, 'triangle', 1.45),
            level: () => { notes([784, 988, 1175, 1568], .08, .5, .12, 'sine'); }
        };
        return { BANK, noise };
    }

    // ---- Live engine
    // One impact makes one sound: a ball resting on a bar or a shoulder touches it on every tick.
    const GAP = { hover: .08, header: .09, body: .14, post: .09, deck: .12, bounce: .06, barrier: .1 };
    const last = {};
    let ctx, master, effects, crowd, hum, bank;
    const audible = () => !prefs.muted && !document.hidden;
    const LOUD = .9;
    function sync() {
        if (!ctx) return;
        const t = ctx.currentTime;
        // Squared: the slider then follows what the ear calls half as loud.
        master.gain.setTargetAtTime(audible() ? LOUD * prefs.volume ** 2 : 0, t, .02);
        crowd.gain.setTargetAtTime(prefs.crowd ** 2, t, .05);
    }
    function init() {
        if (prefs.muted || !window.AudioContext) return;
        if (!ctx) {
            ctx = new AudioContext();
            master = ctx.createGain(); effects = ctx.createGain(); crowd = ctx.createGain(); hum = ctx.createGain();
            master.gain.value = 0; hum.gain.value = .05;
            const limiter = ctx.createDynamicsCompressor();
            limiter.threshold.value = -10; limiter.ratio.value = 8; limiter.attack.value = .002; limiter.release.value = .16;
            effects.connect(master); crowd.connect(master); master.connect(limiter).connect(ctx.destination);
            const room = studio(ctx, effects);
            bank = room.BANK;
            // The stands: two bands of the same noise. excite() raises them when the ball is near a goal.
            for (const [hz, q, rate] of [[430, 1.1, .82], [980, 1.5, 1]]) {
                const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
                s.buffer = room.noise; s.loop = true; s.playbackRate.value = rate; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q;
                s.connect(f).connect(hum); s.start();
            }
            const swell = ctx.createOscillator(), depth = ctx.createGain();
            swell.frequency.value = .17; depth.gain.value = .012; swell.connect(depth).connect(hum.gain); swell.start();
            hum.connect(crowd);
        }
        sync();
        if (ctx.state === 'suspended') ctx.resume();
    }
    function play(id, level = 1) {
        if (!ctx || !audible() || !bank[id]) return;
        const t = ctx.currentTime;
        if (GAP[id] && t - (last[id] ?? -1) < GAP[id]) return;
        last[id] = t;
        bank[id](Math.max(.15, Math.min(1, level)));
    }
    let mood = 0, moodAt = 0;
    // 0 is an empty night, 1 is a ball on the goal line.
    function excite(value) {
        if (!ctx) return;
        const t = ctx.currentTime;
        if (Math.abs(value - mood) < .04 || t - moodAt < .15) return;
        mood = value; moodAt = t;
        hum.gain.setTargetAtTime(.05 + .17 * value, t, value > .5 ? .18 : .6);
    }
    function follow({ ball, active }, live) {
        if (!live) return excite(active ? .3 : .1);
        const near = Math.abs(ball.x - 560) / 490, toward = Math.max(0, ball.vx * Math.sign(ball.x - 560)) / 14;
        excite(Math.min(1, .2 + .55 * near ** 3 + .35 * near * toward));
    }

    function set(change) {
        Object.assign(prefs, change);
        save();
        if (!prefs.muted) init();
        sync();
        for (const draw of panels) draw();
    }

    // ---- Controls. The same small panel lives in the hub and in the pause.
    const panels = [];
    function panel() {
        const make = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; };
        const box = make('div'), draws = [];
        box.className = 'sound-panel';
        const mute = make('button');
        mute.type = 'button'; mute.className = 'sound-mute';
        mute.addEventListener('click', () => { set({ muted: !prefs.muted }); play('tap'); });
        draws.push(() => { mute.textContent = prefs.muted ? 'Ligar o som' : 'Silenciar'; mute.setAttribute('aria-pressed', String(prefs.muted)); });
        for (const [id, text, sample] of [['volume', 'Volume', 'hit'], ['crowd', 'Torcida', '']]) {
            const label = make('label'), input = make('input'), out = make('output');
            input.type = 'range'; input.min = 0; input.max = 100; input.step = 5;
            label.append(make('span', text), input, out);
            input.addEventListener('input', () => set({ [id]: input.value / 100, muted: false }));
            input.addEventListener('change', () => sample && play(sample, .8));
            draws.push(() => {
                const v = Math.round(prefs[id] * 100);
                input.value = v; out.textContent = v; input.style.setProperty('--fill', v + '%');
                label.classList.toggle('off', prefs.muted);
            });
            box.append(label);
        }
        box.append(mute);
        const draw = () => draws.forEach(run => run());
        panels.push(draw); draw();
        return box;
    }

    if (SLICE) {
        load();
        Object.assign(AudioSynth, { init, play, playKick: () => play('air'), playGoalSFX: scorer => play(scorer === 'bot' ? 'conceded' : 'goal') });
        window.addEventListener('DOMContentLoaded', () => {
            for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, init, true);
            document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && e.target.closest?.('button') && !e.relatedTarget?.closest?.('button')) play('hover'); });
            document.addEventListener('visibilitychange', sync);
            window.addEventListener('storage', e => { if (e.key === KEY || e.key === OLD || e.key === null) { load(); sync(); for (const draw of panels) draw(); } });
        });
    }
    return { KEY, prefs, set, init, play, excite, follow, panel, studio, get names() { return bank ? Object.keys(bank) : []; }, get ready() { return !!ctx; } };
})();
