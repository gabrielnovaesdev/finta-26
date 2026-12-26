# Floors: colour in one picture; normal and roughness packed in the other. chao.py <polyhaven/texturas> <game textures>
import sys, os; import numpy as np; from PIL import Image
S = {'terra': 'brown_mud_dry', 'grama': 'leafy_grass', 'concreto': 'damaged_concrete_floor', 'areia': 'coast_sand_01', 'piso': 'concrete_floor_worn_001', 'neve': 'aerial_grass_rock', 'pedra': 'damaged_plaster', 'asfalto': 'asphalt_02'}
for k, n in S.items():
    o = lambda f: np.asarray(Image.open(f'{sys.argv[1]}/{n}/{f}.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS)); c, nr, arm = o('cor').astype(float), o('nor'), o('arm')
    c = c * (arm[..., :1] / 255 * .5 + .5); m = c.mean((0, 1)); c = c / m * 118 # even brightness: the place decides how light its floor is
    Image.fromarray(np.clip(c, 0, 255).astype('uint8')).save(f'{sys.argv[2]}/chao_{k}.webp', quality=74, method=6); Image.fromarray(np.stack([nr[..., 0], nr[..., 1], arm[..., 1]], -1)).save(f'{sys.argv[2]}/chao_{k}_n.webp', quality=76, method=6); print(k, [os.path.getsize(f'{sys.argv[2]}/chao_{k}{s}.webp') // 1024 for s in ('', '_n')], m.round())
