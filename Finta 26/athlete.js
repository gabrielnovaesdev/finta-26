// Adult athlete of the vertical slice (?fatia=1). One skeleton in the 256-unit kit space:
// sole at 251, skull top at 37. The numbers are design/ART-BIBLE.md divided by four.
// Shapes follow the approved plates in design/reference/atleta-neutro; proportions follow the bible.
const Athlete = (() => {
    const ink = '#0c142e', white = '#fffdf1', gold = '#f2c55c', halo = '#45ffe1';
    const SOLE = 251, ANKLE = 239, PELVIS = 151, THIGH = 46.5, SHIN = 41.5, REACH = 87.6;
    // Contact point on the instep, measured from the ankle along the boot.
    const INSTEP = [16, 3];
    const rad = Math.PI / 180;
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    // Camera around the athlete: 0 front, 90 profile facing +x, 180 back.
    const VIEW = { front: [0, 0], quarter: [38, 34], play: [80, 62], side: [90, 90], back: [180, 180] };

    // Run cycle: the foot stays planted for DUTY of the cycle while the body travels over it.
    const DUTY = .22, HALF = 34;
    const CYCLE = 2 * HALF / DUTY * BODY.scale * Math.sin(VIEW.play[0] * rad);

    // Keyframes are [frame, value] with linear interpolation.
    function key(table, f) {
        const k = table.findIndex(([n]) => n >= f);
        if (k <= 0) return table[k < 0 ? table.length - 1 : 0][1];
        const [a, v] = table[k - 1], [b, w] = table[k];
        return lerp(v, w, (f - a) / (b - a));
    }
    const KICK = {
        toe: [[0, 0], [2, 60], [3, 75], [4, 32], [5, 10], [6, -8], [7, -20], [9, -26], [13, 0], [17, 0]],
        // The hips sink with the planting knee, which gives the striking leg its reach.
        drop: [[0, 0], [3, 4], [5, 7], [7, 2], [9, 0], [17, 0]],
        lean: [[0, 2], [3, -6], [5, 2], [7, -4], [9, -9], [13, 2], [17, 2]],
        nearArm: [[0, -10], [3, -62], [5, -50], [9, -64], [13, -30], [17, -10]],
        farArm: [[0, 18], [3, 86], [5, 56], [9, 38], [13, 30], [17, 18]]
    };
    // How much the kick owns the pose. Frames 2 to 13 follow the physics contact exactly.
    const kickWeight = f => !f ? 0 : f < 2 ? f / 2 : f > 13 ? Math.max(0, (17 - f) / 4) : 1;
    // Physics contact in kit units, straight from Kit.foot so drawing and match never disagree.
    function contact(f) {
        const p = Kit.foot({ x: 0, y: 0, width: 0, height: 0, facing: 1, scale: 1 }, f);
        return [p.x, SOLE + p.y];
    }

    // Legs as [forward, height, toe-down angle] of the ankle.
    function runLeg(u) {
        u = ((u % 1) + 1) % 1;
        if (u < DUTY) {
            const t = u / DUTY, off = Math.max(0, (t - .6) / .4);
            return [HALF - 2 * HALF * t, ANKLE - 8 * off, 40 * off - 8 * Math.max(0, 1 - t / .15)];
        }
        const t = (u - DUTY) / (1 - DUTY);
        return [-HALF * Math.cos(Math.PI * t), ANKLE - 8 * (1 - t) - 40 * Math.sin(Math.PI * t ** .8),
                lerp(40, -8, t) + 35 * Math.sin(Math.PI * t) * (1 - t)];
    }
    const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

    // Joint positions for one pose, already projected to the view.
    function rig(view = 'front', pose = {}) {
        const [yaw, headYaw] = (VIEW[view] || VIEW.front).map(v => v * rad);
        const s = Math.sin(yaw), co = Math.cos(yaw), action = view === 'play' || view === 'side' || view === 'quarter';
        const f = pose.frame || 0, w = kickWeight(f), run = pose.run || 0, gait = pose.gait || 0;
        const air = pose.air == null ? null : (clamp(pose.air / BODY.jump, -1, 1) + 1) / 2;
        const ready = view === 'play' ? 1 : 0, cheer = pose.cheer || 0, sad = pose.sad || 0;

        let near = [ready ? -9 : action ? 2 : 0, ANKLE, 0], far = [ready ? 11 : action ? -4 : 0, ANKLE, 0];
        let drop = ready * 4, lean = ready * 5 * rad, back = 0;
        let arms = ready ? [[-22, 40, 14], [6, 40, 14]] : [[action ? 4 : 0, 10, 10], [action ? -4 : 0, 10, 10]];
        if (run) {
            const swing = Math.sin(2 * Math.PI * gait + .7);
            near = mix(near, runLeg(gait), run); far = mix(far, runLeg(gait + .5), run);
            drop = lerp(drop, 7 - 3 * Math.abs(Math.sin(2 * Math.PI * gait)), run);
            lean = lerp(lean, 13 * rad, run);
            arms = [mix(arms[0], [-46 * swing, 82, 10], run), mix(arms[1], [46 * swing, 82, 10], run)];
        }
        if (air !== null) {
            near = mix([8, 204, 28], [10, 228, 8], air); far = mix([-20, 230, 55], [-10, 235, 26], air);
            drop = 0; lean = 4 * rad;
            arms = [mix([-52, 60, 26], [-70, 30, 40], air), mix([96, 40, 26], [64, 30, 40], air)];
        }
        drop += 10 * (pose.land || 0);
        if (sad) { drop += 3; lean += 8 * rad * sad; arms = arms.map(a => mix(a, [6, 8, 6], sad)); }
        if (cheer) arms = arms.map(a => mix(a, [168, 14, 26], cheer));
        const hip = side => side * 11;
        const ankleLat = side => side * 13.5;
        if (w) drop = lerp(drop, key(KICK.drop, f), w);
        const pelvis = [0, PELVIS + drop + (pose.bob || 0) * .5];
        if (w) {
            const toe = key(KICK.toe, f) * rad, [tx, ty] = contact(f);
            // Solve in the sagittal plane so the projected instep lands on the physics point.
            const fwd = action ? (tx - ankleLat(-1) * co) / s : tx;
            const target = [fwd - INSTEP[0] * Math.cos(toe) + INSTEP[1] * Math.sin(toe),
                            ty - INSTEP[0] * Math.sin(toe) - INSTEP[1] * Math.cos(toe), toe / rad];
            near = mix(near, target, w);
            if (air === null) far = mix(far, [6, ANKLE, 0], w);
            lean = lerp(lean, key(KICK.lean, f) * rad, w);
            arms = [mix(arms[0], [key(KICK.nearArm, f), 34, 16], w), mix(arms[1], [key(KICK.farArm, f), 46, 16], w)];
        }
        // The hips step into the ball only as far as the leg needs.
        const dy = near[1] - pelvis[1], span = Math.sqrt(Math.max(0, REACH * REACH - dy * dy));
        if (Math.abs(near[0]) > span) back = near[0] - Math.sign(near[0]) * span;
        pelvis[0] = back;

        const X = (lat, fwd) => 128 + lat * co + fwd * s;
        function legJoints(side, [ax, ay, toe]) {
            const dx = ax - pelvis[0], ddy = ay - pelvis[1], d = Math.min(THIGH + SHIN - .05, Math.hypot(dx, ddy) || 1);
            const base = Math.atan2(ddy, dx), bend = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1));
            const kx = pelvis[0] + THIGH * Math.cos(base - bend), ky = pelvis[1] + THIGH * Math.sin(base - bend);
            const ex = pelvis[0] + d * Math.cos(base), ey = pelvis[1] + d * Math.sin(base);
            const t = toe * rad, lat = ankleLat(side);
            return { side, hip: [X(hip(side), pelvis[0]), pelvis[1]], knee: [X(side * 12.5, kx), ky], ankle: [X(lat, ex), ey], toe: t,
                     instep: [X(lat, ex + INSTEP[0] * Math.cos(t) - INSTEP[1] * Math.sin(t)), ey + INSTEP[0] * Math.sin(t) + INSTEP[1] * Math.cos(t)] };
        }
        const cl = Math.cos(lean), sl = Math.sin(lean);
        // Torso point from its neutral screen offset and height, carried by the lean.
        const body = (off, y) => { const h = y - PELVIS; return [128 + pelvis[0] * s + off * cl - h * sl * s, pelvis[1] + h * cl + off * sl * s]; };
        function armJoints(side, [swing, flex, out]) {
            const S = body(side * 24.5 * co - 1.5 * s, 91.5), o = out * rad, a = swing * rad + lean * .4, b = a + flex * rad;
            const at = (p, len, th, spread) => [p[0] + len * (side * Math.sin(spread) * co + Math.sin(th) * Math.cos(spread) * s), p[1] + len * Math.cos(th) * Math.cos(spread)];
            const elbow = at(S, 31, a, o), wrist = at(elbow, 27, b, o * .5);
            return { side, shoulder: S, elbow, wrist, hand: at(wrist, 7, b, o * .4) };
        }
        return { s, co, headYaw, action, lean, shift: back, pelvis, body, f, w,
                 legs: [legJoints(-1, near), legJoints(1, far)], arms: [armJoints(-1, arms[0]), armJoints(1, arms[1])],
                 tilt: (pose.tilt || 0) + sad * .35 };
    }

    // Smooth open contour through every point.
    function curve(p, pts, start) {
        if (start) p.moveTo(...pts[0]); else p.lineTo(...pts[0]);
        for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], d = pts[i + 2] || c;
            p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
        }
    }
    // Front outline [right, left] and profile outline [face, nape] with matching points.
    const HEAD = {
        front: [[[0, 37], [9.5, 40], [14, 49], [14, 58], [13, 65], [10.6, 71], [5.5, 75.6], [0, 76.4]],
                [[0, 76.4], [-5.5, 75.6], [-10.6, 71], [-13, 65], [-14, 58], [-14, 49], [-9.5, 40], [0, 37]]],
        side: [[[-1, 37], [9, 39.5], [14.8, 47], [15, 55], [18.6, 64.6], [15.4, 68], [14, 75.4], [5, 76.6]],
               [[5, 76.6], [-1, 72.5], [-4, 68], [-9, 66], [-15.4, 59], [-16.6, 50], [-11, 40], [-1, 37]]]
    };
    // Half widths of the shirt by height: front silhouette, chest side and back side of the profile.
    const TORSO = [[82, 8, 5, 6], [85, 15.5, 8.5, 10], [90, 22.5, 13.5, 14.5], [104, 22, 16.8, 16.4], [128, 19.6, 13.8, 12.8], [156, 21.4, 14.6, 15]];

    // Short hair by control points: outer contour left to right, then the hairline back.
    const CUT = {
        front: [[-14.4, 53], [-14.9, 46], [-12.8, 38.6], [-6.5, 34], [2, 32.6], [9.6, 33.8], [14, 39.4], [14.9, 46], [14.4, 53], [13, 50.6], [11.6, 46.6], [5, 45], [-4, 45.8], [-11.4, 47.4], [-13, 50.6]],
        side: [[-9.6, 67], [-15.8, 60], [-17.4, 49], [-13.2, 38.8], [-4, 33.6], [6, 32.2], [14.8, 34.8], [16.4, 39.4], [13.8, 43.4], [8, 44.4], [5, 47.6], [4.6, 54.6], [1, 55], [-3, 54.4], [-6.4, 61]],
        back: [[-14.4, 58], [-14.9, 46], [-12.8, 38.6], [-6.5, 34], [2, 32.6], [9.6, 33.8], [14, 39.4], [14.9, 46], [14.4, 58], [11.4, 65], [8, 68.6], [3, 69.2], [-3, 69.2], [-8, 68.6], [-11.4, 65]]
    };
    // Plasma locks: root, direction from vertical, length and width. The profile sweeps them back.
    const PLASMA = [[-12, 47, -54, 9.5, 4.2], [12, 47, 54, 9.5, 4.2], [-9.6, 42, -36, 11.5, 4.8], [9.6, 42, 36, 11.5, 4.8], [-5, 40, -17, 13, 5.2], [5.4, 40, 21, 12, 5.2], [0, 39.8, 4, 14.5, 5.6]];

    // Hair from the vector sheets in design/reference, by id. The three sheets of a piece share their nodes, so any turn
    // of the head is a blend of its two neighbours. Board units measured from the axis, four to one drawing unit.
    const VECTOR = {
        1: { // Raio
            base: ['MQLLLLLQQQQQQQQ',
                [-58, 186, -56, 146, -44, 134, -30, 132, -16, 142, 8, 112, 22, 128, 48, 94, 62, 134, 58, 186, 60, 204, 58, 214, 44, 196, 32, 206, 16, 188, 4, 186, -10, 204, -18, 206, -34, 192, -46, 198, -54, 212, -58, 214, -60, 200, -58, 186],
                [-64, 190, -60, 148, -48, 134, -34, 132, -20, 142, 4, 112, 18, 128, 64, 94, 68, 136, 59, 190, 46, 188, 36, 192, 30, 200, 22, 206, 8, 194, -4, 206, -18, 196, -30, 204, -40, 220, -48, 228, -58, 222, -62, 214, -68, 202, -64, 190],
                [-70, 196, -66, 150, -46, 134, -30, 132, -16, 142, 8, 112, 22, 128, 78, 94, 74, 146, 60, 190, 42, 186, 34, 190, 24, 206, 18, 218, 2, 212, -12, 216, -20, 232, -26, 244, -32, 258, -38, 268, -56, 256, -63, 240, -72, 218, -70, 196]],
            shade: ['MQQQQQ',
                [-58, 186, -56, 154, -44, 142, -36, 178, -14, 184, 16, 182, 42, 184, 52, 198, 58, 214, 12, 202, -58, 214],
                [-64, 190, -60, 156, -48, 144, -38, 180, -18, 186, 8, 184, 32, 186, 40, 196, 28, 204, -16, 206, -64, 214],
                [-70, 196, -66, 158, -46, 144, -36, 192, -22, 206, 4, 198, 34, 190, 2, 224, -38, 268, -64, 246, -70, 196]],
            light: ['MQQQQ',
                [-28, 142, 6, 112, 42, 104, 52, 128, 40, 152, 8, 144, -20, 156, -34, 152, -28, 142],
                [-32, 142, 2, 112, 54, 104, 56, 130, 36, 152, 4, 144, -26, 156, -40, 152, -32, 142],
                [-28, 142, 14, 112, 68, 104, 66, 132, 44, 154, 10, 144, -20, 156, -34, 152, -28, 142]]
        },
        8: { // Black power
            base: ['MQQQQQQQQQQQ',
                [-56, 226, -90, 222, -94, 186, -106, 154, -96, 122, -94, 82, -58, 68, -32, 44, 0, 48, 32, 44, 58, 68, 94, 82, 96, 122, 106, 154, 94, 186, 90, 222, 56, 226, 52, 188, 36, 176, 0, 172, -36, 176, -52, 188, -56, 226],
                [-68, 242, -104, 226, -108, 186, -118, 152, -108, 120, -102, 80, -64, 66, -34, 44, 0, 48, 34, 44, 58, 68, 90, 84, 90, 122, 94, 154, 76, 182, 58, 188, 48, 184, 34, 178, 12, 176, -28, 176, -52, 194, -62, 216, -68, 242],
                [-36, 264, -78, 262, -94, 232, -116, 198, -110, 158, -114, 114, -82, 82, -52, 46, -6, 48, 34, 46, 58, 76, 82, 104, 76, 142, 74, 170, 58, 180, 38, 176, 16, 178, -4, 188, -14, 206, -24, 224, -28, 240, -32, 254, -36, 264]],
            shade: ['MQQQQQQQQ',
                [-56, 226, -90, 222, -94, 186, -98, 156, -86, 138, -68, 176, -36, 176, 0, 172, 36, 176, 68, 176, 86, 138, 98, 156, 94, 186, 90, 222, 56, 226, 30, 188, -56, 226],
                [-68, 242, -104, 226, -108, 186, -112, 154, -98, 134, -80, 178, -52, 194, -20, 176, 12, 176, 44, 178, 66, 150, 80, 164, 76, 182, 58, 188, 48, 184, -12, 186, -68, 242],
                [-36, 264, -78, 262, -94, 232, -110, 198, -102, 160, -78, 194, -46, 210, -14, 198, 16, 178, 40, 176, 56, 154, 66, 168, 58, 180, 14, 196, -18, 214, -32, 240, -36, 264]],
            light: ['MQQQQ',
                [-72, 106, -52, 68, 0, 62, 52, 68, 72, 106, 52, 128, 0, 118, -52, 128, -72, 106],
                [-68, 106, -44, 66, 8, 62, 54, 70, 70, 108, 46, 128, 2, 118, -44, 128, -68, 106],
                [-74, 108, -46, 66, 6, 64, 48, 74, 60, 112, 36, 130, -6, 120, -48, 130, -74, 108]]
        },
        10: { // Moicano
            shaved: ['MQQQQQQ',
                [-56, 218, -56, 172, -34, 156, 0, 146, 34, 156, 56, 172, 56, 218, 42, 196, 28, 182, 0, 174, -28, 182, -42, 196, -56, 218],
                [-62, 226, -62, 170, -34, 152, 6, 144, 38, 158, 58, 174, 56, 204, 38, 184, 18, 178, -16, 178, -40, 196, -52, 210, -62, 226],
                [-66, 236, -72, 184, -46, 152, -4, 144, 34, 162, 56, 176, 56, 192, 30, 198, 14, 214, -16, 208, -32, 242, -48, 268, -66, 236]],
            base: ['MLLLLLLLLLLQQQ',
                [26, 180, 42, 118, 29, 124, 36, 84, 21, 94, 10, 58, -7, 94, -23, 84, -17, 124, -38, 122, -25, 160, -26, 170, -26, 180, -12, 174, 0, 174, 14, 174, 26, 180],
                [42, 180, 86, 104, 54, 116, 64, 66, 30, 94, 26, 56, -6, 96, -20, 80, -34, 126, -58, 128, -48, 168, -44, 186, -36, 202, -18, 184, 4, 172, 24, 172, 42, 180],
                [50, 180, 102, 98, 64, 112, 76, 64, 30, 96, 30, 56, -14, 98, -20, 76, -56, 124, -70, 122, -90, 176, -82, 220, -52, 254, -44, 200, -12, 176, 18, 162, 50, 180]],
            shade: ['MQQQQ',
                [-26, 180, -28, 156, -24, 144, 0, 140, 26, 146, 28, 162, 26, 180, 0, 170, -26, 180],
                [-36, 202, -46, 172, -38, 148, 0, 140, 42, 148, 44, 166, 42, 180, 4, 166, -36, 202],
                [-52, 254, -82, 208, -74, 154, -18, 134, 52, 146, 54, 166, 50, 180, -12, 158, -52, 254]],
            light: ['MQQQQ',
                [-7, 98, 6, 72, 16, 96, 18, 124, 14, 144, 2, 140, -10, 144, -12, 120, -7, 98],
                [-2, 100, 18, 72, 32, 96, 32, 124, 24, 144, 8, 140, -8, 144, -8, 120, -2, 100],
                [-14, 102, 12, 72, 32, 98, 32, 124, 22, 144, -2, 138, -24, 144, -24, 122, -14, 102]]
        },
        11: { // Box braids
            behind: ['MQQQZMQQQZMQQQ',
                [36, 178, 60, 214, 54, 312, 66, 328, 78, 312, 84, 196, 50, 158, 42, 166, 84, 208, 80, 318, 92, 334, 104, 318, 106, 190, 48, 152, 44, 160, 106, 200, 106, 298, 118, 314, 130, 298, 126, 180, 46, 146],
                [40, 190, 58, 230, 48, 308, 60, 324, 72, 308, 80, 210, 54, 176, 40, 180, 74, 220, 72, 290, 84, 306, 96, 290, 98, 200, 52, 164, -62, 168, -104, 196, -132, 290, -120, 308, -107, 296, -84, 224, -54, 204],
                [-8, 190, -10, 230, -12, 262, 0, 278, 12, 262, 18, 230, 20, 190, -62, 172, -116, 200, -134, 284, -122, 302, -109, 290, -92, 220, -54, 200, -66, 190, -98, 226, -104, 304, -92, 320, -79, 306, -68, 236, -44, 204]],
            base: ['MQQQQQQQZMQQQZMQQQZMQQQ',
                [-60, 198, -68, 146, -36, 132, -22, 128, -18, 142, 2, 124, 34, 132, 64, 146, 60, 198, 44, 176, 22, 172, -4, 170, -18, 164, -40, 172, -60, 198, -50, 154, -84, 196, -78, 314, -66, 330, -54, 314, -60, 214, -36, 178, -48, 150, -106, 190, -104, 318, -92, 334, -80, 318, -84, 208, -42, 172, -46, 146, -126, 180, -130, 298, -118, 314, -106, 300, -106, 200, -44, 166],
                [-72, 236, -84, 158, -38, 132, -20, 126, -12, 142, 14, 124, 42, 136, 66, 150, 60, 194, 44, 178, 26, 174, 8, 172, -6, 166, -44, 178, -72, 236, -56, 170, -64, 214, -52, 312, -40, 328, -28, 312, -34, 216, -32, 180, -64, 176, -82, 214, -80, 320, -68, 334, -56, 320, -54, 220, -44, 190, -68, 176, -104, 212, -108, 304, -96, 320, -83, 306, -78, 224, -54, 196],
                [-70, 252, -92, 158, -44, 132, -24, 126, -14, 142, 16, 126, 44, 142, 64, 156, 58, 188, 40, 178, 16, 178, 0, 178, -12, 186, -36, 200, -70, 252, -22, 172, -24, 220, -16, 312, -4, 328, 8, 312, 4, 220, 6, 180, -48, 184, -50, 230, -44, 320, -32, 334, -20, 320, -22, 226, -16, 186, -68, 200, -76, 240, -72, 308, -60, 324, -47, 310, -42, 234, -36, 196]],
            shade: ['MQQQQ',
                [-60, 198, -60, 166, -18, 154, 30, 156, 60, 198, 24, 170, -18, 164, -44, 174, -60, 198],
                [-72, 236, -66, 174, -8, 154, 40, 158, 60, 194, 30, 172, -6, 166, -46, 180, -72, 236],
                [-70, 252, -74, 182, -12, 164, 34, 162, 58, 188, 24, 176, -12, 186, -38, 202, -70, 252]],
            light: ['MQQQ',
                [-12, 146, 16, 130, 44, 146, 40, 158, 20, 156, 0, 152, -12, 146],
                [-6, 146, 24, 130, 50, 148, 44, 160, 26, 158, 6, 152, -6, 146],
                [-8, 146, 24, 132, 50, 152, 46, 164, 26, 160, 6, 154, -8, 146]]
        },
        15: { // Dreads
            behind: ['MQQQZMQQQZMQQQ',
                [34, 180, 42, 220, 40, 272, 58, 296, 76, 272, 84, 196, 52, 156, 40, 170, 68, 206, 76, 250, 98, 276, 114, 248, 112, 176, 48, 140, 40, 160, 88, 180, 106, 214, 130, 236, 142, 204, 118, 144, 46, 130],
                [36, 190, 50, 226, 46, 266, 64, 290, 82, 264, 90, 200, 54, 166, 36, 176, 64, 200, 78, 226, 100, 244, 110, 214, 100, 152, 50, 136, -60, 150, -116, 158, -142, 212, -134, 240, -108, 230, -92, 196, -56, 186],
                [-12, 190, -16, 226, -18, 254, 0, 276, 18, 254, 24, 226, 20, 190, -66, 206, -88, 240, -84, 284, -66, 306, -48, 282, -46, 240, -36, 206, -62, 150, -118, 160, -144, 214, -134, 242, -108, 232, -92, 196, -56, 186]],
            base: ['MQQQQQQZMQQQZMQQQZMQQQ',
                [-68, 198, -86, 130, -36, 122, -8, 86, 14, 116, 48, 92, 54, 128, 84, 146, 68, 198, 44, 172, 4, 172, -44, 172, -68, 198, -60, 164, -86, 220, -82, 276, -64, 300, -46, 276, -50, 220, -40, 182, -50, 144, -112, 176, -114, 248, -98, 276, -76, 254, -70, 206, -40, 176, -46, 130, -118, 142, -142, 204, -132, 236, -108, 218, -90, 184, -42, 164],
                [-78, 232, -100, 130, -42, 120, -14, 84, 12, 114, 50, 90, 56, 128, 84, 148, 66, 194, 44, 174, 14, 170, -40, 176, -78, 232, -62, 170, -68, 226, -60, 280, -42, 304, -24, 280, -24, 226, -28, 180, -70, 170, -98, 216, -100, 266, -82, 290, -62, 268, -56, 220, -44, 190, -66, 160, -112, 184, -128, 240, -114, 268, -92, 252, -78, 210, -54, 186],
                [-72, 250, -110, 136, -50, 120, -22, 84, 6, 112, 44, 90, 52, 130, 80, 150, 62, 190, 36, 176, 2, 184, -34, 196, -72, 250, -32, 172, -34, 226, -26, 278, -8, 302, 10, 278, 12, 226, 8, 182, -66, 186, -72, 236, -64, 284, -46, 308, -28, 284, -28, 230, -20, 190, -68, 180, -104, 214, -106, 262, -88, 288, -68, 268, -60, 220, -48, 196]],
            shade: ['MQQQQ',
                [-68, 198, -64, 164, -18, 152, 34, 152, 68, 198, 40, 172, 4, 172, -46, 172, -68, 198],
                [-78, 232, -76, 172, -14, 150, 44, 152, 66, 194, 44, 174, 14, 170, -42, 176, -78, 232],
                [-72, 250, -84, 184, -16, 162, 38, 156, 62, 190, 36, 176, 2, 184, -36, 198, -72, 250]],
            light: ['MQQQ',
                [-30, 128, -6, 102, 12, 126, 8, 142, -8, 138, -24, 142, -30, 128],
                [-34, 126, -10, 100, 10, 124, 6, 140, -10, 136, -28, 140, -34, 126],
                [-40, 126, -16, 100, 4, 122, 2, 138, -16, 136, -34, 140, -40, 126]]
        }
    };
    // Hats from the same kind of sheet. behind is what stays at the nape: the knot of the band and its two ends.
    const HATS = {
        1: { // Faixa
            behind: ['MQQQZMQQQZMQQQ',
                [-14, 176, 0, 172, 14, 176, 16, 190, 14, 200, 0, 204, -14, 200, -14, 188, -26, 206, -30, 222, -18, 228, -6, 216, -2, 202, 0, 192, 14, 188, 26, 206, 30, 222, 18, 228, 6, 216, 2, 202, 0, 192],
                [-74, 176, -62, 172, -50, 178, -48, 192, -50, 202, -62, 206, -74, 200, -72, 188, -96, 202, -112, 220, -100, 230, -82, 218, -70, 204, -62, 194, -68, 194, -84, 214, -90, 232, -76, 238, -64, 222, -58, 208, -56, 196],
                [-82, 176, -70, 172, -58, 178, -56, 192, -58, 202, -70, 206, -82, 200, -80, 188, -110, 198, -130, 218, -118, 230, -96, 218, -82, 204, -70, 194, -76, 194, -96, 214, -104, 234, -88, 242, -72, 224, -66, 208, -64, 196]],
            base: ['MQQQQ',
                [-60, 174, 0, 168, 60, 174, 62, 188, 60, 202, 0, 196, -60, 202, -62, 188, -60, 174],
                [-62, 174, -4, 168, 63, 174, 65, 188, 63, 202, -4, 196, -62, 202, -64, 188, -62, 174],
                [-70, 174, -14, 168, 63, 174, 65, 188, 63, 202, -14, 196, -70, 202, -72, 188, -70, 174]],
            shade: ['MQQQQ',
                [-60, 188, 0, 184, 60, 188, 61, 195, 60, 202, 0, 196, -60, 202, -61, 195, -60, 188],
                [-62, 188, -4, 184, 63, 188, 64, 195, 63, 202, -4, 196, -62, 202, -63, 195, -62, 188],
                [-70, 188, -14, 184, 63, 188, 64, 195, 63, 202, -14, 196, -70, 202, -71, 195, -70, 188]],
            light: ['MQQQQ',
                [-38, 175, 0, 171, 38, 175, 38, 182, 36, 185, 0, 182, -36, 185, -38, 182, -38, 175],
                [-36, 175, 6, 171, 46, 175, 46, 182, 44, 185, 6, 182, -34, 185, -36, 182, -36, 175],
                [-40, 175, 4, 171, 46, 175, 46, 182, 44, 185, 4, 182, -38, 185, -40, 182, -40, 175]]
        },
        2: { // Boné
            base: ['MQQQQ',
                [-60, 186, -60, 138, -30, 122, 0, 114, 30, 122, 60, 138, 60, 186, 0, 182, -60, 186],
                [-62, 186, -62, 138, -30, 122, 2, 114, 32, 122, 62, 138, 62, 186, 0, 182, -62, 186],
                [-70, 186, -70, 138, -38, 122, -4, 114, 30, 122, 62, 138, 62, 186, -4, 182, -70, 186]],
            detail: ['MQQQQ',
                [-60, 184, 0, 172, 60, 184, 62, 198, 52, 204, 0, 192, -52, 204, -62, 198, -60, 184],
                [-32, 180, 40, 170, 118, 184, 120, 200, 104, 206, 34, 192, -32, 202, -38, 192, -32, 180],
                [-4, 178, 68, 176, 132, 192, 132, 208, 118, 214, 62, 198, -4, 202, -10, 190, -4, 178]],
            shade: ['MQQQQ',
                [-60, 186, -58, 156, -38, 146, 0, 168, 38, 146, 58, 156, 60, 186, 0, 182, -60, 186],
                [-62, 186, -60, 156, -36, 146, 0, 168, 38, 148, 60, 158, 62, 186, 0, 182, -62, 186],
                [-70, 186, -68, 156, -42, 146, -4, 168, 36, 148, 60, 158, 62, 186, -4, 182, -70, 186]],
            light: ['MQQQ',
                [-32, 130, 0, 114, 32, 130, 28, 144, 0, 140, -28, 144, -32, 130],
                [-30, 130, 2, 114, 34, 130, 30, 144, 2, 140, -26, 144, -30, 130],
                [-36, 130, -2, 114, 32, 130, 28, 144, -2, 140, -32, 144, -36, 130]]
        },
        3: { // Gorro
            base: ['MQQQQ',
                [-60, 184, -60, 120, -30, 102, 0, 92, 30, 102, 60, 120, 60, 184, 0, 180, -60, 184],
                [-62, 184, -62, 120, -30, 102, 2, 92, 32, 102, 62, 120, 62, 184, 0, 180, -62, 184],
                [-70, 184, -70, 118, -38, 102, -4, 92, 30, 102, 62, 120, 62, 184, -4, 180, -70, 184]],
            detail: ['MQQQQ',
                [-62, 162, 0, 156, 62, 162, 64, 182, 62, 200, 0, 194, -62, 200, -64, 182, -62, 162],
                [-64, 162, 0, 156, 64, 162, 66, 182, 64, 200, 0, 194, -64, 200, -66, 182, -64, 162],
                [-72, 162, -4, 156, 64, 162, 66, 182, 64, 200, -4, 194, -72, 200, -74, 182, -72, 162]],
            shade: ['MQQQQ',
                [-62, 180, 0, 174, 62, 180, 63, 190, 62, 200, 0, 194, -62, 200, -63, 190, -62, 180],
                [-64, 180, 0, 174, 64, 180, 65, 190, 64, 200, 0, 194, -64, 200, -65, 190, -64, 180],
                [-72, 180, -4, 174, 64, 180, 65, 190, 64, 200, -4, 194, -72, 200, -73, 190, -72, 180]],
            light: ['MQQQ',
                [-32, 124, 0, 108, 32, 124, 28, 138, 0, 134, -28, 138, -32, 124],
                [-30, 124, 2, 108, 34, 124, 30, 138, 2, 134, -26, 138, -30, 124],
                [-36, 124, -2, 108, 32, 124, 28, 138, -2, 134, -32, 138, -36, 124]]
        }
    };
    // Three frames for the twelve glasses: 1, 4, 7 and 10 are Solar, 2, 5, 8 and 11 are Carbono, 3, 6, 9 and 12 are Pop.
    // behind is the arm, drawn over the face and under the hair.
    const GLASSES = {
        1: { // Solar
            behind: ['MQQQZMQQQ',
                [-58, 218, -58, 230, -56, 242, -48, 242, -44, 238, -46, 226, -48, 218, 48, 218, 46, 226, 44, 238, 48, 242, 56, 242, 58, 230, 58, 218],
                [-18, 220, -40, 224, -58, 236, -57, 246, -50, 246, -36, 236, -18, 232, 34, 220, 36, 228, 36, 238, 38, 240, 40, 238, 40, 228, 38, 220],
                [30, 220, -16, 224, -66, 238, -64, 248, -52, 246, -10, 234, 32, 230, 54, 220, 55, 228, 55, 238, 57, 240, 58, 238, 58, 228, 56, 220]],
            base: ['MQQQQZMQQQZMQQQ',
                [-50, 214, 0, 204, 50, 214, 52, 222, 50, 226, 0, 218, -50, 226, -52, 222, -50, 214, -52, 216, -28, 206, -4, 218, -4, 250, -30, 260, -50, 254, -52, 216, 4, 218, 28, 206, 52, 216, 50, 254, 30, 260, 4, 250, 4, 218],
                [-18, 214, 28, 204, 62, 214, 64, 222, 62, 226, 28, 218, -18, 226, -20, 222, -18, 214, -20, 216, 6, 206, 28, 218, 28, 250, 2, 260, -18, 254, -20, 216, 32, 218, 50, 206, 64, 216, 62, 254, 46, 260, 32, 250, 32, 218],
                [28, 214, 46, 206, 60, 214, 61, 222, 60, 226, 46, 220, 28, 226, 26, 222, 28, 214, 28, 216, 44, 206, 56, 218, 56, 250, 42, 260, 28, 254, 28, 216, 52, 218, 57, 208, 61, 218, 61, 250, 56, 256, 52, 248, 52, 218]],
            lens: ['MQQQZMQQQ',
                [-46, 220, -28, 214, -10, 222, -10, 246, -30, 254, -46, 248, -46, 220, 10, 222, 28, 214, 46, 220, 46, 248, 30, 254, 10, 246, 10, 222],
                [-14, 220, 6, 214, 22, 222, 22, 246, 2, 254, -14, 248, -14, 220, 36, 222, 50, 214, 60, 220, 60, 248, 46, 254, 36, 246, 36, 222],
                [32, 220, 44, 214, 54, 222, 54, 246, 42, 254, 32, 248, 32, 220, 54, 222, 57, 216, 60, 222, 60, 246, 56, 250, 54, 244, 54, 222]],
            shine: ['MQQQZMQQQ',
                [-38, 222, -26, 218, -18, 224, -26, 238, -38, 242, -42, 232, -38, 222, 18, 224, 28, 218, 38, 222, 30, 238, 18, 242, 14, 232, 18, 224],
                [-6, 222, 6, 218, 14, 224, 6, 238, -6, 242, -10, 232, -6, 222, 40, 224, 48, 218, 56, 222, 50, 238, 40, 242, 38, 232, 40, 224],
                [36, 222, 44, 218, 48, 224, 44, 238, 36, 242, 34, 232, 36, 222, 55, 224, 57, 220, 58, 224, 57, 236, 55, 240, 54, 232, 55, 224]]
        },
        2: { // Carbono
            behind: ['MQQQZMQQQ',
                [-58, 216, -58, 230, -56, 242, -48, 242, -44, 238, -46, 224, -48, 216, 48, 216, 46, 224, 44, 238, 48, 242, 56, 242, 58, 230, 58, 216],
                [-28, 218, -58, 224, -82, 238, -80, 248, -68, 246, -48, 234, -24, 230, 58, 216, 60, 226, 60, 238, 62, 240, 64, 238, 64, 226, 62, 216],
                [22, 216, -24, 222, -66, 238, -64, 248, -50, 246, -14, 232, 26, 228, 58, 218, 59, 226, 59, 238, 61, 240, 62, 238, 62, 226, 60, 218]],
            base: ['MQQQQQ',
                [-58, 214, 0, 206, 58, 214, 60, 234, 46, 242, 22, 242, 0, 234, -22, 242, -46, 242, -60, 234, -58, 214],
                [-28, 214, 26, 206, 64, 214, 66, 234, 54, 242, 38, 242, 26, 234, 8, 242, -16, 242, -30, 234, -28, 214],
                [16, 214, 42, 206, 62, 214, 62, 234, 54, 242, 44, 242, 38, 235, 28, 242, 20, 240, 14, 232, 16, 214]],
            lens: ['MQQQQQ',
                [-52, 218, 0, 212, 52, 218, 52, 232, 42, 238, 20, 238, 0, 232, -20, 238, -42, 238, -52, 232, -52, 218],
                [-22, 218, 26, 212, 60, 218, 60, 232, 52, 238, 38, 238, 26, 232, 8, 238, -12, 238, -22, 232, -22, 218],
                [22, 218, 42, 212, 58, 218, 58, 232, 52, 238, 44, 238, 38, 233, 30, 238, 24, 236, 20, 230, 22, 218]],
            shine: ['MQQQ',
                [-36, 218, 0, 212, 36, 218, 32, 226, 0, 222, -32, 226, -36, 218],
                [-8, 218, 24, 212, 52, 218, 48, 226, 24, 222, -4, 226, -8, 218],
                [28, 218, 42, 212, 54, 218, 52, 226, 42, 222, 30, 226, 28, 218]]
        },
        3: { // Pop
            behind: ['MQQQZMQQQ',
                [-58, 220, -58, 232, -56, 244, -48, 244, -44, 238, -46, 226, -48, 220, 48, 220, 46, 226, 44, 238, 48, 244, 56, 244, 58, 232, 58, 220],
                [-30, 222, -60, 226, -82, 238, -80, 248, -68, 246, -48, 234, -26, 232, 56, 220, 58, 228, 58, 240, 60, 242, 62, 240, 62, 228, 60, 220],
                [28, 220, -20, 224, -66, 238, -64, 248, -50, 246, -12, 232, 30, 230, 56, 220, 57, 228, 57, 240, 59, 242, 60, 240, 60, 228, 58, 220]],
            base: ['MQQQZMQQQQZMQQQQ',
                [-8, 224, 0, 218, 8, 224, 8, 234, 0, 232, -8, 234, -8, 224, -56, 236, -56, 206, -28, 206, 0, 206, 0, 236, 0, 264, -28, 264, -56, 264, -56, 236, 2, 236, 2, 206, 28, 206, 56, 206, 56, 236, 56, 264, 28, 264, 2, 264, 2, 236],
                [22, 224, 28, 218, 34, 224, 34, 234, 28, 232, 22, 234, 22, 224, -24, 236, -24, 206, 2, 206, 28, 206, 28, 236, 28, 264, 2, 264, -24, 264, -24, 236, 30, 236, 30, 206, 48, 206, 64, 206, 64, 236, 64, 264, 48, 264, 30, 264, 30, 236],
                [48, 224, 51, 218, 55, 224, 55, 234, 51, 232, 48, 234, 48, 224, 24, 236, 24, 206, 40, 206, 56, 206, 56, 236, 56, 264, 40, 264, 24, 264, 24, 236, 53, 236, 53, 208, 58, 208, 62, 208, 62, 236, 62, 262, 58, 262, 53, 262, 53, 236]],
            lens: ['MQQQQZMQQQQ',
                [-48, 236, -48, 216, -28, 216, -8, 216, -8, 236, -8, 256, -28, 256, -48, 256, -48, 236, 10, 236, 10, 216, 28, 216, 48, 216, 48, 236, 48, 256, 28, 256, 10, 256, 10, 236],
                [-16, 236, -16, 216, 2, 216, 20, 216, 20, 236, 20, 256, 2, 256, -16, 256, -16, 236, 36, 236, 36, 216, 48, 216, 58, 216, 58, 236, 58, 256, 48, 256, 36, 256, 36, 236],
                [30, 236, 30, 216, 42, 216, 54, 216, 54, 236, 54, 256, 42, 256, 30, 256, 30, 236, 54, 236, 54, 218, 58, 218, 61, 218, 61, 236, 61, 252, 58, 252, 54, 252, 54, 236]],
            shine: ['MQQQZMQQQ',
                [-40, 224, -28, 218, -18, 224, -24, 234, -38, 236, -42, 230, -40, 224, 18, 224, 30, 218, 40, 224, 34, 234, 20, 236, 16, 230, 18, 224],
                [-8, 224, 2, 218, 12, 224, 6, 234, -6, 236, -10, 230, -8, 224, 40, 224, 48, 218, 54, 224, 50, 234, 42, 236, 38, 230, 40, 224],
                [34, 224, 40, 218, 46, 224, 42, 234, 35, 236, 32, 230, 34, 224, 55, 224, 57, 220, 59, 224, 57, 234, 55, 236, 54, 230, 55, 224]]
        }
    };
    const CROWN = 'M112.6 53Q111 38 121 33.4Q128 30 135 33.4Q145 38 143.4 53Q128 57 112.6 53Z'; // long hair from behind
    // capped: a cap presses the volume down, so what is wider than the cap leaves it in a round fold.
    // A sheet of locks closes each one with Z; split gives them apart, in order.
    function sheet(def, yaw, capped) { return new Path2D(trace(def, yaw, capped)); }
    const split = (def, yaw, capped) => trace(def, yaw, capped).split('Z').filter(Boolean).map(d => ({ q: new Path2D(d + 'Z'), p: d.match(/-?[\d.]+(e-?\d+)?/g).map(Number) }));
    // Points along the first closed shape of a traced sheet.
    function flatten(p, ops) {
        const out = [[p[0], p[1]]]; let n = 2;
        for (const o of ops.split('Z')[0].slice(1)) {
            const [a, b] = out[out.length - 1], q = p.slice(n, n += o === 'Q' ? 4 : 2), [u, v] = q, [x, y] = q.slice(-2);
            for (let i = 1; i < 9; i++) { const t = i / 8; out.push(o === 'Q' ? [(1 - t) ** 2 * a + 2 * t * (1 - t) * u + t * t * x, (1 - t) ** 2 * b + 2 * t * (1 - t) * v + t * t * y] : [lerp(a, x, t), lerp(b, y, t)]); }
        }
        return out;
    }
    function trace([ops, ...sheets], yaw, capped) {
        const deg = Math.abs(yaw) / rad, i = deg < 34 ? 0 : 1, f = clamp(i ? (deg - 34) / 56 : deg / 34, 0, 1), way = yaw < 0 ? -1 : 1;
        let n = 0;
        const point = () => {
            let [x, y] = [n, n + 1].map(j => lerp(sheets[i][j], sheets[i + 1][j], f)); n += 2;
            if (capped) { const out = Math.max(0, Math.abs(x) - 58) * .6; if (out) x = Math.sign(x) * (58 + out); if (y < 204) y = 176 + out; }
            return 128 + way * x / 4 + ' ' + y / 4;
        };
        return [...ops].map(o => o === 'Z' ? o : o + point() + (o === 'Q' ? ' ' + point() : '')).join('') + 'Z';
    }

    function paint(c, s, view = 'front', pose = {}) {
        const t = reducedMotion.matches ? 0 : performance.now() / 1000;
        const pulse = 'hsl(' + ((t * 72 + 155) % 360) + ' 94% 68%)';
        const r = rig(view, pose), skin = tones[s.skin] || tones[0], hat = s.hat || 0;
        const [main, trim, shorts] = Kit.palette[s.clothes] || Kit.palette[0];
        const m = Math.abs(r.s), isBack = r.co < -.2, god = s.clothes === 14, turned = m > .3;
        const kick = hat === 13 && r.action && r.f ? r.f : 0;
        // The match needs a heavier contour than the wardrobe to hold at 92 pixels.
        const edge = view === 'play' ? 2.5 : 1.8, cold = '#1f2c6b38';
        c.save();
        c.lineJoin = c.lineCap = 'round';
        const shape = (d, fill, line = ink, w = edge) => {
            const q = typeof d === 'string' ? new Path2D(d) : d;
            if (fill) { c.fillStyle = fill; c.fill(q); }
            if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(q); }
        };
        const clipped = (q, fn) => { c.save(); c.clip(q); fn(); c.restore(); };
        const seg = (a, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
        const along = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
        const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
        // One contour around several pieces, so joints never show a line.
        const outline = (paths, col = ink) => paths.forEach(q => shape(q, null, col, edge * 2));
        // Dark cloth vanishes on a night pitch, so in the match its contour turns steel blue.
        const contour = col => {
            if (view !== 'play' || !/^#[0-9a-f]{6}$/i.test(col)) return ink;
            const v = parseInt(col.slice(1), 16);
            return .3 * (v >> 16) + .59 * (v >> 8 & 255) + .11 * (v & 255) < 52 ? '#5b7fae' : ink;
        };
        // Tapered limb. front and rear are bulges at one and two thirds; flat cuts the end like cloth.
        function limb(a, b, ra, rb, front = [0, 0], rear = [0, 0], flat) {
            const g = angle(a, b), n = [Math.cos(g - Math.PI / 2), Math.sin(g - Math.PI / 2)], v = [Math.cos(g), Math.sin(g)];
            const at = (k, side, bulge) => { const w = side * (lerp(ra, rb, k) + bulge); return [lerp(a[0], b[0], k) + n[0] * w, lerp(a[1], b[1], k) + n[1] * w]; };
            const q = new Path2D();
            q.arc(a[0], a[1], ra, g + Math.PI / 2, g + Math.PI * 1.5);
            q.bezierCurveTo(...at(.33, 1, front[0]), ...at(.67, 1, front[1]), ...at(1, 1, 0));
            if (flat) q.quadraticCurveTo(b[0] + v[0] * flat, b[1] + v[1] * flat, ...at(1, -1, 0));
            else q.arc(b[0], b[1], rb, g - Math.PI / 2, g + Math.PI / 2);
            q.bezierCurveTo(...at(.67, -1, rear[1]), ...at(.33, -1, rear[0]), ...at(0, -1, 0));
            q.closePath();
            return q;
        }
        // Cold shadow on the rear edge (or the inner edge from the front): mirroring never moves the light.
        function shade(q, a, b, ra, rb, side = -1, depth = .8) {
            const g = angle(a, b), n = [side * Math.cos(g - Math.PI / 2), side * Math.sin(g - Math.PI / 2)];
            clipped(q, () => seg([a[0] + n[0] * ra, a[1] + n[1] * ra], [b[0] + n[0] * rb, b[1] + n[1] * rb], cold, (ra + rb) / 2 * depth * 2));
        }
        // Band across a limb at k, for cuffs and socks.
        function band(a, b, k, w, col) {
            const p = along(a, b, k), g = angle(a, b) + Math.PI / 2, v = [Math.cos(g) * 16, Math.sin(g) * 16];
            c.lineCap = 'butt'; seg([p[0] - v[0], p[1] - v[1]], [p[0] + v[0], p[1] + v[1]], col, w); c.lineCap = 'round';
        }

        const n = s.shoes || 0, accent = n === 14 ? pulse : Kit.boots[n] || Kit.boots[0];
        const sock = god ? '#0f131f' : white;
        const [cloth, seam] = Kit.shortsTone(s.shorts || 0, main, shorts, pulse);
        const divine = s.shorts === 13;
        const inner = leg => turned ? -1 : leg.side * (isBack ? -1 : 1);

        function drawLeg(leg) {
            const { hip, knee, ankle } = leg, calfBack = lerp(1.2, 3.6, m);
            const thigh = limb(hip, knee, 10.6, 7, [1.6, 1], [1, .2]);
            const calf = limb(knee, ankle, 6.9, 4.4, turned ? [1, .2] : [1.4, .2], [calfBack, 1]);
            outline([thigh]); outline([calf], contour(sock));
            shape(thigh, skin, null); shade(thigh, hip, knee, 10.6, 7, inner(leg), .5);
            shape(calf, sock, null);
            clipped(calf, () => {
                band(knee, ankle, -.06, 11, skin);
                band(knee, ankle, .19, 4.6, trim);
                if (god) band(knee, ankle, .3, 1.8, halo);
                band(knee, ankle, .075, 1, '#0c142e99');
            });
            shade(calf, knee, ankle, 7.4, 4.4, inner(leg), .5);
            const g = angle(hip, knee), k = [knee[0] + Math.cos(g) * 1, knee[1] + Math.sin(g) * 1];
            if (!isBack) seg([k[0] + (turned ? 1.5 : -3), k[1]], [k[0] + (turned ? 4.5 : 3), k[1] - (turned ? 1.4 : 0)], '#5e221a55', 1);
            // Boot in its own frame: heel at -10.5, toe at 20.
            c.save();
            c.translate(...ankle);
            const dark = c.createLinearGradient(0, -7, 0, 11), lit = n === 15 ? '#1c2233' : n >= 11 ? '#11132c' : accent;
            for (const [o, v] of [[0, lit], [.62, n === 15 ? '#0b0d18' : accent], [1, ink]]) dark.addColorStop(o, v);
            const lace = n === 15 ? halo : n >= 11 ? '#0c142e' : white, sole = n === 15 ? gold : n >= 11 ? accent : '#e6ecf6';
            if (turned) {
                c.scale(r.s, 1); c.rotate(leg.toe);
                const boot = new Path2D('M-8.4 -7.4L3.4 -7.8Q5.6 -3.4 11 -1Q19.6 2 20 8L19.4 9.6H-10Q-11.4 2 -8.4 -7.4Z');
                const plate = new Path2D('M-10.2 8.6H20L18.6 11H-9.4Z');
                shape('M-7 11V12.6M-2 11V12.6M9 11V12.6M15 11V12.4', null, ink, 3); outline([boot, plate], contour(n === 15 ? '#0b0d18' : n >= 11 ? '#11132c' : accent));
                shape(boot, dark, null);
                shape('M-2 9L1 1.8L8.8 3.6L7.4 9Z', n === 15 ? '#23304a' : '#ffffff33', null);
                shape('M-8 -1Q-3 1.4 -6.4 9', null, '#0c142e55', 1);
                shape(plate, sole, null);
                shape('M3.4 -5L6.6 -5.4M4.8 -2.4L8 -3.4M7 -.2L10 -1.6', null, lace, 1.4);
            } else {
                c.scale(leg.side * (isBack ? -1 : 1), 1);
                const boot = new Path2D(isBack ? 'M-5.4 -7Q-7 2 -5.8 9.4H7.4Q8.6 2 5.2 -7Z' : 'M-5 -7.4H5Q6.4 -2 9.4 2.6Q12.6 7.6 10 9.8H-3.6Q-6.6 8 -5.8 2Z');
                shape(isBack ? 'M-4 10V12.4M1 10V12.4M6 10V12.4' : 'M-2 10V12.4M4 10V12.4M9 10V12.2', null, ink, 3); outline([boot]);
                shape(boot, dark, null);
                clipped(boot, () => shape(isBack ? 'M-8 8.8H10' : 'M-8 9.4H14', null, sole, 2.4));
                if (!isBack) shape('M-2.4 -3.4L4 -2.6M-2 -.4L5.4 .6M-1.2 2.6L6.6 3.6', null, lace, 1.4);
            }
            c.restore();
        }
        const shortsPath = leg => limb(leg.hip, along(leg.hip, leg.knee, .67), turned ? 12.2 : 11.6, turned ? 12 : 10.4, [.6, .6], [.8, .6], 1.2);
        function dressShorts(leg, q) {
            const end = along(leg.hip, leg.knee, .67), g = angle(leg.hip, end), v = [Math.cos(g), Math.sin(g)], u = [v[1], -v[0]];
            const at = (k, o) => [leg.hip[0] + v[0] * k + u[0] * o, leg.hip[1] + v[1] * k + u[1] * o], L = Math.hypot(end[0] - leg.hip[0], end[1] - leg.hip[1]);
            const out = turned ? 0 : leg.side * (isBack ? -1 : 1) * 9.4;
            shape(q, cloth, null);
            clipped(q, () => {
                if (s.shorts === 5) for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) seg(at(4 + j * 6, -9 + i * 6), at(6.5 + j * 6, -9 + i * 6), seam, 5);
                if (s.shorts === 8) for (let i = 0; i < 3; i++) seg(at(8 + i * 8, 13), at(12 + i * 8, 2), seam, 2.6);
                seg(at(-12, out), at(L + 4, out), seam, [3, 9, 12].includes(s.shorts) ? 5 : 2.4);
                if (divine) seg(at(-12, out + (turned ? 3 : -Math.sign(out) * 2.6)), at(L - 2, out + (turned ? 3 : -Math.sign(out) * 2.6)), halo, 1.3);
                c.lineCap = 'butt';
                if (divine || [4, 6, 10, 11].includes(s.shorts)) seg(at(L - .6, -20), at(L - .6, 20), seam, divine ? 4 : 2.6);
                else seg(at(L - 2.2, -20), at(L - 2.2, 20), '#00000033', .9);
                c.lineCap = 'round';
            });
            shade(q, leg.hip, end, 12.2, 12, inner(leg), .42);
            if (divine && !isBack && leg.side < 0) Kit.sun(c, ...at(L - 9, turned ? -4 : 3), 1.9, 3);
        }

        const sleevePath = arm => limb(arm.shoulder, along(arm.shoulder, arm.elbow, .74), 8.6, 8, [.8, .7], [.6, .5], 1);
        function drawArm(arm) {
            const { shoulder, elbow, wrist, hand } = arm;
            const upper = limb(shoulder, elbow, 6.8, 5.2, [1, .2], [.5, .6]), fore = limb(elbow, wrist, 5.3, 3.5, [1.4, .2], [1, .2]);
            const g = angle(wrist, hand), v = [Math.cos(g), Math.sin(g)], u = [v[1], -v[0]], at = (k, o) => [wrist[0] + v[0] * k + u[0] * o, wrist[1] + v[1] * k + u[1] * o];
            const palm = limb(at(1.5, 0), at(8, .4), 4, 3.5, [.6, .4], [.4, .4]), thumb = limb(at(2, 2.4), at(6.6, 4.4), 1.7, 1.4);
            outline([upper, fore, thumb, palm]);
            for (const q of [upper, fore, thumb, palm]) shape(q, skin, null);
            const side = turned ? -1 : arm.side * (isBack ? -1 : 1);
            shade(upper, shoulder, elbow, 6.8, 5.2, side, .5); shade(fore, elbow, wrist, 5.4, 3.5, side, .5);
            seg(at(5.5, -1.4), at(9.6, -1), '#5e221a66', .8);
        }
        function dressSleeve(arm, q) {
            const end = along(arm.shoulder, arm.elbow, .74);
            shape(q, main, null);
            clipped(q, () => { band(arm.shoulder, end, .93, 4.2, trim); band(arm.shoulder, end, .8, .8, '#0c142e55'); });
            shade(q, arm.shoulder, end, 8.6, 8, turned ? -1 : arm.side * (isBack ? -1 : 1), .45);
        }
        const half = (v, k) => Math.hypot(v[1] * r.co, v[k] * r.s);
        const torso = (() => {
            const q = new Path2D(), right = TORSO.map(v => r.body(half(v, 2), v[0])), left = TORSO.map(v => r.body(-half(v, 3), v[0])).reverse();
            curve(q, right, true); q.quadraticCurveTo(...r.body(0, 158.5), ...left[0]); curve(q, left);
            const dip = r.body(2.5 * r.s, isBack ? 84.5 : 95); q.quadraticCurveTo(...dip, ...right[0]); q.closePath();
            return { q, collar: [left.at(-1), dip, right[0]] };
        })();
        function dressTorso() {
            const q = torso.q, row = (k, y) => r.body(k * lerp(21.5, 15.5, m), y);
            const line = (pts, col, w) => { const p = new Path2D(); pts.forEach(([k, y], i) => p[i ? 'lineTo' : 'moveTo'](...row(k, y))); shape(p, null, col, w); };
            shape(q, main, null);
            clipped(q, () => {
                const id = s.clothes || 0;
                if (id === 2) for (const k of [-.9, -.3, .3, .9]) line([[k, 78], [k, 164]], trim, 6);
                if (id === 3) line([[-.45, 78], [-.45, 164]], trim, 6);
                if (id === 4) line([[1.1, 92], [-1.1, 142]], trim, 10);
                if (id === 5) { line([[-.3, 78], [-.3, 164]], trim, 4.5); line([[-1.2, 108], [1.2, 108]], trim, 4.5); }
                if (id === 8) for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) line([[-1.05 + i * .42, 86 + j * 11.5], [-1.05 + i * .42, 90 + j * 11.5]], trim, 8.4);
                if (id === 9) for (const y of [104, 119, 134]) line([[-1.2, y - 6], [0, y + 4], [1.2, y - 6]], trim, 4);
                if ([1, 6, 7, 10].includes(id)) for (const y of [104, 120, 136]) line([[-1.2, y - 7], [0, y + 5], [1.2, y - 7]], '#ffffff26', 3);
                if (id >= 11 && id <= 13) for (let i = 0; i < 5; i++) line([[-.9 + i * .45, 162], [-.75 + i * .45, 138], [-.85 + i * .45, 136], [-.6 + i * .45, 112]], id === 13 ? pulse : trim, 2);
                if (god) for (const k of [-1, 1]) { line([[k * .74, 118], [k * .56, 128], [k * .6, 162]], halo, 1.5); line([[k * .95, 92], [k * .5, 87]], halo, 1.3); }
                // Broad cold folds of the reference: under the arms, below the chest, at the waist.
                const fold = pts => { const p = new Path2D(); pts.forEach(([k, y], i) => p[i ? 'lineTo' : 'moveTo'](...row(k, y))); p.closePath(); shape(p, cold, null); };
                fold([[-1.2, 92], [-.86, 104], [-.7, 112], [-.88, 124], [-.8, 160], [-1.2, 160]]);
                if (m < .6) fold([[1.2, 92], [.86, 104], [.7, 112], [.88, 124], [.8, 160], [1.2, 160]]);
                else fold([[-.1, 134], [.5, 120], [.2, 131], [.55, 141]]);
                fold([[-.78, 132], [-.35, 120], [-.58, 140]]);
                line([[-1.2, 153.4], [1.2, 153.4]], '#0c142e40', .8);
            });
            shape(new Path2D(`M${torso.collar[0]}Q${torso.collar[1]} ${torso.collar[2]}`), null, ink, 5.2);
            shape(new Path2D(`M${torso.collar[0]}Q${torso.collar[1]} ${torso.collar[2]}`), null, trim, 3);
            const chest = r.body(lerp(0, 9.5, m) * (r.s < 0 ? -1 : 1), 109);
            if (!isBack && god) Kit.sun(c, ...chest, m > .6 ? 3.8 : 5.4, 4);
            else if (!isBack && m < .9) {
                const p = r.body(10 * r.co, 103);
                shape(`M${p[0] - 2.6} ${p[1] - 3}h5.2v4.4l-2.6 2.6l-2.6 -2.6Z`, shorts, white, .9);
            }
            // Numbers stay readable when the athlete faces left.
            if (m < .75 && (isBack || !god)) {
                const p = r.body(0, isBack ? 126 : 133);
                c.save(); c.translate(...p); if (c.getTransform().a < 0) c.scale(-1, 1);
                c.font = '900 ' + (isBack ? 30 : 16) + 'px Arial'; c.textAlign = 'center';
                c.lineWidth = 2.2; c.strokeStyle = god ? '#05060b' : ink; c.fillStyle = god ? gold : white;
                c.strokeText('10', 0, 0); c.fillText('10', 0, 0); c.restore();
            }
        }
        const onHead = () => { c.translate(...r.body(1.5 * r.s, 80)); c.rotate(r.lean * .35 * r.s + r.tilt); c.translate(-128, -80); };
        // Long hair: each lock is filled over the one behind it, with a thin line between them.
        const long = (VECTOR[s.hair] || {}).behind && VECTOR[s.hair], hairColor = s.hairColor || ink;
        const lockLine = parseInt(hairColor.slice(1, 3), 16) + parseInt(hairColor.slice(3, 5), 16) < 150 ? '#7f95b8a0' : '#0c142eb0';
        const locksOf = (layer, yaw = isBack ? -1e-9 : r.headYaw) => split(long[layer], yaw, [2, 3, 5, 6].includes(hat));
        function drawLocks(locks, dim) {
            const mid = (a, b, d, t) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * d;
            for (const { q, p } of [...locks].reverse()) {
                shape(q, hairColor, null);
                if (dim) shape(q, '#00000038', null);
                // Weave for the braids, loose coils for the dreads, along the two sides of the lock.
                const braid = s.hair === 11, step = (braid ? 5 : 7) / Math.max(1, p[5] - p[1]);
                clipped(q, () => { for (let t = braid ? .2 : .3, n = 0; t < 1; t += step, n++) {
                    const l = [mid(p[0], p[2], p[4], t), mid(p[1], p[3], p[5], t)], e = [mid(p[12], p[10], p[8], t), mid(p[13], p[11], p[9], t)], m = [(l[0] + e[0]) / 2, (l[1] + e[1]) / 2];
                    if (braid) shape(`M${l}L${m[0]} ${m[1] + 2.2}L${e}`, null, lockLine, .9);
                    else shape(n % 2 ? `M${l}Q${l[0]} ${m[1] + 2} ${m[0]} ${m[1] + 1.6}` : `M${e}Q${e[0]} ${m[1] + 2} ${m[0]} ${m[1] + 1.6}`, null, lockLine, .9);
                } });
                shape(q, null, lockLine, view === 'play' ? 1.5 : 1);
            }
        }
        // What hangs behind the neck and the shoulders is drawn before them.
        function drawBehind() {
            if (!long || isBack) return;
            const locks = locksOf('behind');
            c.save(); onHead(); outline(locks.map(l => l.q), contour(hairColor)); drawLocks(locks, m > .3 || view === 'quarter'); c.restore();
        }
        // Hats redrawn from a vector sheet. The code adds colour, seams and knit.
        const lid = HATS[hat], lidColor = [0, trim, '#e73737', '#145a81'][hat], lidYaw = isBack ? -1e-9 : r.headYaw;
        function drawKnot() {
            const parts = split(lid.behind, lidYaw);
            outline(parts.map(l => l.q), contour(lidColor));
            for (const { q } of parts.reverse()) { shape(q, lidColor, null); if (!isBack) shape(q, '#0000002e', null); shape(q, null, '#0c142eb0', 1); }
        }
        // A band goes around the hair: where the hair is wider than the skull, it stretches to the edge of the hair.
        const bandFit = () => {
            const hair = hat === 1 && VECTOR[s.hair] && s.hair !== 8 ? split(VECTOR[s.hair].base, lidYaw)[0].p : null, p = split(lid.base, lidYaw)[0].p.filter((_, i) => i % 2 === 0);
            let left = Math.min(...p), right = Math.max(...p); const from = [left, right];
            if (hair) for (const [x, y] of flatten(hair, VECTOR[s.hair].base[0])) if (y > 44 && y < 50) { left = Math.min(left, x - .4); right = Math.max(right, x + .4); }
            return [left, right, (right - left) / (from[1] - from[0]), from[0]];
        };
        function drawHat() {
            c.save();
            if (hat === 1) { const [left, , k, from] = bandFit(); c.translate(left, s.hair === 8 ? 1.8 : 0); c.scale(k, 1); c.translate(-from, 0); }
            const base = sheet(lid.base, lidYaw), flap = lid.detail && !(hat === 2 && isBack) ? split(lid.detail, lidYaw)[0] : null;
            outline(flap ? [base, flap.q] : [base], contour(lidColor)); shape(base, lidColor, null);
            clipped(base, () => {
                if (hat !== 3) shape(sheet(lid.shade, lidYaw), '#00000030', null);
                shape(sheet(lid.light, lidYaw), hat === 3 ? '#ffffff1f' : '#ffffff3d', null);
                if (hat === 2) for (const a of [-1, 1]) shape(`M${128 + 2 * r.s} 29Q${128 + a * 9 + 3 * r.s} 34 ${128 + a * 8 + 3 * r.s} 47`, null, '#0c142e59', 1);
            });
            if (hat === 2 && isBack) shape('M120.6 46.6Q128 36.6 135.4 46.6Z', s.hair ? s.hairColor || ink : skin, ink, 1.3);
            if (flap) {
                const p = flap.p, l = p[0], w = p[4] - l;
                shape(flap.q, hat === 2 ? '#a81f2e' : '#1f76a3', null);
                clipped(flap.q, () => {
                    if (hat === 3) { shape(sheet(lid.shade, lidYaw), '#00000030', null); for (let i = 1; i < 10; i++) { const x = l + w * (.5 - .5 * Math.cos(Math.PI * i / 10)); shape(`M${x} 38V52`, null, '#0c142e59', 1); } }
                    else shape(`M${p[0]} ${p[1] + 1.6}Q${p[2]} ${p[3] + 1.6} ${p[4]} ${p[5] + 1.6}`, null, '#ffffff38', 1.1);
                });
                shape(flap.q, null, contour(lidColor), 1.3);
            }
            c.restore();
            if (hat !== 1 || !isBack) return;
            if (long) drawLocks([...locksOf('base').slice(1), ...locksOf('behind')]); // the side locks fall over the band
            drawKnot();
        }
        function drawHead() {
            const hs = Math.sin(r.headYaw), hc = Math.cos(r.headYaw), k = Math.abs(hs);
            c.save();
            onHead();
            const at = (lat, fwd) => 128 + lat * hc + fwd * hs, seen = (lat, fwd) => fwd * hc - lat * hs;
            const blend = (a, b) => a.map(([x, y], j) => [128 + lerp(x, b[j][0], k * k), lerp(y, b[j][1], k * k)]);
            const face = new Path2D(); curve(face, blend(HEAD.front[0], HEAD.side[0]), true); curve(face, blend(HEAD.front[1], HEAD.side[1])); face.closePath();
            const both = Math.abs(hc) > .55, ears = [-1, 1].filter(a => both || seen(a * 14, -2) > 0);
            const ear = a => { const q = new Path2D(); q.ellipse(at(a * 14.2, -4.5), 59.5, both ? 2.4 : 3, 4.4, 0, 0, 7); shape(q, skin, ink, both ? edge : 1.1); if (!both) shape(`M${at(a * 14.2, -4.5)} 57.4q1.6 1.6 -.2 4`, null, '#5e221a88', .8); };
            if (both && !long) ears.forEach(ear);
            outline([face]); shape(face, skin, null);
            clipped(face, () => {
                shape(`M${at(-15, -18)} 82L${at(-13, -9)} 60Q${at(-10, 0)} 70 ${at(-4, 8)} 74.6Q${at(4, 12)} 74 ${at(12, 8)} 66L${at(15, 0)} 84Z`, '#5b2a3b30', null);
                if (!isBack) shape(`M${at(-8, 4)} 69.5Q${at(0, 13)} 66.8 ${at(8, 12)} 69.5L${at(7, 12)} 80H${at(-7, 4)}Z`, '#0c142e14', null);
            });
            if (!isBack) {
                const wide = lerp(1, .66, k), gaze = s.gaze || 0;
                for (const a of [-1, 1]) {
                    if (seen(a * 6.4, 13) < 1) continue;
                    const x = at(a * 6.2, 12.4), y = 57.4, iris = Kit.irisTone(gaze, a, pulse), narrow = gaze === 1 || gaze === 8;
                    if (pose.blink || gaze === 2 || r.f === 5) shape(`M${x - 3 * wide} ${y}q${3 * wide} 1.2 ${6 * wide} 0`, null, ink, 1.3);
                    else {
                        const eye = new Path2D(`M${x - 3.1 * wide} ${y + .3}Q${x} ${y - (narrow ? 1.8 : 2.8)} ${x + 3.1 * wide} ${y - .2}Q${x} ${y + 2.3} ${x - 3.1 * wide} ${y + .3}Z`);
                        shape(eye, gaze >= 10 && gaze !== 13 ? ink : white, null);
                        clipped(eye, () => {
                            const look = x + .6 * (hs >= 0 ? 1 : -1) * (r.action ? 1 : 0), q = new Path2D(), p = new Path2D();
                            q.arc(look, y, 1.7, 0, 7); shape(q, gaze === 13 ? gold : iris, null);
                            p.arc(look, y, gaze >= 8 ? .75 : .9, 0, 7); shape(p, '#05060b', null);
                        });
                        shape(`M${x - 3.3 * wide} ${y + .2}Q${x} ${y - (narrow ? 2 : 3.1)} ${x + 3.3 * wide} ${y - .3}`, null, ink, 1.2);
                    }
                    if (gaze === 3 && a === 1) shape(`M${x + 1.5} ${y - 7}l-1.4 12`, null, '#973d35', 1);
                    // Brow: thick towards the nose, thin at the temple.
                    const nose = k > .8 ? 1 : -a, b = s.hair === 19 ? '#0f8f8c' : ink;
                    shape(`M${x + nose * 3.4 * wide} ${y - 3.9}L${x - nose * .6} ${y - 5.7}L${x - nose * 4.2 * wide} ${y - 4.7}L${x - nose * .4} ${y - 4.4}L${x + nose * 3.2 * wide} ${y - 2.8}Z`, b, b, .7);
                    // Face paint and skin marks on the cheekbone.
                    const cx = at(a * 8.2, 9.5), [p1, p2, p3] = Kit.palette[s.body] || Kit.palette[0];
                    if (s.body >= 11) {
                        c.save(); c.translate(cx, 64.6); c.scale(wide, 1);
                        shape(['M-3 -1.6L3.6 0L-3 1.8', 'M-3 1.8L-1.4 -1.4L1.8 -1L3 -2.6', 'M-3 .4L-.8 -1.6L.6 0L3 -1.4'][s.body - 11], null, s.body === 13 ? pulse : p2, 1.4);
                        c.restore();
                    } else if (s.body) [p1, p2, p3].forEach((col, i) => shape(`M${cx - 2.6 * wide} ${63.4 + i * 1.3}h${5.2 * wide}`, null, col, 1.4));
                    if (s.skin === 12) shape(`M${x - 2} ${y + 6}l2 1.4l-1 1.6l2 1.4`, null, pulse, 1);
                }
                if (k < .75) shape(`M${at(1.4, 14)} 60.5L${at(2.2, 16)} 64.8Q${at(0, 16)} 66 ${at(-1.8, 15)} 65`, null, '#5e221a88', 1);
                if (s.mouth) {
                    c.save(); c.translate(at(0, 13) - (k > .8 ? 1.4 : 0), 70.2); c.scale(.27 * lerp(1, .5, k * k), .25); c.translate(-128, -124);
                    if (s.mouth >= 11) { shape('M111 119Q125 124 148 117Q129 145 111 119', ink); shape('M117 122L124 123L121 130Z', s.mouth === 12 ? '#ffd665' : white, null); }
                    else shape(Kit.lips[s.mouth], [1, 3, 5, 7, 10].includes(s.mouth) ? (s.mouth === 7 ? ink : white) : null, '#3a1420', 4);
                    c.restore();
                }
            }
            // Pieces not redrawn yet keep the published drawing, mounted on the adult skull.
            const mount = (part, look, dy = 0) => {
                c.save(); c.translate(128 - 1.2 * hs, 35.4 + dy); c.scale(.246, .285); c.translate(-128, -23);
                Kit.classic(c, look, view, { frame: pose.frame }, part); c.restore();
            };
            // On a wide head of hair a band sits on the forehead and goes under the hair at the temples.
            const cap = [2, 3, 5, 6].includes(hat), band = s.hair === 8 && [1, 4].includes(hat);
            if (band && !isBack) { if (lid) drawHat(); else mount('hat', s, 4.6); }
            const own = [3, 4, 9, 19].includes(s.hair), art = VECTOR[s.hair], afro = s.hair === 8, crest = s.hair === 10, press = cap && (afro || crest || !!long); // art: redrawn from a vector sheet
            const frame = !isBack && s.eyes ? GLASSES[(s.eyes - 1) % 3 + 1] : null, frameColor = s.eyes === 12 ? pulse : Kit.boots[s.eyes] || ink;
            if (frame) {
                // The arm ends at the ear.
                const arm = sheet(frame.behind, r.headYaw), ear = at(-14.2 * Math.sign(hs || 1), -4.5);
                c.save();
                if (k > .2) { c.beginPath(); if (hs > 0) c.rect(ear - 1, 40, 90, 40); else c.rect(ear - 89, 40, 90, 40); c.clip(); }
                shape(arm, null, ink, view === 'play' ? 3 : 2.4); shape(arm, frameColor, null); shape(arm, '#0000003d', null);
                c.restore();
            }
            if (s.hair) {
                const color = s.hairColor || ink, base = art && !isBack ? sheet(art.base, r.headYaw, press) : new Path2D(), plasma = s.hair === 19;
                if (crest && isBack) base.addPath(new Path2D('M121 42H135Q134.6 57 128 67Q121.4 57 121 42Z'));
                else if (!art || isBack) { curve(base, isBack ? CUT.back.map(([x, y]) => [128 + x, y]) : blend(CUT.front, CUT.side), true); base.closePath(); }
                c.save();
                if (cap) { c.beginPath(); c.rect(60, 46, press && !(long && isBack) ? 68 + lerp(24, 12.6, Math.min(1, k * 1.8)) : 136, 80); c.clip(); }
                // Shaved sides: the hair colour over the skin, never outside the skull.
                if (crest) clipped(face, () => { c.globalAlpha *= .38; shape(isBack ? 'M108 34H148V60Q128 78 108 60Z' : sheet(art.shaved, r.headYaw), color, null); });
                if (own || art || isBack) {
                    const curls = art && isBack ? [sheet(art.base, afro ? 0 : -1e-9, press)] : [], locks = []; // from behind, the front mirrored
                    if (s.hair === 9) for (let i = 0; i < 11; i++) {
                        const a = Math.PI * (1.02 + i * .096), q = new Path2D();
                        q.arc(128 - .6 * hs + Math.cos(a) * 14.2, 47.5 + Math.sin(a) * 12.2, i % 2 ? 4.4 : 5, 0, 7); curls.push(q);
                    }
                    if (plasma) for (const [x, y, dir, len, w] of PLASMA) {
                        const a = (dir * lerp(1, .62, k) - 40 * hs + (pose.frame ? 6 : 2) * Math.sin(t * 4 + x)) * rad;
                        const root = [128 + x * lerp(1, 1.12, k) - 1.4 * hs, y], v = [Math.sin(a), -Math.cos(a)], u = [-v[1], v[0]];
                        const to = (f, o) => [root[0] + v[0] * len * f + u[0] * w * o, root[1] + v[1] * len * f + u[1] * w * o];
                        const lock = (f, o) => { const q = new Path2D(); q.moveTo(...to(-.12, -o)); q.bezierCurveTo(...to(.3, -1.25 * o), ...to(.62, -.8 * o), ...to(f, .25)); q.bezierCurveTo(...to(.66, .75 * o), ...to(.34, 1.2 * o), ...to(-.12, o)); q.closePath(); return q; };
                        locks.push([lock(1, 1), lock(.72, .5), to(1, 0), to(0, 0)]);
                    }
                    const near = long ? locksOf('base') : [], crown = near.shift();
                    // From behind both layers are one mass, and copies of the first lock cover the nape between the two sides.
                    if (long && isBack) near.push(...locksOf('behind'));
                    if (long && isBack) for (const x of s.hair === 11 ? [-3, 3, -9.5, 9.5, 0] : [-5, 5, 0]) {
                        const l = near[0], cx = (l.p[4] + l.p[8]) / 2, p = l.p.map((v, i) => i % 2 ? v + 2 - Math.abs(x) * .2 : 128 + x + v - cx);
                        near.unshift({ p, q: new Path2D(`M${p.slice(0, 2)}Q${p.slice(2, 6)}Q${p.slice(6, 10)}Q${p.slice(10)}Z`) });
                    }
                    outline([base, ...curls, ...near.map(l => l.q), ...locks.map(l => l[0])], art ? contour(color) : ink);
                    for (const q of [base, ...curls]) shape(q, plasma ? '#0f5f68' : color, null);
                    if (long) {
                        drawLocks(near); shape(crown.q, color, null);
                        if (isBack) shape(CROWN, color, null);
                    }
                    for (const [body, core, tip, root] of locks) {
                        const g = c.createLinearGradient(...root, ...tip);
                        for (const [o, v] of [[0, '#127a80'], [.42, color], [.7, '#8dfcea'], [.86, '#ffe6a0'], [1, gold]]) g.addColorStop(o, v);
                        shape(body, g, '#0f4a55', .7); shape(core, '#e2fff25c', null);
                    }
                    if (s.hair === 9) for (let i = 1; i < 10; i++) { const a = Math.PI * (1.02 + i * .096); shape(`M${128 + Math.cos(a) * 12} ${47 + Math.sin(a) * 10}q2.4 -2 4 .6`, null, '#ffffff30', 1); }
                    else if (afro) {
                        // Matte volume: broad shade, a breath of light and loose curls instead of a gloss.
                        const mass = isBack ? new Path2D() : base, yaw = isBack ? 0 : r.headYaw;
                        if (isBack) [base, curls[0]].forEach(q => mass.addPath(q));
                        clipped(mass, () => {
                            shape(isBack ? 'M96 43Q128 60 160 43V80H96Z' : sheet(art.shade, yaw, cap), '#00000030', null);
                            if (cap) return;
                            shape(sheet(art.light, yaw), '#ffffff1f', null);
                            [[-19, 25], [-9, 17.5], [3, 16], [14, 20], [-22, 36], [-11, 29], [1, 26.5], [12, 30], [18, 34.5]].forEach(([x, y], i) => shape(`M${126 + x - 4.5 * hs} ${y}q2.4 -2.6 4.8 .3`, null, i % 2 ? '#0000002e' : '#ffffff38', 1.3));
                        });
                    }
                    else if (crest && isBack) clipped(base, () => shape('M118 52H138V70H118Z', '#00000030', null));
                    else if (long) clipped(isBack ? new Path2D(CROWN) : crown.q, () => {
                        const p = crown.p;
                        if (!isBack) shape(sheet(art.shade, r.headYaw), '#00000030', null);
                        if (s.hair === 11) for (const [x, y, u, v] of isBack ? [[116, 50, 119, 42], [128, 51, 128, 42], [140, 50, 137, 42]] : [[p[20], p[21], p[14] - 6, p[9] + 2], [p[16], p[17] - 5, p[12] + 4, p[9] - 2], [(p[24] + p[26]) / 2 - 3, p[25] + 4, p[8] - 2, p[9] + 4]]) shape(`M${isBack ? 128 : p[8]} ${isBack ? 34 : p[9]}Q${u} ${v} ${x} ${y}`, null, lockLine, 1.1);
                        else if (!isBack) shape(sheet(art.light, r.headYaw), '#ffffff2e', null);
                    });
                    else if (art && !isBack) clipped(base, () => { if (press) return; shape(sheet(art.shade, r.headYaw), '#00000030', null); shape(sheet(art.light, r.headYaw), '#ffffff3d', null); });
                    else if (!plasma) clipped(base, () => {
                        // Three masses: body, cold underside and one sweep of light.
                        shape(`M${at(-18, -20)} 50Q${at(0, -4)} 55 ${at(18, 6)} 50V74H${at(-18, -20)}Z`, '#00000030', null);
                        for (let i = 0; i < 4; i++) shape(`M${at(-9 + i * 5, -10 + i * 6)} ${44 - i * .6}q3 -7 9 -8`, null, i % 2 ? '#00000040' : '#ffffff3d', 1.1);
                        if (s.hair === 4) { shape(`M${at(-16, -20)} 51H${at(16, 8)}V74H${at(-16, -20)}Z`, skin + '99', null); shape(`M${at(-14, -11)} 48.8L${at(-9, -1)} 46`, null, skin, 1.2); }
                    });
                }
                if (!own && !art && !isBack) mount('hair', s);
                c.restore();
            }
            if (!both) ears.forEach(ear);
            if (frame) {
                // Pop is the large one: a little bigger around the bridge.
                c.save(); if (s.eyes % 3 === 0) { c.translate(at(0, 10.5), 58.6); c.scale(1.08, 1.12); c.translate(-at(0, 10.5), -58.6); }
                const rim = sheet(frame.base, r.headYaw), lens = sheet(frame.lens, r.headYaw), n = s.eyes;
                shape(rim, null, ink, view === 'play' ? 3 : 2.4); shape(rim, frameColor, null);
                // From 7 on the lens is mirrored in the colour of the frame, and 11 and 12 change with time.
                let glass = '#0c142ee0';
                if (n >= 7) { glass = c.createLinearGradient(0, 53, 0, 64); glass.addColorStop(0, n >= 11 ? pulse : frameColor); glass.addColorStop(1, '#0c142e'); }
                shape(lens, glass, ink, .8);
                shape(sheet(frame.shine, r.headYaw), n >= 7 ? '#ffffff70' : '#ffffff52', null);
                c.restore();
            }
            if (lid) { if (!band) drawHat(); }
            else if (hat && hat !== 13 && !band) mount('hat', s);
            if (hat === 13) {
                const show = Kit.crownAlpha(pose.frame || 0);
                if (show > 0) {
                    c.save(); c.globalAlpha *= show; c.translate(128, 14 + Math.sin(t * 2.4) * .8 - (1 - show) * 9); c.rotate(-.08 * r.s);
                    c.shadowColor = gold; c.shadowBlur = 8;
                    const ring = new Path2D(); ring.ellipse(0, 0, 25, 4.8, 0, 0, 7);
                    shape(ring, null, ink, 4); shape(ring, null, gold, 2.2);
                    for (let i = 0; i < 9; i++) {
                        const a = Math.PI * (1.08 + i * .105), x = Math.cos(a) * 25, y = Math.sin(a) * 4.8;
                        shape(`M${x - 1.5} ${y}L${x} ${y - (i % 2 ? 3.6 : 5.6)}L${x + 1.5} ${y}Z`, gold, null);
                    }
                    c.shadowBlur = 0; Kit.sun(c, 21 * hs, 4.4 * Math.max(.2, hc), 3.2, 8);
                    c.restore();
                }
            }
            c.restore();
        }

        const [near, far] = r.legs, [nearArm, farArm] = r.arms;
        const rings = layer => { c.save(); c.translate(r.pelvis[0] * r.s, -10); Kit.aura(c, kick, layer, .66); c.restore(); };
        const neck = () => {
            const a = r.body(-.5 * r.s, 90), b = r.body(1.5 * r.s, 74), q = limb(a, b, 8.6, 7.6);
            outline([q]); shape(q, skin, null); clipped(q, () => shape(`M${b[0] - 14} ${b[1]}h28v5q-14 7 -28 0Z`, '#5b2a3b50', null));
        };
        if (kick) rings('back');
        drawBehind();
        if (hat === 1 && !isBack) { c.save(); onHead(); drawKnot(); c.restore(); }
        if (turned) {
            drawArm(farArm); const back = sleevePath(farArm); outline([back], contour(main)); dressSleeve(farArm, back);
            for (const leg of [far, near]) { drawLeg(leg); const q = shortsPath(leg); outline([q], contour(cloth)); dressShorts(leg, q); }
            neck(); outline([torso.q], contour(main)); dressTorso(); drawHead();
            drawArm(nearArm); const front = sleevePath(nearArm); shape(front, null, contour(main), edge * 1.5); dressSleeve(nearArm, front);
        } else {
            drawArm(farArm); drawArm(nearArm); drawLeg(far); drawLeg(near);
            const pair = [far, near].map(shortsPath); outline(pair); dressShorts(far, pair[0]); dressShorts(near, pair[1]);
            seg([128, 158], [128, 168], ink, 1.2);
            neck();
            const sleeves = [farArm, nearArm].map(sleevePath); outline([...sleeves, torso.q]);
            dressSleeve(farArm, sleeves[0]); dressSleeve(nearArm, sleeves[1]); dressTorso();
            for (const a of [-1, 1]) seg(r.body(a * 20.6, 88), r.body(a * 21.6, 107), '#0c142e80', 1);
            drawHead();
        }
        if (kick) { rings('front'); Kit.burst(c, ...near.instep, kick); }
        c.restore();
    }

    // Motion memory lives here, outside the simulation: the match never reads it back.
    const memory = new WeakMap();
    function motion(char, now) {
        const m = memory.get(char) || { x: char.x, gait: 0, run: 0, land: 0, air: false, now };
        const dt = clamp((now - m.now) / 1000, 0, .1), dx = char.x - m.x;
        const moving = char.isGrounded && Math.abs(char.vx) > .1;
        if (moving && Math.abs(dx) < 60) m.gait += dx * char.facing / CYCLE;
        m.run = clamp(m.run + (moving ? 1 : -1) * dt / .09, 0, 1);
        m.land = m.air && char.isGrounded ? 1 : Math.max(0, m.land - dt / .12);
        m.air = !char.isGrounded; m.x = char.x; m.now = now;
        memory.set(char, m);
        return m;
    }
    function match(ctx, char) {
        const now = performance.now(), reduced = reducedMotion.matches, m = motion(char, now), t = now / 1000;
        ctx.save();
        ctx.translate(char.x + char.width / 2, char.y + char.height);
        ctx.scale(char.facing * char.scale, char.scale);
        ctx.translate(-128, -SOLE);
        Kit.paint(ctx, char.look, 'play', {
            frame: Powers.state.freeze && char.impact ? char.impact.frame : char.frame,
            run: isGameCountdown ? 0 : m.run, gait: m.gait, land: reduced ? 0 : m.land, air: char.isGrounded ? null : char.vy,
            bob: reduced ? 0 : Math.sin(t * 4) * 2, blink: !reduced && t % 3.6 < .12,
            cheer: char.celebrateTimer > 0 ? 1 : 0, sad: char.celebrateTimer < 0 ? 1 : 0
        });
        ctx.restore();
    }

    // Wardrobe cards: the same athlete of the match, framed on the piece. [view, left, top, side].
    const CARD = {
        body: ['front', 107, 40, 42], skin: ['front', 104, 34, 48], gaze: ['front', 112, 43, 32], eyes: ['front', 109, 41, 38], mouth: ['front', 114, 56, 28],
        hair: ['quarter', 97.5, 9.5, 64], hat: ['quarter', 98, 8, 62], clothes: ['front', 88, 79, 80], shorts: ['front', 98, 143, 60], shoes: ['side', 105, 211, 46]
    };
    function canvas(s, view = 'front', part = 'all', size = 512, pose = {}) {
        const el = document.createElement('canvas'), c = el.getContext('2d'), [at, x, y, w] = CARD[part] || [view, 0, 0, 256];
        el.width = el.height = size;
        c.scale(size / w, size / w); c.translate(-x, -y);
        paint(c, part === 'skin' ? { ...s, body: 0, hat: 0, eyes: 0 } : part === 'body' || part === 'gaze' || part === 'mouth' ? { ...s, eyes: 0 } : part === 'hair' ? { ...s, hat: 0 } : s, at, pose);
        return el;
    }

    // In the slice every full body and every wardrobe card goes through here.
    if (SLICE) {
        Kit.classic = Kit.paint;
        Kit.paint = (c, s, view, pose, part = 'all') => part === 'all' ? paint(c, s, view, pose) : Kit.classic(c, s, view, pose, part);
        Kit.canvas = canvas;
    }
    return { paint, canvas, rig, match, VECTOR, HATS, GLASSES, contact, runLeg, CYCLE, DUTY };
})();
