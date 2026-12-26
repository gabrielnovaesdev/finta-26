# Chooses the moments of each take and writes finta/src/render/captado.ts. Run: python gerar.py
import os, sys, json, glob, numpy as np
from corpo import *
from bvh import _rot
np.seterr(all='ignore'); HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '../../../'); CMUDIR = os.path.join(GAME, 'material-baixado/movimento/cmu/'); BALLDIR = os.path.join(GAME, 'material-baixado/movimento/futebol/'); OUT = os.path.join(GAME, 'finta/src/render/captado.ts')
cache = {}
def body(f, flip=False):
    if (f, flip) not in cache: path = CMUDIR + f + '.bvh'; cache[f, flip] = Body(path if os.path.exists(path) else glob.glob(BALLDIR + f + '*.npz')[0], flip=flip)
    return cache[f, flip]
def line(B, a, b):  # the straight, even path of the hips between two frames
    p = B.p['hips'][:, [0, 2]]; i = np.arange(a, b); A = np.stack([i, np.ones_like(i)], 1); k = np.linalg.lstsq(A, p[i], rcond=None)[0]; return A @ k, np.degrees(np.arctan2(*k[0]))
def table(c, t, at): return np.stack([np.interp(at, t, c[k]) for k in CH], 1)
clips, info = {}, {}

# ---- Run: one whole cycle, from the strike of the near foot. Two takes and their mirror images are averaged, so both legs work alike.
DUTY_IN, NK = [], 32
def cycle(f, flip):
    B = body(f, flip); e = strikes(B, 'R'); hit = [x for x, k in e if k == 'pisa']; off = [x for x, k in e if k == 'sai' and x > hit[0]]; a, b = hit[0], hit[1]; root, face = line(B, a, b); c, P = B.go(a - 0, b + 1, face, np.vstack([root, root[-1] * 2 - root[-2]])); u = np.linspace(0, 1, b + 1 - a); DUTY_IN.append((off[0] - a) / (b - a))
    T = table(c, u, np.linspace(0, 1, NK + 1)); T -= np.linspace(-.5, .5, NK + 1)[:, None] * (T[-1] - T[0]); d = np.linalg.norm(root[-1] - root[0]) * B.s; return T, d / (len(root) - 1) * (b - a), (b - a) * B.dt
runs = [cycle(f, flip) for f in ('16_45', '16_46') for flip in (False, True) if len([1 for x, k in strikes(body(f, flip), 'R') if k == 'pisa']) > 1]; T = np.mean([r[0] for r in runs], 0)
swapped = T.copy(); ix = {k: n for n, k in enumerate(CH)}
for a, b in (('an', 'af'), ('fn', 'ff')):
    for i in range(4): swapped[:, ix[a + str(i)]], swapped[:, ix[b + str(i)]] = T[:, ix[b + str(i)]], T[:, ix[a + str(i)]]
swapped[:, ix['kn']], swapped[:, ix['kf']] = T[:, ix['kf']], T[:, ix['kn']]
for k in ('hip', 'chest', 'roll', 'turn', 'tilt', 'bend', 'side'): swapped[:, ix[k]] *= -1
T = (T[:NK] + np.roll(swapped[:NK], NK // 2, 0)) / 2; T = np.vstack([T, T[:1]])
for c, v in dict(an0=1.6, af0=1.6, an1=1.3, af1=1.3, chest=1.6, hip=1.4, bend=1.3).items(): T[:, ix[c]] = T[:, ix[c]].mean() + (T[:, ix[c]] - T[:, ix[c]].mean()) * v  # seen from afar, a run needs a little more of itself
T[:, ix['lean']] += 4; T[:, ix['head']] -= 3; T[:, [ix['an1'], ix['af1']]] -= 12; info['corrida'] = dict(passada=float(np.mean([r[1] for r in runs])), tempo=float(np.mean([r[2] for r in runs])), apoio=float(np.mean(DUTY_IN)))
clips['corrida'] = (np.linspace(0, 1, NK + 1), T)

# ---- Kicks: frame of the physics -> seconds from the contact. The ground is the sole of the standing foot.
WARP = [(0, -.30), (1, -.22), (2, -.155), (3, -.10), (4, -.045), (5, 0), (6, .03), (7, .055), (9, .10), (11, .15), (13, .20), (15, .26), (17, .32), (22, .42), (28, .54), (36, .70), (46, .90)]
def kick(id, f, flip=False, hold=.10, near=None):
    B = body(f, flip); lo, hi = (2, B.n - 2) if near is None else (int((near - .2) / B.dt), int((near + .2) / B.dt)); v = np.linalg.norm(np.gradient(B.p['footR'], axis=0), axis=1); hit = int(np.argmax(v[lo:hi])) + lo; d = np.gradient(B.p['footR'], axis=0)[hit]; face = np.degrees(np.arctan2(d[0], d[2])); a, b = max(1, hit - round(.37 / B.dt)), min(B.n - 1, hit + round(.97 / B.dt)); foot = B.p['footL'][hit]
    R = _rot('Y', np.array([face]))[0]; off = R @ np.array([HIP, 0, .020 + ANK_Z]) / B.s; c, P = B.go(a, b, face, (foot[0] - off[0], foot[2] - off[2]), smooth=1.0)
    for k, lim in (('fwd', hold), ('side', .07)): c[k] = np.tanh(c[k] / lim) * lim
    t = (np.arange(a, b) - hit) * B.dt; info[id] = dict(rumo=float(face), pico=float(v[hit] * B.s / B.dt), quando=float(hit * B.dt)); clips[id] = (np.array([w[0] for w in WARP], float), table(c, t, [w[1] for w in WARP]))
kick('chute', '11_Pen', near=4.95); kick('chute_rasteiro', '08_Side', near=1.48); kick('chute_corrida', '10_03'); kick('chute_poder', '09_Power', flip=True, near=2.68); kick('chute_alto', '10_Pen', near=6.6); kick('chute_primeira', '10_05')

def span(id, f, t0, t1, times, n, flip=False, face=None, root='line', near='R', dive=None, air=False, smooth=1.5, twist=60):
    """A stretch of a take, played in `times` seconds with n keys."""
    B = body(f, flip); a, b = int(t0 / B.dt), int(t1 / B.dt); r, h = line(B, a, b); face = h if face is None else face
    if isinstance(face, str):  # the athlete keeps facing the camera, whichever way the actor turned
        q = B.q['hips'][a:b]; face = soft(np.degrees(np.unwrap(np.arctan2(q[:, 0, 2], q[:, 2, 2]))), float(face) / B.dt)
    if root == 'hips': r = B.p['hips'][a:b][:, [0, 2]]
    elif root != 'line': w = B.p['foot' + root][a:b].mean(0); q = _rot('Y', np.array([float(face)]))[0] @ np.array([-HIP if root == 'R' else HIP, 0, ANK_Z]) / B.s; r = (w[0] - q[0], w[2] - q[2])
    high = 0
    if dive:  # the angle of the trunk, from nothing to a whole turn; the rest is left to the back
        R = _rot('Y', np.full(b - a, -float(face))); v = np.einsum('nij,nj->ni', R, B.p['head'][a:b] - B.p['hips'][a:b]); g = np.degrees(np.unwrap(np.arctan2(v[:, 2], v[:, 1]))); u = np.linspace(0, 1, b - a); turns = 360 * np.round((g[-1] - g[0]) / 360); g -= g[0] * (1 - u) + (g[-1] - turns) * u
        dive = soft(g, 3); high = soft(np.maximum(0, (B.sock[a:b, 1] - B.flat) * B.s + ANK - SOCK_Y), 2)
    c, P = B.go(a, b, face, r, near=near, smooth=smooth, dive=dive if dive is not None and not isinstance(dive, bool) else None, high=high, twist=twist)
    if air:  # in the air the feet hang from the hips: the physics carries the body
        for k in ('fn1', 'ff1'): c[k] = np.maximum(.004, c[k] + c['drop'])
        c['drop'] = c['drop'] * 0
    u = np.linspace(0, 1, b - a); clips[id] = (np.linspace(0, times, n), table(c, u, np.linspace(0, 1, n))); return c
def facing(f, t, flip=False): B = body(f, flip); i = int(t / B.dt); d = B.p['thighL'][i] - B.p['thighR'][i]; q = np.cross(d, [0, 1, 0]); return float(np.degrees(np.arctan2(q[0], q[2])))

# ---- Air: t is how far the jump has gone, 0 on leaving the ground, 1 on touching it again.
span('salto', '16_03', 1.52, 2.11, 1, 9, face=facing('16_03', 1.0), root='hips', air=True); span('salto_correndo', '127_21', .60, 1.13, 1, 11, root='hips', air=True)
span('pouso_leve', '16_02', 2.32, 2.68, .24, 7, face=facing('16_02', 1.0), root='hips'); span('pouso_pesado', '16_03', 2.10, 2.60, .38, 8, face=facing('16_03', 1.0), root='hips')
# ---- Braking after a run, the far leg stretched ahead
span('freada', '127_05', .74, 1.36, .44, 9, flip=True, face=None, root='hips')
# ---- Celebrations
span('festa_mortal', '87_03', 1.02, 1.80, .92, 22, face=facing('87_03', .6), dive=True); span('festa_reverencia', '111_02', .78, 3.05, 2.27, 16, face=facing('111_02', .4), root='R', twist=12)

span('festa', '14_Goal', .82, 2.32, 1.5, 24, face='.12', root='hips'); span('festa_joelhos', '12_Goal', .16, 3.0, 2.6, 30, face=facing('12_Goal', 1.0), root='hips'); span('vitoria', '13_Goal', .13, 3.1, 2.8, 24, face='.25', root='hips')
span('defesa', '16_Goal', 2.98, 3.92, .74, 14, face='.2', root='hips')
LOOPS = {}
def ring(id, start, blend):  # the first part plays once, then the rest goes round for as long as it is needed
    t, T = clips[id]; T = T.copy(); home = np.array([np.interp(start, t, T[:, j]) for j in range(T.shape[1])]); w = np.clip((t - (t[-1] - blend)) / blend, 0, 1); w = (w * w * (3 - 2 * w))[:, None]; clips[id] = (t, T * (1 - w) + home * w); LOOPS[id] = start
ring('festa_joelhos', 1.1, .6)

HEAD = {k: .3 for k in clips if k.startswith('chute')}; HEAD.update(freada=.6, pouso_leve=.6, pouso_pesado=.6)  # during play the eyes already follow the ball
for k in ('festa_joelhos', 'vitoria', 'festa'): clips[k][1][:, ix['head']] = np.clip(clips[k][1][:, ix['head']], -34, 24)
clips['festa'][1][:, ix['turn']] *= .25; clips['festa'][1][:, ix['tilt']] *= .5
for k, v in HEAD.items():
    for c in ('head', 'turn', 'tilt'): clips[k][1][:, ix[c]] *= v if c == 'head' else 0
for k in ('corrida', 'salto', 'salto_correndo'): clips[k][1][:, ix['turn']] = 0
for c, v in dict(lean=.45, drop=.42, hip=.3, tuck=.4, bend=.4, roll=.4, kn=.5, kf=.5).items(): clips['freada'][1][:, ix[c]] *= v  # a stop happens all the time: half of what the actor did
def tame(T):  # an arm out to the side has no swing of its own: take it from its neighbours
    for a in ('an', 'af'):
        s, f, o = (T[:, ix[a + i]] for i in '012'); s[:] = (s + 180) % 360 - 180; good = np.array([not (o[i] > 60 and (abs(s[i] - s[max(0, i - 1)]) > 100 or abs(s[i] - s[min(len(s) - 1, i + 1)]) > 100)) for i in range(len(s))]); j = np.arange(len(s)); s[:] = np.interp(j, j[good], s[good]); f[:] = np.interp(j, j[good], f[good])
        for i in range(1, len(s)):
            for v in (s,):
                if abs(v[i] - v[i - 1]) > 200: v[i:] -= 360 * np.round((v[i] - v[i - 1]) / 360)
for id in clips: tame(clips[id][1])
for k in clips:  # hands and arms never go through the shirt
    T = clips[k][1]
    for a in ('an', 'af'): T[:, ix[a + '2']] = np.maximum(T[:, ix[a + '2']], 9); T[:, ix[a + '3']] = np.clip(T[:, ix[a + '3']], -1.3, .9)

for id in [k for k in clips if k.startswith('chute')]:  # past the end of the kick only the trunk and the arms go on
    t, T = clips[id]; late = t > 17
    T[:, ix['drop']] *= .62; T[:, ix['tuck']] *= .75  # the ball of the game is met higher than the one of the take
    for c, v in dict(fn0=.16, ff0=-.06).items(): T[late, ix[c]] = v
    for c in ('fn1', 'fn2', 'fn3', 'ff1', 'ff2', 'ff3', 'kn', 'kf'): T[late, ix[c]] = 0
    for c in ('fn3', 'ff3'): T[:, ix[c]] = np.maximum(T[:, ix[c]], .004)  # the kicking leg crosses over in the take; here it would cut through the other
for c in ('fn3', 'ff3'): clips['defesa'][1][:, ix[c]] = np.maximum(clips['defesa'][1][:, ix[c]], .004)
T = clips['chute_poder'][1]; late = clips['chute_poder'][0] > 17; T[late, ix['af1']] = np.minimum(T[late, ix['af1']], 105); T[late, ix['af2']] += 12

def write():
    num = lambda v, k: (lambda s: '0' if s in ('-0', '0', '') else s.replace('0.', '.', 1) if s.startswith(('0.', '-0.')) else s)(f'{v:.{3 if abs(v) < 2 and k[:4] not in ("lean",) else 1}f}'.rstrip('0').rstrip('.'))
    rows = [f"  {id}: [{json.dumps([round(float(x), 3) for x in t], separators=(',', ':'))}, [{','.join(num(v, CH[j]) for r in T for j, v in enumerate(r))}]]," for id, (t, T) in clips.items()]
    with open(OUT, 'w', encoding='utf8', newline='\n') as f:
        f.write('// Captured movement, made by assets-src/real/movimento/gerar.py. Do not edit by hand.\n// Data from mocap.cs.cmu.edu, created with funding from NSF EIA-0196217, and from Free mocap pack 05: Soccer, by Anderson Rohr. Each clip: the times of its keys and, key after key, the channels of a body in the order of I.\n')
        f.write('export const RUN = ' + json.dumps({k: round(v, 4) for k, v in info['corrida'].items()}).replace('"', '') + ';\n// eslint-disable-next-line\nexport const CAPTURED: Record<string, [number[], number[]]> = {\n' + '\n'.join(rows) + '\n};\n// Where a celebration that has a beginning goes round from.\nexport const RINGS: Record<string, number> = ' + json.dumps(LOOPS).replace('"', '') + ';\n')
if __name__ == '__main__':
    write(); print({k: {a: round(b, 3) for a, b in v.items()} for k, v in info.items()}, os.path.getsize(OUT) // 1024, 'KB'); np.set_printoptions(linewidth=230, suppress=True, precision=3)
    show = CH[:7] + ['dive', 'lift', 'tuck', 'bend', 'an0', 'an1', 'an2', 'an3', 'af0', 'af1', 'fn0', 'fn1', 'fn2', 'ff0', 'ff1', 'ff2']
    for id in sys.argv[1:]: t, T = clips[id]; print(id); print('         ' + ' '.join(f'{k:>7}' for k in show)); print(np.hstack([t[:, None], np.round(T[:, [ix[k] for k in show]], 3)]))
