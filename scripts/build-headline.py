"""Build the nine original Chinese headline glyphs using fontTools and Brotli."""
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen


# Each stroke is a polygon on a 100-unit grid measured from the top left.
# Flat terminals, generous counters and a 45-degree cut on selected corners.
STROKES = {
    '网': [
        '6,95 6,7 86,7 94,15 94,87 86,95 70,95 70,84 82,84 82,18 18,18 18,95',
        '22,26 31,26 48,70 48,80 42,80 22,33',
        '41,24 49,24 42,51 27,82 21,82 21,71 34,47',
        '51,26 59,26 78,70 78,80 73,80 51,34',
        '70,24 79,24 72,52 57,82 51,82 51,72 63,46',
    ],
    '络': [
        '20,4 33,4 17,32 31,32 31,42 5,42 5,32',
        '29,22 41,22 19,58 36,55 36,66 5,71 5,60',
        '4,82 37,76 37,87 4,94',
        '54,4 67,4 48,34 37,34 37,28',
        '57,11 94,11 94,21 75,40 60,49 39,56 39,45 55,40 72,31 82,21 54,21',
        '52,23 64,23 73,34 85,41 97,45 97,56 81,51 66,43 49,30',
        '43,56 92,56 92,95 81,95 81,66 54,66 54,95 43,95',
        '50,82 85,82 85,92 50,92',
    ],
    '安': [
        '40,4 55,4 61,17 46,17',
        '6,35 6,13 94,13 94,35 82,35 82,24 18,24 18,35',
        '3,41 97,41 97,52 3,52',
        '39,28 53,28 32,61 94,84 94,97 17,68 17,59',
        '68,50 83,50 71,69 54,83 31,92 7,96 7,84 27,81 46,74 59,64',
    ],
    '全': [
        '42,5 57,5 77,23 97,31 97,44 71,33 50,16 29,33 3,44 3,31 23,23',
        '21,38 79,38 79,49 21,49',
        '44,47 56,47 56,87 44,87',
        '14,60 86,60 86,71 14,71',
        '5,82 95,82 95,93 5,93',
    ],
    '从': [
        '22,7 35,7 35,33 31,58 21,80 4,96 4,79 12,69 19,51 22,32',
        '32,38 49,66 43,79 26,51',
        '66,6 79,6 79,30 75,55 62,79 42,96 42,81 53,68 62,49 66,30',
        '76,29 84,58 96,77 96,96 81,81 71,62 68,48',
    ],
    '实': [
        '39,3 54,3 60,16 45,16',
        '6,33 6,12 94,12 94,33 82,33 82,23 18,23 18,33',
        '29,28 45,28 56,40 40,40',
        '16,42 33,42 46,54 29,54',
        '4,59 96,59 96,70 4,70',
        '62,28 75,28 71,52 62,71 45,85 24,93 5,96 5,84 21,82 40,75 52,65 59,49',
        '56,71 74,71 95,85 95,97 79,90 54,76',
    ],
    '践': [
        '6,7 40,7 40,40 30,40 30,17 16,17 16,40 6,40',
        '12,30 37,30 37,40 12,40',
        '5,49 14,49 14,87 5,87',
        '20,39 30,39 30,83 20,83',
        '27,50 40,50 40,60 27,60',
        '3,82 41,74 41,85 3,94',
        '44,22 95,16 95,26 44,32',
        '43,43 96,37 96,47 43,53',
        '55,4 66,4 69,35 75,60 86,82 90,70 98,76 92,95 80,95 70,79 60,50',
        '74,4 87,4 94,13 81,14',
        '84,53 95,53 84,69 67,84 44,96 44,84 61,75 75,64',
    ],
    '开': [
        '8,8 92,8 92,20 8,20',
        '3,44 97,44 97,56 3,56',
        '26,17 39,17 39,52 35,74 26,87 10,96 10,82 18,76 24,66 26,52',
        '62,16 75,16 75,95 62,95',
    ],
    '始': [
        '18,4 29,4 17,60 43,82 43,96 5,65',
        '3,22 42,22 42,33 3,33',
        '33,30 43,30 40,53 32,74 17,90 4,96 4,83 13,78 23,66 30,48',
        '65,4 78,4 60,36 86,34 86,44 46,47 46,36',
        '76,16 88,16 98,47 86,47',
        '48,53 94,53 94,95 83,95 83,64 59,64 59,95 48,95',
        '56,81 86,81 86,92 56,92',
    ],
}


def draw(strokes):
    pen = TTGlyphPen(None)
    for stroke in strokes:
        pts = [tuple(map(int, p.split(','))) for p in stroke.split()]
        if sum(a*d-b*c for (a,b),(c,d) in zip(pts, pts[1:]+pts[:1])) < 0:
            pts.reverse()
        for i, (x, y) in enumerate(pts):
            (pen.moveTo if i == 0 else pen.lineTo)((10*x, 880-10*y))
        pen.closePath()
    glyph = pen.glyph()
    if strokes:
        glyph.flags[0] |= 0x40  # OVERLAP_SIMPLE
    return glyph


def build():
    font = FontBuilder(1000, isTTF=True)
    cmap = {ord(ch): f'uni{ord(ch):04X}' for ch in STROKES}
    glyphs = {'.notdef': draw([])}
    glyphs.update({name: draw(STROKES[chr(code)]) for code, name in cmap.items()})
    font.setupGlyphOrder(list(glyphs))
    font.setupCharacterMap(cmap)
    font.setupGlyf(glyphs)
    font.setupHorizontalMetrics({key: (1000, getattr(g, 'xMin', 0)) for key, g in glyphs.items()})
    font.setupHorizontalHeader(ascent=880, descent=-120)
    font.setupNameTable({'familyName':'CyberEdu Han', 'styleName':'Bold',
                         'fullName':'CyberEdu Han Bold', 'psName':'CyberEduHan-Bold'})
    font.setupOS2(sTypoAscender=880, sTypoDescender=-120, usWinAscent=880,
                  usWinDescent=120, usWeightClass=700)
    font.setupPost()
    font.font.recalcTimestamp = False
    font.font['head'].created = font.font['head'].modified = 3800000000
    font.font.flavor = 'woff2'
    font.save(Path(__file__).resolve().parents[1]/'assets/fonts/cyberedu-han.woff2')


if __name__ == '__main__':
    build()
