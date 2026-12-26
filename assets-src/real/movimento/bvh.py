# Reads a BVH file (or an .npz of fbx.py) and gives, for every frame, where each joint is and how it is turned. Only numpy.
import numpy as np

def _rot(axis, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a); o, z = np.ones_like(a), np.zeros_like(a)
    m = {'X': [[o, z, z], [z, c, -s], [z, s, c]], 'Y': [[c, z, s], [z, o, z], [-s, z, c]], 'Z': [[c, -s, z], [s, c, z], [z, z, o]]}[axis]
    return np.moveaxis(np.array(m), -1, 0)

class Take:
    def __init__(self, path):
        if path.endswith('.npz'):  # made by fbx.py; the names become the ones of the other library
            z = np.load(path); names = [str(n) for n in z['names']]; self.dt, self.n, self.names, self.at, self.turn = 1 / float(z['fps']), len(z['P']), names, {}, {}
            for k, n in enumerate(names): q = {'Spine1': 'Lower', 'Spine4': 'Spine1'}.get(n, n.replace('Thigh', 'UpLeg').replace('Shin', 'Leg').replace('Toe', 'ToeBase')); self.at[q], self.turn[q] = z['P'][:, k].astype(float), z['Q'][:, k].astype(float)
            return
        names, parent, offset, chans, stack, last = [], [], [], [], [], None
        with open(path, encoding='latin-1') as f: lines = f.read().replace('\r', '').split('\n')
        i = 0
        while not lines[i].startswith('MOTION'):
            w = lines[i].split(); i += 1
            if not w: continue
            if w[0] in ('ROOT', 'JOINT'): last = len(names); names.append(w[1]); parent.append(stack[-1] if stack else -1); offset.append(None); chans.append([])
            elif w[0] == 'End': last = len(names); names.append(names[stack[-1]] + '_fim'); parent.append(stack[-1]); offset.append(None); chans.append([])
            elif w[0] == '{': stack.append(last)
            elif w[0] == '}': stack.pop()
            elif w[0] == 'OFFSET': offset[last] = [float(v) for v in w[1:4]]
            elif w[0] == 'CHANNELS': chans[last] = w[2:]
        n = int(lines[i + 1].split()[-1]); self.dt = float(lines[i + 2].split()[-1]); data = np.array([l.split() for l in lines[i + 3:i + 3 + n]], float)
        self.names, self.n, self.at, self.turn = names, len(data), {}, {}; k = 0; R, P = [], []
        for j, name in enumerate(names):
            t, r = np.tile(np.array(offset[j]), (self.n, 1)), np.tile(np.eye(3), (self.n, 1, 1))
            for c in chans[j]:
                v = data[:, k]; k += 1
                if c.endswith('position'): t[:, 'XYZ'.index(c[0])] += v
                else: r = r @ _rot(c[0], v)
            if parent[j] < 0: R.append(r); P.append(t)
            else: q = parent[j]; R.append(R[q] @ r); P.append(P[q] + np.einsum('nij,nj->ni', R[q], t))
            self.at[name], self.turn[name] = P[-1], R[-1]
