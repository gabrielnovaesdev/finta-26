import os
import math
import struct
import zlib

# 1. SETUP PROJECT DIRECTORIES
BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Finta 26")
DIRS = [
    "",
    "assets",
    "assets/ui",
    "assets/logo",
    "assets/backgrounds",
    "assets/sprites",
    "assets/sprites/body",
    "assets/sprites/hair",
    "assets/sprites/eyes",
    "assets/sprites/mouth",
    "assets/sprites/clothes",
    "assets/sprites/shoes",
    "assets/sprites/hats",
    "assets/sprites/accessories",
    "assets/sprites/wings",
    "assets/sfx",
    "scenes",
    "scripts"
]

print("Creating directory structure for World Cup 2026 Edition...")
for d in DIRS:
    path = os.path.join(BASE_DIR, d)
    os.makedirs(path, exist_ok=True)
    print(f" -> Created/Verified: {path}")

# 2. WAVE AUDIO SYNTHESIZER
def generate_wav(filepath, duration=0.1, freq=1000.0, wave_type='sine'):
    sample_rate = 44100
    num_samples = int(sample_rate * duration)
    
    with open(filepath, 'wb') as f:
        f.write(b'RIFF')
        f.write(struct.pack('<I', 36 + num_samples * 2))
        f.write(b'WAVE')
        
        f.write(b'fmt ')
        f.write(struct.pack('<I', 16))
        f.write(struct.pack('<H', 1))
        f.write(struct.pack('<H', 1))
        f.write(struct.pack('<I', sample_rate))
        f.write(struct.pack('<I', sample_rate * 2))
        f.write(struct.pack('<H', 2))
        f.write(struct.pack('<H', 16))
        
        f.write(b'data')
        f.write(struct.pack('<I', num_samples * 2))
        
        for i in range(num_samples):
            t = i / sample_rate
            if wave_type == 'sine':
                value = math.sin(2 * math.pi * freq * t)
            elif wave_type == 'click':
                decay = math.exp(-35.0 * t)
                value = math.sin(2 * math.pi * freq * t) * decay
            elif wave_type == 'sweep_up':
                current_freq = freq + ((freq * 1.5) * (i / num_samples))
                value = math.sin(2 * math.pi * current_freq * t)
            elif wave_type == 'sweep_down':
                current_freq = freq - ((freq * 0.6) * (i / num_samples))
                value = math.sin(2 * math.pi * current_freq * t)
            elif wave_type == 'success':
                note_idx = int((i / num_samples) * 4)
                notes = [freq, freq * 1.25, freq * 1.5, freq * 2.0]
                current_freq = notes[min(note_idx, 3)]
                value = math.sin(2 * math.pi * current_freq * t)
                if i > num_samples - 1000:
                    value *= (num_samples - i) / 1000
            else:
                value = math.sin(2 * math.pi * freq * t)
                
            if wave_type != 'success' and i > num_samples - 500:
                value *= (num_samples - i) / 500
                
            sample = int(value * 28000)
            f.write(struct.pack('<h', sample))

print("Generating audio SFX...")
generate_wav(os.path.join(BASE_DIR, "assets/sfx/click.wav"), duration=0.08, freq=1200.0, wave_type='click')
generate_wav(os.path.join(BASE_DIR, "assets/sfx/success.wav"), duration=0.45, freq=523.25, wave_type='success')
generate_wav(os.path.join(BASE_DIR, "assets/sfx/random.wav"), duration=0.25, freq=400.0, wave_type='sweep_up')
generate_wav(os.path.join(BASE_DIR, "assets/sfx/reset.wav"), duration=0.3, freq=800.0, wave_type='sweep_down')

# 3. PURE PYTHON PNG GENERATOR
def make_chunk(tag, data):
    length = struct.pack('>I', len(data))
    crc = struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    return length + tag + data + crc

def save_png(filepath, width, height, buf):
    png_signature = b'\x89PNG\r\n\x1a\n'
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr_chunk = make_chunk(b'IHDR', ihdr_data)
    
    scanlines = []
    for y in range(height):
        scanlines.append(b'\x00' + buf[y * width * 4 : (y + 1) * width * 4])
    raw_data = b''.join(scanlines)
    compressed_data = zlib.compress(raw_data, level=9)
    idat_chunk = make_chunk(b'IDAT', compressed_data)
    iend_chunk = make_chunk(b'IEND', b'')
    
    with open(filepath, 'wb') as f:
        f.write(png_signature + ihdr_chunk + idat_chunk + iend_chunk)

# Drawing utilities
def set_pixel(buf, w, h, x, y, r, g, b, a):
    if 0 <= x < w and 0 <= y < h:
        idx = (y * w + x) * 4
        if a == 0:
            return
        elif a == 255:
            buf[idx] = r
            buf[idx+1] = g
            buf[idx+2] = b
            buf[idx+3] = a
        else:
            da = buf[idx+3]
            if da == 0:
                buf[idx] = r
                buf[idx+1] = g
                buf[idx+2] = b
                buf[idx+3] = a
            else:
                out_a = min(255, max(0, a + (da * (255 - a) // 255)))
                if out_a > 0:
                    buf[idx] = min(255, max(0, (r * a + buf[idx] * da * (255 - a) // 255) // out_a))
                    buf[idx+1] = min(255, max(0, (g * a + buf[idx+1] * da * (255 - a) // 255) // out_a))
                    buf[idx+2] = min(255, max(0, (b * a + buf[idx+2] * da * (255 - a) // 255) // out_a))
                buf[idx+3] = out_a

def draw_circle(buf, w, h, cx, cy, radius, r, g, b, a, fill=True):
    r_sq = radius * radius
    for y in range(max(0, cy - radius), min(h, cy + radius + 1)):
        for x in range(max(0, cx - radius), min(w, cx + radius + 1)):
            dist_sq = (x - cx) ** 2 + (y - cy) ** 2
            if fill:
                if dist_sq <= r_sq:
                    set_pixel(buf, w, h, x, y, r, g, b, a)
            else:
                if (radius - 1.5) ** 2 <= dist_sq <= (radius + 0.5) ** 2:
                    set_pixel(buf, w, h, x, y, r, g, b, a)

def draw_shaded_circle(buf, w, h, cx, cy, radius, r, g, b, a):
    draw_circle(buf, w, h, cx, cy, radius + 1, 10, 12, 18, 255)
    draw_circle(buf, w, h, cx, cy, radius, int(r*0.75), int(g*0.72), int(b*0.8), a)
    draw_circle(buf, w, h, cx - 1, cy - 2, radius - 1, int(r*0.9), int(g*0.9), int(b*0.95), a)
    draw_circle(buf, w, h, cx - 3, cy - 4, radius - 3, r, g, b, a)
    draw_circle(buf, w, h, cx - radius // 3, cy - radius // 3, max(2, radius // 6), 255, 255, 255, 120)

def draw_rect(buf, w, h, x1, y1, x2, y2, r, g, b, a, fill=True):
    for y in range(max(0, y1), min(h, y2 + 1)):
        for x in range(max(0, x1), min(w, x2 + 1)):
            if fill:
                set_pixel(buf, w, h, x, y, r, g, b, a)
            else:
                if x == x1 or x == x2 or y == y1 or y == y2:
                    set_pixel(buf, w, h, x, y, r, g, b, a)

def draw_ellipse(buf, w, h, cx, cy, rx, ry, r, g, b, a, fill=True):
    rx_sq = rx * rx
    ry_sq = ry * ry
    for y in range(max(0, cy - ry), min(h, cy + ry + 1)):
        for x in range(max(0, cx - rx), min(w, cx + rx + 1)):
            val = ((x - cx) ** 2) / rx_sq + ((y - cy) ** 2) / ry_sq
            if fill:
                if val <= 1.0:
                    set_pixel(buf, w, h, x, y, r, g, b, a)
            else:
                if 0.85 <= val <= 1.05:
                    set_pixel(buf, w, h, x, y, r, g, b, a)

def draw_shaded_ellipse(buf, w, h, cx, cy, rx, ry, r, g, b, a):
    draw_ellipse(buf, w, h, cx, cy, rx + 1, ry + 1, 10, 12, 18, 255)
    draw_ellipse(buf, w, h, cx, cy, rx, ry, int(r*0.75), int(g*0.72), int(b*0.8), a)
    draw_ellipse(buf, w, h, cx - 1, cy - 2, rx - 1, ry - 1, r, g, b, a)

def draw_line(buf, w, h, x1, y1, x2, y2, thickness, r, g, b, a):
    dx = x2 - x1
    dy = y2 - y1
    steps = int(max(abs(dx), abs(dy)))
    if steps == 0:
        draw_circle(buf, w, h, x1, y1, thickness // 2, r, g, b, a)
        return
    x_inc = dx / steps
    y_inc = dy / steps
    x = x1
    y = y1
    for _ in range(steps + 1):
        draw_circle(buf, w, h, int(x), int(y), thickness // 2, r, g, b, a)
        x += x_inc
        y += y_inc

W, H = 256, 256
def get_empty_buffer():
    return bytearray(W * H * 4)

# 10 SELECTIONS METADATA
# Order: Brasil, Argentina, França, Portugal, Inglaterra, Espanha, Uruguai, Croácia, Estados Unidos, México
SELECTIONS = [
    {"name": "Brasil", "color1": (0, 150, 50), "color2": (250, 220, 0), "color3": (0, 30, 150)},
    {"name": "Argentina", "color1": (120, 180, 240), "color2": (255, 255, 255), "color3": (240, 190, 40)},
    {"name": "França", "color1": (15, 30, 90), "color2": (255, 255, 255), "color3": (230, 30, 30)},
    {"name": "Portugal", "color1": (200, 15, 40), "color2": (0, 120, 60), "color3": (240, 200, 40)},
    {"name": "Inglaterra", "color1": (255, 255, 255), "color2": (10, 25, 60), "color3": (210, 20, 20)},
    {"name": "Espanha", "color1": (210, 15, 30), "color2": (250, 200, 0), "color3": (250, 200, 0)},
    {"name": "Uruguai", "color1": (115, 175, 230), "color2": (255, 255, 255), "color3": (0, 0, 0)},
    {"name": "Croácia", "color1": (210, 20, 20), "color2": (255, 255, 255), "color3": (0, 30, 150)},
    {"name": "Estados Unidos", "color1": (255, 255, 255), "color2": (15, 50, 150), "color3": (210, 20, 20)},
    {"name": "México", "color1": (0, 100, 50), "color2": (255, 255, 255), "color3": (210, 20, 20)}
]

# ----------------- SPRITES ENGINE WORLD CUP 2026 -----------------

# 1. BODY (Skin with country cheek flag paints)
print("Generating Bodies with Cheek Flags...")
skin_color = (245, 194, 157, 255) # Tan Skin

def draw_face_paint(buf, country_idx, cx, cy):
    # Paints flag stripes at coordinate
    c = SELECTIONS[country_idx]
    if country_idx == 0: # Brasil: Green/Yellow/Green
        draw_rect(buf, W, H, cx-4, cy-2, cx+4, cy-1, *c["color1"], a=255)
        draw_rect(buf, W, H, cx-4, cy, cx+4, cy+1, *c["color2"], a=255)
    elif country_idx == 1: # Argentina: SkyBlue/White/SkyBlue
        draw_rect(buf, W, H, cx-4, cy-2, cx+4, cy-2, *c["color1"], a=255)
        draw_rect(buf, W, H, cx-4, cy-1, cx+4, cy, *c["color2"], a=255)
        draw_rect(buf, W, H, cx-4, cy+1, cx+4, cy+1, *c["color1"], a=255)
    elif country_idx == 2: # França: Blue/White/Red
        draw_rect(buf, W, H, cx-4, cy-2, cx-2, cy+1, *c["color1"], a=255)
        draw_rect(buf, W, H, cx-1, cy-2, cx+1, cy+1, *c["color2"], a=255)
        draw_rect(buf, W, H, cx+2, cy-2, cx+4, cy+1, *c["color3"], a=255)
    elif country_idx == 3: # Portugal: Green/Red
        draw_rect(buf, W, H, cx-4, cy-2, cx-1, cy+1, *c["color2"], a=255)
        draw_rect(buf, W, H, cx, cy-2, cx+4, cy+1, *c["color1"], a=255)
    elif country_idx == 4: # Inglaterra: Red Cross on White
        draw_rect(buf, W, H, cx-4, cy-2, cx+4, cy+1, *c["color1"], a=255)
        draw_line(buf, W, H, cx-4, cy, cx+4, cy, 1, *c["color3"], a=255)
        draw_line(buf, W, H, cx, cy-2, cx, cy+1, 1, *c["color3"], a=255)
    elif country_idx == 5: # Espanha: Red/Yellow/Red
        draw_rect(buf, W, H, cx-4, cy-2, cx+4, cy-2, *c["color1"], a=255)
        draw_rect(buf, W, H, cx-4, cy-1, cx+4, cy, *c["color2"], a=255)
        draw_rect(buf, W, H, cx-4, cy+1, cx+4, cy+1, *c["color1"], a=255)
    elif country_idx == 6: # Uruguai: SkyBlue/White
        draw_rect(buf, W, H, cx-4, cy-2, cx+4, cy-1, *c["color1"], a=255)
        draw_rect(buf, W, H, cx-4, cy, cx+4, cy+1, *c["color2"], a=255)
    elif country_idx == 7: # Croácia: Red/White checker
        draw_rect(buf, W, H, cx-4, cy-2, cx+4, cy+1, 255, 255, 255, 255)
        draw_rect(buf, W, H, cx-4, cy-2, cx-1, cy-1, *c["color1"], a=255)
        draw_rect(buf, W, H, cx, cy, cx+3, cy+1, *c["color1"], a=255)
    elif country_idx == 8: # USA: Blue & Red stripes
        draw_rect(buf, W, H, cx-4, cy-2, cx+4, cy+1, *c["color1"], a=255)
        draw_rect(buf, W, H, cx-4, cy-2, cx-1, cy-1, *c["color2"], a=255)
        draw_line(buf, W, H, cx, cy-1, cx+4, cy-1, 1, *c["color3"], a=255)
        draw_line(buf, W, H, cx-4, cy+1, cx+4, cy+1, 1, *c["color3"], a=255)
    elif country_idx == 9: # México: Green/White/Red
        draw_rect(buf, W, H, cx-4, cy-2, cx-2, cy+1, *c["color1"], a=255)
        draw_rect(buf, W, H, cx-1, cy-2, cx+1, cy+1, *c["color2"], a=255)
        draw_rect(buf, W, H, cx+2, cy-2, cx+4, cy+1, *c["color3"], a=255)

for idx in range(10):
    r, g, b, a = skin_color
    
    # FRONT VIEW
    buf = get_empty_buffer()
    draw_shaded_circle(buf, W, H, 128, 90, 42, r, g, b, a)
    draw_rect(buf, W, H, 122, 126, 134, 145, int(r*0.8), int(g*0.8), int(b*0.85), a)
    draw_shaded_ellipse(buf, W, H, 128, 175, 45, 30, r, g, b, a)
    draw_ellipse(buf, W, H, 76, 175, 12, 24, r, g, b, a)
    draw_ellipse(buf, W, H, 180, 175, 12, 24, r, g, b, a)
    draw_face_paint(buf, idx, 110, 96)
    draw_face_paint(buf, idx, 146, 96)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/body/body_{idx+1}_front.png"), W, H, buf)

    # SIDE VIEW
    buf = get_empty_buffer()
    draw_shaded_circle(buf, W, H, 122, 90, 41, r, g, b, a)
    draw_ellipse(buf, W, H, 158, 92, 12, 6, r, g, b, a)
    draw_rect(buf, W, H, 118, 126, 128, 145, int(r*0.8), int(g*0.8), int(b*0.85), a)
    draw_shaded_ellipse(buf, W, H, 124, 175, 28, 30, r, g, b, a)
    draw_ellipse(buf, W, H, 124, 182, 12, 28, r, g, b, a)
    draw_face_paint(buf, idx, 135, 96)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/body/body_{idx+1}_side.png"), W, H, buf)

    # BACK VIEW
    buf = get_empty_buffer()
    draw_shaded_circle(buf, W, H, 128, 90, 42, r, g, b, a)
    draw_rect(buf, W, H, 120, 122, 136, 145, r, g, b, a)
    draw_shaded_ellipse(buf, W, H, 128, 175, 45, 30, r, g, b, a)
    draw_ellipse(buf, W, H, 78, 175, 12, 24, r, g, b, a)
    draw_ellipse(buf, W, H, 178, 175, 12, 24, r, g, b, a)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/body/body_{idx+1}_back.png"), W, H, buf)


# 2. HAIR (10 styles, 3 views - White for Tinting)
HAIR_STYLES = [
    "neymar",       # 1. Bleached mohawk/spiky look
    "messi",        # 2. Modern crop / slick top
    "cr7",          # 3. Clean undercut with line details
    "mbappe",       # 4. Buzz cut (short crop)
    "valderrama",   # 5. Giant afro
    "beckham",      # 6. Faux hawk
    "ronaldinho",   # 7. Long curls with headband
    "baggio",       # 8. Divine ponytail
    "maradona",     # 9. Curly retro crop
    "balotelli"     # 10. High mohawk strip
]
hc = (240, 240, 240, 255)
ho = (160, 160, 160, 255)

print("Generating 10 Hairstyles (Split)...")
for idx, style in enumerate(HAIR_STYLES):
    buf_back = get_empty_buffer()
    buf_front = get_empty_buffer()
    
    if style == "neymar": # Bleached spiky mohawk
        draw_shaded_circle(buf_back, W, H, 128, 76, 44, *hc)
        for dx in [-10, 0, 10]:
            draw_ellipse(buf_front, W, H, 128+dx, 34, 8, 25, *hc)
    elif style == "messi": # Textured comb crop
        draw_shaded_circle(buf_back, W, H, 128, 76, 44, *hc)
        draw_shaded_ellipse(buf_front, W, H, 128, 52, 38, 18, *hc)
        draw_rect(buf_front, W, H, 110, 52, 146, 62, *hc)
    elif style == "cr7": # Slick undercut pompadour
        draw_shaded_circle(buf_back, W, H, 128, 76, 43, *hc)
        draw_shaded_ellipse(buf_front, W, H, 124, 48, 36, 18, *hc)
        draw_line(buf_front, W, H, 140, 50, 145, 68, 2, 20, 20, 20, 255) # shaved line
    elif style == "mbappe": # Buzz cut
        draw_shaded_circle(buf_back, W, H, 128, 77, 43, *hc)
        draw_ellipse(buf_front, W, H, 128, 56, 38, 12, *hc)
    elif style == "valderrama": # Big fan afro
        for cx, cy, cr in [(90,65,34), (166,65,34), (105,45,36), (151,45,36), (128,34,38)]:
            draw_shaded_circle(buf_back, W, H, cx, cy, cr, *hc)
        for cx, cy, cr in [(128,68,48), (128,52,40)]:
            draw_shaded_circle(buf_front, W, H, cx, cy, cr, *hc)
    elif style == "beckham": # Spiky faux hawk
        draw_shaded_circle(buf_back, W, H, 128, 76, 44, *hc)
        draw_ellipse(buf_front, W, H, 128, 32, 14, 30, *hc)
    elif style == "ronaldinho": # Long curls with band
        draw_shaded_ellipse(buf_back, W, H, 86, 125, 12, 55, *hc)
        draw_shaded_ellipse(buf_back, W, H, 170, 125, 12, 55, *hc)
        draw_shaded_circle(buf_front, W, H, 128, 76, 44, *hc)
        draw_ellipse(buf_front, W, H, 128, 54, 42, 6, 20, 20, 20, 255) # Headband
    elif style == "baggio": # Divine ponytail
        draw_shaded_circle(buf_back, W, H, 128, 120, 12, *hc)
        draw_shaded_circle(buf_back, W, H, 128, 140, 10, *hc)
        draw_shaded_circle(buf_back, W, H, 128, 155, 6, *hc)
        draw_shaded_circle(buf_front, W, H, 128, 76, 44, *hc)
    elif style == "maradona": # Curly voluminous retro
        for cx, cy in [(102,64), (154,64), (110,48), (146,48)]:
            draw_shaded_circle(buf_back, W, H, cx, cy, 24, *hc)
        draw_shaded_circle(buf_front, W, H, 128, 74, 45, *hc)
    elif style == "balotelli": # Mohawk strip
        draw_shaded_circle(buf_back, W, H, 128, 78, 42, *ho) # dark sides
        draw_ellipse(buf_front, W, H, 128, 34, 6, 28, *hc)

    save_png(os.path.join(BASE_DIR, f"assets/sprites/hair/hair_back_{idx+1}_front.png"), W, H, buf_back)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/hair/hair_front_{idx+1}_front.png"), W, H, buf_front)

    # --- SIDE VIEW ---
    buf_back = get_empty_buffer()
    buf_front = get_empty_buffer()
    if style == "neymar":
        draw_shaded_circle(buf_back, W, H, 120, 76, 43, *hc)
        draw_ellipse(buf_front, W, H, 115, 34, 8, 25, *hc)
    elif style == "messi":
        draw_shaded_circle(buf_back, W, H, 120, 76, 43, *hc)
        draw_shaded_ellipse(buf_front, W, H, 120, 52, 36, 18, *hc)
    elif style == "cr7":
        draw_shaded_circle(buf_back, W, H, 120, 76, 43, *hc)
        draw_shaded_ellipse(buf_front, W, H, 118, 48, 34, 18, *hc)
    elif style == "mbappe":
        draw_shaded_circle(buf_back, W, H, 120, 77, 43, *hc)
    elif style == "valderrama":
        for cx, cy, cr in [(100,60,34), (140,60,34), (110,40,36)]:
            draw_shaded_circle(buf_back, W, H, cx, cy, cr, *hc)
        draw_shaded_circle(buf_front, W, H, 120, 68, 45, *hc)
    elif style == "beckham":
        draw_shaded_circle(buf_back, W, H, 120, 76, 43, *hc)
        draw_ellipse(buf_front, W, H, 115, 32, 12, 30, *hc)
    elif style == "ronaldinho":
        draw_shaded_ellipse(buf_back, W, H, 100, 125, 18, 55, *hc)
        draw_shaded_circle(buf_front, W, H, 120, 76, 43, *hc)
        draw_ellipse(buf_front, W, H, 120, 54, 40, 6, 20, 20, 20, 255)
    elif style == "baggio":
        draw_shaded_circle(buf_back, W, H, 102, 110, 10, *hc)
        draw_shaded_circle(buf_back, W, H, 95, 125, 8, *hc)
        draw_shaded_circle(buf_front, W, H, 120, 76, 43, *hc)
    elif style == "maradona":
        for cx, cy in [(102,60), (130,60)]:
            draw_shaded_circle(buf_back, W, H, cx, cy, 24, *hc)
        draw_shaded_circle(buf_front, W, H, 120, 74, 44, *hc)
    elif style == "balotelli":
        draw_shaded_circle(buf_back, W, H, 120, 78, 41, *ho)
        draw_ellipse(buf_front, W, H, 120, 34, 6, 28, *hc)
        
    save_png(os.path.join(BASE_DIR, f"assets/sprites/hair/hair_back_{idx+1}_side.png"), W, H, buf_back)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/hair/hair_front_{idx+1}_side.png"), W, H, buf_front)

    # --- BACK VIEW ---
    buf_back = get_empty_buffer()
    buf_front = get_empty_buffer()
    if style == "neymar":
        draw_shaded_circle(buf_back, W, H, 128, 76, 45, *hc)
        draw_ellipse(buf_back, W, H, 128, 34, 6, 25, *hc)
    elif style == "messi":
        draw_shaded_circle(buf_back, W, H, 128, 76, 45, *hc)
    elif style == "cr7":
        draw_shaded_circle(buf_back, W, H, 128, 76, 45, *hc)
    elif style == "mbappe":
        draw_shaded_circle(buf_back, W, H, 128, 77, 44, *hc)
    elif style == "valderrama":
        for cx, cy, cr in [(128,68,48), (96,68,28), (160,68,28), (110,50,28), (146,50,28), (128,38,30)]:
            draw_shaded_circle(buf_back, W, H, cx, cy, cr, *hc)
    elif style == "beckham":
        draw_shaded_circle(buf_back, W, H, 128, 76, 45, *hc)
        draw_ellipse(buf_back, W, H, 128, 32, 10, 30, *hc)
    elif style == "ronaldinho":
        draw_rect(buf_back, W, H, 82, 76, 174, 180, *hc)
        draw_shaded_circle(buf_back, W, H, 128, 76, 45, *hc)
        draw_ellipse(buf_back, W, H, 128, 54, 42, 6, 20, 20, 20, 255)
    elif style == "baggio":
        draw_shaded_circle(buf_back, W, H, 128, 76, 45, *hc)
        draw_shaded_circle(buf_back, W, H, 128, 120, 12, *hc)
        draw_shaded_circle(buf_back, W, H, 128, 138, 10, *hc)
        draw_shaded_circle(buf_back, W, H, 128, 152, 6, *hc)
    elif style == "maradona":
        for cx, cy, cr in [(128,68,48), (96,68,28), (160,68,28), (110,50,28), (128,38,30)]:
            draw_shaded_circle(buf_back, W, H, cx, cy, cr, *hc)
    elif style == "balotelli":
        draw_shaded_circle(buf_back, W, H, 128, 78, 42, *ho)
        draw_ellipse(buf_back, W, H, 128, 34, 6, 28, *hc)
        
    save_png(os.path.join(BASE_DIR, f"assets/sprites/hair/hair_back_{idx+1}_back.png"), W, H, buf_back)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/hair/hair_front_{idx+1}_back.png"), W, H, buf_front)


# 3. EYES (10 selection tinted sunglasses/visors. Back view is transparent!)
print("Generating 10 Soccer Eyes / Sunglasses...")
for idx in range(10):
    buf = get_empty_buffer()
    # Draw custom colored sports frames based on selection colors
    c = SELECTIONS[idx]
    
    # FRONT VIEW
    # Sports sunglasses
    draw_rect(buf, W, H, 98, 80, 158, 90, *c["color1"], a=255) # Frame
    draw_ellipse(buf, W, H, 112, 85, 12, 8, *c["color2"], a=255) # Lens L
    draw_ellipse(buf, W, H, 144, 85, 12, 8, *c["color2"], a=255) # Lens R
    draw_rect(buf, W, H, 100, 83, 156, 86, *c["color3"], a=255) # Accent line
    save_png(os.path.join(BASE_DIR, f"assets/sprites/eyes/eyes_{idx+1}_front.png"), W, H, buf)

    # SIDE VIEW
    buf = get_empty_buffer()
    draw_rect(buf, W, H, 124, 80, 152, 90, *c["color1"], a=255)
    draw_ellipse(buf, W, H, 140, 85, 10, 8, *c["color2"], a=255)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/eyes/eyes_{idx+1}_side.png"), W, H, buf)

    # BACK VIEW
    buf = get_empty_buffer()
    save_png(os.path.join(BASE_DIR, f"assets/sprites/eyes/eyes_{idx+1}_back.png"), W, H, buf)


# 4. MOUTH (10 fan expressions. Back view is transparent!)
print("Generating 10 Fan Mouth Expressions...")
for idx in range(10):
    buf = get_empty_buffer()
    # Mouth styles: Smiling, shouting GOL, whistling, etc.
    if idx == 0 or idx == 6 or idx == 7: # Smile / confident
        draw_line(buf, W, H, 116, 112, 128, 120, 3, 40, 40, 40, 255)
        draw_line(buf, W, H, 128, 120, 140, 112, 3, 40, 40, 40, 255)
    elif idx == 1 or idx == 8: # Focus/neutral
        draw_line(buf, W, H, 120, 113, 136, 113, 3, 40, 40, 40, 255)
    elif idx == 2: # Whistle in mouth
        draw_rect(buf, W, H, 122, 110, 134, 116, 160, 160, 165, 255) # Silver body
        draw_circle(buf, W, H, 132, 113, 2, 30, 30, 30, 255) # Hole
    elif idx == 3: # Supporter Blowing Horn (red/green)
        draw_line(buf, W, H, 124, 114, 100, 125, 4, 0, 150, 50, 255) # green tube
        draw_shaded_ellipse(buf, W, H, 96, 127, 8, 12, 230, 30, 30, 255) # red bell
    elif idx == 4: # Supporter blowing vuvuzela
        draw_line(buf, W, H, 128, 114, 128, 138, 5, 250, 220, 0, 255) # yellow tube
        draw_shaded_ellipse(buf, W, H, 128, 142, 15, 6, 0, 150, 50, 255) # green bell
    elif idx == 5: # Open Mouth shouting "GOL"
        draw_shaded_ellipse(buf, W, H, 128, 116, 14, 10, 30, 30, 30, 255)
        draw_ellipse(buf, W, H, 128, 120, 9, 5, 255, 120, 120, 255) # tongue
    elif idx == 9: # Whistling
        draw_circle(buf, W, H, 128, 114, 5, 40, 40, 40, 255)
        draw_circle(buf, W, H, 128, 114, 2, 255, 255, 255, 180)

    save_png(os.path.join(BASE_DIR, f"assets/sprites/mouth/mouth_{idx+1}_front.png"), W, H, buf)

    # SIDE VIEW
    buf = get_empty_buffer()
    if idx == 0 or idx == 6 or idx == 7:
        draw_line(buf, W, H, 140, 112, 148, 118, 3, 40, 40, 40, 255)
    elif idx == 1 or idx == 8:
        draw_line(buf, W, H, 140, 113, 148, 113, 3, 40, 40, 40, 255)
    elif idx == 2:
        draw_rect(buf, W, H, 136, 110, 146, 116, 160, 160, 165, 255)
    elif idx == 3:
        draw_line(buf, W, H, 136, 114, 120, 122, 4, 0, 150, 50, 255)
    elif idx == 4:
        draw_line(buf, W, H, 136, 114, 124, 132, 5, 250, 220, 0, 255)
    elif idx == 5:
        draw_shaded_ellipse(buf, W, H, 142, 115, 8, 8, 30, 30, 30, 255)
    elif idx == 9:
        draw_circle(buf, W, H, 142, 114, 4, 40, 40, 40, 255)

    save_png(os.path.join(BASE_DIR, f"assets/sprites/mouth/mouth_{idx+1}_side.png"), W, H, buf)

    # BACK VIEW
    buf = get_empty_buffer()
    save_png(os.path.join(BASE_DIR, f"assets/sprites/mouth/mouth_{idx+1}_back.png"), W, H, buf)


# 5. CLOTHES (10 Selection Jerseys 2026)
print("Generating 10 Selection Jerseys...")
for idx in range(10):
    buf = get_empty_buffer()
    c = SELECTIONS[idx]
    
    # FRONT VIEW
    # Draw body base jersey shape
    draw_shaded_ellipse(buf, W, H, 128, 175, 46, 31, *c["color1"], a=255) # Main Shirt Color
    
    # Specific patterns for jerseys
    if idx == 0: # Brasil: Yellow body, Green collar/cuffs
        draw_ellipse(buf, W, H, 128, 145, 14, 8, *c["color1"], a=255)
        # Green collar V
        draw_line(buf, W, H, 120, 144, 128, 154, 3, *c["color2"], a=255)
        draw_line(buf, W, H, 136, 144, 128, 154, 3, *c["color2"], a=255)
        # Green cuffs
        draw_ellipse(buf, W, H, 78, 175, 10, 6, *c["color2"], a=255)
        draw_ellipse(buf, W, H, 178, 175, 10, 6, *c["color2"], a=255)
    elif idx == 1: # Argentina: Light blue and white vertical stripes
        for sx in range(92, 165, 16):
            draw_rect(buf, W, H, sx, 152, sx+8, 196, *c["color2"], a=255)
        # Sun emblem in center
        draw_circle(buf, W, H, 128, 172, 4, *c["color3"], a=255)
    elif idx == 2: # França: Navy blue with gold details
        # Gold collar line
        draw_ellipse(buf, W, H, 128, 144, 14, 8, *c["color3"], a=255, fill=False)
        # Cock/crest icon (gold)
        draw_circle(buf, W, H, 116, 165, 3, *c["color3"], a=255)
    elif idx == 3: # Portugal: Red with green accents
        # Green sleeve/neck trim
        draw_ellipse(buf, W, H, 128, 144, 12, 6, *c["color2"], a=255)
        # Gold shield emblem
        draw_rect(buf, W, H, 115, 165, 119, 170, *c["color3"], a=255)
    elif idx == 4: # Inglaterra: White body, Navy shoulder/trim
        # Navy blue side lines and collar
        draw_ellipse(buf, W, H, 128, 144, 12, 6, *c["color2"], a=255)
        draw_rect(buf, W, H, 80, 165, 84, 185, *c["color2"], a=255)
        draw_rect(buf, W, H, 172, 165, 176, 185, *c["color2"], a=255)
    elif idx == 5: # Espanha: Red with yellow stripes
        # Yellow lines on shoulders
        draw_line(buf, W, H, 88, 155, 102, 148, 2, *c["color2"], a=255)
        draw_line(buf, W, H, 168, 155, 154, 148, 2, *c["color2"], a=255)
    elif idx == 6: # Uruguai: Sky Blue with white trim
        draw_ellipse(buf, W, H, 128, 144, 14, 6, *c["color2"], a=255)
    elif idx == 7: # Croácia: Red and white checkerboard
        for row in range(5):
            for col in range(6):
                cx_box = 85 + col * 14
                cy_box = 145 + row * 10
                if (row + col) % 2 == 1:
                    draw_rect(buf, W, H, cx_box, cy_box, cx_box + 12, cy_box + 8, *c["color2"], a=255)
    elif idx == 8: # USA: White with blue and red stripe details
        draw_rect(buf, W, H, 105, 144, 151, 155, *c["color2"], a=255) # Blue collar panel
        draw_line(buf, W, H, 128, 155, 128, 195, 2, *c["color3"], a=255) # Red center vertical stripe
    elif idx == 9: # México: Deep Green with red/white pattern
        # Red side slash
        draw_line(buf, W, H, 95, 150, 115, 195, 3, *c["color3"], a=255)
        draw_line(buf, W, H, 161, 150, 141, 195, 3, *c["color3"], a=255)
        # White chest logo
        draw_circle(buf, W, H, 115, 164, 3, *c["color2"], a=255)
        
    save_png(os.path.join(BASE_DIR, f"assets/sprites/clothes/clothes_{idx+1}_front.png"), W, H, buf)

    # SIDE VIEW
    buf = get_empty_buffer()
    draw_shaded_ellipse(buf, W, H, 124, 175, 29, 31, *c["color1"], a=255)
    # Side paneling matching selection colors
    if idx == 1: # stripes
        draw_rect(buf, W, H, 118, 152, 126, 196, *c["color2"], a=255)
    elif idx == 7: # Croacia checkerboard on sides
        for row in range(5):
            cy_box = 145 + row * 10
            if row % 2 == 0:
                draw_rect(buf, W, H, 118, cy_box, 130, cy_box + 8, *c["color2"], a=255)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/clothes/clothes_{idx+1}_side.png"), W, H, buf)

    # BACK VIEW
    buf = get_empty_buffer()
    draw_shaded_ellipse(buf, W, H, 128, 175, 46, 31, *c["color1"], a=255)
    if idx == 1: # stripes
        for sx in range(92, 165, 16):
            draw_rect(buf, W, H, sx, 152, sx+8, 196, *c["color2"], a=255)
    elif idx == 7: # checkerboard
        for row in range(5):
            for col in range(6):
                cx_box = 85 + col * 14
                cy_box = 145 + row * 10
                if (row + col) % 2 == 1:
                    draw_rect(buf, W, H, cx_box, cy_box, cx_box + 12, cy_box + 8, *c["color2"], a=255)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/clothes/clothes_{idx+1}_back.png"), W, H, buf)


# 6. SHOES (10 Professional Cleats)
print("Generating 10 Soccer Cleats...")
cleat_colors = [
    (240, 220, 10, 255),  # 1. Gold Boot
    (20, 20, 20, 255),    # 2. Black/White Classic
    (255, 30, 180, 255),  # 3. Neon Pink
    (10, 240, 100, 255),  # 4. Lime Green
    (0, 150, 240, 255),   # 5. Electric Blue
    (250, 110, 0, 255),   # 6. Neon Orange
    (200, 200, 200, 255), # 7. Silver
    (150, 0, 255, 255),   # 8. Purple
    (250, 240, 220, 255), # 9. Pure White
    (220, 20, 20, 255)    # 10. Crimson Red
]

for idx in range(10):
    buf = get_empty_buffer()
    cr, cg, cb, ca = cleat_colors[idx]
    
    # FRONT VIEW
    # Draw left and right boots
    draw_shaded_ellipse(buf, W, H, 96, 238, 18, 10, cr, cg, cb, ca)
    draw_shaded_ellipse(buf, W, H, 160, 238, 18, 10, cr, cg, cb, ca)
    
    # White logo lines
    draw_line(buf, W, H, 92, 236, 100, 240, 2, 255, 255, 255, 255)
    draw_line(buf, W, H, 156, 236, 164, 240, 2, 255, 255, 255, 255)
    
    # Studs/Travas (small black blocks at very bottom)
    draw_rect(buf, W, H, 86, 244, 90, 246, 10, 10, 10, 255)
    draw_rect(buf, W, H, 102, 244, 106, 246, 10, 10, 10, 255)
    draw_rect(buf, W, H, 150, 244, 154, 246, 10, 10, 10, 255)
    draw_rect(buf, W, H, 166, 244, 170, 246, 10, 10, 10, 255)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/shoes/shoes_{idx+1}_front.png"), W, H, buf)

    # SIDE VIEW
    buf = get_empty_buffer()
    draw_shaded_ellipse(buf, W, H, 120, 238, 24, 10, cr, cg, cb, ca)
    draw_line(buf, W, H, 114, 235, 124, 241, 2, 255, 255, 255, 255)
    # Studs
    draw_rect(buf, W, H, 106, 244, 110, 246, 10, 10, 10, 255)
    draw_rect(buf, W, H, 124, 244, 128, 246, 10, 10, 10, 255)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/shoes/shoes_{idx+1}_side.png"), W, H, buf)

    # BACK VIEW
    buf = get_empty_buffer()
    draw_shaded_ellipse(buf, W, H, 96, 238, 14, 10, cr, cg, cb, ca)
    draw_shaded_ellipse(buf, W, H, 160, 238, 14, 10, cr, cg, cb, ca)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/shoes/shoes_{idx+1}_back.png"), W, H, buf)


# 7. HATS (10 Supporter Hats for Selections)
print("Generating 10 Supporter Hats...")
for idx in range(10):
    buf = get_empty_buffer()
    c = SELECTIONS[idx]
    
    # Chapéus: 1. Brasil (Cartola), 2. Argentina (Gorro Jester), 3. França (Boina), 
    # 4. Portugal (Boné), 5. Inglaterra (Coroa), 6. Espanha (Bandana), 7. Uruguai (Gorro Lã),
    # 8. Croácia (Chapéu Xadrez), 9. EUA (Uncle Sam), 10. México (Sombrero)
    
    # FRONT VIEW
    if idx == 0: # Brasil Green/Yellow Top Hat
        draw_shaded_ellipse(buf, W, H, 128, 48, 40, 22, *c["color1"], a=255) # Crown
        draw_rect(buf, W, H, 94, 24, 162, 48, *c["color1"], a=255)
        draw_shaded_ellipse(buf, W, H, 128, 50, 54, 8, *c["color2"], a=255) # Brim
    elif idx == 1: # Argentina Jester Hat (celeste/white stripes with bells)
        draw_shaded_ellipse(buf, W, H, 128, 48, 42, 22, *c["color2"], a=255)
        draw_shaded_circle(buf, W, H, 105, 34, 10, *c["color1"], a=255)
        draw_shaded_circle(buf, W, H, 151, 34, 10, *c["color1"], a=255)
        draw_circle(buf, W, H, 95, 30, 4, *c["color3"], a=255) # bells
        draw_circle(buf, W, H, 161, 30, 4, *c["color3"], a=255)
    elif idx == 2: # França Classic Beret (Blue with red tip)
        draw_shaded_ellipse(buf, W, H, 128, 46, 46, 18, *c["color1"], a=255)
        draw_circle(buf, W, H, 128, 28, 4, *c["color3"], a=255)
    elif idx == 3: # Portugal Supporter Cap (red body, green visor)
        draw_shaded_ellipse(buf, W, H, 128, 45, 38, 20, *c["color1"], a=255) # Cap base
        draw_shaded_ellipse(buf, W, H, 150, 52, 26, 6, *c["color2"], a=255) # visor facing right
    elif idx == 4: # Inglaterra Golden Royal Crown
        draw_rect(buf, W, H, 92, 45, 164, 52, *c["color3"], a=255) # band
        for i in range(3): # spikes
            cx_sp = 104 + i * 24
            draw_line(buf, W, H, cx_sp, 45, cx_sp, 26, 4, *c["color3"], a=255)
            draw_circle(buf, W, H, cx_sp, 24, 3, *c["color1"], a=255)
    elif idx == 5: # Espanha Bandana headband
        draw_rect(buf, W, H, 92, 54, 164, 62, *c["color1"], a=255)
        draw_rect(buf, W, H, 92, 57, 164, 59, *c["color2"], a=255) # yellow strip
    elif idx == 6: # Uruguai Celeste Woolen Beanie
        draw_shaded_ellipse(buf, W, H, 128, 45, 38, 24, *c["color1"], a=255)
        draw_shaded_circle(buf, W, H, 128, 21, 6, *c["color2"], a=255) # pompom
    elif idx == 7: # Croácia Checkerboard Fan Hat
        draw_shaded_ellipse(buf, W, H, 128, 45, 38, 22, 255, 255, 255, 255)
        # checkers
        draw_rect(buf, W, H, 105, 30, 120, 42, *c["color1"], a=255)
        draw_rect(buf, W, H, 136, 30, 151, 42, *c["color1"], a=255)
    elif idx == 8: # USA Uncle Sam Top Hat
        draw_rect(buf, W, H, 96, 18, 160, 48, *c["color3"], a=255) # red/white tall crown
        # white stripes
        for sx in range(104, 160, 16):
            draw_rect(buf, W, H, sx, 18, sx+8, 48, 255, 255, 255, 255)
        # blue band
        draw_rect(buf, W, H, 96, 42, 160, 48, *c["color2"], a=255)
        draw_shaded_ellipse(buf, W, H, 128, 50, 54, 8, *c["color2"], a=255) # Brim
    elif idx == 9: # México Traditional Sombrero
        draw_shaded_ellipse(buf, W, H, 128, 42, 26, 26, 180, 140, 80, 255) # tall dome
        draw_shaded_ellipse(buf, W, H, 128, 50, 68, 12, 180, 140, 80, 255) # wide brim
        draw_ellipse(buf, W, H, 128, 50, 56, 8, *c["color1"], a=255, fill=False) # green band
        
    save_png(os.path.join(BASE_DIR, f"assets/sprites/hats/hat_{idx+1}_front.png"), W, H, buf)

    # SIDE VIEW
    buf = get_empty_buffer()
    if idx == 0:
        draw_shaded_ellipse(buf, W, H, 120, 48, 38, 22, *c["color1"], a=255)
        draw_shaded_ellipse(buf, W, H, 120, 50, 50, 8, *c["color2"], a=255)
    elif idx == 8:
        draw_rect(buf, W, H, 100, 18, 154, 48, *c["color3"], a=255)
        draw_rect(buf, W, H, 100, 42, 154, 48, *c["color2"], a=255)
        draw_shaded_ellipse(buf, W, H, 120, 50, 48, 8, *c["color2"], a=255)
    elif idx == 9:
        draw_shaded_ellipse(buf, W, H, 120, 42, 24, 26, 180, 140, 80, 255)
        draw_shaded_ellipse(buf, W, H, 120, 50, 62, 12, 180, 140, 80, 255)
    else:
        # Default fallback approximation for side views
        draw_shaded_ellipse(buf, W, H, 120, 46, 38, 20, *c["color1"], a=255)
        
    save_png(os.path.join(BASE_DIR, f"assets/sprites/hats/hat_{idx+1}_side.png"), W, H, buf)

    # BACK VIEW
    buf = get_empty_buffer()
    if idx == 0:
        draw_shaded_ellipse(buf, W, H, 128, 48, 40, 22, *c["color1"], a=255)
        draw_shaded_ellipse(buf, W, H, 128, 50, 54, 8, *c["color2"], a=255)
    elif idx == 8:
        draw_rect(buf, W, H, 96, 18, 160, 48, *c["color3"], a=255)
        # white stripes
        for sx in range(104, 160, 16):
            draw_rect(buf, W, H, sx, 18, sx+8, 48, 255, 255, 255, 255)
        draw_rect(buf, W, H, 96, 42, 160, 48, *c["color2"], a=255)
        draw_shaded_ellipse(buf, W, H, 128, 50, 54, 8, *c["color2"], a=255)
    elif idx == 9:
        draw_shaded_ellipse(buf, W, H, 128, 42, 26, 26, 180, 140, 80, 255)
        draw_shaded_ellipse(buf, W, H, 128, 50, 68, 12, 180, 140, 80, 255)
    else:
        draw_shaded_ellipse(buf, W, H, 128, 46, 40, 22, *c["color1"], a=255)
        
    save_png(os.path.join(BASE_DIR, f"assets/sprites/hats/hat_{idx+1}_back.png"), W, H, buf)


# 8. ACCESSORIES (10 Soccer Field / Match Items)
print("Generating 10 Soccer Accessories...")
for idx in range(10):
    buf = get_empty_buffer()
    
    # FRONT VIEW
    # Items: 1. Vuvuzela, 2. Flag, 3. Soccer Ball, 4. World Cup Trophy, 5. Referee Whistle,
    # 6. Yellow/Red Cards, 7. Gold Medal, 8. Captain's Armband, 9. Megaphone, 10. Floating Confetti
    if idx == 0: # Vuvuzela (green/yellow) in hand
        draw_line(buf, W, H, 160, 165, 210, 195, 5, 0, 150, 50, 255) # tube
        draw_shaded_ellipse(buf, W, H, 214, 197, 8, 15, 250, 220, 0, 255) # bell
    elif idx == 1: # National flag in hand
        draw_line(buf, W, H, 168, 120, 168, 200, 3, 100, 100, 100, 255) # stick
        draw_rect(buf, W, H, 168, 120, 218, 155, 120, 180, 240, 255) # Argentina flag skyblue
        draw_rect(buf, W, H, 168, 131, 218, 143, 255, 255, 255, 255) # white stripe
        draw_circle(buf, W, H, 193, 137, 3, 240, 190, 40, 255) # sun
    elif idx == 2: # Soccer ball floating/held
        draw_circle(buf, W, H, 200, 165, 16, 255, 255, 255, 255) # base ball
        draw_circle(buf, W, H, 200, 165, 16, 10, 10, 10, 255, fill=False)
        # Pentagons
        draw_circle(buf, W, H, 200, 165, 5, 20, 20, 20, 255)
        draw_circle(buf, W, H, 190, 155, 3, 20, 20, 20, 255)
        draw_circle(buf, W, H, 210, 155, 3, 20, 20, 20, 255)
        draw_circle(buf, W, H, 190, 175, 3, 20, 20, 20, 255)
        draw_circle(buf, W, H, 210, 175, 3, 20, 20, 20, 255)
    elif idx == 3: # Gold World Cup Trophy
        draw_ellipse(buf, W, H, 200, 152, 12, 10, 245, 190, 30, 255) # top globe
        draw_rect(buf, W, H, 195, 160, 205, 180, 245, 190, 30, 255) # body
        draw_rect(buf, W, H, 190, 180, 210, 188, 100, 70, 20, 255) # base
    elif idx == 4: # Referee Whistle around neck
        draw_ellipse(buf, W, H, 128, 142, 12, 6, 20, 20, 20, 255, fill=False) # string
        draw_rect(buf, W, H, 124, 142, 132, 150, 220, 220, 225, 255) # silver whistle
    elif idx == 5: # Red and Yellow cards
        draw_rect(buf, W, H, 185, 145, 197, 162, 240, 220, 10, 255) # Yellow card
        draw_rect(buf, W, H, 193, 150, 205, 167, 230, 30, 30, 255) # Red card
    elif idx == 6: # Gold Medal around neck
        draw_ellipse(buf, W, H, 128, 145, 16, 12, 10, 10, 80, 255, fill=False) # ribbon
        draw_circle(buf, W, H, 128, 156, 6, 245, 190, 30, 255) # gold medal
    elif idx == 7: # Captain's Armband (Green with 'C')
        draw_rect(buf, W, H, 72, 165, 82, 178, 255, 255, 255, 255) # white band
        draw_rect(buf, W, H, 72, 168, 82, 175, 0, 150, 50, 255) # green fill
    elif idx == 8: # Supporter Megaphone
        draw_line(buf, W, H, 165, 168, 192, 160, 6, 230, 30, 30, 255) # body red
        draw_shaded_ellipse(buf, W, H, 196, 158, 6, 14, 255, 255, 255, 255) # white cone mouth
    elif idx == 9: # Confetti Celebrations (floating particles)
        for cx, cy, cc in [(80,100,(250,50,50)), (170,90,(50,250,50)), (70,150,(250,220,0)), (190,140,(0,150,250))]:
            draw_circle(buf, W, H, cx, cy, 3, *cc, a=255)
            draw_circle(buf, W, H, cx+5, cy+6, 2, *cc, a=150)
            
    save_png(os.path.join(BASE_DIR, f"assets/sprites/accessories/accessory_{idx+1}_front.png"), W, H, buf)

    # SIDE VIEW
    buf = get_empty_buffer()
    if idx == 2: # Soccer ball
        draw_circle(buf, W, H, 148, 165, 15, 255, 255, 255, 255)
        draw_circle(buf, W, H, 148, 165, 15, 10, 10, 10, 255, fill=False)
    elif idx == 3: # Trophy
        draw_ellipse(buf, W, H, 148, 152, 12, 10, 245, 190, 30, 255)
        draw_rect(buf, W, H, 143, 160, 153, 180, 245, 190, 30, 255)
    elif idx == 7: # armband
        draw_rect(buf, W, H, 120, 165, 128, 178, 255, 255, 255, 255)
        draw_rect(buf, W, H, 120, 168, 128, 175, 0, 150, 50, 255)
        
    save_png(os.path.join(BASE_DIR, f"assets/sprites/accessories/accessory_{idx+1}_side.png"), W, H, buf)

    # BACK VIEW
    buf = get_empty_buffer()
    if idx == 1: # Flag stick visible
        draw_line(buf, W, H, 168, 120, 168, 200, 3, 100, 100, 100, 255)
    elif idx == 7: # armband
        draw_rect(buf, W, H, 174, 165, 184, 178, 255, 255, 255, 255)
        draw_rect(buf, W, H, 174, 168, 184, 175, 0, 150, 50, 255)
        
    save_png(os.path.join(BASE_DIR, f"assets/sprites/accessories/accessory_{idx+1}_back.png"), W, H, buf)


# 9. WINGS (10 National Flag Capes)
print("Generating 10 National Flag Capes...")
for idx in range(10):
    buf = get_empty_buffer()
    c = SELECTIONS[idx]
    
    # FRONT VIEW
    # Two flag cape sections visible behind arms/body
    draw_shaded_ellipse(buf, W, H, 65, 160, 34, 18, *c["color1"], a=255)
    draw_shaded_ellipse(buf, W, H, 191, 160, 34, 18, *c["color1"], a=255)
    
    # Draw stripes/patches based on flag colors
    if idx == 0: # Brasil: yellow diamond center
        draw_ellipse(buf, W, H, 65, 160, 24, 12, *c["color2"], a=255)
        draw_ellipse(buf, W, H, 191, 160, 24, 12, *c["color2"], a=255)
        draw_circle(buf, W, H, 65, 160, 8, *c["color3"], a=255)
        draw_circle(buf, W, H, 191, 160, 8, *c["color3"], a=255)
    elif idx == 1: # Argentina: SkyBlue/White/SkyBlue
        draw_ellipse(buf, W, H, 65, 160, 34, 18, *c["color1"], a=255)
        draw_ellipse(buf, W, H, 191, 160, 34, 18, *c["color1"], a=255)
        draw_ellipse(buf, W, H, 65, 160, 34, 6, *c["color2"], a=255)
        draw_ellipse(buf, W, H, 191, 160, 34, 6, *c["color2"], a=255)
    elif idx == 2: # França: Blue/White/Red tricolor vertical
        draw_rect(buf, W, H, 31, 142, 53, 178, *c["color1"], a=255)
        draw_rect(buf, W, H, 54, 142, 76, 178, *c["color2"], a=255)
        draw_rect(buf, W, H, 77, 142, 99, 178, *c["color3"], a=255)
        
        draw_rect(buf, W, H, 157, 142, 179, 178, *c["color1"], a=255)
        draw_rect(buf, W, H, 180, 142, 202, 178, *c["color2"], a=255)
        draw_rect(buf, W, H, 203, 142, 225, 178, *c["color3"], a=255)
    elif idx == 3: # Portugal: half green half red
        draw_rect(buf, W, H, 31, 142, 65, 178, *c["color2"], a=255)
        draw_rect(buf, W, H, 66, 142, 99, 178, *c["color1"], a=255)
        
        draw_rect(buf, W, H, 157, 142, 191, 178, *c["color2"], a=255)
        draw_rect(buf, W, H, 192, 142, 225, 178, *c["color1"], a=255)
    elif idx == 4: # Inglaterra: White with red cross
        draw_shaded_ellipse(buf, W, H, 65, 160, 34, 18, *c["color1"], a=255)
        draw_shaded_ellipse(buf, W, H, 191, 160, 34, 18, *c["color1"], a=255)
        draw_line(buf, W, H, 31, 160, 99, 160, 3, *c["color3"], a=255)
        draw_line(buf, W, H, 157, 160, 225, 160, 3, *c["color3"], a=255)
    elif idx == 7: # Croacia: Red/White checks
        draw_shaded_ellipse(buf, W, H, 65, 160, 34, 18, *c["color2"], a=255)
        draw_shaded_ellipse(buf, W, H, 191, 160, 34, 18, *c["color2"], a=255)
        for r_ch in range(3):
            for c_ch in range(3):
                if (r_ch + c_ch) % 2 == 1:
                    draw_rect(buf, W, H, 40 + c_ch*15, 145 + r_ch*10, 52 + c_ch*15, 153 + r_ch*10, *c["color1"], a=255)
                    draw_rect(buf, W, H, 166 + c_ch*15, 145 + r_ch*10, 178 + c_ch*15, 153 + r_ch*10, *c["color1"], a=255)
                    
    save_png(os.path.join(BASE_DIR, f"assets/sprites/wings/wings_{idx+1}_front.png"), W, H, buf)

    # SIDE VIEW
    buf = get_empty_buffer()
    draw_shaded_ellipse(buf, W, H, 80, 165, 16, 32, *c["color1"], a=255)
    save_png(os.path.join(BASE_DIR, f"assets/sprites/wings/wings_{idx+1}_side.png"), W, H, buf)

    # BACK VIEW
    # Large cape covering back
    buf = get_empty_buffer()
    draw_shaded_ellipse(buf, W, H, 128, 170, 52, 45, *c["color1"], a=255)
    
    # Specific patterns for large back capes
    if idx == 0: # Brasil: Yellow diamond & blue circle
        draw_ellipse(buf, W, H, 128, 170, 38, 24, *c["color2"], a=255)
        draw_circle(buf, W, H, 128, 170, 14, *c["color3"], a=255)
    elif idx == 1: # Argentina stripes
        draw_rect(buf, W, H, 76, 125, 180, 215, *c["color1"], a=255)
        draw_rect(buf, W, H, 100, 125, 156, 215, *c["color2"], a=255)
        draw_circle(buf, W, H, 128, 170, 8, *c["color3"], a=255)
    elif idx == 2: # França vertical stripes
        draw_rect(buf, W, H, 76, 125, 110, 215, *c["color1"], a=255)
        draw_rect(buf, W, H, 111, 125, 145, 215, *c["color2"], a=255)
        draw_rect(buf, W, H, 146, 125, 180, 215, *c["color3"], a=255)
    elif idx == 3: # Portugal
        draw_rect(buf, W, H, 76, 125, 118, 215, *c["color2"], a=255)
        draw_rect(buf, W, H, 119, 125, 180, 215, *c["color1"], a=255)
        draw_circle(buf, W, H, 119, 170, 12, *c["color3"], a=255)
    elif idx == 4: # Inglaterra
        draw_rect(buf, W, H, 76, 125, 180, 215, *c["color1"], a=255)
        draw_line(buf, W, H, 76, 170, 180, 170, 6, *c["color3"], a=255)
        draw_line(buf, W, H, 128, 125, 128, 215, 6, *c["color3"], a=255)
    elif idx == 7: # Croacia
        draw_rect(buf, W, H, 76, 125, 180, 215, *c["color2"], a=255)
        for r_ch in range(6):
            for c_ch in range(6):
                if (r_ch + c_ch) % 2 == 1:
                    draw_rect(buf, W, H, 76 + c_ch*17, 125 + r_ch*15, 93 + c_ch*17, 140 + r_ch*15, *c["color1"], a=255)

    save_png(os.path.join(BASE_DIR, f"assets/sprites/wings/wings_{idx+1}_back.png"), W, H, buf)


# Keep the supplied Finta 26 logo intact.

# BACKGROUNDS
print("Generating soccer stadium neon background...")
bg_buf = bytearray(1280 * 720 * 4)
# Dark green to dark blue gradient
for y in range(720):
    t = y / 720.0
    r = int(5 - t * 3)
    g = int(25 - t * 12)
    b = int(12 + t * 8)
    for x in range(1280):
        idx = (y * 1280 + x) * 4
        bg_buf[idx] = r
        bg_buf[idx+1] = g
        bg_buf[idx+2] = b
        bg_buf[idx+3] = 255
# Stadium field lines (neon green/white)
grid_y_start = 450
draw_line(bg_buf, 1280, 720, 0, grid_y_start, 1279, grid_y_start, 3, 255, 255, 255, 200) # center/field line
# Perspective lines like a soccer field pitch lines
for gx in range(-600, 1880, 200):
    draw_line(bg_buf, 1280, 720, 640, grid_y_start - 80, gx, 720, 2, 0, 250, 100, 120)
# Penalty box outline
draw_line(bg_buf, 1280, 720, 340, 550, 940, 550, 2, 255, 255, 255, 100)
draw_line(bg_buf, 1280, 720, 340, 550, 140, 720, 2, 255, 255, 255, 100)
draw_line(bg_buf, 1280, 720, 940, 550, 1140, 720, 2, 255, 255, 255, 100)
save_png(os.path.join(BASE_DIR, "assets/backgrounds/space_bg.png"), 1280, 720, bg_buf)

print("WORLD CUP 2026 ASSETS GENERATION COMPLETE! ALL 300 PERSPECTIVES WRITTEN!")
