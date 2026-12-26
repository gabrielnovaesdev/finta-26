import sys; from PIL import Image
d, out, *names = sys.argv[1:]; W = 960; ims = []
for n in names:
    try: a = Image.open(f'{d}/{n}_0.png').convert('RGB'); b = Image.open(f'{d}/{n}_1.png'); a.paste(b, (0, 0), b); ims.append(a.resize((W, int(W * a.height / a.width))))
    except Exception as e: print(n, e)
h = ims[0].height; s = Image.new('RGB', (W * 2, h * ((len(ims) + 1) // 2))); [s.paste(im, (i % 2 * W, i // 2 * h)) for i, im in enumerate(ims)]; s.save(out)
