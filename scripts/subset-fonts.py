"""Subset the CJK faces to this site's actual copy: one woff2 per family.

Run after changing any Chinese text, once scripts/han-usage.mjs has read the built pages.
Needs fonttools and brotli.
"""
import io, json, pathlib, re
from fontTools import merge, subset
from fontTools.ttLib import TTFont

root = pathlib.Path(__file__).resolve().parent.parent
target = root / 'public' / 'assets' / 'brand' / 'fonts'
target.mkdir(parents=True, exist_ok=True)
# Latin comes from Instrument Serif and Newsreader; each of these faces only carries what it is asked to draw.
usage = json.loads((root / 'scripts' / 'han-usage.json').read_text(encoding='utf-8'))
css = []
for sheet, family, name in [
    (root / 'node_modules/@fontsource/noto-serif-sc/400.css', 'Noto Serif SC', 'noto-serif-sc'),
    (root / 'node_modules/lxgw-wenkai-webfont/lxgwwenkai-regular.css', 'LXGW WenKai', 'lxgw-wenkai'),
]:
    parts, left = [], {ord(c) for c in usage['zh'][family]}
    for url in re.findall(r'url\(["\']?([^"\')]+\.woff2)', sheet.read_text(encoding='utf-8')):
        font = TTFont(sheet.parent / url)
        used = set(font.getBestCmap()) & left
        if not used:
            font.close(); continue
        left -= used
        for tag in ['morx', 'feat', 'prop', 'bsln', 'BASE', 'FFTM', 'GSUB', 'GPOS', 'GDEF', 'vhea', 'vmtx', 'VORG', 'STAT', 'DSIG', 'kern', 'gasp', 'cvt ', 'fpgm', 'prep']:
            if tag in font: del font[tag]
        options = subset.Options(layout_features=[], layout_closure=False, hinting=False, notdef_outline=True)
        options.drop_tables += ['meta']
        cut = subset.Subsetter(options=options); cut.populate(unicodes=used); cut.subset(font)
        font.flavor = None
        buffer = io.BytesIO(); font.save(buffer); buffer.seek(0); parts.append(buffer)
    merged = merge.Merger().merge(parts) if len(parts) > 1 else TTFont(parts[0])
    merged.flavor = 'woff2'
    out = target / f'{name}.woff2'
    merged.save(out)
    have = sorted(merged.getBestCmap())
    ranges = ','.join(f'U+{c:X}' for c in have)
    css.append(f"@font-face{{font-family:'{family}';font-style:normal;font-weight:400;font-display:swap;src:url('./fonts/{out.name}') format('woff2');unicode-range:{ranges};}}")
    print(f'{family}: {len(have)} glyphs from {len(parts)} shards, {out.stat().st_size:,} bytes; missing {"".join(chr(c) for c in sorted(left))!r}')
(target.parent / 'zh-fonts.css').write_text('\n'.join(css), encoding='utf-8')

# The English page shows a name, a line of verse and a seal in Chinese, so it gets a face with just those.
few = usage['en']['LXGW WenKai'] + usage['en']['Noto Serif SC']
font = TTFont(target / 'lxgw-wenkai.woff2')
cut = subset.Subsetter(options=subset.Options(layout_features=[], hinting=False)); cut.populate(text=few); cut.subset(font)
have = sorted(font.getBestCmap()); font.flavor = 'woff2'; font.save(target / 'name.woff2')
(target.parent / 'en-fonts.css').write_text(f"@font-face{{font-family:'LXGW WenKai';font-style:normal;font-weight:400;font-display:swap;src:url('./fonts/name.woff2') format('woff2');unicode-range:{','.join(f'U+{c:X}' for c in have)};}}\n", encoding='utf-8')
print('English page:', len(have), 'glyphs,', (target / 'name.woff2').stat().st_size, 'bytes; missing', repr(''.join(sorted(c for c in few if ord(c) not in have))))
