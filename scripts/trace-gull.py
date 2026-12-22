"""Calca la gaviota del logotipo original y genera la geometría base del 3D.

Cada faceta es una lista de estaciones (ax,ay | bx,by): dos bordes emparejados en
píxeles del logotipo (1536x1536). Se subdividen, se cortan en piezas de 6 tramos y
se muestrea el color directamente del archivo de marca.

Uso:  python3 scripts/trace-gull.py      (requiere Pillow)
"""
import json, os
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LOGO = Image.open(os.path.join(ROOT, 'assets/rmsj-logo.jpg')).convert('RGB')
SEG = 6

# nombre: (grupo, nº de piezas, estaciones)
F = {
 'far-lead-tip': ('far', 3, '513,227,513,227 560,266,553,272 620,315,610,336 700,381,665,400 735,411,692,433 790,454,715,480 842,499,731,520'),
 'far-lead-root': ('far', 3, '842,499,731,520 851,522,750,556 866,566,775,590 880,610,803,618 897,655,850,660 912,687,890,693 930,720,930,720'),
 'far-trail': ('far', 3, '513,227,513,227 553,272,543,300 610,336,570,365 665,400,592,420 692,433,615,475 715,480,643,504 731,520,665,528'),
 'far-fold': ('far', 2, '665,528,665,528 731,520,700,556 750,556,735,580 780,595,780,595'),
 'far-under': ('far', 2, '665,528,678,591 700,556,700,607 735,580,735,632 780,595,780,664 803,618,803,675 850,660,850,692 930,720,930,720'),
 'back': ('body', 2, '648,581,648,581 676,590,672,598 700,608,700,619 750,643,750,657 790,669,790,688 830,685,830,715 895,707,877,746'),
 'neck': ('body', 3, '895,707,877,746 930,720,908,776 950,729,940,807 1000,754,965,824 1022,767,985,836 1050,784,1005,848'),
 'head': ('body', 2, '1050,784,1005,848 1075,801,1035,866 1098,822,1064,883 1104,836,1082,885 1109,852,1095,887 1113,866,1105,889 1117,880,1115,889'),
 'eye': ('eye', 1, '1043,815,1043,815 1061,833,1050,830 1078,850,1066,855 1091,866,1091,866'),
 'beak-upper': ('beak', 2, '1064,884,1064,884 1090,887,1088,897 1117,880,1115,911 1138,895,1138,924 1156,910,1151,933 1167,929,1158,942 1164,957,1162,957'),
 'nostril': ('eye', 1, '1126,899,1126,899 1135,906,1130,907 1139,915,1139,915'),
 'beak-lower': ('beak', 2, '1064,884,1064,884 1078,909,1070,906 1090,931,1077,926 1100,949,1082,941 1105,958,1088,954 1108,970,1098,969 1107,982,1107,982'),
 'tongue': ('beak', 1, '1093,916,1093,916 1098,930,1096,932 1106,962,1104,958'),
 'tail-upper': ('body', 2, '470,985,470,985 545,929,562,961 625,869,622,891 697,815,697,815'),
 'flank': ('body', 2, '562,961,562,961 622,891,640,906 697,815,700,867 755,793,755,830 800,776,800,800 840,760,840,773 877,746,877,746'),
 'belly': ('body', 3, '572,950,572,950 640,906,640,922 700,867,700,900 755,830,760,878 800,800,810,857 877,746,880,831 940,807,940,807'),
 'keel': ('body', 2, '572,950,572,950 640,922,640,934 700,900,703,918 760,878,750,905 810,857,800,891 855,839,855,879 938,865,938,865'),
 'chest-a': ('body', 2, '855,839,855,839 895,824,895,852 940,807,938,865'),
 'chest-b': ('body', 2, '940,807,938,865 985,854,970,877 1032,902,1032,902'),
 'jaw': ('body', 2, '940,807,940,807 1005,848,985,854 1064,883,1032,902 1081,937,1081,937'),
 'tail-lower': ('body', 2, '517,1024,517,1024 572,950,580,984 640,934,640,951 703,918,703,918'),
 'near-lead': ('near', 2, '275,448,275,448 350,474,350,477 430,504,430,516 500,530,500,549 560,552,560,575 600,566,600,592 648,581,622,605'),
 'near-trail': ('near', 3, '275,448,275,448 350,477,325,488 430,516,370,526 500,549,420,568 560,575,460,600 600,592,500,632 622,605,541,661'),
 'near-arm': ('near', 3, '648,581,622,605 672,598,648,635 700,619,680,673 750,657,712,710 790,688,742,743 830,715,800,744 877,746,877,746'),
 'near-panel': ('near', 3, '622,605,541,661 662,651,593,714 702,697,645,765 742,743,697,815'),
 'near-elbow': ('near', 2, '742,743,697,815 782,782,782,782'),
 'near-root': ('near', 2, '742,743,742,743 810,745,782,782 877,746,877,746'),
 'wave-a': ('wave', 2, '420,1092,420,1092 470,1085,480,1093 520,1071,530,1088 570,1052,570,1080 610,1030,600,1070 645,1010,630,1060 675,993,660,1048'),
 'wave-b': ('wave', 2, '675,993,660,1048 702,975,695,1023 722,950,730,996 750,937,760,975 785,923,790,953 820,913,820,931 850,908,850,908'),
 'wave-c': ('wave', 2, '660,1048,660,1048 695,1023,700,1031 730,996,740,1012 760,975,780,991 790,953,815,975 820,931,845,964 850,908,880,953'),
 'wave-d': ('wave', 2, '850,908,880,953 880,904,915,944 915,902,945,938 950,904,970,934 985,910,995,931 1015,919,1020,930 1044,928,1044,928'),
 'spur': ('wave', 2, '633,1008,633,1008 665,984,675,987 700,957,705,973 725,948,725,948'),
 'sliver': ('wave', 1, '710,953,710,953 738,920,742,926 764,901,768,899'),
 'spark': ('spark', 2, '748,1096,748,1096 784,1050,790,1068 820,1005,830,1044 865,995,870,1023 910,985,910,1006 950,977,950,989 993,969,993,969'),
 'spark-tip': ('spark', 1, '783,1012,783,1012 805,1006,805,1009 822,1004,820,1006'),
}

def refine(st, n):
    """Parte los tramos más largos hasta tener n (conserva los vértices originales)."""
    st = [list(map(float, s)) for s in st]
    ln = lambda p, q: max(abs(p[0]-q[0])+abs(p[1]-q[1]), abs(p[2]-q[2])+abs(p[3]-q[3]))
    while len(st) - 1 < n:
        i = max(range(len(st)-1), key=lambda k: ln(st[k], st[k+1]))
        st.insert(i+1, [(a+b)/2 for a, b in zip(st[i], st[i+1])])
    return st

def color(x, y, cx, cy):
    """Color del logo, muestreado hacia dentro de la pieza para evitar el borde."""
    d = max(1e-6, ((cx-x)**2+(cy-y)**2)**.5)
    k = min(9/d, .75)
    px, py = x+(cx-x)*k, y+(cy-y)*k
    acc = [LOGO.getpixel((int(px)+i, int(py)+j)) for i in (-1, 0, 1) for j in (-1, 0, 1)]
    return '#%02x%02x%02x' % tuple(round(sum(c[i] for c in acc)/9) for i in range(3))

def fix(c, group):
    """En puntas muy finas la muestra puede caer fuera: el cuerpo nunca es oscuro."""
    return '#e9e2e3' if group == 'body' and int(c[1:3], 16) < 190 else c

pieces = []
for name, (group, cuts, raw) in F.items():
    st = refine([s.split(',') for s in raw.split()], cuts*SEG)
    assert len(st) == cuts*SEG+1, name
    for c in range(cuts):
        s = st[c*SEG:(c+1)*SEG+1]
        cx = sum(p[0]+p[2] for p in s)/14; cy = sum(p[1]+p[3] for p in s)/14
        pieces.append({'id': f'{name}-{c+1}', 'group': group,
            's': [[round(v, 1) for v in p] for p in s],
            'c': [[fix(color(p[0], p[1], cx, cy), group), fix(color(p[2], p[3], cx, cy), group)] for p in s]})
print(len(pieces), 'piezas')
json.dump(pieces, open(os.path.join(ROOT, 'src/data/gull.json'), 'w'), separators=(',', ':'))

# Derivados del archivo original: recortes, sin redibujar.
LOGO.crop((250, 190, 1190, 1130)).resize((900, 900), 3).save(os.path.join(ROOT, 'public/brand/gull.webp'), quality=90)
LOGO.crop((250, 190, 1190, 1130)).resize((128, 128), 3).save(os.path.join(ROOT, 'public/brand/gull-mark.png'))
LOGO.crop((250, 190, 1190, 1370)).save(os.path.join(ROOT, 'public/brand/logo-full.webp'), quality=92)

# Comprobación: silueta calcada frente a silueta original.
mask = Image.new('1', LOGO.size); d = ImageDraw.Draw(mask)
flat = Image.new('RGB', LOGO.size); d2 = ImageDraw.Draw(flat)
for p in pieces:
    poly = [(q[0], q[1]) for q in p['s']] + [(q[2], q[3]) for q in reversed(p['s'])]
    if p['group'] != 'eye': d.polygon(poly, fill=1)
    d2.polygon(poly, fill=p['c'][3][0])
a = [1 if v else 0 for v in mask.crop((0, 0, 1536, 1110)).getdata()]
b = [1 if max(v) > 40 else 0 for v in LOGO.crop((0, 0, 1536, 1110)).getdata()]
i = sum(x & y for x, y in zip(a, b)); u = sum(x | y for x, y in zip(a, b))
print('IoU silueta: %.4f' % (i/u))
if os.environ.get('PREVIEW'): flat.save(os.environ['PREVIEW'])
