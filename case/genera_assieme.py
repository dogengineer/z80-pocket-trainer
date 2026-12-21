#!/usr/bin/env python3
"""Crea stl/assieme.stl: il case montato (da OpenSCAD) con dentro le due schede vere, componenti compresi
(esportate da KiCad). Serve solo per guardare lo stile e gli ingombri, non per la stampa.

Uso (dalla cartella case):  python3 genera_assieme.py
Serve kicad-cli (KiCad 9) con la libreria dei modelli 3D installata; se kicad-cli non c'e' prova con
l'immagine docker kicad/kicad:9.0 (allora indica la cartella dei modelli 3D in KICAD9_3DMODEL_DIR).
"""
import os, re, shutil, subprocess, sys, tempfile
import numpy as np

QUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(QUI)
SCHEDE = [os.path.join(REPO, 'z80_pocket_trainer.kicad_pcb'),
          os.path.join(REPO, 'programmatore', 'programmatore.kicad_pcb')]
# origine del case: angolo in basso a sinistra della PCB principale (X = kicadX - 88,5; Y = 155 - kicadY)
ORIGINE = '88.5x155mm'

TIPO = np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')])


def leggi_stl(p):
    with open(p, 'rb') as f:
        d = f.read()
    if d[:5] == b'solid' and b'facet' in d[:300]:
        v = np.array(re.findall(rb'vertex\s+(\S+)\s+(\S+)\s+(\S+)', d), dtype=float)
        return v.reshape(-1, 3, 3)
    n = int(np.frombuffer(d[80:84], '<u4')[0])
    return np.frombuffer(d[84:84 + n * 50], dtype=TIPO)['v'].astype(float)


def scrivi_stl(p, v):
    a = np.zeros(len(v), dtype=TIPO)
    a['v'] = v
    e1, e2 = v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]
    nn = np.cross(e1, e2)
    l = np.linalg.norm(nn, axis=1)
    l[l == 0] = 1
    a['n'] = nn / l[:, None]
    with open(p, 'wb') as f:
        f.write(b'Z80 Pocket Trainer - assieme'.ljust(80, b' '))
        f.write(np.uint32(len(v)).tobytes())
        f.write(a.tobytes())


def esporta_scheda(pcb, out):
    arg = ['pcb', 'export', 'stl', '--no-dnp', '--subst-models', '--user-origin', ORIGINE, '-f']
    if shutil.which('kicad-cli'):
        subprocess.run(['kicad-cli'] + arg + ['-o', out, pcb])
        return
    # docker: monto la repo, la cartella temporanea e i modelli 3D
    modelli = os.environ.get('KICAD9_3DMODEL_DIR', '')
    cmd = ['sudo', 'docker', 'run', '--rm', '-v', REPO + ':/prj', '-v', os.path.dirname(out) + ':/out']
    if modelli:
        cmd += ['-v', modelli + ':/3d', '-e', 'KICAD9_3DMODEL_DIR=/3d']
    cmd += ['kicad/kicad:9.0', 'kicad-cli'] + arg + ['-o', '/out/' + os.path.basename(out),
                                                    '/prj/' + os.path.relpath(pcb, REPO)]
    # kicad-cli esce con errore anche quando manca solo qualche modello 3D: conta che il file ci sia
    subprocess.run(cmd)


def valore(nome, testo):
    return float(re.search(r'^%s\s*=\s*([-\d.]+)' % nome, testo, re.M).group(1))


def main():
    scad = open(os.path.join(QUI, 'case.scad')).read()
    alt_connettore = valore('alt_connettore', scad)
    spessore_pcb = 1.6
    tmp = tempfile.mkdtemp()
    os.chmod(tmp, 0o777)
    print('OpenSCAD: case montato')
    case_stl = os.path.join(tmp, 'case.stl')
    xvfb = ['xvfb-run', '-a'] if shutil.which('xvfb-run') else []
    subprocess.run(xvfb + ['openscad', '-D', 'parte="assieme"', '-o', case_stl,
                           os.path.join(QUI, 'case.scad')], check=True)
    parti = [leggi_stl(case_stl)]
    for pcb in SCHEDE:
        print('KiCad:', os.path.basename(pcb))
        out = os.path.join(tmp, os.path.basename(pcb).replace('.kicad_pcb', '.stl'))
        esporta_scheda(pcb, out)
        if not os.path.exists(out):
            sys.exit('esportazione non riuscita: ' + pcb)
        v = leggi_stl(out)
        # KiCad mette la faccia superiore della scheda a Z = 0, come il case. La schedina programmatore
        # sta sotto la principale, a distanza alt_connettore.
        if 'programmatore' in pcb:
            v[:, :, 2] -= spessore_pcb + alt_connettore
        parti.append(v)
    tutto = np.concatenate(parti)
    dest = os.path.join(QUI, 'stl', 'assieme.stl')
    scrivi_stl(dest, tutto)
    print('scritto', dest, len(tutto), 'triangoli')
    shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    sys.exit(main())
