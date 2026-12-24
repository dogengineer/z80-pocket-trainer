#!/usr/bin/env python3
"""Crea i file della scheda «Circuito scheda» dell'emulatore a partire dai file KiCad.

Va rilanciato OGNI VOLTA che si cambia lo schema o la PCB (della scheda principale o del
programmatore): così l'emulatore mostra sempre il circuito vero.

    python3 sim/circuito/crea_circuito.py            # usa kicad-cli installato (KiCad 9)
    python3 sim/circuito/crea_circuito.py --docker   # usa l'immagine docker kicad/kicad:9.0

Produce in sim/emulatore/:
    circuito.js                          dati (posizioni dei componenti, descrizioni)
    circuito/schema-<scheda>.svg         schema elettrico alleggerito
    circuito/scheda-<scheda>.webp        scheda vista con i modelli 3D (come «Visualizzatore 3D» di KiCad)

Se manca la descrizione di un componente (in descrizioni.py) lo script si ferma: ogni pezzo nuovo
sulla scheda deve avere la sua spiegazione anche nell'emulatore.
"""
import json, math, os, re, shutil, subprocess, sys, tempfile

QUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(QUI, '..', '..'))
USCITA = os.path.join(REPO, 'sim', 'emulatore')
sys.path.insert(0, QUI)
from svg_leggero import alleggerisci, scurisci
from reti import reti
import descrizioni

SCHEDE = [
    dict(id='principale', nome='Scheda principale', cartella='.', file='z80_pocket_trainer',
         lato='top', desc=descrizioni.principale, reti=descrizioni.reti_principale),
    dict(id='programmatore', nome='Programmatore ESP32', cartella='programmatore', file='programmatore',
         lato='bottom', desc=descrizioni.programmatore, reti=descrizioni.reti_programmatore),
]
PX_MM = 16          # risoluzione dell'immagine della scheda (pixel per millimetro)
MARGINE = 2.5       # mm attorno al bordo della scheda (connettori che sporgono)

DOCKER = '--docker' in sys.argv
MODELLI = os.environ.get('KICAD9_3DMODEL_DIR')   # cartella dei modelli 3D, se non quella di serie


def kicad(cartella, *arg, tmp):
    """Esegue un comando nella cartella del progetto (kicad-cli o python3 con pcbnew)."""
    if DOCKER:
        cmd = ['sudo', 'docker', 'run', '--rm', '-u', '%d' % os.getuid(), '-e', 'HOME=/tmp',
               '-v', REPO + ':/r', '-v', tmp + ':/t', '-v', QUI + ':/q', '-w', '/r/' + cartella]
        if MODELLI:
            cmd += ['-e', 'KICAD9_3DMODEL_DIR=/m3d', '-v', MODELLI + ':/m3d']
        cmd += ['kicad/kicad:9.0'] + [a.replace(tmp, '/t').replace(QUI, '/q') for a in arg]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL)
    else:
        subprocess.run(list(arg), check=True, cwd=os.path.join(REPO, cartella), stdout=subprocess.DEVNULL)


def riquadro_svg(s):
    """Rettangolo che contiene tutto il disegno (per non mostrare il foglio vuoto)."""
    xs, ys = [], []
    for m in re.finditer(r'[ML]\s*(-?[\d.]+)[ ,](-?[\d.]+)', s):
        xs.append(float(m.group(1))); ys.append(float(m.group(2)))
    for m in re.finditer(r'<text x="([\d.]+)" y="([\d.]+)"', s):
        xs.append(float(m.group(1))); ys.append(float(m.group(2)))
    return min(xs), min(ys), max(xs), max(ys)


def schema(sc, tmp):
    kicad(sc['cartella'], 'kicad-cli', 'sch', 'export', 'svg', '--exclude-drawing-sheet',
          '--no-background-color', '-o', tmp + '/', sc['file'] + '.kicad_sch', tmp=tmp)
    s = scurisci(alleggerisci(open(os.path.join(tmp, sc['file'] + '.svg')).read()))
    x0, y0, x1, y1 = riquadro_svg(s)
    x0, y0, x1, y1 = x0 - 6, y0 - 6, x1 + 6, y1 + 6
    vb = '%.2f %.2f %.2f %.2f' % (x0, y0, x1 - x0, y1 - y0)
    s = re.sub(r'<svg[^>]*>', lambda m: re.sub(r'width="[^"]*" height="[^"]*" viewBox="[^"]*"',
               'width="%.0f" height="%.0f" viewBox="%s"' % ((x1 - x0) * 4, (y1 - y0) * 4, vb), m.group(0)), s, count=1)
    nome = 'circuito/schema-%s.svg' % sc['id']
    open(os.path.join(USCITA, nome), 'w').write(s)
    return dict(src=nome, vb=[round(x0, 2), round(y0, 2), round(x1 - x0, 2), round(y1 - y0, 2)])


def bordo_in_pixel(a):
    """Trova il rettangolo della scheda nell'immagine (pixel pieni e colorati)."""
    from PIL import Image
    import numpy as np
    im = np.asarray(a).astype(int)
    r, g, b, al = im[..., 0], im[..., 1], im[..., 2], im[..., 3]
    sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    pieno = (al > 250) & (sat > 25)
    soglia = 0.15 * pieno.shape[0]
    cx = np.where(pieno.sum(0) > soglia)[0]; cy = np.where(pieno.sum(1) > soglia)[0]
    return cx.min(), cy.min(), cx.max() + 1, cy.max() + 1


def disegna_xiao(img, box, usb_sx, scala):
    """Il modulo XIAO non ha un modello 3D: lo disegniamo (vista da sotto, schermo metallico)."""
    from PIL import ImageDraw, ImageFont
    d = ImageDraw.Draw(img)
    x, y, w, h = box
    mm = lambda v: v * scala
    d.rounded_rectangle([x, y, x + w, y + h], radius=mm(1.2), fill=(28, 52, 104, 255), outline=(12, 24, 52, 255), width=2)
    # piazzole a mezzaluna sui due lati lunghi
    for i in range(7):
        px = x + mm(3.0) + i * mm(2.54) if usb_sx else x + w - mm(3.0) - i * mm(2.54)
        for py in (y + mm(0.1), y + h - mm(1.6)):
            d.rounded_rectangle([px - mm(0.75), py, px + mm(0.75), py + mm(1.5)], radius=mm(0.4), fill=(214, 172, 74, 255))
    # schermo metallico
    sx0 = x + (mm(4.2) if usb_sx else mm(2.2)); sx1 = x + w - (mm(2.2) if usb_sx else mm(4.2))
    d.rounded_rectangle([sx0, y + mm(2.4), sx1, y + h - mm(2.4)], radius=mm(0.6), fill=(196, 200, 206, 255), outline=(150, 155, 162, 255), width=2)
    # USB-C
    ux = x - mm(0.8) if usb_sx else x + w - mm(6.6)
    d.rounded_rectangle([ux, y + h / 2 - mm(4.5), ux + mm(7.4), y + h / 2 + mm(4.5)], radius=mm(1.6), fill=(176, 180, 186, 255), outline=(110, 114, 120, 255), width=2)
    try:
        f = ImageFont.truetype('DejaVuSans-Bold.ttf', int(mm(1.9)))
    except OSError:
        f = ImageFont.load_default()
    cx = (sx0 + sx1) / 2
    d.text((cx, y + h / 2 - mm(1.6)), 'XIAO', fill=(70, 74, 82, 255), font=f, anchor='mm')
    d.text((cx, y + h / 2 + mm(1.6)), 'ESP32C3', fill=(70, 74, 82, 255), font=f, anchor='mm')


def disegna_usbc(img, box, uscita, scala):
    """La presa USB-C GCT USB4085 non ha un modello 3D nella libreria: la disegniamo (vista dall'alto, guscio metallico)."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = box
    mm = lambda v: v * scala
    d.rounded_rectangle([x0, y0, x1, y1], radius=mm(0.9), fill=(186, 190, 196, 255), outline=(108, 112, 118, 255), width=max(2, int(mm(0.15))))
    # pieghe del guscio e linguette laterali
    m = mm(0.9)
    d.rounded_rectangle([x0 + m, y0 + m, x1 - m, y1 - m], radius=mm(0.6), outline=(150, 154, 160, 255), width=2)
    # bordo dell'apertura (verso il lato che sporge dalla scheda)
    if uscita in ('giu', 'su'):
        y = y1 - mm(1.1) if uscita == 'giu' else y0 + mm(1.1)
        d.line([x0 + m, y, x1 - m, y], fill=(120, 124, 130, 255), width=max(2, int(mm(0.2))))
    else:
        x = x1 - mm(1.1) if uscita == 'destra' else x0 + mm(1.1)
        d.line([x, y0 + m, x, y1 - m], fill=(120, 124, 130, 255), width=max(2, int(mm(0.2))))
    # riflesso
    d.rounded_rectangle([x0 + mm(1.6), y0 + mm(1.6), x0 + mm(3.2), y1 - mm(1.6)] if uscita in ('giu', 'su') else
                        [x0 + mm(1.6), y0 + mm(1.6), x1 - mm(1.6), y0 + mm(3.2)], radius=mm(0.5), fill=(214, 217, 221, 255))


def scheda(sc, dati, tmp):
    from PIL import Image
    png = os.path.join(tmp, sc['id'] + '.png')
    kicad(sc['cartella'], 'kicad-cli', 'pcb', 'render', '--side', sc['lato'], '--width', '2400', '--height', '2000',
          '--quality', 'high', '--background', 'transparent', '-o', png, sc['file'] + '.kicad_pcb', tmp=tmp)
    img = Image.open(png).convert('RGBA')
    px0, py0, px1, py1 = bordo_in_pixel(img)
    bx, by, bw, bh = dati['box']
    s = (px1 - px0) / bw
    if abs((py1 - py0) / bh - s) / s > 0.02:
        sys.exit('Immagine della scheda %s: proporzioni strane, controlla il render' % sc['id'])
    sotto = sc['lato'] == 'bottom'
    # da millimetri della PCB a pixel dell'immagine (vista da sotto: specchiata a destra-sinistra)
    def a_pixel(x, y):
        return (px0 + ((bx + bw - x) if sotto else (x - bx)) * s, py0 + (y - by) * s)
    # controllo: i fori di fissaggio devono essere trasparenti
    for ref, c in dati['comp'].items():
        if 'MountingHole' in c['impronta']:
            x, y, w, h = c['box']; hx, hy = a_pixel(x + w / 2, y + h / 2)
            if img.getpixel((int(hx), int(hy)))[3] > 200:
                sys.exit('Immagine della scheda %s: il foro %s non cade dove dovrebbe' % (sc['id'], ref))
    # togli l'ombra grigia del render (la mettiamo con il CSS)
    import numpy as np
    arr = np.array(img)
    ombra = (arr[..., :3].max(axis=2) < 12) & (arr[..., 3] < 230)
    arr[..., 3][ombra | (arr[..., 3] < 128)] = 0
    img = Image.fromarray(arr)
    # ritaglia scheda + margine e porta a PX_MM pixel per millimetro
    m = MARGINE * s
    taglio = (int(px0 - m), int(py0 - m), int(px1 + m), int(py1 + m))
    k = PX_MM / s
    if 'U1' in dati['comp'] and 'XIAO' in dati['comp']['U1']['valore'].upper():
        c = dati['comp']['U1']; x, y, w, h = c['box']
        xa, ya = a_pixel(x, y); xb, yb = a_pixel(x + w, y + h)
        usb = [t for t in dati['testi'] if t[0] == 'USB-C']
        usb_x = a_pixel(usb[0][1], 0)[0] if usb else xa
        disegna_xiao(img, (min(xa, xb), min(ya, yb), abs(xb - xa), abs(yb - ya)), usb_x < (xa + xb) / 2, s)
    for ref, c in dati['comp'].items():
        if 'USB_C_Receptacle' in c['impronta'] and 'USB4085' in c['impronta']:
            x, y, w, h = c['box']
            sporge = {'sinistra': bx - x, 'destra': x + w - bx - bw, 'su': by - y, 'giu': y + h - by - bh}
            uscita = max(sporge, key=sporge.get)
            if sotto and uscita in ('sinistra', 'destra'): uscita = {'sinistra': 'destra', 'destra': 'sinistra'}[uscita]
            # guscio: largo 8,94 mm, centrato sulle piazzole; lungo fino al bordo della presa
            pz = [p for p in dati['piazzole'] if p[0] == ref]
            cx = sum(p[2] for p in pz) / len(pz); cy = sum(p[3] for p in pz) / len(pz)
            if uscita in ('giu', 'su'):
                r = (cx - 4.47, y + 0.4, cx + 4.47, y + h) if uscita == 'giu' else (cx - 4.47, y, cx + 4.47, y + h - 0.4)
            else:
                r = (x, cy - 4.47, x + w - 0.4, cy + 4.47) if uscita == 'sinistra' else (x + 0.4, cy - 4.47, x + w, cy + 4.47)
            (xa, ya), (xb, yb) = a_pixel(r[0], r[1]), a_pixel(r[2], r[3])
            disegna_usbc(img, (min(xa, xb), min(ya, yb), max(xa, xb), max(ya, yb)), uscita, s)
    img = img.crop(taglio)
    W, H = round(img.width * k), round(img.height * k)
    img = img.resize((W, H), Image.LANCZOS)
    nome = 'circuito/scheda-%s.webp' % sc['id']
    img.save(os.path.join(USCITA, nome), 'WEBP', quality=84, method=6)

    def riquadro(box):
        x, y, w, h = box
        (xa, ya), (xb, yb) = a_pixel(x, y), a_pixel(x + w, y + h)
        return [round((min(xa, xb) - taglio[0]) * k, 1), round((min(ya, yb) - taglio[1]) * k, 1),
                round(abs(xb - xa) * k, 1), round(abs(yb - ya) * k, 1)]
    return dict(src=nome, w=W, h=H, sotto=sotto), riquadro


def fuori_scheda(sch):
    """Componenti dello schema che non vanno sulla PCB (on_board no): {ref: (valore, impronta)}."""
    res = {}
    for blk in re.split(r'\n\t\(symbol\n', open(sch).read())[1:]:
        if '(on_board no)' not in blk[:400]: continue
        pr = dict(re.findall(r'\(property "(Reference|Value|Footprint)" "([^"]*)"', blk))
        if pr.get('Reference', '#').startswith('#'): continue
        res[pr['Reference']] = (pr.get('Value', ''), pr.get('Footprint', ''))
    return res


def main():
    os.makedirs(os.path.join(USCITA, 'circuito'), exist_ok=True)
    tmp = tempfile.mkdtemp(prefix='circuito_', dir='/tmp')
    os.chmod(tmp, 0o777)
    tutto = {}
    try:
        for sc in SCHEDE:
            print('-', sc['nome'])
            js = os.path.join(tmp, sc['id'] + '.json')
            py = 'python3' if DOCKER else os.environ.get('KICAD_PYTHON', 'python3')
            kicad(sc['cartella'], py, os.path.join(QUI, 'estrai.py'), sc['file'] + '.kicad_sch',
                  sc['file'] + '.kicad_pcb', js, *(['sotto'] if sc['lato'] == 'bottom' else []), tmp=tmp)
            dati = json.load(open(js))
            desc = sc['desc']()
            mancano = sorted(set(dati['comp']) - set(desc))
            if mancano:
                sys.exit('Mancano le descrizioni (in descrizioni.py) di: ' + ', '.join(mancano))
            sch = schema(sc, tmp)
            imm, riquadro = scheda(sc, dati, tmp)
            comp = []
            for ref in sorted(dati['comp'], key=lambda r: (re.sub(r'\d', '', r), int(re.sub(r'\D', '', r) or 0))):
                c = dati['comp'][ref]; t, d = desc[ref]
                comp.append(dict(r=ref, t=t, d=d, v=c['valore'], f=c['impronta'], l=c['lato'],
                                 s=[[round(v, 2) for v in b] for b in dati['schema_box'].get(ref, [])],
                                 p=riquadro(c['box'])))
            # pezzi fuori scheda (nello schema con «non sulla PCB»): solo nello schema, lato «F»
            for ref, (val, fp) in sorted(fuori_scheda(os.path.join(REPO, sc['cartella'], sc['file'] + '.kicad_sch')).items()):
                if ref in dati['comp']: continue
                if ref not in desc:
                    sys.exit('Manca la descrizione (in descrizioni.py) di: ' + ref)
                t, d = desc[ref]
                comp.append(dict(r=ref, t=t, d=d, v=val, f=fp.split(':')[-1], l='F',
                                 s=[[round(v, 2) for v in b] for b in dati['schema_box'].get(ref, [])], p=None))
            # i fili di ogni rete, per poterli toccare nello schema
            kicad(sc['cartella'], 'kicad-cli', 'sch', 'export', 'netlist', '-o', tmp + '/' + sc['id'] + '.net',
                  sc['file'] + '.kicad_sch', tmp=tmp)
            rr = reti(os.path.join(REPO, sc['cartella'], sc['file'] + '.kicad_sch'), os.path.join(tmp, sc['id'] + '.net'))
            dr = sc['reti']()
            mancano = sorted(n for n in rr['reti'] if n not in dr)
            if mancano:
                sys.exit('Mancano le spiegazioni delle linee (reti_%s in descrizioni.py) di: %s' % (sc['id'], ', '.join(mancano)))
            for n, r in rr['reti'].items(): r['t'], r['d'] = dr[n]
            tutto[sc['id']] = dict(nome=sc['nome'], schema=sch, scheda=imm, comp=comp, reti=rr['reti'], bus=rr['bus'])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    testa = ('// Creato da sim/circuito/crea_circuito.py a partire dai file KiCad: non modificarlo a mano,\n'
             '// cambia lo schema/la PCB o sim/circuito/descrizioni.py e rilancia lo script.\n')
    open(os.path.join(USCITA, 'circuito.js'), 'w').write(
        testa + 'window.CIRCUITO = ' + json.dumps(tutto, ensure_ascii=False, separators=(',', ':')) + ';\n')
    for f in sorted(os.listdir(os.path.join(USCITA, 'circuito'))):
        print('  ', f, os.path.getsize(os.path.join(USCITA, 'circuito', f)) // 1024, 'KB')
    print('   circuito.js', os.path.getsize(os.path.join(USCITA, 'circuito.js')) // 1024, 'KB')


if __name__ == '__main__':
    main()
