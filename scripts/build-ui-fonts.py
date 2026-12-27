"""Build the original Chinese headline and two Latin fonts from pinned OFL sources."""
from io import BytesIO
from pathlib import Path
import subprocess
import sys
from urllib.request import urlopen
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'assets/fonts'
REVISION = '29b4ec6df2522a8aee279414b78a07910b065874'
BASE = f'https://raw.githubusercontent.com/google/fonts/{REVISION}/ofl/'
FONTS = [
    ('chakrapetch', 'ChakraPetch-Bold.ttf', 'chakra-petch-latin', None),
    ('jetbrainsmono', 'JetBrainsMono%5Bwght%5D.ttf', 'jetbrains-mono-latin', 400),
]


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    subprocess.run([sys.executable, str(ROOT/'scripts/build-headline.py')], check=True)
    latin = set(range(32, 127)) | set(range(160, 256)) | {0x2192, 0x2197, 0x2713, 0x25b8}
    for directory, source, name, weight in FONTS:
        with urlopen(BASE+directory+'/'+source, timeout=45) as response:
            font = TTFont(BytesIO(response.read()), recalcTimestamp=False)
        if weight is not None:
            font = instantiateVariableFont(font, {'wght':weight}, inplace=True)
        options = subset.Options()
        options.flavor = 'woff2'
        options.name_IDs = ['*']  # Preserve author and licensing metadata.
        selected = subset.Subsetter(options=options)
        selected.populate(unicodes=latin)
        selected.subset(font)
        font.flavor = 'woff2'
        font.save(DEST/(name+'.woff2'))
        with urlopen(BASE+directory+'/OFL.txt', timeout=30) as response:
            license_text = '\n'.join(line.rstrip() for line in response.read().decode('utf-8').splitlines()) + '\n'
            (DEST/(directory+'-OFL.txt')).write_bytes(license_text.encode('utf-8'))
        print(name, (DEST/(name+'.woff2')).stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
