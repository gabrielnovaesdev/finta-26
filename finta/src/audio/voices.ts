// Every sound is synthesised here, no samples. Leather for the kick, bone for the header, steel for the frame,
// glass for powers, voices for the goal.
export function studio(ctx: BaseAudioContext, out: AudioNode) {
    const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), data = noise.getChannelData(0);
    let seed = 9241;
    for (let i = 0; i < data.length; i++) data[i] = (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
    // hold keeps the level before it falls: a crowd sustains, an impact does not.
    function envelope(t: number, volume: number, attack: number, length: number, hold = 0) {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(volume, t + attack);
        if (hold) g.gain.setValueAtTime(volume, t + attack + hold);
        g.gain.exponentialRampToValueAtTime(.0001, t + length);
        g.connect(out);
        return g;
    }
    // hz to end over the length; type is an oscillator shape.
    function tone(hz: number, end: number, length: number, volume: number, { at = 0, type = 'sine' as OscillatorType, attack = .004, hold = 0 } = {}) {
        const t = ctx.currentTime + at, o = ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(hz, t);
        o.frequency.exponentialRampToValueAtTime(end, t + length);
        o.connect(envelope(t, volume, attack, length, hold));
        o.start(t); o.stop(t + length + .02);
        return o;
    }
    function air(hz: number, end: number, length: number, volume: number, { at = 0, q = .9, attack = .003, filter = 'bandpass' as BiquadFilterType, hold = 0 } = {}) {
        const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
        s.buffer = noise; f.type = filter; f.Q.value = q;
        f.frequency.setValueAtTime(hz, t);
        f.frequency.exponentialRampToValueAtTime(end, t + length);
        s.connect(f).connect(envelope(t, volume, attack, length, hold));
        s.start(t, (at * 7.3 + hz * .001) % 2); s.stop(t + length + .02);
    }
    // Many throats on a vowel: three filtered bands of noise plus a few detuned voices.
    function voices(base: number, end: number, length: number, volume: number, formants: number[][], { at = 0, attack = .16, hold = .5 } = {}) {
        for (const [hz, gain] of formants) air(hz, hz * end / base, length, volume * gain, { at, q: 2.6, attack, hold });
        for (const d of [-7, 0, 5, 12]) tone(base + d, end + d * .8, length, volume * .03, { at, type: 'sawtooth', attack, hold });
    }
    const whistle = (at: number, length: number) => {
        const t = ctx.currentTime + at, lfo = ctx.createOscillator(), depth = ctx.createGain();
        lfo.frequency.value = 34; depth.gain.value = 95; lfo.connect(depth);
        for (const hz of [2180, 2320]) depth.connect(tone(hz, hz * 1.01, length, .07, { at, type: 'triangle', attack: .012 }).frequency);
        air(2300, 2350, length, .05, { at, q: 7, attack: .01 });
        lfo.start(t); lfo.stop(t + length + .02);
    };
    const notes = (list: number[], step: number, length: number, volume: number, type: OscillatorType = 'triangle', from = 0) => list.forEach((hz, i) => tone(hz, hz, length, volume, { at: from + i * step, type }));
    const BANK: Record<string, (v: number) => void> = {
        // Floors, by what they are made of.
        piso_grama: v => { air(520, 180, .09, .16 * v, { filter: 'lowpass' }); tone(120, 70, .08, .12 * v); }, piso_terra: v => { air(900, 260, .11, .15 * v, { filter: 'lowpass' }); tone(100, 58, .1, .14 * v); },
        piso_concreto: v => { tone(210, 96, .08, .16 * v); air(2600, 1100, .04, .10 * v); }, piso_metal: v => { tone(392, 380, .22, .06 * v, { type: 'triangle' }); tone(1046, 1020, .15, .04 * v, { type: 'triangle' }); air(3200, 1500, .04, .08 * v); },
        piso_areia: v => air(700, 220, .16, .18 * v, { filter: 'lowpass', attack: .01 }), piso_gelo: v => { tone(1800, 1400, .07, .05 * v); air(5200, 3000, .05, .07 * v); }, skid: v => air(1900, 700, .12, .07 * v, { q: 1.4 }), push: v => { tone(110, 64, .1, .16 * v); air(420, 200, .08, .10 * v); }, stomp: v => { tone(170, 82, .1, .16 * v); }, slip: () => { tone(620, 1500, .22, .06); air(4200, 6200, .2, .05, { q: 5 }); },
        // Places: the bell and the train, the omen and the pulse, the clothesline.
        sino: () => { for (let i = 0; i < 6; i++) { tone(1180, 1170, .26, .07, { at: i * .30, type: 'triangle' }); tone(1570, 1560, .2, .04, { at: i * .30 + .15, type: 'triangle' }); } }, trem: () => { air(180, 460, 2.9, .30, { filter: 'lowpass', attack: .5, hold: 1.4 }); air(1400, 700, 2.6, .10, { q: 1.2, attack: .5, hold: 1.1 }); for (let i = 0; i < 9; i++) { tone(92, 60, .1, .14, { at: .25 + i * .28 }); tone(84, 56, .1, .11, { at: .35 + i * .28 }); } }, presagio: () => { notes([330, 311, 330, 311], .42, .6, .07, 'sine'); tone(82, 98, 1.9, .10, { attack: .5 }); }, pulso: () => { tone(98, 392, 1.1, .12, { attack: .2 }); tone(147, 588, 1.1, .06, { attack: .25, type: 'triangle' }); air(2600, 5200, 1.4, .05, { q: 4, attack: .4 }); }, varal: v => { air(1200, 420, .16, .14 * v, { attack: .01 }); tone(260, 180, .1, .06 * v); },
        // Each power has its own voice: what it is made of, in under a second.
        poder_giant: () => { tone(110, 330, .5, .14, { type: 'triangle', attack: .05 }); notes([330, 440, 660], .08, .3, .08); }, poder_fort: () => { tone(220, 110, .4, .16, { type: 'square' }); tone(330, 165, .3, .06, { type: 'square' }); air(1400, 500, .2, .10); }, poder_wall: () => { for (let i = 0; i < 4; i++) { tone(150 + i * 24, 80, .10, .14, { at: i * .09 }); air(800, 300, .08, .12, { at: i * .09 }); } },
        poder_elastic: () => { tone(180, 620, .16, .14); tone(620, 240, .2, .10, { at: .16 }); }, poder_drop: () => { tone(1200, 260, .5, .10, { attack: .03 }); air(3000, 900, .4, .05, { q: 3 }); }, poder_fire: () => { air(320, 1700, .5, .20, { attack: .10 }); tone(70, 150, .4, .14, { type: 'sawtooth', attack: .08 }); }, poder_jump: () => { tone(260, 980, .28, .12, { type: 'triangle' }); tone(390, 1470, .24, .06, { at: .06 }); }, poder_moon: () => { tone(520, 490, .8, .08, { attack: .12 }); tone(780, 740, .8, .05, { attack: .16 }); air(5400, 6400, .6, .03, { q: 6, attack: .2 }); },
        poder_turbo: () => { tone(90, 420, .42, .12, { type: 'sawtooth', attack: .04 }); air(900, 4200, .4, .10, { attack: .08 }); }, poder_anchor: () => { tone(196, 98, .5, .18); for (let i = 0; i < 5; i++) tone(1600 - i * 90, 1100, .05, .05, { at: i * .06, type: 'square' }); }, poder_drill: () => { for (let i = 0; i < 8; i++) { tone(120, 70, .045, .14, { at: i * .05, type: 'square' }); air(2400, 1200, .03, .08, { at: i * .05 }); } }, poder_wind: () => { air(500, 1500, .9, .16, { q: 1.6, attack: .3 }); air(1300, 700, .8, .08, { at: .2, q: 3, attack: .2 }); },
        poder_boomerang: () => { for (let i = 0; i < 5; i++) air(900 + i * 130, 500, .10, .12, { at: i * .09, q: 2 }); tone(330, 520, .4, .06, { type: 'triangle' }); }, poder_mirage: () => { notes([880, 932, 988], .10, .5, .06, 'sine'); notes([1320, 1397, 1480], .10, .5, .03, 'sine', .05); }, poder_thunder: () => { air(5200, 200, .7, .26, { filter: 'lowpass' }); tone(68, 34, .7, .22, { type: 'sawtooth', at: .04 }); air(7000, 3000, .06, .20); }, poder_snake: () => { air(5200, 6400, .5, .09, { q: 3, attack: .08 }); tone(300, 420, .16, .05); tone(420, 280, .2, .05, { at: .16 }); },
        poder_magnet: () => { const o = tone(120, 128, .7, .10, { type: 'square', attack: .08 }); o.detune.setValueAtTime(30, ctx.currentTime); tone(240, 256, .6, .05, { type: 'sawtooth', attack: .1 }); }, poder_ice: () => { notes([2093, 2637, 3136, 2349], .05, .3, .05, 'sine'); air(6200, 8200, .5, .08, { q: 4, attack: .05 }); }, poder_swirl: () => { air(400, 2400, .5, .14, { q: 3, attack: .12 }); air(2400, 500, .5, .10, { at: .3, q: 3 }); }, poder_colossus: () => { tone(92, 61, .6, .24, { attack: .02 }); tone(138, 92, .5, .12, { at: .10, type: 'triangle' }); air(300, 120, .4, .16, { filter: 'lowpass' }); },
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
        testada: v => { tone(262, 118, .20, .62 * v, { attack: .001 }); tone(820, 430, .10, .42 * v, { type: 'triangle', attack: .001 }); tone(1560, 1180, .04, .14 * v, { attack: .001 }); air(1700, 620, .11, 1.0 * v, { q: .7, attack: .001 }); },
        nod: () => air(520, 1500, .13, .24, { q: 1.4, attack: .03 }),
        slide: v => { air(1100, 360, .42, .8 * v, { q: .6, attack: .02 }); tone(96, 52, .18, .30 * v); },
        bonk: v => { tone(208, 150, .16, .34 * v, { attack: .001 }); tone(523, 498, .34, .12 * v, { attack: .001 }); },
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
    return { BANK, noise, tone, air, notes, voices };
}
