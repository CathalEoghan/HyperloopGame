# Makes src/data/countryOutlinesExtra.json: outlines for the game's countries that generate-country-outlines.cjs leaves out
# (too small, too scattered, or not in its source), so every country's Journal page can show one. The press conference's
# "Which country is this?" question doesn't use these: it keeps to countryOutlines.json, the ones big enough to know by shape.
#
# From Natural Earth's 1:10m map units (public domain), which split the UK into England, Scotland and Wales and have the
# small countries in more detail than the 1:50m file:
#   https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_map_units.geojson
#
# Each outline is an SVG path in the same 100 x 100 box as countryOutlines.json, the shape centred and as large as fits,
# longitude squeezed by the cosine of the middle latitude. Archipelagos keep all their islands (the Maldives' and
# Micronesia's, too small to see, drawn as dots); elsewhere it's the main land
# plus pieces within 3° of it (Fiji's Lau islands but not far-off Rotuma, Gozo with Malta, Tobago with Trinidad, Shetland with Scotland, but not Rodrigues with
# Mauritius). Cyprus is the whole island. Antarctica is drawn around the South Pole, 0° longitude at the top.
#
# Run from hyperloop-ui/:   pip install shapely   then   python3 generate-journal-outlines.py path/to/ne_10m_admin_0_map_units.geojson
import json
import math
import sys

from shapely.geometry import MultiPolygon, Polygon, shape
import warnings

from shapely.ops import transform, unary_union

warnings.filterwarnings('ignore', category=DeprecationWarning)

# The game's name, and the map units (Natural Earth's NAME) that make it up
UNITS = {
    'Antarctica': ['Antarctica'], 'Barbados': ['Barbados'], 'Cape Verde': ['Cabo Verde'],
    'Cyprus': ['Cyprus', 'N. Cyprus', 'Cyprus U.N. Buffer Zone'], 'England': ['England'],
    'Federated States of Micronesia': ['Micronesia'], 'Fiji': ['Fiji'], 'Hong Kong': ['Hong Kong'], 'Indonesia': ['Indonesia'],
    'Jamaica': ['Jamaica'], 'Kuwait': ['Kuwait'], 'Lebanon': ['Lebanon'], 'Luxembourg': ['Luxembourg'], 'Macau': ['Macao'],
    'Maldives': ['Maldives'], 'Malta': ['Malta'], 'Mauritius': ['Mauritius'], 'Monaco': ['Monaco'], 'Puerto Rico': ['Puerto Rico'],
    'Qatar': ['Qatar'], 'Samoa': ['Samoa'], 'Scotland': ['Scotland'], 'Singapore': ['Singapore'], 'The Bahamas': ['Bahamas'],
    'Timor-Leste': ['Timor-Leste'], 'Trinidad and Tobago': ['Trinidad and Tobago'], 'Vanuatu': ['Vanuatu'], 'Wales': ['Wales'],
}
# Countries that are their islands: every island kept, wherever it lies
ARCHIPELAGOS = {'The Bahamas', 'Cape Verde', 'Federated States of Micronesia', 'Indonesia', 'Maldives', 'Samoa', 'Vanuatu'}
# Islands too small to see at this size: each one is drawn swollen to a dot, so the atolls show as chains
DOTTED = {'Federated States of Micronesia', 'Maldives'}
DOT_RADIUS = 1.0
NEAR_DEG = 3
PIECE_SHARE = 0.002
TOLERANCE = 0.35      # in the 100 x 100 box
MIN_RING_AREA = 0.15  # in the 100 x 100 box: smaller specks are left out


def polygons(g):
    return list(g.geoms) if isinstance(g, MultiPolygon) else [g]


def main(src):
    features = json.load(open(src, encoding='utf-8'))['features']
    by_name = {}
    for f in features:
        by_name.setdefault(f['properties']['NAME'], []).append(shape(f['geometry']))
    out = {}
    for country, units in UNITS.items():
        g = unary_union([geom for u in units for geom in by_name[u]]).buffer(0)
        if country == 'Antarctica':
            # Around the South Pole: distance from the pole as the radius, 0° longitude straight up
            def polar(x, y, z=None):
                r = 90 + y
                return (r * math.sin(math.radians(x)), -r * math.cos(math.radians(x)))
            g = transform(polar, g).buffer(0)
            kept = polygons(g)
        else:
            if g.bounds[2] - g.bounds[0] > 180:   # across the date line (Fiji)
                g = transform(lambda x, y, z=None: (x + 360 if x < 0 else x, y), g).buffer(0)
            pieces = sorted(polygons(g), key=lambda p: p.area, reverse=True)
            main_piece = pieces[0]
            if country in ARCHIPELAGOS:
                kept = pieces
            else:
                kept = [main_piece]
                grew = True
                while grew:
                    grew = False
                    for p in pieces:
                        if p in kept or p.area < main_piece.area * PIECE_SHARE:
                            continue
                        if any(k.distance(p) <= NEAR_DEG for k in kept):
                            kept.append(p)
                            grew = True
            mid = (MultiPolygon(kept).bounds[1] + MultiPolygon(kept).bounds[3]) / 2
            squeeze = math.cos(math.radians(mid))
            kept = [transform(lambda x, y, z=None: (x * squeeze, -y), p) for p in kept]
        x0, y0, x1, y1 = MultiPolygon(kept).bounds
        scale = 96 / max(x1 - x0, y1 - y0)
        ox, oy = (100 - (x1 - x0) * scale) / 2, (100 - (y1 - y0) * scale) / 2
        kept = [transform(lambda x, y, z=None: (ox + (x - x0) * scale, oy + (y - y0) * scale), p) for p in kept]
        if country in DOTTED:
            kept = polygons(unary_union([p.buffer(DOT_RADIUS, 8) for p in kept]))
        d = ''
        for p in kept:
            p = p.simplify(TOLERANCE, preserve_topology=True)
            for ring in [p.exterior, *p.interiors]:
                if Polygon(ring).area < MIN_RING_AREA:
                    continue
                pts = list(ring.coords)[:-1]
                d += 'M' + ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts) + 'Z'
        out[country] = d
    with open('src/data/countryOutlinesExtra.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, separators=(',', ':'))
    print(f'{len(out)} outlines, {round(len(json.dumps(out)) / 1024)} KB')


if __name__ == '__main__':
    main(sys.argv[1])
