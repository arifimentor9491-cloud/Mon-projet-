"""
Rendu 3D schematique d'un amenagement Gridfinity dans un tiroir IKEA TROTTEN.
Dimensions estimees du tiroir interieur : 320 x 400 x 90 mm.
Grille Gridfinity : 7 x 9 cases (42 mm chacune).
"""

import matplotlib.pyplot as plt
import numpy as np
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

# --- Parametres ---
DRAWER_W = 320   # largeur interieure tiroir (mm) - a confirmer
DRAWER_D = 400   # profondeur interieure tiroir (mm) - confirme IKEA
DRAWER_H = 90    # hauteur utile (mm) - estimation
WALL_THK = 12    # epaisseur visuelle paroi tiroir

GRID = 42        # module Gridfinity (mm)
NX, NY = 7, 9    # nombre de cases en X et Y
BASEPLATE_H = 5  # epaisseur baseplate
PICOT_H = 4.65   # hauteur picot Gridfinity (approximation)

# Marges pour centrer la grille dans le tiroir
margin_x = (DRAWER_W - NX * GRID) / 2
margin_y = (DRAWER_D - NY * GRID) / 2


def box(ax, x, y, z, dx, dy, dz, color, alpha=1.0, edge='black', lw=0.3):
    """Dessine un parallelepipede aux coordonnees (x,y,z) de taille (dx,dy,dz)."""
    xs = [x, x+dx]
    ys = [y, y+dy]
    zs = [z, z+dz]
    verts = [
        [(xs[0], ys[0], zs[0]), (xs[1], ys[0], zs[0]), (xs[1], ys[1], zs[0]), (xs[0], ys[1], zs[0])],  # bottom
        [(xs[0], ys[0], zs[1]), (xs[1], ys[0], zs[1]), (xs[1], ys[1], zs[1]), (xs[0], ys[1], zs[1])],  # top
        [(xs[0], ys[0], zs[0]), (xs[1], ys[0], zs[0]), (xs[1], ys[0], zs[1]), (xs[0], ys[0], zs[1])],  # front
        [(xs[0], ys[1], zs[0]), (xs[1], ys[1], zs[0]), (xs[1], ys[1], zs[1]), (xs[0], ys[1], zs[1])],  # back
        [(xs[0], ys[0], zs[0]), (xs[0], ys[1], zs[0]), (xs[0], ys[1], zs[1]), (xs[0], ys[0], zs[1])],  # left
        [(xs[1], ys[0], zs[0]), (xs[1], ys[1], zs[0]), (xs[1], ys[1], zs[1]), (xs[1], ys[0], zs[1])],  # right
    ]
    pc = Poly3DCollection(verts, facecolors=color, edgecolors=edge,
                          linewidths=lw, alpha=alpha)
    ax.add_collection3d(pc)


def gridfinity_bin(ax, gx, gy, units_x, units_y, units_h, color):
    """Place un bac Gridfinity de units_x x units_y cases, hauteur units_h * 7mm."""
    x = margin_x + gx * GRID + 0.5
    y = margin_y + gy * GRID + 0.5
    dx = units_x * GRID - 1
    dy = units_y * GRID - 1
    z = BASEPLATE_H
    h = units_h * 7
    # Corps du bac
    box(ax, x, y, z, dx, dy, h, color, alpha=0.92, lw=0.4)
    # Petite cavite interieure pour suggerer le volume
    inset = 3
    box(ax, x+inset, y+inset, z+h-1.5, dx-2*inset, dy-2*inset, 1.5,
        '#ffffff', alpha=0.3, edge='none')


fig = plt.figure(figsize=(13, 9))
ax = fig.add_subplot(111, projection='3d')

# --- Tiroir (parois semi-transparentes) ---
drawer_color = '#5a4632'   # bois anthracite TROTTEN
# Fond
box(ax, -WALL_THK, -WALL_THK, -WALL_THK,
    DRAWER_W + 2*WALL_THK, DRAWER_D + 2*WALL_THK, WALL_THK,
    drawer_color, alpha=0.5, lw=0.2)
# Parois (X)
box(ax, -WALL_THK, -WALL_THK, 0, WALL_THK, DRAWER_D + 2*WALL_THK, DRAWER_H,
    drawer_color, alpha=0.18, lw=0.2)
box(ax, DRAWER_W, -WALL_THK, 0, WALL_THK, DRAWER_D + 2*WALL_THK, DRAWER_H,
    drawer_color, alpha=0.18, lw=0.2)
# Parois (Y)
box(ax, 0, -WALL_THK, 0, DRAWER_W, WALL_THK, DRAWER_H,
    drawer_color, alpha=0.18, lw=0.2)
box(ax, 0, DRAWER_D, 0, DRAWER_W, WALL_THK, DRAWER_H,
    drawer_color, alpha=0.18, lw=0.2)

# --- Baseplate Gridfinity ---
box(ax, margin_x, margin_y, 0, NX*GRID, NY*GRID, BASEPLATE_H,
    '#9aa0a6', alpha=0.95, lw=0.3)

# Picots stylises (un petit carre sur chaque case pour suggerer la grille)
for ix in range(NX):
    for iy in range(NY):
        cx = margin_x + ix*GRID + 2
        cy = margin_y + iy*GRID + 2
        box(ax, cx, cy, BASEPLATE_H, GRID-4, GRID-4, 0.6,
            '#7d8388', alpha=0.6, edge='#5a5e62', lw=0.15)

# --- Bacs (exemple d'amenagement) ---
# Couleurs : code par categorie (avantage multi-tool U1)
COLORS = {
    'visserie':   '#e63946',  # rouge
    'electro':    '#f4a261',  # orange
    'outils':     '#2a9d8f',  # vert
    'cables':     '#457b9d',  # bleu
    'divers':     '#f1c453',  # jaune
}

# Ligne du fond : 2 gros bacs (outils longs / cables)
gridfinity_bin(ax, 0, 6, 3, 3, 6, COLORS['outils'])
gridfinity_bin(ax, 3, 6, 4, 3, 6, COLORS['cables'])

# Ligne du milieu : 2 bacs moyens
gridfinity_bin(ax, 0, 3, 3, 3, 6, COLORS['electro'])
gridfinity_bin(ax, 3, 3, 4, 3, 4, COLORS['divers'])

# Ligne avant : 7 petits bacs 1x1 (visserie) + 1 bac 2x3 hauteur 3
gridfinity_bin(ax, 0, 0, 2, 3, 3, COLORS['divers'])
for ix in range(2, 7):
    for iy in range(0, 3):
        if iy < 3:
            gridfinity_bin(ax, ix, iy, 1, 1, 3, COLORS['visserie'])

# --- Mise en forme ---
ax.set_xlabel('X (mm) - largeur')
ax.set_ylabel('Y (mm) - profondeur')
ax.set_zlabel('Z (mm) - hauteur')
ax.set_xlim(-WALL_THK, DRAWER_W + WALL_THK)
ax.set_ylim(-WALL_THK, DRAWER_D + WALL_THK)
ax.set_zlim(0, DRAWER_H + 10)
ax.set_box_aspect((DRAWER_W, DRAWER_D, DRAWER_H * 1.3))
ax.view_init(elev=28, azim=-58)
ax.set_title(
    'Amenagement Gridfinity dans tiroir TROTTEN\n'
    f'Tiroir interieur estime : {DRAWER_W} x {DRAWER_D} x {DRAWER_H} mm  |  '
    f'Grille : {NX} x {NY} cases (42 mm)',
    fontsize=11
)

# Legende couleurs
from matplotlib.patches import Patch
legend_elems = [
    Patch(facecolor=COLORS['visserie'], label='Petits bacs 1x1 - visserie'),
    Patch(facecolor=COLORS['divers'],   label='Bac 2x3 - divers'),
    Patch(facecolor=COLORS['electro'],  label='Bac 3x3 - electronique'),
    Patch(facecolor=COLORS['outils'],   label='Bac 3x3 (hauteur 6U) - outils'),
    Patch(facecolor=COLORS['cables'],   label='Bac 4x3 (hauteur 6U) - cables'),
    Patch(facecolor='#9aa0a6',          label='Baseplate Gridfinity'),
]
ax.legend(handles=legend_elems, loc='upper left', bbox_to_anchor=(0, 0.95),
          fontsize=8, framealpha=0.9)

plt.tight_layout()
plt.savefig('/home/user/Mon-projet-/trotten_gridfinity_3d.png',
            dpi=160, bbox_inches='tight')
print('OK : trotten_gridfinity_3d.png')

# --- Deuxieme vue : top-down pour voir la grille clairement ---
fig2 = plt.figure(figsize=(10, 11))
ax2 = fig2.add_subplot(111)
ax2.set_aspect('equal')

# Tiroir
ax2.add_patch(plt.Rectangle((-WALL_THK, -WALL_THK),
                             DRAWER_W + 2*WALL_THK, DRAWER_D + 2*WALL_THK,
                             facecolor='#3a2e22', edgecolor='black', lw=1.5))
ax2.add_patch(plt.Rectangle((0, 0), DRAWER_W, DRAWER_D,
                             facecolor='#d9c9b3', edgecolor='black', lw=0.5))

# Baseplate
ax2.add_patch(plt.Rectangle((margin_x, margin_y), NX*GRID, NY*GRID,
                             facecolor='#9aa0a6', edgecolor='#444', lw=0.5))

# Quadrillage
for i in range(NX+1):
    ax2.plot([margin_x + i*GRID, margin_x + i*GRID],
             [margin_y, margin_y + NY*GRID], 'k-', lw=0.3, alpha=0.5)
for j in range(NY+1):
    ax2.plot([margin_x, margin_x + NX*GRID],
             [margin_y + j*GRID, margin_y + j*GRID], 'k-', lw=0.3, alpha=0.5)

# Bacs (vue de dessus, memes positions)
def bin2d(gx, gy, ux, uy, color, label=''):
    x = margin_x + gx*GRID + 1
    y = margin_y + gy*GRID + 1
    w = ux*GRID - 2
    h = uy*GRID - 2
    ax2.add_patch(plt.Rectangle((x, y), w, h, facecolor=color,
                                 edgecolor='black', lw=0.6, alpha=0.9))
    if label:
        ax2.text(x + w/2, y + h/2, label, ha='center', va='center',
                 fontsize=9, fontweight='bold', color='white')

bin2d(0, 6, 3, 3, COLORS['outils'],  'Outils\n3x3')
bin2d(3, 6, 4, 3, COLORS['cables'],  'Cables\n4x3')
bin2d(0, 3, 3, 3, COLORS['electro'], 'Electro\n3x3')
bin2d(3, 3, 4, 3, COLORS['divers'],  'Divers\n4x3')
bin2d(0, 0, 2, 3, COLORS['divers'],  'Divers\n2x3')
for ix in range(2, 7):
    for iy in range(0, 3):
        bin2d(ix, iy, 1, 1, COLORS['visserie'], '')

# Cotes
ax2.annotate('', xy=(DRAWER_W, -25), xytext=(0, -25),
             arrowprops=dict(arrowstyle='<->', color='black'))
ax2.text(DRAWER_W/2, -38, f'{DRAWER_W} mm', ha='center', fontsize=10)
ax2.annotate('', xy=(-25, DRAWER_D), xytext=(-25, 0),
             arrowprops=dict(arrowstyle='<->', color='black'))
ax2.text(-38, DRAWER_D/2, f'{DRAWER_D} mm', ha='center', va='center',
         fontsize=10, rotation=90)

ax2.set_xlim(-WALL_THK - 50, DRAWER_W + WALL_THK + 10)
ax2.set_ylim(-WALL_THK - 50, DRAWER_D + WALL_THK + 10)
ax2.set_title(
    f'Vue de dessus - Grille {NX} x {NY} = {NX*NY} cases Gridfinity\n'
    f'Marge : {margin_x:.0f} mm (L) / {margin_y:.0f} mm (P)',
    fontsize=11
)
ax2.set_xlabel('mm')
ax2.set_ylabel('mm')

plt.tight_layout()
plt.savefig('/home/user/Mon-projet-/trotten_gridfinity_top.png',
            dpi=160, bbox_inches='tight')
print('OK : trotten_gridfinity_top.png')
