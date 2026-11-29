"""Genera las texturas del avatar con PIL: albedo de piel, relieve de poros y ojo.
Todo procedural y sin datos personales. Salida en ./cache/tex/"""
import os, random
from PIL import Image, ImageChops, ImageFilter, ImageEnhance

random.seed(7)
AQUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(AQUI, 'cache', 'tex')
os.makedirs(OUT, exist_ok=True)
N = 1024

def ruido(size, sigma=40, blur=0):
    im = Image.effect_noise((size, size), sigma)  # gaussiano, centrado en 128
    return im.filter(ImageFilter.GaussianBlur(blur)) if blur else im

def mezclar(a, b, alfa):
    return Image.blend(a, b, alfa)

# --- Albedo: tono claro neutro con moteado de baja frecuencia (el tono final se aplica en la app)
base = Image.new('RGB', (N, N), (236, 198, 172))
bajo = ruido(N, 60, 28).point(lambda v: 128 + (v - 128) * 2.4)          # manchas grandes
medio = ruido(N, 60, 6).point(lambda v: 128 + (v - 128) * 1.2)           # irregularidad fina
rojez = ruido(N, 60, 40).point(lambda v: 128 + (v - 128) * 2.2)          # rubor suave
albedo = base
for capa, intensidad, tinte in [(bajo, 0.10, (0.96, 0.94, 0.92)), (medio, 0.04, (1, 1, 1)), (rojez, 0.07, (1.0, 0.9, 0.9))]:
    g = capa.convert('RGB')
    g = ImageEnhance.Contrast(g).enhance(0.6)
    albedo = ImageChops.blend(albedo, ImageChops.multiply(albedo, g.point(lambda v, t=tinte: int(v * 1.0))), intensidad)
albedo = ImageEnhance.Brightness(albedo).enhance(1.03)
albedo.save(os.path.join(OUT, 'piel_albedo.jpg'), quality=90)

# --- Relieve (normal map) de poros y microrrelieve
M = 512  # el relieve se puede muestrear a menor resolución
altura = mezclar(ruido(M, 70, 0.7), ruido(M, 70, 1.8), 0.55)
altura = ImageEnhance.Contrast(altura).enhance(1.6)
dx = ImageChops.subtract(altura, ImageChops.offset(altura, 1, 0), scale=0.35, offset=128)
dy = ImageChops.subtract(altura, ImageChops.offset(altura, 0, 1), scale=0.35, offset=128)
azul = Image.new('L', (M, M), 235)
Image.merge('RGB', (dx, dy, azul)).save(os.path.join(OUT, 'piel_normal.jpg'), quality=80)

# --- Ojo (reducido a 512 px)
ojo = Image.open(os.path.join(AQUI, 'cache', 'eyes', 'brown_eye.png')).convert('RGB').resize((512, 512), Image.LANCZOS)
ojo.save(os.path.join(OUT, 'ojo.jpg'), quality=90)
print({f: os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)})
