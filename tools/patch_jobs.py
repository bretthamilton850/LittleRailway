"""Copy the engines and jobs from www/js/world.js into godot/data/vehicles.json without re-exporting the vehicles
(re-exporting redraws every vehicle atlas). Usage: python3 tools/patch_jobs.py"""
import asyncio, json, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        pg = await b.new_page()
        await pg.goto("file://" + os.path.join(ROOT, 'www', 'index.html')); await pg.wait_for_timeout(1500)
        r = json.loads(await pg.evaluate("JSON.stringify({engines:ENGINES,jobs:JOBS})"))
        await b.close()
    fn = os.path.join(ROOT, 'godot', 'data', 'vehicles.json')
    d = json.load(open(fn))
    d['engines'] = r['engines']; d['jobs'] = r['jobs']
    with open(fn, 'w') as f: json.dump(d, f, separators=(',', ':'))
    print('jobs', [j['id'] for j in d['jobs']])
asyncio.run(main())
