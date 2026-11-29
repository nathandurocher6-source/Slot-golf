"""Pack 24 evenly spaced views from the existing spherical rotation atlas."""

from pathlib import Path

from PIL import Image, ImageChops

UI = Path(__file__).resolve().parents[1] / 'static/assets/birdie-breakout/ui'
CELL = 176
with Image.open(UI / 'spin-ball.png') as source:
    if source.size != (8 * CELL, 6 * CELL) or source.mode != 'RGBA':
        raise ValueError('Expected the original 8 × 6 RGBA atlas')
    atlas = Image.new('RGBA', (6 * CELL, 4 * CELL))
    silhouette = None
    for view in range(24):
        frame = view * 2
        x, y = frame % 8 * CELL, frame // 8 * CELL
        image = source.crop((x, y, x + CELL, y + CELL))
        alpha = image.getchannel('A')
        if silhouette is None:
            silhouette = alpha
        elif ImageChops.difference(alpha, silhouette).getbbox():
            raise ValueError(f'Frame {frame} has a different alpha silhouette')
        atlas.paste(image, (view % 6 * CELL, view // 6 * CELL))
    atlas.save(UI / 'spin-ball-24.png', optimize=True)
