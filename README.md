# Pull the cord.

**Unofficial concept by Lakshay Jain.** Not affiliated with or endorsed by Whispering Homes. Design proposal only: no checkout, no login, no tracking. Official shop: https://www.whisperinghomes.com/

A dark dining room at night. Pull the cord and a pendant lights it: a woven shade throws its pattern over the walls, a closed metal one drops a pool on the table. Drag the lamp up or down and the light, the shadows and the measured gap to the table change with it, until the listed 1 metre of wire runs out. Pick a shape, a material and a table, and the page shows one of twelve Whispering Homes pendants at its listed width and height, with a link to its page.

Names, sizes, materials, bulb and wire details are as listed on the shop's product pages on 27 December 2026 (`src/data.js`). The 75 to 90 cm height guide and the 60 to 75 cm spacing come from the shop's Color Pop Dome page. The lamps are my own simple drawings of a dome, globe, cone or drum at the listed size, not copies of the products' designs. How the light spreads is worked out from my drawings, not measured from the products.

Three.js with my own geometry, lighting code and sounds. No photos: every picture in `src/pics` is my own render of this 3D scene. Type: Kalnia and Palanquin (SIL Open Font License 1.1).

- `src/` is the source. `npm install && npm run build` writes `index.html` and `assets/` to the repo root, which GitHub Pages serves.
- `tools/play.py` uses the whole page with a mouse, finger and keyboard; `tools/check.py` checks load size, frame times and the plain version; `tools/shopcheck.py` compares the lamp details with the shop's pages; `tools/pics.py` and `tools/webp.py` draw the pictures.
- Add `?still` for the plain version shown for reduced motion or no graphics card, `?3d` to force the 3D.

Contact: jlakshay05@gmail.com
