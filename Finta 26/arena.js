// Arenas of the slice: provisional vector nights, each drawn once at twice the logical size and kept.
// One system for the three places. The band where the ball lives (y 230 to 540) stays dark and calm, there is no
// disc in any sky because it reads as a second ball, and each place owns its horizon, its light and its terraces.
const Arena = (() => {
    const W = 1120, H = 630, SCALE = 2;
    const layers = {};
    const THEMES = {
        // Luzes da Cidade: cold floodlight, towers, a deep bowl.
        neon: {
            accent: '#69f5da', sky: [[0, '#070c1c'], [.45, '#101a38'], [.78, '#26294f'], [1, '#4a3a55']],
            tiers: [307, 364, 421], bend: 72, fills: ['#1a2445', '#18213f', '#161e3a'], crowd: ['#303d66', '#39466f', '#434e76', '#33496f', '#494b72', '#54546f', '#3c5a72'],
            parapet: '#0a1024', edge: ['#4f9fb0aa', '#3f6f8a88', '#3f6f8a88'], haze: '#0a1024', boards: ['#0c1428', '#080d1c', '#101b33', '#36527088'],
            pitch: ['#0f3a3c', '#15494a', '#0a2830', '#0a2c3244', '#08242c55', '#2f7a6a40', '#06202844'], pool: '#bfeee0', lines: '#cfe9dd', beam: '#cfe6ff', lamp: [166, 82], phone: '214,228,255'
        },
        // Porto Rubro: ember sky over a working harbour, sodium light, straight steel terraces.
        industrial: {
            accent: '#ff9a6b', sky: [[0, '#0e0814'], [.42, '#2a1026'], [.74, '#561d2e'], [1, '#7d3530']],
            tiers: [316, 370, 424], bend: 26, fills: ['#2b1521', '#26121e', '#210f1b'], crowd: ['#4f2f3b', '#5e3840', '#452a38', '#66424a', '#533c49', '#6b4743', '#3f2c42'],
            parapet: '#160a13', edge: ['#c8693faa', '#93483a88', '#93483a88'], haze: '#170a14', boards: ['#1c0f18', '#120910', '#26141d', '#6b3a3a88'],
            pitch: ['#23382f', '#2c4638', '#182a24', '#16261f44', '#13211b55', '#5d7a5240', '#10201a44'], pool: '#ffcfa6', lines: '#eadccb', beam: '#ffd9b0', lamp: [178, 82], phone: '255,222,190'
        },
        // Costa Solar: the minutes after sunset, open sea in the middle, low stands and warm bulbs.
        sky: {
            accent: '#ffd08a', sky: [[0, '#0a1731'], [.34, '#143454'], [.55, '#2b5a6d'], [.68, '#7d5f59'], [.73, '#a06a4c'], [1, '#a06a4c']],
            tiers: [350, 410], bend: 58, fills: ['#133142', '#0f2a39'], crowd: ['#2b4d5e', '#345867', '#416067', '#536059', '#304a62', '#5d6056', '#2a4455'],
            parapet: '#081a26', edge: ['#e2a964aa', '#6c8f8c88'], haze: '#08202e', boards: ['#0f2733', '#0a1c27', '#16323d', '#4d7a7a88'],
            pitch: ['#0f3f38', '#175049', '#0a2d2c', '#0a322c44', '#08282555', '#3b866a40', '#06262344'], pool: '#ffe6bd', lines: '#e4ecd8', beam: '#fff0d2', lamp: [80, 54], phone: '255,236,204'
        }
    };

    function build(theme) {
        const T = THEMES[theme], el = document.createElement('canvas'); el.width = W * SCALE; el.height = H * SCALE;
        const c = el.getContext('2d'); c.scale(SCALE, SCALE);
        let seed = 4127;
        const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647);
        const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
        const fade = (y0, y1, ...stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, v]) => g.addColorStop(o, v)); return g; };
        const line = (pts, col, w) => { c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
        const fill = (path, col) => { c.fillStyle = col; c.fill(typeof path === 'string' ? new Path2D(path) : path); };
        const glow = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col + a); g.addColorStop(1, col + '00'); rect(x - r, y - r, r * 2, r * 2, g); };
        const mirror = run => { for (const side of [1, -1]) { c.save(); if (side < 0) { c.translate(W, 0); c.scale(-1, 1); } run(side); c.restore(); } };
        // Straight truss between two points: two chords and a zigzag.
        const truss = (x0, y0, x1, y1, w, bays, col, lw) => {
            const n = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / n, uy = (y1 - y0) / n, at = (k, s) => [x0 + ux * n * k - uy * w * s, y0 + uy * n * k + ux * w * s];
            line([at(0, 0), at(1, 0)], col, lw); line([at(0, 1), at(1, 1)], col, lw);
            line(Array.from({ length: bays + 1 }, (_, i) => at(i / bays, i % 2)), col, lw * .7);
        };

        const HORIZON = {
            neon() {
                for (let i = 0; i < 90; i++) rect(rnd(0, W), rnd(0, 150), rnd(.5, 1.3), rnd(.5, 1.3), `rgba(220,230,255,${rnd(.15, .6).toFixed(2)})`);
                const moon = c.createRadialGradient(800, 92, 0, 800, 92, 150);
                moon.addColorStop(0, '#d9e2ff30'); moon.addColorStop(1, '#d9e2ff00');
                rect(640, 0, 320, 260, moon);
                for (let i = 0; i < 9; i++) { c.fillStyle = '#8f9cc80d'; c.beginPath(); c.ellipse(rnd(0, W), rnd(60, 190), rnd(120, 260), rnd(4, 10), 0, 0, 7); c.fill(); }
                // Three depths of buildings. Windows are sparse, warm and small.
                for (const [base, min, max, col, glow, chance] of [[262, 40, 120, '#1c2245', '#ffcf8a24', .22], [282, 50, 150, '#141a37', '#ffc97a3d', .2], [306, 30, 104, '#0d1229', '#ffd39a52', .16]]) {
                    for (let x = -10; x < W;) {
                        const w = rnd(26, 70), h = rnd(min, max), y = base - h;
                        rect(x, y, w, 340 - y, col);
                        const top = rnd();
                        if (top > .72) rect(x + w * .3, y - 7, w * .4, 7, col);
                        if (top > .86) { rect(x + w * .5, y - 27, 1.4, 21, col); rect(x + w * .5 - .8, y - 28, 3, 2, '#ff6b7a99'); }
                        for (let wy = y + 7; wy < 318; wy += 7.5) for (let wx = x + 5; wx < x + w - 5; wx += 6.5) if (rnd() < chance) rect(wx, wy, 2.6, 3.2, rnd() > .8 ? '#9fd8ff2e' : glow);
                        x += w + rnd(-2, 7);
                    }
                }
            },
            industrial() {
                for (let i = 0; i < 16; i++) { c.fillStyle = '#ffab860b'; c.beginPath(); c.ellipse(rnd(0, W), rnd(40, 210), rnd(140, 320), rnd(3, 9), -.03, 0, 7); c.fill(); }
                glow(560, 300, 330, '#ff9a5c', '2e');
                // Refinery far away: thin stacks, round tanks.
                for (const [x, h, w] of [[96, 150, 11], [128, 118, 10], [470, 96, 9], [498, 128, 10], [820, 140, 11], [856, 104, 9]]) { rect(x, 300 - h, w, h, '#33152a'); rect(x - 1.5, 300 - h, w + 3, 4, '#4a2030'); rect(x + w / 2 - 1, 296 - h, 2, 2, '#ff6b5aaa'); }
                for (const [x, r] of [[178, 26], [232, 20], [900, 24]]) { fill(`M${x - r} 300V${300 - r * 1.2}Q${x} ${300 - r * 2} ${x + r} ${300 - r * 1.2}V300Z`, '#33152a'); }
                for (let x = -8; x < W;) { const w = rnd(40, 110), h = rnd(16, 46); rect(x, 304 - h, w, 60, '#2a1023'); for (let k = x + 6; k < x + w - 6; k += 11) if (rnd() < .24) rect(k, 304 - h + 7, 4, 2.4, '#ffbf7a55'); x += w; }
                // A freighter at the quay, right of the middle.
                fill('M598 312L588 282H806L826 268H842L828 312Z', '#1d0b18'); rect(588, 282, 236, 1.4, '#8a463a66');
                rect(766, 244, 40, 38, '#241020'); rect(772, 230, 26, 14, '#241020'); rect(783, 214, 2, 16, '#241020');
                for (let i = 0; i < 6; i++) rect(770 + i * 6, 251, 3, 2.4, '#ffd39a77');
                // Containers: three rusts and a slate, stacked with gaps.
                const box = ['#431b26', '#4e2427', '#33202f', '#3c1a2b'];
                for (let col = 0; col < 34; col++) { const n = Math.floor(rnd(1, 4.6)), x = col * 33 - 4; for (let i = 0; i < n; i++) { const y = 306 - i * 13; rect(x, y, 31, 12, box[Math.floor(rnd(0, 4))]); for (let k = 3; k < 30; k += 4) rect(x + k, y + 2, 1, 8, '#00000030'); rect(x, y, 31, 1, '#ffb08a1f'); } }
                // Ship-to-shore cranes: the signature of the place. Booms point at the sea, never at the centre.
                for (const [x, s, up] of [[330, 1, 1], [700, .82, 0], [1010, 1, 1]]) {
                    const k = '#1a0a16', e = '#7a3a3488', top = 300 - 176 * s, leg = 54 * s;
                    c.save(); c.translate(x, 0);
                    for (const lx of [0, leg]) { rect(lx, top, 7 * s, 320 - top, k); rect(lx, top, 1.2, 320 - top, e); }
                    truss(0, 300 - 70 * s, leg + 7 * s, 300 - 70 * s, 7 * s, 5, k, 2.4 * s);
                    line([[3, top + 58 * s], [leg + 3, 300 - 70 * s]], k, 3 * s);
                    truss(-34 * s, top, leg + 20 * s, top, 9 * s, 7, k, 2.6 * s);
                    if (up) truss(-34 * s, top, -118 * s, top - 74 * s, 7 * s, 9, k, 2.2 * s); else truss(-34 * s, top + 2, -150 * s, top + 2, 7 * s, 11, k, 2.2 * s);
                    line([[leg * .5, top - 38 * s], [leg + 18 * s, top]], k, 1.6); line([[leg * .5, top - 38 * s], up ? [-112 * s, top - 70 * s] : [-140 * s, top]], k, 1.4); line([[leg * .3, top], [leg * .5, top - 40 * s], [leg * .7, top]], k, 3);
                    rect(leg * .5 - 1.2, top - 42 * s, 2.4, 2.4, '#ff6b5a'); for (let i = 0; i < 4; i++) rect(-26 * s + i * 22 * s, top + 10 * s, 2.4, 1.6, '#ffe0b8cc');
                    c.restore();
                }
            },
            sky() {
                for (let i = 0; i < 46; i++) rect(rnd(0, W), rnd(0, 96), rnd(.5, 1.2), rnd(.5, 1.2), `rgba(226,238,255,${rnd(.12, .5).toFixed(2)})`);
                glow(560, 236, 420, '#ffb070', '38');
                for (let i = 0; i < 12; i++) { const y = rnd(120, 224); c.fillStyle = y > 180 ? '#ffc79a16' : '#0d284030'; c.beginPath(); c.ellipse(rnd(120, 1000), y, rnd(90, 240), rnd(2, 6), 0, 0, 7); c.fill(); }
                // Open sea: dark water with a broken path of afterglow in the middle.
                rect(0, 238, W, 130, fade(238, 368, [0, '#2b5260'], [.22, '#1c4252'], [1, '#0e2a38']));
                rect(0, 237.4, W, 1, '#ffd3a055');
                for (let i = 0; i < 260; i++) { const y = 240 + rnd() ** 1.6 * 74, spread = 40 + (y - 238) * 2.6, x = 560 + rnd(-1, 1) * spread; rect(x, y, rnd(5, 24), .9, rnd() > .4 ? '#ffc58c26' : '#8fd0d01c'); }
                for (const [x, y] of [[418, 249], [512, 244], [668, 246], [736, 254]]) { rect(x, y, 2, 1.6, '#ffe3b4'); rect(x - 7, y + 2, 16, 1.6, '#0c2230'); rect(x + .4, y + 5, 1, 8, '#ffe3b438'); }
                // Two headlands leave the middle open. House lights climb the slopes.
                // The foot of each hill is a shore that runs back to the frame, so the land ends in water and not in a wall.
                const slope = (pts, col, foot) => { const [x0] = pts[0], [x1, y1] = pts.at(-1); c.beginPath(); c.moveTo(x0, foot); for (const p of pts) c.lineTo(...p); c.quadraticCurveTo(x1 + (x0 - x1) * .3, y1 + 7, x0 + (x1 - x0) * .42, foot - 12); c.lineTo(x0, foot); c.closePath(); c.fillStyle = col; c.fill(); };
                const ridge = (x0, x1, high, low, rough) => Array.from({ length: 60 }, (_, i) => { const k = i / 59; return [x0 + (x1 - x0) * k, low - (low - high) * (1 - k) ** 1.25 - (Math.sin(k * 9 + x0) * rough + Math.sin(k * 23) * rough * .4) * (1 - k)]; });
                const back = [ridge(-20, 430, 118, 239, 7), ridge(1140, 740, 138, 239, 6)], front = [ridge(-20, 320, 176, 268, 5), ridge(1140, 830, 168, 268, 6)];
                for (const r of back) slope(r, '#1a3f52', 300);
                for (const r of front) slope(r, '#0f2c3c', 350);
                for (const [list, n] of [[back, 70], [front, 90]]) for (const r of list) for (let i = 0; i < n; i++) { const [x, y] = r[Math.floor(rnd(4, 46))]; rect(x + rnd(-4, 4), y + 6 + rnd(0, 34) * (1 - Math.abs(560 - x) / 900), 1.6, 1.4, rnd() > .75 ? '#bfe6ff55' : '#ffcf8f77'); }
                // Lighthouse on the left point. Its beam is live.
                fill('M352 236L355 188H363L366 236Z', '#173849'); rect(355.4, 204, 7.2, 8, '#a9583f88'); rect(353.6, 184, 10.8, 5, '#0f2c3c'); rect(356, 178, 6, 6, '#ffe7b8'); fill('M354 178L359 172L364 178Z', '#0f2c3c');
            }
        };
        const ROOF = {
            neon() {
                mirror(() => {
                    fill('M0 0H96L286 58L276 78L66 58L0 146Z', '#0a1022');
                    for (let i = 0; i < 8; i++) line([[i * 33, 30 + i * 4.4], [i * 33 + 18, 10 + i * 7.4], [i * 33 + 33, 34 + i * 4.4]], '#26345a', 2.6);
                    line([[0, 120], [70, 50], [278, 75]], '#4f9fb0', 2);
                    lamps(70, 64, .12, '#dcefff', '#eef7ff', '#0b1226');
                });
            },
            // Two jibs carry the lamps, hung from the same steel as the quay.
            industrial() {
                mirror(() => {
                    rect(16, 0, 9, 262, '#12070f'); rect(46, 0, 9, 262, '#12070f');
                    for (let y = 8; y < 250; y += 30) line([[20, y], [50, y + 15], [20, y + 30]], '#2f1722', 2.4);
                    truss(16, 30, 306, 48, 15, 14, '#170a12', 4); line([[16, 30], [306, 48]], '#c8693f99', 1.6);
                    line([[50, 0], [214, 42]], '#170a12', 2.4);
                    lamps(84, 60, .062, '#ffd6a8', '#fff1dc', '#1a0c13');
                });
            },
            // Slim masts, palms and one string of bulbs from side to side.
            sky() {
                const palm = (x, y, h, lean, s) => {
                    c.save(); c.translate(x, y);
                    const tip = [lean, -h]; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * .1, -h * .55, ...tip); c.strokeStyle = '#061722'; c.lineWidth = 7 * s; c.stroke(); c.lineWidth = 1.2; c.strokeStyle = '#4a6a6488'; c.stroke();
                    c.translate(...tip);
                    // Each frond is an arch with leaflets that hang from it.
                    for (const [a, len] of [[-2.95, 62], [-2.5, 72], [-2.05, 66], [-1.4, 58], [-.95, 66], [-.5, 74], [-.05, 62], [.4, 44], [-3.45, 46]]) {
                        const ex = Math.cos(a) * len * s, ey = Math.sin(a) * len * .62 * s + 20 * s, mx = Math.cos(a) * len * .56 * s, my = Math.sin(a) * len * .9 * s - 6 * s;
                        for (let i = 1; i <= 15; i++) { const k = i / 15, u = 1 - k, px = 2 * u * k * mx + k * k * ex, py = 2 * u * k * my + k * k * ey, l = (15 * Math.sin(Math.PI * Math.min(1, k * .86 + .12)) + 3) * s; line([[px, py], [px + Math.sign(ex) * l * .42, py + l]], '#061722', 2.3 * s); }
                        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(mx, my, ex, ey); c.lineWidth = 2.2 * s; c.strokeStyle = '#061722'; c.stroke(); c.lineWidth = .8; c.strokeStyle = '#5f7f6e66'; c.stroke();
                    }
                    c.restore();
                };
                palm(120, 440, 250, 26, 1.05); palm(36, 450, 196, -8, .9); palm(1012, 440, 262, -30, 1.1); palm(1090, 450, 190, 6, .86);
                mirror(() => { rect(8, 0, 6, 470, '#081a26'); rect(8, 0, 1.2, 470, '#6c8f8c66'); line([[11, 26], [84, 40]], '#081a26', 5); lamps(20, 44, .05, '#ffe9c4', '#fff8e8', '#0a1c27', .62); });
                const sag = x => 34 + 62 * (1 - ((x - 560) / 520) ** 2), rope = []; for (let x = 40; x <= 1080; x += 10) rope.push([x, sag(x)]);
                line(rope, '#0a1c27', 1.4);
                for (let x = 60; x < 1080; x += 40) { glow(x, sag(x) + 5, 13, '#ffcf8a', '30'); c.fillStyle = '#ffe9bd'; c.beginPath(); c.arc(x, sag(x) + 5, 1.8, 0, 7); c.fill(); }
            }
        };
        // Bank of twelve by two lamps with its halo.
        function lamps(x, y, tilt, halo, hot, body, s = 1) {
            c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
            const g = c.createRadialGradient(96, 9, 4, 96, 9, 150);
            g.addColorStop(0, halo + '55'); g.addColorStop(1, halo + '00'); rect(-60, -120, 320, 260, g);
            for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { rect(i * 16, j * 10, 13, 8, body); rect(i * 16 + 1.5, j * 10 + 1.5, 10, 5, hot); }
            c.restore();
        }

        rect(0, 0, W, H, fade(0, 330, ...T.sky));
        HORIZON[theme]();
        // Stands. The crowd is a mass of heads and shoulders in close dark values.
        T.tiers.forEach((y0, tier) => {
            const curve = x => y0 - T.bend * ((x - 560) / 560) ** 2;
            c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, curve(x)); c.lineTo(W, H); c.closePath();
            c.fillStyle = T.fills[tier]; c.fill();
            for (let row = 0; row < 6; row++) for (let x = rnd(0, 6); x < W; x += rnd(6.4, 8.6)) {
                if (Math.abs(x % 140 - 6) < 5) continue;
                const y = curve(x) + 14 + row * 7.4 + rnd(0, 2.4);
                c.fillStyle = T.crowd[Math.floor(rnd(0, T.crowd.length))];
                c.beginPath(); c.arc(x, y, 2.1, 0, 7); c.fill(); rect(x - 3, y + 1.8, 6, 5, c.fillStyle);
            }
            // Parapet with a thin line of light.
            const edge = []; for (let x = 0; x <= W; x += 8) edge.push([x, curve(x) + 3]);
            line(edge, T.parapet, 9); line(edge.map(([x, y]) => [x, y - 4.4]), T.edge[tier], 1.4);
        });
        // Haze keeps the stands behind the match, then the barrier and the pitch.
        rect(0, 150, W, 330, fade(150, 480, [0, T.haze + '00'], [.35, T.haze + '2e'], [1, '#070c1c66']));
        rect(0, 458, W, 46, fade(458, 504, [0, T.boards[0]], [1, T.boards[1]]));
        rect(0, 457, W, 1.4, T.boards[3]);
        for (let i = 0; i < 20; i++) rect(i * 56 + 6, 470, 44, 20, T.boards[2]);
        const [near, line0, front, mowA, mowB, bladeA, bladeB] = T.pitch;
        rect(0, 502, W, 38, fade(502, 540, [0, near], [1, line0]));
        for (let i = 0; i < 14; i++) if (i % 2) rect(i * 80, 502, 80, 38, mowA);
        rect(0, 540, W, 90, fade(540, 630, [0, line0], [1, front]));
        for (let i = 0; i < 14; i++) if (i % 2) { const k = i * 80, d = (k - 560) * .16; c.fillStyle = mowB; c.beginPath(); c.moveTo(k, 540); c.lineTo(k + 80, 540); c.lineTo(k + 80 + d + 12.8, 630); c.lineTo(k + d, 630); c.closePath(); c.fill(); }
        for (let i = 0; i < 1500; i++) { const y = rnd(506, 628); rect(rnd(0, W), y, .9, rnd(1.4, 3.4), rnd() > .5 ? bladeA : bladeB); }
        // Pools of floodlight on the grass, mirrored.
        for (const x of [330, 790]) { const g = c.createRadialGradient(x, 560, 10, x, 560, 330); g.addColorStop(0, T.pool + '1f'); g.addColorStop(1, T.pool + '00'); c.save(); c.beginPath(); c.rect(0, 502, W, 128); c.clip(); rect(x - 330, 502, 660, 128, g); c.restore(); }
        // Markings.
        rect(0, 538.4, W, 3, T.lines);
        c.strokeStyle = T.lines + '70'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(560, 548, 116, 47, 0, 0, 7); c.stroke();
        rect(559, 541, 2.4, 89, T.lines + '70');
        mirror(() => line([[0, 611], [198, 611], [170, 542]], T.lines + '70', 2.6));
        // Quiet vignette: the eye goes to the middle of the pitch.
        const v = c.createRadialGradient(560, 380, 330, 560, 380, 760); v.addColorStop(0, '#04081400'); v.addColorStop(1, '#04081488'); rect(0, 0, W, H, v);
        ROOF[theme]();
        return el;
    }
    const layer = theme => layers[theme] ||= build(theme);

    // Only what moves. t is zero with reduced motion.
    const LIVE = {
        neon() {},
        // Smoke leaves two stacks and thins out well above the ball.
        industrial(c, t) {
            for (const [x, y, k] of [[101, 148, 0], [825, 158, 3]]) for (let i = 0; i < 7; i++) {
                const age = ((t * .00006 + i / 7 + k * .1) % 1), r = 7 + age * 34;
                c.fillStyle = `rgba(150,96,92,${(.16 * (1 - age) * Math.min(1, age * 6)).toFixed(3)})`;
                c.beginPath(); c.ellipse(x + age * 120, y - age * 96, r, r * .62, -.3, 0, 7); c.fill();
            }
            if (Math.sin(t * .0021) > .2) { c.fillStyle = '#ff6b5a'; for (const [x, y] of [[356, 82], [1036, 82]]) { c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill(); } }
        },
        // The lighthouse turns; its beam is seen only when it points sideways.
        sky(c, t) {
            const a = t * .0005, wide = Math.cos(a), dir = Math.sign(wide) || 1, len = 300 * Math.abs(wide);
            if (len > 24) {
                const g = c.createLinearGradient(359, 0, 359 + dir * len, 0); g.addColorStop(0, '#ffe7b84d'); g.addColorStop(1, '#ffe7b800');
                c.fillStyle = g; c.beginPath(); c.moveTo(359, 180); c.lineTo(359 + dir * len, 168 - len * .03); c.lineTo(359 + dir * len, 190 + len * .02); c.closePath(); c.fill();
            }
            for (let i = 0; i < 16; i++) { const on = Math.sin(t * .0016 + i * 1.9); if (on > .35) { c.fillStyle = `rgba(255,214,164,${(.34 * on).toFixed(3)})`; c.fillRect(470 + (i * 137) % 190, 244 + (i * 29) % 46, 9, 1); } }
        }
    };
    // Same box as the physics: a lit edge on top and a dark body, so the landing reads against any stand.
    const DECK = {
        industrial(c, p) {
            c.fillStyle = '#120810'; c.fillRect(p.x - 2, p.y - 2, p.width + 4, p.height + 4);
            c.fillStyle = '#4a2530'; c.fillRect(p.x, p.y, p.width, p.height);
            c.fillStyle = '#26121b'; c.fillRect(p.x, p.y + 6, p.width, 4);
            for (let x = p.x + 9; x < p.x + p.width - 4; x += 20) { c.fillStyle = '#7d4540'; c.fillRect(x, p.y + 5, 2, 6); }
            c.fillStyle = '#ffb488'; c.fillRect(p.x, p.y, p.width, 3);
            c.strokeStyle = '#120810'; c.lineWidth = 2; c.beginPath(); for (const x of [p.x + 12, p.x + p.width - 12]) { c.moveTo(x, p.y); c.lineTo(x + (x < p.x + 20 ? 18 : -18), p.y - 34); } c.stroke();
        },
        sky(c, p) {
            c.fillStyle = '#071821'; c.fillRect(p.x - 2, p.y - 2, p.width + 4, p.height + 4);
            c.fillStyle = '#6b4a36'; c.fillRect(p.x, p.y, p.width, p.height);
            c.fillStyle = '#3c2a22'; for (let x = p.x + 14; x < p.x + p.width; x += 14) c.fillRect(x, p.y + 3, 1.4, p.height - 3);
            c.fillStyle = '#4a3327'; c.fillRect(p.x, p.y + 10, p.width, 4);
            c.fillStyle = '#ffe0a6'; c.fillRect(p.x, p.y, p.width, 3);
        }
    };
    function draw(c, theme, t, platforms = []) {
        const T = THEMES[theme];
        c.drawImage(layer(theme), 0, 0, W, H);
        c.save();
        LIVE[theme](c, t);
        // Two slow beams from the floodlights, faint enough to never wash the ball.
        for (const side of [1, -1]) {
            c.save(); c.translate(560 - side * (560 - T.lamp[0]), T.lamp[1]); c.rotate(side * (-.42 + Math.sin(t * .0005) * .14));
            const g = c.createLinearGradient(0, 0, 0, 380); g.addColorStop(0, T.beam + (theme === 'neon' ? '24' : '1a')); g.addColorStop(1, T.beam + '00');
            c.fillStyle = g; c.fill(new Path2D('M-46 0H46L150 380H-150Z')); c.restore();
        }
        // Phone lights in the crowd, a few at a time.
        for (let i = 0; i < 26; i++) {
            const on = Math.max(0, Math.sin(t * .0011 + i * 2.4) - .72) * 1.3;
            if (on) { c.fillStyle = `rgba(${T.phone},${on.toFixed(3)})`; c.fillRect((i * 437) % W, T.tiers[0] + 11 + (i * 73) % 120, 1.4, 1.4); }
        }
        for (const p of platforms) DECK[theme]?.(c, p);
        c.restore();
    }
    return { THEMES, draw, build, layer, accent: theme => THEMES[theme].accent };
})();
