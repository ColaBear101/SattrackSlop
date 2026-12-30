# The sky atlas's tables (CHANGES-FROM-LEGACY.md, L115): the names of the page's own stars, the constellations and their borders, the
# deep-sky objects, a coarse Milky Way and the major meteor showers, written as one TypeScript module of plain strings,
# src/lib/sky/atlas-data.ts, which src/lib/sky/names.ts reads. Nothing here is fetched by the page: it is a chunk of its own scripts.
#
#   python -I scripts/bake/bake-sky-atlas.py <source folder> [output .ts]        (needs numpy and Pillow)
#
# The source folder is kept outside the repository and holds these files under these names. Each is held to its sha256 below, so a file
# from another release cannot be baked by mistake (OpenNGC's own tag v20260501 has M22, M71 and IC 434 wrong, and this commit has not):
#   hygdata_v41.csv         https://raw.githubusercontent.com/astronexus/HYG-Database/c7f7f883fe678cc7680169a50ccd7dcc49b060ce/hyg/CURRENT/hygdata_v41.csv
#   iau_proper_stars.csv    https://raw.githubusercontent.com/cyschneck/iau-star-names/8bb9c7414e045675ab89490287f5785cdafc8372/iau_proper_stars.csv
#   d3_starnames.json       https://raw.githubusercontent.com/ofrohn/d3-celestial/7e720a3de062059d4c5400a379146a601d9010e0/data/starnames.json
#   d3_messier.json         the same commit, data/messier.json
#   d3_dsos.bright.json     the same commit, data/dsos.bright.json
#   roman87.dat             https://raw.githubusercontent.com/astropy/astropy/v7.2.0/astropy/coordinates/data/constellation_data_roman87.dat
#   NGC.csv, addendum.csv   https://raw.githubusercontent.com/mattiaverga/OpenNGC/d839b002484f4de9b3c3ead060df2bf12bc1e072/database_files/
#   streamfulldata.csv      https://raw.githubusercontent.com/wmpg/WesternMeteorPyLib/ca7a400b0ec6f3d593c58f0ecbdc38717fd4ce16/wmpl/share/streamfulldata.csv
# A file is looked for in the folder, then in its pinned/ and in its x/openngc/database_files/. The star table (src/scene/sky-data.ts)
# and the Milky Way's map (src/assets/sky/milkyway-2048.jpg) are the repository's own.
#
# What each table is taken from, and what was corrected by hand, is said beside it. The meteor showers and the globular clusters' magnitudes
# are facts typed in from the International Meteor Organization's calendar for 2027 (Table 5) and from Harris's catalogue of the Milky Way's
# globular clusters (1996, edition of 2010), both credited in the output.
#
# Credit: HYG (David Nash, astronexus) CC BY-SA 4.0; OpenNGC (Mattia Verga) CC BY-SA 4.0; d3-celestial (Olaf Frohn) BSD-3-Clause; astropy
# BSD-3-Clause; IAU star names CC BY. Two of them are share-alike, so the file baked from them is CC BY-SA 4.0 as a whole, not MIT.
import csv
import hashlib
import json
import math
import os
import re
import statistics
import sys

import numpy as np
from PIL import Image

if len(sys.argv) not in (2, 3):
    sys.exit('usage: python -I scripts/bake/bake-sky-atlas.py <source folder> [output .ts]')
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) == 3 else os.path.join(ROOT, 'src/lib/sky/atlas-data.ts')

SHA = {
    'hygdata_v41.csv': 'd9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd',
    'iau_proper_stars.csv': '7eb9fe34c2ef8b34b9022dbf305dc06e346cbe215851efdf5ec4fbc172d594e3',
    'd3_starnames.json': '19c84bc885f8a97c3b8e1f6a380084c575a9758dedfe35256e911a823ec3a695',
    'd3_messier.json': 'b576a9ef2ff1e3e81af49779c76ceecdf1e2f88b7bd7d21736fa9d590c9cb2b4',
    'd3_dsos.bright.json': '10a55eb314b74179cf0a457969a76177a609639efc364cc532b44d2e6ffffd45',
    'roman87.dat': '17407174f8d1e2771e4e693bc007d542b69ae0b604cec311774c7e91e146f196',
    'NGC.csv': 'e78523ee0cf278d6e6baa74ea967b2e128f5a4567912d7be56620f860b93f63c',
    'addendum.csv': 'c93f983dda6780b76b7b2e9271a856a892627710148a982ee98101a54c642fdd',
    'streamfulldata.csv': '2cbed673c03a99abf0448cc320d84e24a3c7922a4fdb99ba48a3d69a07c094c4',
}

def refuse(why):
    sys.exit('refused: ' + why)

def check(ok, why):
    if not ok:
        refuse(why)

def source(name):
    """The path of a source file whose bytes are the ones named above."""
    seen = []
    for d in ('', 'pinned', 'x/openngc/database_files'):
        p = os.path.join(SRC, d, name)
        if os.path.isfile(p):
            h = hashlib.sha256(open(p, 'rb').read()).hexdigest()
            if h == SHA[name]:
                return p
            seen.append(p + ' ' + h)
    refuse(name + (' is not the pinned file: ' + '; '.join(seen) if seen else ' is not in ' + SRC))

def rows(name, delimiter=','):
    with open(source(name), encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f, delimiter=delimiter))

def sep(ra1, dec1, ra2, dec2):
    """The angle between two directions, degrees."""
    a, b, c, d = (math.radians(x) for x in (ra1, dec1, ra2, dec2))
    h = math.sin((d - b) / 2) ** 2 + math.cos(b) * math.cos(d) * math.sin((c - a) / 2) ** 2
    return math.degrees(2 * math.asin(min(1, math.sqrt(h))))

def num(x, n):
    """A number with at most n decimals and no trailing zeros."""
    s = '%.*f' % (n, x)
    s = s.rstrip('0').rstrip('.') if '.' in s else s
    return '0' if s in ('-0', '') else s

def table(entries):
    """Entries of fields as one string, after checking that no field holds a separator."""
    for e in entries:
        for f in e:
            check('|' not in f and ',' not in f and '\n' not in f and '\\' not in f and f == f.strip(), 'a field holds a separator: %r in %r' % (f, e))
    return '|'.join(','.join(e) for e in entries)

# ---------------------------------------------------------------------------------------------------------------- the 88 constellations
# Name and genitive, the IAU's.
GENITIVES = '''And,Andromeda,Andromedae|Ant,Antlia,Antliae|Aps,Apus,Apodis|Aqr,Aquarius,Aquarii|Aql,Aquila,Aquilae|Ara,Ara,Arae
Ari,Aries,Arietis|Aur,Auriga,Aurigae|Boo,Boötes,Boötis|Cae,Caelum,Caeli|Cam,Camelopardalis,Camelopardalis|Cnc,Cancer,Cancri
CVn,Canes Venatici,Canum Venaticorum|CMa,Canis Major,Canis Majoris|CMi,Canis Minor,Canis Minoris|Cap,Capricornus,Capricorni
Car,Carina,Carinae|Cas,Cassiopeia,Cassiopeiae|Cen,Centaurus,Centauri|Cep,Cepheus,Cephei|Cet,Cetus,Ceti|Cha,Chamaeleon,Chamaeleontis
Cir,Circinus,Circini|Col,Columba,Columbae|Com,Coma Berenices,Comae Berenices|CrA,Corona Australis,Coronae Australis
CrB,Corona Borealis,Coronae Borealis|Crv,Corvus,Corvi|Crt,Crater,Crateris|Cru,Crux,Crucis|Cyg,Cygnus,Cygni|Del,Delphinus,Delphini
Dor,Dorado,Doradus|Dra,Draco,Draconis|Equ,Equuleus,Equulei|Eri,Eridanus,Eridani|For,Fornax,Fornacis|Gem,Gemini,Geminorum|Gru,Grus,Gruis
Her,Hercules,Herculis|Hor,Horologium,Horologii|Hya,Hydra,Hydrae|Hyi,Hydrus,Hydri|Ind,Indus,Indi|Lac,Lacerta,Lacertae|Leo,Leo,Leonis
LMi,Leo Minor,Leonis Minoris|Lep,Lepus,Leporis|Lib,Libra,Librae|Lup,Lupus,Lupi|Lyn,Lynx,Lyncis|Lyr,Lyra,Lyrae|Men,Mensa,Mensae
Mic,Microscopium,Microscopii|Mon,Monoceros,Monocerotis|Mus,Musca,Muscae|Nor,Norma,Normae|Oct,Octans,Octantis|Oph,Ophiuchus,Ophiuchi
Ori,Orion,Orionis|Pav,Pavo,Pavonis|Peg,Pegasus,Pegasi|Per,Perseus,Persei|Phe,Phoenix,Phoenicis|Pic,Pictor,Pictoris|Psc,Pisces,Piscium
PsA,Piscis Austrinus,Piscis Austrini|Pup,Puppis,Puppis|Pyx,Pyxis,Pyxidis|Ret,Reticulum,Reticuli|Sge,Sagitta,Sagittae
Sgr,Sagittarius,Sagittarii|Sco,Scorpius,Scorpii|Scl,Sculptor,Sculptoris|Sct,Scutum,Scuti|Ser,Serpens,Serpentis|Sex,Sextans,Sextantis
Tau,Taurus,Tauri|Tel,Telescopium,Telescopii|Tri,Triangulum,Trianguli|TrA,Triangulum Australe,Trianguli Australis|Tuc,Tucana,Tucanae
UMa,Ursa Major,Ursae Majoris|UMi,Ursa Minor,Ursae Minoris|Vel,Vela,Velorum|Vir,Virgo,Virginis|Vol,Volans,Volantis|Vul,Vulpecula,Vulpeculae'''
CONS = [r.split(',') for r in GENITIVES.replace('\n', '|').split('|')]
ABBR = {c[0] for c in CONS}
check(len(CONS) == 88 and len(ABBR) == 88 and all(len(c) == 3 for c in CONS), 'not 88 constellations')
constellations = table(CONS)

# ------------------------------------------------------------------------------------------------------------ the borders (Roman 1987)
# The rows in the file's order, which matters: the first row whose declination is reached and whose hours hold the direction is the answer.
ROMAN = []
for line in open(source('roman87.dat'), encoding='utf-8'):
    if line.strip() and not line.startswith('#'):
        lo, hi, dec, ab = line.split()
        ROMAN.append((float(lo), float(hi), float(dec), ab))
check(len(ROMAN) == 357 and {r[3] for r in ROMAN} == ABBR, 'Roman\'s table is %d rows of %d constellations' % (len(ROMAN), len({r[3] for r in ROMAN})))
check(all(a[2] >= b[2] for a, b in zip(ROMAN, ROMAN[1:])), 'Roman\'s table is not in order of declination')
roman = '|'.join('%s %s %s %s' % (num(a, 4), num(b, 4), num(c, 4), d) for a, b, c, d in ROMAN)
for (a, b, c, d), s in zip(ROMAN, roman.split('|')):
    x = s.split(' ')
    check((float(x[0]), float(x[1]), float(x[2]), x[3]) == (a, b, c, d), 'a trimmed border is another number: ' + s)

def to_b1875(ra, dec):
    """J2000 to the equator and equinox of B1875, IAU 1976 precession (the polynomials of src/lib/sky/frame.ts)."""
    T = (2405889.25855 - 2451545) / 36525
    z1 = math.radians((2306.2181 * T + 0.30188 * T * T + 0.017998 * T ** 3) / 3600)
    z2 = math.radians((2306.2181 * T + 1.09468 * T * T + 0.018203 * T ** 3) / 3600)
    th = math.radians((2004.3109 * T - 0.42665 * T * T - 0.041833 * T ** 3) / 3600)
    a, d = math.radians(ra) + z1, math.radians(dec)
    A = math.cos(d) * math.sin(a)
    B = math.cos(th) * math.cos(d) * math.cos(a) - math.sin(th) * math.sin(d)
    C = math.sin(th) * math.cos(d) * math.cos(a) + math.cos(th) * math.sin(d)
    return math.degrees(math.atan2(A, B) + z2) % 360, math.degrees(math.asin(max(-1, min(1, C))))

def constellation_at(ra, dec):
    r, d = to_b1875(ra, dec)
    for lo, hi, low, ab in ROMAN:
        if d >= low and lo * 15 <= r < hi * 15:
            return ab
    refuse('no constellation at %s %s' % (ra, dec))

# ------------------------------------------------------------------------------------------------------- the stars, in STAR_DATA's order
text = open(os.path.join(ROOT, 'src/scene/sky-data.ts'), encoding='utf-8').read()
m = re.search(r"export const STAR_DATA = '([^']*)'", text)
check(m, 'no STAR_DATA in src/scene/sky-data.ts')
d = [int(x) for x in m.group(1).split(',')]
STARS = [(d[i] / 100, d[i + 1] / 100, d[i + 2] / 10, d[i + 3] / 100) for i in range(0, len(d) - 3, 4)]
HYG = [r for r in rows('hygdata_v41.csv') if r['id'] != '0' and r['mag'] and float(r['mag']) <= 6.0]
byid = {r['id']: r for r in HYG}
for r in HYG:
    r['RA'], r['DEC'], r['V'] = float(r['ra']) * 15, float(r['dec']), float(r['mag'])
grid = {}
for r in HYG:
    grid.setdefault(int(math.floor(r['DEC'])), []).append(r)

def cost(star, r):
    """How far a catalogue row is from a star of the page: the angle in hundredths of a degree, and the magnitude in tenths."""
    ra, dec, v, _ = star
    dra = ((r['RA'] - ra + 180) % 360 - 180) * math.cos(math.radians(dec))
    return math.hypot(dra, r['DEC'] - dec) * 100 + abs(r['V'] - v) * 10

# Every star of the page is given its own row of HYG. The components of a double are a hundredth of a degree apart or less and the page's
# table rounds to that, so the magnitude decides between them; no row is given twice.
MATCH, used = [], {}
for i, s in enumerate(STARS):
    near = [r for k in (-1, 0, 1) for r in grid.get(int(math.floor(s[1])) + k, ())
            if abs(r['DEC'] - s[1]) < 0.02 and abs((r['RA'] - s[0] + 180) % 360 - 180) * math.cos(math.radians(s[1])) < 0.02]
    check(near, 'no HYG star at star %d %r' % (i, s))
    r = min(near, key=lambda r: cost(s, r))
    check(cost(s, r) < 2.2, 'star %d %r is not matched well by %s' % (i, s, r['id']))
    check(r['id'] not in used, 'HYG %s is matched by stars %s and %d' % (r['id'], used.get(r['id']), i))
    used[r['id']] = i
    MATCH.append(r)
print('stars:', len(STARS), 'each with its own row of HYG')

# The IAU's names, by Hipparcos number. Two have none that joins: Mesarthim is listed without a number, and HYG has the two stars of
# xi Ursae Majoris (Alula Australis) without theirs. HIP 72105 is listed twice, as epsilon Bootis A and B, one row here: Izar is A.
NAMES = {}
for r in rows('iau_proper_stars.csv'):
    h = re.match(r'\d+', r['HIP'] or '')
    n = r['Proper Names'].strip()
    if h and n != 'Pulcherrima':
        check(h.group(0) not in NAMES, 'two names for HIP %s' % h.group(0))
        NAMES[h.group(0)] = n
NAMES['8832'] = 'Mesarthim'
NAMES_BY_ID = {'118742': 'Alula Australis'}
check(NAMES.get('55203') == 'Alula Australis' and '55203' not in {r['hip'] for r in HYG}, 'Alula Australis has changed: see NAMES_BY_ID')

GREEK = dict(zip('Alp Bet Gam Del Eps Zet Eta The Iot Kap Lam Mu Nu Xi Omi Pi Rho Sig Tau Ups Phi Chi Psi Ome'.split(), 'αβγδεζηθικλμνξοπρστυφχψω'))
SUP = dict(zip('123456789', '¹²³⁴⁵⁶⁷⁸⁹'))
D3NAMES = json.load(open(source('d3_starnames.json'), encoding='utf-8'))

def letter(r):
    """The Bayer letter: HYG's, a Greek one. HYG has none of Bayer's and Lacaille's Latin letters, by which the southern stars are known
    (l Carinae, N Velorum), so a star with neither a letter nor a number there takes d3-celestial's, when it is a Latin letter and in the
    same constellation. Its Greek ones are not taken (its kappa Puppis is k Puppis), nor its numbers (Bode's and Gould's, or another
    constellation's)."""
    if r['bayer']:
        g, _, n = r['bayer'].partition('-')
        check(g in GREEK and (not n or n in SUP), 'an unknown Bayer letter ' + r['bayer'])
        return GREEK[g] + (SUP[n] if n else '')
    v = D3NAMES.get(r['hip']) if r['hip'] and not r['flam'] else None
    k = re.fullmatch(r'([A-Za-z])([1-9]?)', v.get('bayer') or '') if v and v.get('c') == r['con'] else None
    return k.group(1) + (SUP[k.group(2)] if k.group(2) else '') if k else ''

# Hipparcos's spectral type is the composite's or the companion's for some close doubles, against the colour in the same row (Capella is
# given as M1 and is yellow). These are put right by hand, to the brighter star's class, which the colour below has to agree with; two
# more are contradicted by their colour with no better class to hand, and are left empty.
CLASS = {
    '24608': 'K0',   # Capella (K0III + G1III); HYG M1
    '9640': 'K3',    # gamma1 Andromedae, Almach (K3IIb); HYG B8
    '72105': 'K0',   # epsilon Bootis, Izar (K0II-III); HYG A0
    '32246': 'G8',   # epsilon Geminorum, Mebsuta (G8Ib); HYG A3
    '100345': 'K0',  # beta Capricorni, Dabih (K0II); HYG A5
    '54061': 'K0',   # alpha Ursae Majoris, Dubhe (K0III); HYG F7
    '112748': 'G8',  # mu Pegasi, Sadalbari (G8III); HYG M2
    '33345': 'K2',   # mu Canis Majoris (K2III + B9.5V); HYG B9
    '90289': 'K2',   # 21 Sagittarii (K2II + A5V); HYG A1
    '3138': 'K0',    # 55 Piscium (K0III + F3V); HYG F3
    '84720': 'G8',   # 41 Arae (G8V + M0V); HYG M0
    '102531': 'F7',  # gamma1 Delphini (F7V); HYG A2
    '96302': 'G8',   # 9 Cygni (G8III + A2V); HYG A0
    '110618': 'G9',  # nu Indi (G9V, poor in metals, hence its colour); HYG A3
    '45811': 'G8',   # 27 Hydrae (G8III + F4V); HYG F5
    '17587': 'G0',   # HR 1129 (G0III + A3V); HYG A3
    '14417': 'M1',   # HR 881 (M1III); HYG F7
    '25045': '',     # HR 1771; HYG A2, B-V 0.66
    '114375': '',    # 89 Aquarii; HYG A3, B-V 0.67
}

def spectral(r):
    if r['hip'] in CLASS:
        return CLASS[r['hip']]
    k = re.match(r'\s*d?((?:W[CN]|[OBAFGKMCS]))(\d?)', r['spect'])   # a Wolf-Rayet star's class needs its second letter: WC8
    return k.group(1) + k.group(2) if k else ''

def colour(c):
    """The B-V a star of a class has (O5 as 5, B0 as 10, up to M9 as 69), roughly: enough to tell a wrong class from a right one."""
    x = 'OBAFGKM'.index(c[0]) * 10 + (int(c[1]) if len(c) > 1 else 5)
    return float(np.interp(x, (5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60), (-0.33, -0.30, -0.16, -0.02, 0.15, 0.30, 0.44, 0.60, 0.80, 1.00, 1.50, 1.55)))

def light_years(r):
    """HYG's distance. A star of a close double that HYG has without a Hipparcos number carries an older distance than its companion's (alpha
    Comae's two stars 58 and 47 light years), so it takes the brighter star's; 100000 parsecs is HYG's word for no distance."""
    if not r['hip']:
        by = [q for q in grid.get(int(math.floor(r['DEC'])), []) if q['hip'] and q['V'] < r['V'] and sep(q['RA'], q['DEC'], r['RA'], r['DEC']) < 0.02]
        r = min(by, key=lambda q: q['V']) if by else r
    pc = float(r['dist'] or 0)
    if not 0 < pc < 100000:
        return ''
    ly = pc * 3.26156
    return '%.1f' % ly if round(ly, 1) < 100 else '%d' % round(ly)

def fields(i, r):
    name = NAMES.get(r['hip'], '') if r['hip'] else NAMES_BY_ID.get(r['id'], '')
    b, f, con = letter(r), r['flam'], r['con']
    if not b and not f and r['comp_primary'] != r['id'] and r['comp_primary'] in byid:   # Capella B is alpha Aurigae too
        p = byid[r['comp_primary']]
        b, f = letter(p), p['flam']
    return [name, b, f, con, light_years(r), spectral(r)]

odd = []
star_entries = []
for i, (s, r) in enumerate(zip(STARS, MATCH)):
    e = fields(i, r)
    star_entries.append(e)
    check(e[3] in ABBR, 'star %d has constellation %r' % (i, e[3]))
    at = constellation_at(r['RA'], r['DEC'])
    check(at == e[3], 'star %d (%s) is in %s by Roman\'s table and %s in HYG' % (i, r['bf'] or r['hip'], at, e[3]))
    if e[5] and e[5][0] in 'OBAFGKM' and r['ci']:
        off = float(r['ci']) - colour(e[5])
        if r['hip'] in CLASS:
            check(-0.45 < off < 0.55, 'the corrected class %s of HIP %s does not go with its colour %s' % (e[5], r['hip'], r['ci']))
        elif off < -0.45 or off > 0.75:                     # dust reddens a distant supergiant, and nothing makes a star bluer
            odd.append((r['bf'] or 'HIP ' + r['hip'], r['spect'], r['ci'], round(off, 2)))
for x in odd:
    print('class against colour, left as HYG has it:', x)
named = [e[0] for e in star_entries if e[0]]
check(len(named) == len(set(named)), 'a proper name on two stars: ' + str(sorted({n for n in named if named.count(n) > 1})))
check(len(named) >= 418, 'only %d stars have a proper name' % len(named))
print('named:', len(named), ' with a letter or a number:', sum(1 for e in star_entries if e[1] or e[2]), ' of them by a Latin letter:',
      sum(1 for e in star_entries if e[1] and e[1][0].isascii()), ' without a distance:', sum(1 for e in star_entries if not e[4]),
      ' without a class:', sum(1 for e in star_entries if not e[5]))
stars = table(star_entries)

# ------------------------------------------------------------------------------------------------------------------ the deep-sky objects
NGC = {}
for f in ('NGC.csv', 'addendum.csv'):
    for r in rows(f, ';'):
        NGC[r['Name']] = r
D3M = {f['id']: f for f in json.load(open(source('d3_messier.json'), encoding='utf-8'))['features']}
D3B = {f['id']: f for f in json.load(open(source('d3_dsos.bright.json'), encoding='utf-8'))['features']}

def place(key):
    r = NGC[key]
    h, mi, s = (float(x) for x in r['RA'].split(':'))
    dd, dm, ds = (float(x) for x in r['Dec'].lstrip('+-').split(':'))
    return (h + mi / 60 + s / 3600) * 15, (-1 if r['Dec'][0] == '-' else 1) * (dd + dm / 60 + ds / 3600)

TYPES = {'g': 'galaxy', 'gc': 'globular cluster', 'oc': 'open cluster', 'n': 'nebula', 'pn': 'planetary nebula', 'snr': 'supernova remnant',
         'cn': 'cluster with nebula', 'sc': 'star cloud', 'as': 'asterism', 'ds': 'double star'}

# Messier's objects are at OpenNGC's places, with d3-celestial's visual magnitudes and sizes: OpenNGC's sizes of clusters are a catalogue
# radius, a quarter of what is seen, and d3-celestial's places are up to a third of a degree off. A globular cluster's magnitude is Harris's.
# Any other object the two sources put more than 0.3 magnitude apart has to be settled here by hand, and a few both have wrong as well.
HARRIS = {'M2': 6.47, 'M3': 6.19, 'M4': 5.63, 'M5': 5.65, 'M9': 7.72, 'M10': 6.60, 'M12': 6.70, 'M13': 5.78, 'M14': 7.59, 'M15': 6.20, 'M19': 6.77,
          'M22': 5.10, 'M28': 6.79, 'M30': 7.19, 'M53': 7.61, 'M54': 7.60, 'M55': 6.32, 'M56': 8.27, 'M62': 6.45, 'M68': 7.84, 'M69': 7.64, 'M70': 7.87,
          'M71': 8.19, 'M72': 9.27, 'M75': 8.52, 'M79': 7.73, 'M80': 7.33, 'M92': 6.44, 'M107': 7.93}
MAG = {
    'M8': 6.0,       # 5.8 in both, 5.0 in d3's bright list; 6.0 is what is quoted
    'M26': 8.0,      # OpenNGC 8.87
    'M27': 7.4,      # d3 8.1
    'M40': 9.1,      # both 8.0, brighter than its two stars of 9.65 and 10.10 are together
    'M51': 8.4,      # OpenNGC 8.36, d3 8.1
    'M57': 8.8,      # OpenNGC; d3 9.0
    'M58': 9.7,      # OpenNGC 10.30, d3 9.8
    'M61': 9.7,      # OpenNGC 10.25
    'M73': 9.0,      # OpenNGC 8.9, d3 10
    'M76': 10.1,     # OpenNGC; d3 11.5
    'M77': 8.9,      # OpenNGC 9.29, d3 8.8
    'M81': 6.9,      # OpenNGC; d3 6.8
    'M83': 7.6,      # OpenNGC 7.21
    'M84': 9.1,      # OpenNGC 9.79, d3 9.3
    'M86': 8.9,      # OpenNGC; d3 9.2
    'M87': 8.6,      # OpenNGC 9.00
    'M88': 9.6,      # OpenNGC 10.33, d3 9.5
    'M91': 10.2,     # OpenNGC 10.96
    'M97': 9.9,      # OpenNGC; d3 11.2
    'M98': 10.1,     # OpenNGC 10.84
    'M101': 7.9,     # OpenNGC; d3 7.7
    'M104': 8.0,     # OpenNGC 8.59, d3 8.3
    'M106': 8.4,     # OpenNGC 9.29, d3 8.3
}
SIZE = {
    'M6': (25, 0),        # both 15; it is seen to 25
    'M16': (35, 28),      # d3's 7 is the cluster's alone
    'M17': (11, 0),       # d3 46 x 37, the faint outskirts; OpenNGC 12.6
    'M27': (8, 5.7),      # d3 8 x 4
    'M40': (0.9, 0),      # the two stars' separation, 52 arcseconds
    'M42': (85, 60),      # d3 66 x 60, OpenNGC 90 x 60
    'M57': (1.4, 1),      # d3 1
    'M73': (2.8, 0),      # OpenNGC none
    'M76': (2.7, 1.8),    # d3 2 x 1
    'M95': (7.2, 4.5),    # OpenNGC; d3 3 x 3
    'M97': (3.4, 3.3),    # d3 3
}
KIND = {'s': 'g', 'e': 'g', 'i': 'g', 'gc': 'gc', 'oc': 'oc', 'pn': 'pn', 'snr': 'snr', 'sfr': 'n', 'rn': 'n'}
KINDS = {'M16': 'cn', 'M24': 'sc', 'M40': 'ds', 'M73': 'as'}
MNAMES = {
    'M1': 'Crab Nebula', 'M6': 'Butterfly Cluster', 'M7': "Ptolemy's Cluster", 'M8': 'Lagoon Nebula', 'M11': 'Wild Duck Cluster',
    'M13': 'Hercules Globular Cluster', 'M16': 'Eagle Nebula', 'M17': 'Omega Nebula', 'M20': 'Trifid Nebula',
    'M24': 'Small Sagittarius Star Cloud', 'M27': 'Dumbbell Nebula', 'M31': 'Andromeda Galaxy', 'M33': 'Triangulum Galaxy',
    'M40': 'Winnecke 4', 'M42': 'Orion Nebula', 'M43': "De Mairan's Nebula", 'M44': 'Beehive Cluster', 'M45': 'Pleiades',
    'M51': 'Whirlpool Galaxy', 'M57': 'Ring Nebula', 'M63': 'Sunflower Galaxy', 'M64': 'Black Eye Galaxy', 'M74': 'Phantom Galaxy',
    'M76': 'Little Dumbbell Nebula', 'M81': "Bode's Galaxy", 'M82': 'Cigar Galaxy', 'M83': 'Southern Pinwheel Galaxy', 'M87': 'Virgo A',
    'M97': 'Owl Nebula', 'M99': 'Coma Pinwheel', 'M101': 'Pinwheel Galaxy', 'M102': 'Spindle Galaxy', 'M104': 'Sombrero Galaxy',
}
MKEY = {}
for k, r in NGC.items():
    if r['M'] and r['Type'] != 'Dup':
        check(int(r['M']) not in MKEY, 'M%s twice in OpenNGC' % r['M'])
        MKEY[int(r['M'])] = k
MKEY[102] = 'NGC5866'           # OpenNGC has M102 as a second sight of M101; what is observed as M102 is NGC 5866, as in d3-celestial

def angle(key):
    """OpenNGC's position angle of the long axis, degrees from north through east, or None."""
    t = NGC[key]['PosAng'] if key else ''
    check(not t or 0 <= float(t) <= 180, '%s lies at %s' % (key, t))
    return float(t) if t else None

def entry(ident, ngc, name, kind, ra, dec, mag, maj, mi, pa=None):
    check(kind in TYPES, 'an unknown type ' + kind)
    check(mag is None or 0 <= mag <= 11, '%s has magnitude %s' % (ident, mag))
    check(0 < maj <= 700 and 0 <= mi <= maj, '%s has size %s x %s' % (ident, maj, mi))
    return [ident, ngc, name, TYPES[kind], '%.3f' % ra, '%.3f' % dec, '' if mag is None else '%.1f' % mag, num(maj, 1), num(mi, 1) if mi and mi != maj else '',
            # only for a galaxy, whose ellipse is real; the length and width of a nebula are a box round it
            '%.0f' % pa if kind == 'g' and pa is not None and mi and mi != maj else '']

deep = []
for n in range(1, 111):
    k = 'M%d' % n
    r, p = NGC[MKEY[n]], D3M[k]['properties']
    ra, dec = place(MKEY[n])
    x, y = D3M[k]['geometry']['coordinates']
    check(sep(ra, dec, x % 360, y) < 0.4, '%s is %.2f degrees from d3-celestial\'s' % (k, sep(ra, dec, x % 360, y)))
    kind = KINDS.get(k) or KIND[p['type']]
    v = float(r['V-Mag']) if r['V-Mag'] else None
    if kind == 'gc':
        mag = HARRIS[k]
        check(abs(mag - float(p['mag'])) < 0.8, '%s: Harris %s, d3-celestial %s' % (k, mag, p['mag']))
    elif k in MAG:
        mag = MAG[k]
    else:
        mag = float(p['mag'])
        check(v is None or abs(v - mag) <= 0.3, '%s: OpenNGC %s and d3-celestial %s, and no magnitude chosen' % (k, v, mag))
    size = [float(q) for q in p['dim'].split('x')] if p['dim'] else []
    size = SIZE.get(k) or (max(size), min(size) if len(size) > 1 else 0)
    t = re.fullmatch(r'(NGC|IC)0*(\d+)', MKEY[n])
    deep.append(entry(k, t.group(1) + ' ' + t.group(2) if t else '', MNAMES.get(k, ''), kind, ra, dec, mag, *size, pa=angle(MKEY[n])))

# The others, bright or famous: OpenNGC's place, and a magnitude and a size chosen between the sources, which are said where they are apart
# (O OpenNGC, D d3-celestial, R the galaxies' reference catalogue, RC3). A nebula round a cluster has the cluster's magnitude.
OTHERS = [
    # galaxies
    ('ESO056-115', 'LMC', 'Large Magellanic Cloud', 'g', 0.4, 645, 550),           # O 0.29; D 0.4, its size 550 x 170 is wrong
    ('NGC0292', 'NGC 292', 'Small Magellanic Cloud', 'g', 2.3, 316, 186),          # R size; O 300 x 180, D 319 x 205
    ('NGC0055', 'NGC 55', '', 'g', 7.9, 32.4, 5.6),                                # O 8.54, D 7.87
    ('NGC0253', 'NGC 253', 'Sculptor Galaxy', 'g', 7.2, 27.5, 6.8),                # R; O 11.11 is wrong, D 8.0 is blue light
    ('NGC0300', 'NGC 300', '', 'g', 8.1, 21.9, 15.5),                              # O 8.66, D 8.13
    ('NGC0891', 'NGC 891', '', 'g', 10.0, 13.5, 2.5),
    ('NGC1316', 'NGC 1316', 'Fornax A', 'g', 8.5, 12, 8.5),                        # O 13.5 x 7.7, D 5.4 x 3.9
    ('NGC2403', 'NGC 2403', '', 'g', 8.4, 21.9, 12.3),                             # O 8.43, D 8.9 is blue light
    ('NGC2903', 'NGC 2903', '', 'g', 9.0, 12.6, 6),                                # D 6.1 x 3.3 is too small
    ('NGC4565', 'NGC 4565', 'Needle Galaxy', 'g', 9.6, 15.9, 1.9),                 # O 10.86 is fainter than its own blue 10.05
    ('NGC4631', 'NGC 4631', 'Whale Galaxy', 'g', 9.2, 15.5, 2.7),
    ('NGC5128', 'NGC 5128', 'Centaurus A', 'g', 6.8, 25.7, 20),                    # O 7.22, D 6.84
    ('NGC6822', 'NGC 6822', "Barnard's Galaxy", 'g', 8.8, 15.5, 13.5),             # O 10.05 is fainter than its own blue 9.36, D 8.1
    ('NGC6946', 'NGC 6946', 'Fireworks Galaxy', 'g', 8.8, 11.5, 9.8),              # O 9.05, D 9.6 is blue light
    ('NGC7331', 'NGC 7331', '', 'g', 9.5, 10.5, 3.7),
    # globular clusters, all at Harris's magnitudes
    ('NGC0104', 'NGC 104', '47 Tucanae', 'gc', 3.95, 31, 0),
    ('NGC0362', 'NGC 362', '', 'gc', 6.40, 13, 0),
    ('NGC1851', 'NGC 1851', '', 'gc', 7.14, 12, 0),
    ('NGC2808', 'NGC 2808', '', 'gc', 6.20, 14, 0),                                # D 5.7, and its size 5 is too small
    ('NGC3201', 'NGC 3201', '', 'gc', 6.75, 18, 0),                                # D 8.2
    ('NGC4833', 'NGC 4833', '', 'gc', 6.91, 14, 0),                                # D 7.8
    ('NGC5139', 'NGC 5139', 'Omega Centauri', 'gc', 3.68, 36, 0),                  # O 5.33, D 3.9
    ('NGC6397', 'NGC 6397', '', 'gc', 5.73, 32, 0),                                # O and D 5.17
    ('NGC6541', 'NGC 6541', '', 'gc', 6.30, 15, 0),                                # D 7.3
    ('NGC6723', 'NGC 6723', '', 'gc', 7.01, 11, 0),                                # D 7.9
    ('NGC6752', 'NGC 6752', '', 'gc', 5.40, 20, 0),                                # O and D 6.28
    # nebulae
    ('NGC1499', 'NGC 1499', 'California Nebula', 'n', 5.0, 160, 40),
    ('B033', 'IC 434', 'Horsehead Nebula', 'n', None, 6, 4),                       # the dark Horsehead itself, Barnard 33, before IC 434
    ('IC1396', 'IC 1396', "Elephant's Trunk Nebula", 'cn', 3.5, 170, 140),         # O 14 x 4 and D 12 x 4 are wrong
    ('IC1805', 'IC 1805', 'Heart Nebula', 'cn', 6.5, 60, 0),
    ('IC1848', 'IC 1848', 'Soul Nebula', 'cn', 6.5, 60, 30),                       # O and D 40 x 10
    ('NGC1977', 'NGC 1977', 'Running Man Nebula', 'n', None, 42, 26),
    ('NGC2024', 'NGC 2024', 'Flame Nebula', 'n', None, 30, 0),                     # D 120 is the whole cloud's
    ('NGC2070', 'NGC 2070', 'Tarantula Nebula', 'n', 7.3, 30, 20),
    ('NGC2244', 'NGC 2237', 'Rosette Nebula', 'cn', 4.8, 80, 60),                  # at its cluster, NGC 2244, and with its magnitude
    ('NGC2264', 'NGC 2264', 'Christmas Tree Cluster', 'cn', 3.9, 20, 0),
    ('IC2944', 'IC 2944', 'Running Chicken Nebula', 'cn', 4.5, 40, 20),
    ('NGC3372', 'NGC 3372', 'Carina Nebula', 'n', 3.0, 120, 0),                    # O 3.0, D 1.0
    ('IC5070', 'IC 5070', 'Pelican Nebula', 'n', 8.0, 60, 50),
    ('NGC6888', 'NGC 6888', 'Crescent Nebula', 'n', 7.4, 20, 10),
    ('NGC6960', 'NGC 6960', 'Western Veil Nebula', 'snr', 7.0, 70, 6),             # O and D 210 x 160 is the whole remnant's
    ('NGC6992', 'NGC 6992', 'Eastern Veil Nebula', 'snr', 7.0, 60, 8),
    ('NGC7000', 'NGC 7000', 'North America Nebula', 'n', 4.0, 120, 100),           # O 120 x 30
    # planetary nebulae
    ('NGC3132', 'NGC 3132', 'Southern Ring Nebula', 'pn', 9.2, 1, 0.7),            # D 10.0
    ('NGC3242', 'NGC 3242', "Jupiter's Ghost Nebula", 'pn', 7.7, 0.6, 0.4),        # D 8.6
    ('NGC6543', 'NGC 6543', "Cat's Eye Nebula", 'pn', 8.1, 0.4, 0.3),              # O 9.01, D 8.1
    ('NGC7009', 'NGC 7009', 'Saturn Nebula', 'pn', 8.0, 0.7, 0.5),
    ('NGC7293', 'NGC 7293', 'Helix Nebula', 'pn', 7.3, 16, 0),                     # D 7.6, 25 x 13
    ('NGC7662', 'NGC 7662', 'Blue Snowball', 'pn', 8.3, 0.6, 0),
    # open clusters: the sizes are the eye's, not OpenNGC's
    ('C041', 'Mel 25', 'Hyades', 'oc', 0.5, 330, 0),
    ('Mel111', 'Mel 111', 'Coma Star Cluster', 'oc', 1.8, 275, 0),
    (None, 'Mel 20', 'Alpha Persei Cluster', 'oc', 1.2, 185, 0),                   # not in OpenNGC: see MEL20
    ('IC2391', 'IC 2391', 'Omicron Velorum Cluster', 'oc', 2.5, 60, 0),
    ('IC2602', 'IC 2602', 'Southern Pleiades', 'oc', 1.9, 100, 0),
    ('IC4665', 'IC 4665', '', 'oc', 4.2, 70, 0),
    ('IC4756', 'IC 4756', '', 'oc', 4.6, 45, 0),
    ('NGC0457', 'NGC 457', 'Owl Cluster', 'oc', 6.4, 13, 0),                       # D 20, O 7.8
    ('NGC0752', 'NGC 752', '', 'oc', 5.7, 75, 0),
    ('NGC0869', 'NGC 869', 'Double Cluster (h Persei)', 'oc', 3.7, 30, 0),
    ('NGC0884', 'NGC 884', 'Double Cluster (χ Persei)', 'oc', 3.8, 30, 0),
    ('NGC2232', 'NGC 2232', '', 'oc', 3.9, 29, 0),
    ('NGC2362', 'NGC 2362', 'Tau Canis Majoris Cluster', 'oc', 4.1, 8, 0),
    ('NGC2451', 'NGC 2451', '', 'oc', 2.8, 45, 0),                                 # O 9.5 is wrong
    ('NGC2477', 'NGC 2477', '', 'oc', 5.8, 27, 0),
    ('NGC2516', 'NGC 2516', 'Southern Beehive', 'oc', 3.8, 22, 0),
    ('NGC2547', 'NGC 2547', '', 'oc', 4.7, 15, 0),
    ('NGC3114', 'NGC 3114', '', 'oc', 4.2, 30, 0),
    ('NGC3532', 'NGC 3532', 'Wishing Well Cluster', 'oc', 3.0, 50, 0),
    ('NGC3766', 'NGC 3766', 'Pearl Cluster', 'oc', 5.3, 15, 0),
    ('NGC4755', 'NGC 4755', 'Jewel Box', 'oc', 4.2, 10, 0),
    ('NGC6231', 'NGC 6231', '', 'oc', 2.6, 15, 0),
    ('NGC6633', 'NGC 6633', '', 'oc', 4.6, 20, 0),
    ('NGC7789', 'NGC 7789', "Caroline's Rose", 'oc', 6.7, 15, 0),                  # D 30, O 14.4
    ('Cl399', 'Cr 399', 'Coathanger', 'as', 3.6, 60, 0),
]
# The middle of the Alpha Persei cluster by its members in Gaia (Cantat-Gaudin 2018, A&A 618, A93). d3-celestial has it 0.9 degrees south of
# that, and older lists put it on alpha Persei itself, 0.9 degrees north; the cluster is three degrees across.
MEL20 = (51.617, 48.975)
x, y = D3B['Cr 39']['geometry']['coordinates']
check(D3B['Cr 39']['properties']['desig'] == 'Mel 20' and sep(x, y, *MEL20) < 1, 'the Alpha Persei cluster is far from d3-celestial\'s')
for key, ident, name, kind, mag, maj, mi in OTHERS:
    ra, dec = place(key) if key else MEL20
    if ident == 'NGC 104':
        mag = 4.0               # Harris's 3.95 to one decimal, upward
    deep.append(entry(ident, '', name, kind, ra, dec, mag, maj, mi, pa=angle(key)))
check(len({e[0] for e in deep}) == len(deep), 'a deep-sky object twice')
shown = [e[2] for e in deep if e[2]]
check(len(set(shown)) == len(shown), 'two deep-sky objects of one name')
print('deep-sky objects:', len(deep), ' named:', len(shown))
deep_sky = table(deep)

# ----------------------------------------------------------------------------------------------------------------------- the Milky Way
# The repository's own map (NASA's Deep Star Maps, equirectangular in ICRF, right ascension 0 in the middle and growing to the left) taken
# down to cells of 1.5 degrees. Its stars are left out by taking, for each cell, the 40th percentile of the light within 1.4 degrees of its
# centre: a star covers a small share of that disc and cannot move it, while the band fills it.
W, H = 240, 120
im = np.asarray(Image.open(os.path.join(ROOT, 'src/assets/sky/milkyway-2048.jpg')).convert('RGB')).astype(float) / 255
light = np.where(im <= 0.04045, im / 12.92, ((im + 0.055) / 1.055) ** 2.4) @ np.array([0.2126, 0.7152, 0.0722])
mh, mw = light.shape
check((mw, mh) == (2048, 1024), 'the Milky Way\'s map is %d x %d' % (mw, mh))
band = np.zeros((H, W))
for r in range(H):
    dec = 90 - (r + 0.5) * 180 / H
    y0, dy = (0.5 - dec / 180) * mh, 1.4 / 180 * mh
    ys = np.arange(max(0, int(round(y0 - dy))), min(mh, int(round(y0 + dy)) + 1))
    dx = min(mw / 2 - 1, 1.4 / max(math.cos(math.radians(dec)), 1e-3) / 360 * mw)
    xs = np.unique(np.round(np.linspace(-dx, dx, int(min(2 * dx + 1, 41)))).astype(int))
    for c in range(W):
        x0 = (0.5 - (c + 0.5) / W) * mw
        band[r, c] = np.percentile(light[np.ix_(ys, (int(round(x0)) + xs) % mw)], 40)
RA, DEC = np.meshgrid((np.arange(W) + 0.5) * 360 / W, 90 - (np.arange(H) + 0.5) * 180 / H)
a, dd = np.radians(RA - 192.85948), np.radians(DEC)
b = np.degrees(np.arcsin(np.sin(dd) * math.sin(math.radians(27.12825)) + np.cos(dd) * math.cos(math.radians(27.12825)) * np.cos(a)))
# nothing: the level that all but a thirtieth of the sky over 50 degrees from the plane is under; everything: the brightest cell
high = np.abs(b) > 50
v, w = band[high], np.cos(np.radians(DEC))[high]
o = np.argsort(v)
floor = float(v[o][np.searchsorted(np.cumsum(w[o]) / w.sum(), 0.97)])
top = float(band.max())
level = np.rint(63 * np.clip((band - floor) / (top - floor), 0, 1) ** 0.5).astype(int)

def at(ra, dec):
    return int(level[min(H - 1, int((90 - dec) / 180 * H)), int(ra % 360 / 360 * W) % W])

r, c = np.unravel_index(int(np.argmax(level)), level.shape)
check(sep(float(RA[r, c]), float(DEC[r, c]), 270.9, -28.5) < 4, 'the brightest cell is at %.1f %.1f and not the Sagittarius star cloud' % (RA[r, c], DEC[r, c]))
for name, ra, dec, lo, hi in (('the galactic centre', 266.4, -29.0, 25, 63), ('Cygnus', 305, 40, 18, 45), ('Carina', 160, -59, 30, 63), ('the winter band', 86.4, 28.9, 8, 28),
                              ('the north galactic pole', 192.9, 27.1, 0, 1), ('the south galactic pole', 12.9, -27.1, 0, 1)):
    check(lo <= at(ra, dec) <= hi, '%s is at level %d' % (name, at(ra, dec)))
# the rift in Aquila, at galactic longitude 40: 2 degrees north of the plane, against 4 degrees south of it and 6 north
check(at(284.30, 7.20) + 8 <= min(at(289.66, 4.44), at(280.70, 9.01)), 'the dark rift is not dark: %d between %d and %d' % (at(284.30, 7.20), at(289.66, 4.44), at(280.70, 9.01)))
# no bright star away from the band shows: its cell against the ring round it
for s, e in zip(STARS, star_entries):
    if s[2] <= 1.5:
        near = np.array([[sep(s[0], s[1], float(RA[r, c]), float(DEC[r, c])) for c in range(W)] for r in range(H)])
        ring = float(np.median(level[(near > 4) & (near < 7)]))
        if ring <= 6:
            check(at(s[0], s[1]) - ring <= 3, '%s is left in the band: %d against %s' % (e[0], at(s[0], s[1]), ring))
chars = [chr(35 + int(x)) for x in level.ravel()]
milky = ''.join({'\\': chr(126), "'": chr(125)}.get(x, x) for x in chars)
check(len(milky) == W * H and '}' not in chars and '~' not in chars, 'the Milky Way does not pack')
print('Milky Way: floor %.4f, top %.4f; centre %d, Cygnus %d, Carina %d, winter %d' % (floor, top, at(266.4, -29), at(305, 40), at(160, -59), at(86.4, 28.9)))

# ------------------------------------------------------------------------------------------------------------------ the meteor showers
# The International Meteor Organization's calendar for 2027, Table 5: the dates between which each is seen, the Sun's longitude at the peak
# (J2000), the radiant at the peak, the hourly rate at the zenith under a dark sky, and the speed, km/s.
SHOWERS = [
    ('QUA', 'Quadrantids', '1228', '0112', 283.15, 230, 49, 80, 41),
    ('LYR', 'Lyrids', '0414', '0430', 32.32, 271, 34, 18, 49),
    ('ETA', 'Eta Aquariids', '0419', '0528', 45.5, 338, -1, 50, 66),
    ('SDA', 'Southern Delta Aquariids', '0712', '0823', 128, 340, -16, 25, 41),
    ('CAP', 'Alpha Capricornids', '0703', '0815', 128, 307, -10, 5, 23),
    ('PER', 'Perseids', '0717', '0824', 140.0, 48, 58, 110, 59),
    ('DRA', 'Draconids', '1006', '1010', 195.4, 263, 56, 5, 20),
    ('ORI', 'Orionids', '1002', '1107', 208, 95, 16, 20, 66),
    ('STA', 'Southern Taurids', '0920', '1120', 223, 52, 15, 7, 27),
    ('LEO', 'Leonids', '1106', '1130', 235.27, 152, 22, 15, 71),
    ('GEM', 'Geminids', '1204', '1220', 262.2, 112, 33, 150, 35),
    ('URS', 'Ursids', '1217', '1226', 270.7, 217, 76, 10, 33),
]
# The radiants are held to the Meteor Data Center's published solutions (as WesternMeteorPyLib carries them): the middle one of those whose
# peak is within 6 degrees of the Sun's longitude here. The middle, since two solutions there are wrong (RA 305.7 for the Southern Delta
# Aquariids, whose others are about 340, and a Draconid one at longitude 203.9).
MDC = {}
for line in open(source('streamfulldata.csv'), encoding='utf-8', errors='replace'):
    p = [x.strip() for x in line.split('|')]
    if len(p) > 12 and p[7] and p[8] and p[9]:
        MDC.setdefault(p[3], []).append((float(p[7]), float(p[8]), float(p[9]), p[10], p[11]))
# How each radiant moves, degrees of right ascension and declination for a degree of the Sun's longitude (near enough a day): the middle of
# what the same solutions give, those that give it.
DRIFT = {}
for code, name, frm, to, lon, ra, dec, zhr, kms in SHOWERS:
    near = [q for q in MDC[code] if abs(q[0] - lon) <= 6]
    check(len(near) >= 2, 'no published solutions for ' + code)
    x, y = statistics.median(q[1] for q in near), statistics.median(q[2] for q in near)
    check(sep(ra, dec, x, y) <= 4, '%s has its radiant at %s %s, and the published middle is %.1f %.1f' % (code, ra, dec, x, y))
    moved = [(float(q[3]), float(q[4])) for q in MDC[code] if q[3] and q[4]]
    check(len(moved) >= 3, 'no published drift for ' + code)
    DRIFT[code] = statistics.median(q[0] for q in moved), statistics.median(q[1] for q in moved)
    print('  %s radiant %.1f degrees from the middle of %d solutions, moving %.2f %+.2f a day (%d)' % ((code, sep(ra, dec, x, y), len(near)) + DRIFT[code] + (len(moved),)))
showers = table([[c, n, f, t, num(l, 2), str(ra), str(de), str(z), str(k), num(DRIFT[c][0], 2), num(DRIFT[c][1], 2)] for c, n, f, t, l, ra, de, z, k in SHOWERS])

# ---------------------------------------------------------------------------------------------------------------------------- the module
def quoted(s):
    return "'" + s.replace("'", "\\'") + "'"

HEAD = '''/* The sky atlas's tables (CHANGES-FROM-LEGACY.md, L115), written by scripts/bake/bake-sky-atlas.py: do not edit by hand. lib/sky/names.ts reads
 * them. This file as a whole is CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/) and not MIT like the code round it, since two of
 * its sources are share-alike.
 *
 *   STAR_NAMES      one entry a star of STAR_DATA (scene/sky-data.ts), in its order, joined by '|': name,bayer,flamsteed,constellation,light
 *                   years,class. The proper names are the IAU Working Group on Star Names' (CC BY; adoptions to 20 June 2026). The letters, the
 *                   numbers, the distances and the classes are HYG v4.1's (David Nash, astronexus; CC BY-SA 4.0), changed: letters as Greek
 *                   characters, parsecs as light years, %d classes put right by hand or left out. The Latin letters HYG lacks are d3-celestial's.
 *   CONSTELLATIONS  the 88: abbreviation,name,genitive.
 *   ROMAN           N. G. Roman's table of the constellations' borders (1987, PASP 99, 695; CDS VI/42) from astropy (BSD-3-Clause, below), in
 *                   the file's order: hours from, hours to, lowest declination, constellation, for the equator and equinox of B1875.
 *   DEEP_SKY        Messier's 110 and %d more: id,ngc,name,type,right ascension,declination,magnitude,length,width,the way a galaxy lies (degrees J2000, arcminutes, degrees from north through east).
 *                   Places from OpenNGC (Mattia Verga; CC BY-SA 4.0); Messier's magnitudes and sizes from d3-celestial (BSD-3-Clause, below); the
 *                   globular clusters' magnitudes from W. E. Harris (1996, AJ 112, 1487; edition of 2010); changed and completed by hand, each
 *                   change with its reason in the script.
 *   MILKY_WAY       the band's brightness, 0 to 63, in cells of 1.5 degrees, from the page's own map (NASA/Goddard Space Flight Center Scientific
 *                   Visualization Studio, Deep Star Maps), its stars taken out; the Magellanic Clouds are in it. Column 0 begins at right
 *                   ascension 0 and row 0 at declination +90. A cell is the character of code 35 plus its level, except the two a quoted string would
 *                   have to escape: level 57 is '~' (126, for the backslash) and level 4 is '}' (125, for the single quote).
 *   SHOWERS         code,name,from,to (MMDD),the Sun's longitude at the peak (J2000),radiant there (degrees),hourly rate,speed (km/s),and
 *                   how the radiant moves for a degree of the Sun's longitude (right ascension, declination, degrees). From the 2027 Meteor Shower
 *                   Calendar of the International Meteor Organization; the radiants checked against the IAU Meteor Data Center's published
 *                   solutions, whose middle the movement is.
 *
 * The notice of the two BSD-3-Clause sources:
 *   Copyright (c) 2015, Olaf Frohn (d3-celestial). Copyright (c) 2011-2026, Astropy Developers. All rights reserved.
 *   Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are
 *   met: 1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer. 2.
 *   Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the
 *   documentation and/or other materials provided with the distribution. 3. Neither the name of the copyright holder (for astropy, of
 *   the Astropy Team) nor the names of its contributors may be used to endorse or promote products derived from this software without specific
 *   prior written permission.
 *   THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
 *   LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
 *   HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
 *   LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
 *   THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 *   OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE. */
''' % (len(CLASS), len(OTHERS))

body = HEAD
for n, s in (('STAR_NAMES', stars), ('CONSTELLATIONS', constellations), ('ROMAN', roman), ('DEEP_SKY', deep_sky)):
    body += 'export const %s = %s;\n' % (n, quoted(s))
body += 'export const MILKY_WAY = { w: %d, h: %d, data: %s };\n' % (W, H, quoted(milky))
body += 'export const SHOWERS = %s;\n' % quoted(showers)
raw = body.encode('utf-8')
check(len(raw) < 180000, 'the module is %d bytes' % len(raw))
with open(OUT, 'wb') as f:
    f.write(raw)
print('%s: %d bytes' % (OUT, len(raw)))
