# Turns a captured take into the channels of the athlete (finta/src/render/clips.ts): the exact inverse of solve() in pose.ts.
# Model space: Y up, the athlete faces +Z, its left is +X, 1 = sole to skull. The right side is "near", the side that kicks.
import numpy as np
from bvh import Take, _rot
HIPS_Y, HIPS_Z, SOCK_Y, SOCK_Z, ANK, ANK_Z, HIP = .5594, .0035, .5552, -.0023, .0581, -.0137, .066
LEG = np.linalg.norm(np.array([.0665, .3067, .0070]) - [.0602, .5552, -.0023]) + np.linalg.norm(np.array([.0696, .0581, -.0137]) - [.0665, .3067, .0070]) - .0015
CH = ['drop', 'fwd', 'lean', 'hip', 'chest', 'roll', 'head', 'turn', 'tilt', 'spread', 'dive', 'lift', 'spin'] + [a + str(i) for a in ('an', 'af', 'fn', 'ff') for i in range(4)] + ['tuck', 'bend', 'side', 'kn', 'kf']
CMU = dict(hips='Hips', chest='Spine1', head='Head', arm='Arm', fore='ForeArm', hand='Hand', thigh='UpLeg', shin='Leg', foot='Foot', toe='ToeBase', L='Left', R='Right', rest=0)

def yxz(m):  # m = Ry(y) Rx(x) Rz(z), in degrees
    return np.degrees(np.arcsin(np.clip(-m[:, 1, 2], -1, 1))), np.degrees(np.unwrap(np.arctan2(m[:, 0, 2], m[:, 2, 2]))), np.degrees(np.unwrap(np.arctan2(m[:, 1, 0], m[:, 1, 1])))
def turn(x, y, z): return _rot('Y', y) @ _rot('X', x) @ _rot('Z', z)
def soft(v, s):
    if not s: return v
    r = int(np.ceil(3 * s)); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum(); return np.convolve(np.pad(v, r, mode='edge'), k, 'valid')
unit = lambda v: v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))

class Body:
    """Positions and turns of a take, facing +Z once `face` (degrees) is taken away. `flip` swaps left and right."""
    def __init__(self, path, names=CMU, flip=False):
        t = self.take = Take(path); self.dt, self.n = t.dt, t.n; N = names; r = N['rest']
        sides = {s: N[('R' if s == 'L' else 'L') if flip else s] for s in 'LR'}; M = np.diag([-1., 1, 1]); p = lambda k: t.at[k] @ M if flip else t.at[k]; g = lambda k: (lambda q: M @ q @ M if flip else q)(t.turn[k] @ t.turn[k][r].T)
        a, b = p(sides['L'] + N['thigh'])[r], p(sides['R'] + N['thigh'])[r]; f = np.cross(a - b, [0, 1, 0]); self.base = np.degrees(np.arctan2(f[0], f[2]))
        self.p = {'hips': p(N['hips']), 'head': p(N['head'])}; self.q = {k: g(N[k]) for k in ('hips', 'chest', 'head')}
        for s in 'LR':
            for k in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe'): self.p[k + s] = p(sides[s] + N[k])
        self.leg = np.mean([np.linalg.norm(self.p['thigh' + s][r] - self.p['shin' + s][r]) + np.linalg.norm(self.p['shin' + s][r] - self.p['foot' + s][r]) for s in 'LR']); self.s = LEG / self.leg
        lo = {s: self.p['foot' + s][1:, 1] for s in 'LR'}; self.flat = float(np.mean([np.percentile(v, 6) for v in lo.values()])); self.pitch = {}
        for s in 'LR': d = unit(self.p['toe' + s] - self.p['foot' + s])[1:]; e = np.degrees(np.arcsin(d[:, 1])); self.pitch[s] = float(np.median(e[lo[s] < np.percentile(lo[s], 12)]))
        if path.endswith('.npz'):  # these takes know where the ground is
            self.flat = float(np.mean([self.p['foot' + s][r, 1] for s in 'LR'])); self.pitch = {s: float(np.degrees(np.arcsin(unit(self.p['toe' + s] - self.p['foot' + s])[r, 1]))) for s in 'LR'}
        self.sock = (self.p['thighL'] + self.p['thighR']) / 2

    def go(self, a, b, face, root, near='R', dive=None, smooth=1.2, high=0, twist=60):
        """Channels from frame a to b. face: heading in degrees, a number or one per frame. root: (x, z) on the ground, a pair or one per frame, already in capture units."""
        i = np.arange(a, b); n = len(i); face = np.broadcast_to(face, n).astype(float); R = _rot('Y', -face); far = 'L' if near == 'R' else 'R'; sg = {'L': 1, 'R': -1}; nn = sg[near]
        root = np.broadcast_to(np.asarray(root, float), (n, 2)); o = np.stack([root[:, 0], np.full(n, self.flat), root[:, 1]], 1); at = lambda k: np.einsum('nij,nj->ni', R, self.p[k][i] - o) * self.s + [0, ANK, 0]; q = lambda k: R @ self.q[k][i]
        P = {k: at(k) for k in self.p}; P['sock'] = (P['thighL'] + P['thighR']) / 2; Q = {k: q(k) for k in self.q}; c = {k: np.zeros(n) for k in CH}
        if dive is not None:  # a somersault: undo the turn of the whole figure first
            D = _rot('X', -np.asarray(dive, float)); lift = np.zeros(n) + high; piv = np.array([0, .5, 0]); c['dive'], c['lift'] = np.asarray(dive, float), lift
            for k in P: P[k] = np.einsum('nij,nj->ni', D, P[k] - piv - np.stack([lift * 0, lift, lift * 0], 1)) + piv
            for k in Q: Q[k] = D @ Q[k]
        hx, hy, hz = yxz(Q['hips']); cx, cy, cz = yxz(Q['chest']); wrap = lambda v: v - 360 * np.round(np.median(v) / 360); hy, cy = wrap(hy), wrap(cy)
        cy = hy + np.clip(cy - hy, -twist, twist); cz = np.clip(cz, -min(twist, 30), min(twist, 30))  # deep in a bow, turn and lean say the same thing twice
        c['lean'], c['hip'], c['roll'], c['chest'] = cx, hy * nn, hz * nn, (cy - hy) * nn; c['tuck'] = hx - cx * .35; c['bend'] = cz * nn + c['roll'] * .4
        px, py, pz = yxz(Q['head']); c['head'], c['turn'], c['tilt'] = px, wrap(py) - cy * .15, pz
        hips = P['sock'] + np.einsum('nij,j->ni', turn(hx, hy, hz), np.array([0, HIPS_Y - SOCK_Y, HIPS_Z - SOCK_Z])); c['drop'], c['fwd'], c['side'] = HIPS_Y - hips[:, 1], hips[:, 2] - HIPS_Z, hips[:, 0] * nn
        qc = turn(cx, cy, cz)
        for s, A, F, K in ((near, 'an', 'fn', 'kn'), (far, 'af', 'ff', 'kf')):
            k = sg[s]; u = np.einsum('nji,nj->ni', qc, unit(P['fore' + s] - P['arm' + s])); f = np.einsum('nji,nj->ni', qc, unit(P['hand' + s] - P['fore' + s]))
            out = np.arcsin(np.clip(k * u[:, 0], -.985, .985)); sw = np.unwrap(np.arctan2(u[:, 2], -u[:, 1])); sw -= 2 * np.pi * np.round((np.median(sw) - .9) / (2 * np.pi)); fl = np.arctan2(f[:, 2], -f[:, 1]) - sw; fl = np.radians(np.clip((np.degrees(fl) + 90) % 360 - 90, 4, 150)); tk = np.arcsin(np.clip(k * f[:, 0], -.985, .985))
            c[A + '0'], c[A + '1'], c[A + '2'], c[A + '3'] = np.degrees(sw), np.degrees(fl), np.degrees(out), np.maximum(-.2, out * .35 - fl * .12) - tk
            an = P['foot' + s]; d = unit(P['toe' + s] - an); e = np.degrees(np.arctan2(d[:, 1], np.hypot(d[:, 0], d[:, 2]) * np.where(d[:, 2] < 0, -1, 1))); e = np.where(e > 90, e - 360, e); c[F + '0'], c[F + '1'], c[F + '2'], c[F + '3'] = an[:, 2] - ANK_Z, an[:, 1] - ANK, self.pitch[s] - e, k * an[:, 0] - HIP
            line = unit(an - P['thigh' + s]); b_ = P['shin' + s] - P['thigh' + s]; b_ = b_ - (b_ * line).sum(1, keepdims=True) * line; w = np.linalg.norm(b_, axis=1); side = np.cross(b_, line); ly = np.where(np.abs(line[:, 1]) < .3, -.3, line[:, 1]); op = side - line * (side[:, 1] / ly)[:, None]
            ang = np.degrees(np.arctan2(-op[:, 2], op[:, 0])) * k - 7; good = (w > .03) & (np.abs(ang) < 80) & (np.abs(line[:, 1]) > .3); c[K] = np.clip(np.interp(i, i[good], ang[good]) if good.any() else 0 * ang, -22, 40)
        return {k: soft(v, smooth * .00833 / self.dt) for k, v in c.items()}, P

def strikes(B, s, a=1, b=None):
    """Frames where the foot of side s meets the ground and leaves it."""
    y = np.minimum(B.p['foot' + s][:, 1] - B.flat, 1e9) * B.s; t = B.p['toe' + s][:, 1]; t = (t - np.percentile(t[1:], 4)) * B.s; v = np.linalg.norm(np.gradient(B.p['toe' + s], axis=0), axis=1) * B.s / B.dt
    on = (t < .035) & (v < 1.1); on[0] = False; b = b or B.n; d = np.flatnonzero(np.diff(on.astype(int))); return [(int(x) + 1, 'pisa' if on[x + 1] else 'sai') for x in d if a <= x < b]
