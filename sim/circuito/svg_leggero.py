"""Rende piu' leggero l'SVG dello schema esportato da KiCad: toglie il disegno a tratti delle
scritte e rende visibile il testo vero (<text>), arrotonda i numeri a 2 decimali."""
import re, sys

# colori per lo sfondo scuro (in tinta col tema scuro dell'emulatore, simili al tema scuro di KiCad)
SCURO = {'#840000': '#E8736A', '#A90000': '#F29A8C', '#006464': '#7DD8D2', '#0F0F0F': '#E8ECE6',
         '#000000': '#E8ECE6', '#009600': '#5CD68A', '#008400': '#5CD68A', '#0000C2': '#9DB4FF',
         '#000084': '#9DB4FF', '#FFFFC2': '#2B2A20'}

def scurisci(s):
    return re.sub(r'#[0-9A-Fa-f]{6}', lambda m: SCURO.get(m.group(0).upper(), m.group(0)), s)

def alleggerisci(s):
    s = re.sub(r'<\?xml.*?<svg', '<svg', s, flags=re.S)
    s = re.sub(r'<title>.*?</title>\s*<desc>.*?</desc>', '', s, flags=re.S)
    # gruppi delle scritte disegnate a tratti: <g class="stroked-text">...</g>
    s = re.sub(r'<g class="stroked-text">.*?</g>', '', s, flags=re.S)
    out = []; colore = '#000'
    pos = 0
    for m in re.finditer(r'stroke:(#[0-9A-Fa-f]{6})|<text([^>]*)>', s):
        if m.group(1):
            colore = m.group(1); continue
        attr = m.group(2)
        attr = attr.replace('opacity="0" stroke-opacity="0"', 'fill="%s" stroke="none"' % colore)
        out.append(s[pos:m.start()]); out.append('<text' + attr + '>'); pos = m.end()
    out.append(s[pos:])
    s = ''.join(out)
    visti = set()
    def una_volta(m):
        if m.group(0) in visti: return ''
        visti.add(m.group(0)); return m.group(0)
    s = re.sub(r'<text[^>]*>[^<]*</text>', una_volta, s)  # KiCad scrive ogni scritta due volte
    s = re.sub(r'<text([^>]*)>([^<]*[_^]\{[^<]*)</text>', pedice, s)
    s = re.sub(r'<text([^>]*)>([^<]*~\{[^<]*)</text>', sopralinea, s)
    s = re.sub(r'(\d+\.\d{2})\d+', r'\1', s)
    s = re.sub(r'\.00(?=\D)', '', s)
    s = re.sub(r'\s+', ' ', s)
    s = s.replace('> <', '><')
    s = s.replace('xmlns:svg="http://www.w3.org/2000/svg" ', '')
    s = re.sub(r'(<svg[^>]*>)', r"\1<style>text{font-family:'DejaVu Sans Mono',Menlo,Consolas,'Liberation Mono',monospace}</style>", s, count=1)
    return s

def pedice(m):
    """A_{0} -> A0 (testo normale, senza lunghezza forzata che lo schiaccerebbe)."""
    attr = re.sub(r'\s(textLength|lengthAdjust)="[^"]*"', '', m.group(1))
    return '<text%s>%s</text>' % (attr, re.sub(r'[_^]\{([^}]*)\}', r'\1', m.group(2)))

def sopralinea(m):
    """KiCad scrive i segnali attivi bassi come ~{NOME}: togliamo i segni e disegniamo la barra sopra."""
    attr, testo = m.group(1), m.group(2)
    pezzi = re.split(r'(~\{[^}]*\})', testo)
    chiaro = ''.join(p[2:-1] if p.startswith('~{') else p for p in pezzi)
    a = dict(re.findall(r'([\w-]+)="([^"]*)"', attr))
    x, y, fs = float(a['x']), float(a['y']), float(a['font-size'])
    lung = float(a.get('textLength', len(chiaro) * fs * 0.6))
    x0 = {'start': x, 'middle': x - lung / 2, 'end': x - lung}[a.get('text-anchor', 'start')]
    passo = lung / max(1, len(chiaro))
    linee = []; i = 0
    for p in pezzi:
        n = len(p) - 3 if p.startswith('~{') else len(p)
        if p.startswith('~{') and n > 0:
            linee.append('M%.2f %.2fH%.2f' % (x0 + i * passo + passo * 0.1, y - fs * 0.86, x0 + (i + n) * passo - passo * 0.1))
        i += n
    barra = '<path d="%s" stroke="%s" stroke-width="%.2f" fill="none"/>' % (''.join(linee), a.get('fill', '#000'), fs * 0.07)
    return '<text%s>%s</text>%s' % (attr, chiaro, barra)

if __name__ == '__main__':
    t = alleggerisci(open(sys.argv[1]).read())
    if '--scuro' in sys.argv: t = scurisci(t)
    open(sys.argv[2], 'w').write(t)
    print(len(t))
