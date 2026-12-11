#!/usr/bin/env python3
"""Bake San Francisco's ground for the Powell-Hyde line into www/js/sf_dem.js.

Fetches the AWS Terrain Tiles (terrarium PNGs, zoom 15, USGS elevations) round the line into a cache folder,
resamples them every 10 m over east -2300..1400 m, north -900..3800 m of Powell & Ellis (37.78563 N,
122.40785 W), smooths them lightly and writes the heights in cm as little-endian int16, rows south to north.

    python3 tools/bake_sf_dem.py [cache_dir]
"""
import base64, math, os, sys, urllib.request
import numpy as np
from PIL import Image

LAT0, LON0 = 37.78563, -122.40785
Z = 15
E0, E1, N0, N1, ST = -2300, 1400, -900, 3800, 10
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/dem'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'js', 'sf_dem.js')


def tile_xy(lat, lon):
    n = 2 ** Z
    x = (lon + 180) / 360 * n
    y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n
    return x, y


def fetch():
    os.makedirs(CACHE, exist_ok=True)
    x0, y1 = tile_xy(LAT0 + (N0 - 50) / 111000, LON0 + (E0 - 50) / 87970)
    x1, y0 = tile_xy(LAT0 + (N1 + 50) / 111000, LON0 + (E1 + 50) / 87970)
    for x in range(int(x0), int(x1) + 1):
        for y in range(int(y0), int(y1) + 1):
            f = os.path.join(CACHE, f'{Z}_{x}_{y}.png')
            if not os.path.exists(f):
                urllib.request.urlretrieve(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{Z}/{x}/{y}.png', f)


tiles = {}


def raw(ix, iy):
    k = (ix // 256, iy // 256)
    if k not in tiles:
        a = np.asarray(Image.open(os.path.join(CACHE, f'{Z}_{k[0]}_{k[1]}.png')).convert('RGB')).astype(np.float64)
        tiles[k] = a[:, :, 0] * 256 + a[:, :, 1] + a[:, :, 2] / 256 - 32768
    return tiles[k][iy % 256, ix % 256]


def elev(east, north):
    x, y = tile_xy(LAT0 + north / 111000, LON0 + east / 87970)
    x = x * 256 - .5
    y = y * 256 - .5
    i, j = int(math.floor(x)), int(math.floor(y))
    fx, fy = x - i, y - j
    return (raw(i, j) * (1 - fx) * (1 - fy) + raw(i + 1, j) * fx * (1 - fy) + raw(i, j + 1) * (1 - fx) * fy + raw(i + 1, j + 1) * fx * fy)


def main():
    fetch()
    ne, nn = (E1 - E0) // ST + 1, (N1 - N0) // ST + 1
    A = np.array([[elev(E0 + i * ST, N0 + j * ST) for i in range(ne)] for j in range(nn)])
    K = np.array([1, 2, 1.]) / 4   # light smoothing
    B = A.copy()
    B[:, 1:-1] = A[:, :-2] * K[0] + A[:, 1:-1] * K[1] + A[:, 2:] * K[2]
    C = B.copy()
    C[1:-1, :] = B[:-2, :] * K[0] + B[1:-1, :] * K[1] + B[2:, :] * K[2]
    q = np.clip(np.round(C * 100), -32000, 32000).astype('<i2')
    b = base64.b64encode(q.tobytes()).decode()
    with open(OUT, 'w') as f:
        f.write("'use strict';\n/* San Francisco's ground, north-east of Market St: USGS elevations (via the AWS Terrain Tiles, terrarium z15) resampled\n"
                "   every 10 m over east %d..%d m, north %d..%d m of Powell & Ellis (37.78563 N, 122.40785 W), lightly smoothed; heights\n"
                "   in cm as little-endian int16, rows south to north. Made by tools/bake_sf_dem.py. */\n"
                "const SF_DEM={e0:%d,n0:%d,st:%d,ne:%d,nn:%d,b64:'%s'};\n" % (E0, E1, N0, N1, E0, N0, ST, ne, nn, b))
    print(ne, nn, len(b), C.min(), C.max())


if __name__ == '__main__':
    main()
