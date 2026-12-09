"""Genera i render ad alta risoluzione del CAD semplificato (V2 Snella)
direttamente da scena.json e dagli STL esportati in da-stampare/.
"""
import json
import struct
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LightSource
from matplotlib.patches import Circle
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

DIR = Path(__file__).resolve().parent
SCENA = json.loads((DIR / "scena.json").read_text())
VERIFICA = json.loads((DIR / "verifica.json").read_text())
BG = "#f5f4ef"


def carica_stl(path: Path) -> np.ndarray:
    raw = path.read_bytes()
    n = struct.unpack_from("<I", raw, 80)[0]
    tris = np.empty((n, 3, 3), dtype=np.float32)
    off = 84
    for i in range(n):
        vals = struct.unpack_from("<12f", raw, off)
        tris[i, 0] = vals[3:6]
        tris[i, 1] = vals[6:9]
        tris[i, 2] = vals[9:12]
        off += 50
    return tris


def tassella_tavoletta(poly_list, nx=10, ny=6):
    # Suddivide la faccia superiore/inferiore della tavoletta in tasselli così
    # il painter's algorithm di matplotlib 3D non fa z-sorting errato coi blocchi sopra.
    verts = np.concatenate([np.asarray(p) for p in poly_list])
    x0, y0, z0 = verts.min(axis=0)
    x1, y1, z1 = verts.max(axis=0)
    z1 = z1 - 0.25  # 0.25 mm sotto z=0 solo per render pulito
    xs = np.linspace(x0, x1, nx + 1)
    ys = np.linspace(y0, y1, ny + 1)
    facce = []
    for i in range(nx):
        for j in range(ny):
            xa, xb, ya, yb = xs[i], xs[i + 1], ys[j], ys[j + 1]
            facce.append(np.array([[xa, ya, z1], [xb, ya, z1], [xb, yb, z1], [xa, yb, z1]]))
    # Lati esterni
    for i in range(nx):
        xa, xb = xs[i], xs[i + 1]
        facce.append(np.array([[xa, y0, z0], [xb, y0, z0], [xb, y0, z1], [xa, y0, z1]]))
        facce.append(np.array([[xa, y1, z1], [xb, y1, z1], [xb, y1, z0], [xa, y1, z0]]))
    for j in range(ny):
        ya, yb = ys[j], ys[j + 1]
        facce.append(np.array([[x0, ya, z1], [x0, yb, z1], [x0, yb, z0], [x0, ya, z0]]))
        facce.append(np.array([[x1, ya, z0], [x1, yb, z0], [x1, yb, z1], [x1, ya, z1]]))
    return facce


def disegna_scena(ax, escludi: set[str], elev: float, azim: float, zoom: float = 1.38,
                  xlim=None, ylim=None, zlim=None, edge_alpha: float = 0.0):
    facce, colori = [], []
    for p in SCENA:
        if p["nome"] in escludi:
            continue
        if p["nome"] == "tavoletta":
            polys = tassella_tavoletta(p["poligoni"])
        else:
            polys = [np.asarray(poly) for poly in p["poligoni"]]
        facce.extend(polys)
        colori.extend([p["colore"]] * len(polys))
    coll = Poly3DCollection(
        facce,
        facecolors=colori,
        linewidths=0,
        shade=True,
        lightsource=LightSource(azdeg=315, altdeg=48),
    )
    coll.set_clip_on(False)
    ax.add_collection3d(coll)
    verts = np.concatenate(facce)
    basso = verts.min(axis=0) - 4
    alto = verts.max(axis=0) + 4
    if xlim is not None:
        basso[0], alto[0] = xlim
    if ylim is not None:
        basso[1], alto[1] = ylim
    if zlim is not None:
        basso[2], alto[2] = zlim
    ax.set(xlim=(basso[0], alto[0]), ylim=(basso[1], alto[1]), zlim=(basso[2], alto[2]))
    ax.set_box_aspect(alto - basso, zoom=zoom)
    ax.view_init(elev=elev, azim=azim)
    ax.set_axis_off()


def render_assieme_finale():
    fig = plt.figure(figsize=(16, 8.2), facecolor=BG, dpi=180)
    ax = fig.add_subplot(111, projection="3d", facecolor=BG)
    disegna_scena(ax, escludi={"dima-allineamento"}, elev=26, azim=-56, zoom=1.42)
    fig.suptitle("PALOMBARO · SUPPORTO SERVO-SIRINGA SEMPLIFICATO (V2 SNELLA) · ASSIEME FINALE",
                 fontsize=15, fontweight="bold", color="#1d242b", y=0.95)
    fig.text(
        0.5, 0.905,
        "Solo 8 viti M3×16 · 2 dadi M3 a vista · 0 rondelle · 2 fascette · 4 viti da legno · ~112 g PLA (zero supporti)",
        ha="center", fontsize=11, color="#495460",
    )
    fig.text(
        0.5, 0.04,
        "Blu: blocchi servo e siringa   ·   Arancio: braccio, biella e clip stantuffo   ·   "
        "Nero: servo e 2 fascette   ·   Legno: tavoletta esistente (298,5 × 159 mm)",
        ha="center", fontsize=10, color="#495460",
    )
    fig.subplots_adjust(left=0, right=1, bottom=0.06, top=0.89)
    fig.savefig(DIR / "assieme-finale.png", facecolor=BG)
    plt.close(fig)


def render_assieme_con_dima():
    fig = plt.figure(figsize=(16, 7.5), facecolor=BG, dpi=160)
    ax1 = fig.add_subplot(121, projection="3d", facecolor=BG)
    disegna_scena(ax1, escludi={"braccio", "biella", "clip-stantuffo", "squadretta", "stantuffo", "siringa", "fascette", "viteria-m3"},
                  elev=32, azim=-58, zoom=1.36)
    ax1.set_title("1. Allineamento con dima verde (senza righello)", fontsize=12, fontweight="bold", color="#1d242b", pad=6)

    ax2 = fig.add_subplot(122, projection="3d", facecolor=BG)
    disegna_scena(ax2, escludi={"dima-allineamento", "tavoletta"}, elev=88, azim=-90, zoom=1.32)
    ax2.set_title("2. Vista dall'alto a montaggio finito (obliquità max ±5,5°)", fontsize=12, fontweight="bold", color="#1d242b", pad=6)

    fig.suptitle("ALLINEAMENTO AUTOMATICO CON DIMA E GEOMETRIA DALL'ALTO", fontsize=14, fontweight="bold", color="#1d242b", y=0.96)
    fig.text(0.5, 0.035,
             "Incastri la dima verde dall'alto nei due blocchi blu → avviti le 4 viti da legno → sfili la dima verso l'alto.",
             ha="center", fontsize=10.5, color="#3b4652")
    fig.subplots_adjust(left=0.01, right=0.99, bottom=0.08, top=0.88, wspace=0.02)
    fig.savefig(DIR / "assieme-con-dima.png", facecolor=BG)
    plt.close(fig)


def render_dettagli():
    fig = plt.figure(figsize=(16, 7.5), facecolor=BG, dpi=160)
    ax1 = fig.add_subplot(121, projection="3d", facecolor=BG)
    disegna_scena(ax1, escludi={"dima-allineamento", "tavoletta", "blocco-servo", "servo", "cavo", "squadretta", "braccio", "biella", "clip-stantuffo", "stantuffo", "viteria-m3", "viti-legno"},
                  elev=24, azim=-40, zoom=1.35)
    ax1.set_title("Blocco siringa monoblocco: fessura flangia + 2 fascette", fontsize=12, fontweight="bold", color="#1d242b", pad=8)

    ax2 = fig.add_subplot(122, projection="3d", facecolor=BG)
    disegna_scena(ax2, escludi={"dima-allineamento", "tavoletta", "blocco-servo", "blocco-siringa", "siringa", "fascette", "viti-legno"},
                  elev=22, azim=-38, zoom=1.38)
    ax2.set_title("Trasmissione: spallamenti integrati + clip a 2 viti M3×16", fontsize=12, fontweight="bold", color="#1d242b", pad=8)

    fig.suptitle("DETTAGLI COSTRUTTIVI · ZERO CAVE CIECHE, ZERO RONDELLE IMPILATE", fontsize=14, fontweight="bold", color="#1d242b", y=0.96)
    fig.text(0.5, 0.035,
             "Sinistra: la flangia entra dall'alto nella scanalatura (blocco assiale senza viti) e 2 fascette tengono giù il cilindro.   "
             "Destra: 1 solo dado a vista sotto ogni perno.",
             ha="center", fontsize=10, color="#3b4652")
    fig.subplots_adjust(left=0.01, right=0.99, bottom=0.08, top=0.88, wspace=0.02)
    fig.savefig(DIR / "dettagli-tecnici.png", facecolor=BG)
    plt.close(fig)


def render_piatto():
    # Mostra tutti e 6 gli STL ben distanziati dentro il piatto circolare Ø200 mm!
    layout = [
        ("02-blocco-siringa.stl", (-28, 20), 0, "#23709e", "02 Blocco siringa\n~60 g"),
        ("01-blocco-servo.stl", (-32, -50), 0, "#23709e", "01 Blocco servo\n~21 g"),
        ("04-braccio.stl", (-4, 74), 0, "#eb7529", "04 Braccio (~5 g)"),
        ("06-clip-stantuffo.stl", (52, 46), 0, "#eb7529", "06 Clip\n~14 g"),
        ("03-dima-allineamento.stl", (38, -32), 78, "#38a680", "03 Dima\n~5 g"),
        ("05-biella.stl", (66, -18), 80, "#eb7529", "05 Biella\n~7 g"),
    ]
    fig, ax = plt.subplots(figsize=(8.5, 8.5), facecolor=BG, dpi=160)
    ax.set_facecolor(BG)
    ax.add_patch(Circle((0, 0), 100, facecolor="#e9e6dc", edgecolor="#2c353d", linewidth=2.2))
    ax.add_patch(Circle((0, 0), 95, facecolor="none", edgecolor="#7d8790", linewidth=1, linestyle="--"))
    ax.text(0, 102.5, "Piatto Ø200 mm (cerchio tratteggiato: margine utile Ø190 mm)", ha="center", va="bottom", fontsize=9.5, color="#4a5560")

    for fname, (dx, dy), deg, col, label in layout:
        tris = carica_stl(DIR / "da-stampare" / fname)
        rad = np.radians(deg)
        c, s = np.cos(rad), np.sin(rad)
        xy = tris[:, :, :2]
        rx = xy[:, :, 0] * c - xy[:, :, 1] * s + dx
        ry = xy[:, :, 0] * s + xy[:, :, 1] * c + dy
        pts = np.stack([rx, ry], axis=-1)
        # Proiezione 2D dall'alto
        from matplotlib.collections import PolyCollection
        pc = PolyCollection(pts, facecolors=col, edgecolors="none", alpha=0.88)
        ax.add_collection(pc)
        cx, cy = rx.mean(), ry.mean()
        ax.text(cx, cy, label, ha="center", va="center", fontsize=8.5, fontweight="bold",
                color="white", bbox=dict(boxstyle="round,pad=0.22", facecolor="#1d242b", alpha=0.72, edgecolor="none"))

    ax.set_xlim(-108, 108)
    ax.set_ylim(-108, 112)
    ax.set_aspect("equal")
    ax.set_axis_off()
    ax.set_title("TUTTI E 6 I PEZZI IN UN SOLO PIATTO Ø200 mm · ~112 g PLA · ZERO SUPPORTI",
                 fontsize=12, fontweight="bold", color="#1d242b", pad=12)
    fig.tight_layout()
    fig.savefig(DIR / "piatto-di-stampa.png", facecolor=BG)
    plt.close(fig)


if __name__ == "__main__":
    render_assieme_finale()
    render_assieme_con_dima()
    render_dettagli()
    render_piatto()
    print("Render generati correttamente in hardware/cad-semplice/.")
