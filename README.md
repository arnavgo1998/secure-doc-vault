# The Grand Tour

A 3D golf pilgrimage in the browser. Play one signature hole at each of twenty of the world's great courses, in order.
Each round opens at the clubhouse with the club's real traditions, sweeps over the hole, and ends with a keepsake
(pin flag, enamel ball marker, signed scorecard, leather bag tag or display ball) cast in the metal your score earns.

A fan-made tribute, not affiliated with or endorsed by any club. Layouts are a faithful interpretation of each hole,
not survey data, and every emblem is an original design.

## Running it

```bash
npm install
npm run dev      # local development server
npm test         # physics, scoring and course checks (Vitest)
npm run build    # one self-contained file: dist/index.html
node scripts/smoke.mjs 2 19   # headless browser run with screenshots in screens/ (needs Playwright)
```

## How it is put together

| Folder | What lives there |
| --- | --- |
| `src/data` | The twenty courses (hole shapes, clubhouse style, flowers, lore), ground palettes, keepsake metals and score names |
| `src/lib` | Maths, seeded noise and pure 2D geometry (point-in-shape tests, rasterising, smoothing) |
| `src/course` | Pure course building: layout and surfaces, the height field, where trees, flowers and fescue grow |
| `src/physics` | Ball flight with drag, Magnus lift and wind; bounces, skid and roll; putting and the cup; club selection |
| `src/render` | three.js scene: sky and light, terrain shader with photo textures, sea reflections, leaf-card trees, live grass, clubhouses, landmarks, wildlife, post-processing and quality presets |
| `src/game` | The round: swing input, physics playback at a fixed time step, penalties, camera direction and the HUD |
| `src/ui` | Leaderboard, trophy cabinet, keepsake and certificate drawing |
| `src/audio` | Synthesised sound effects, ambience and the regional piano score |
| `tests` | Vitest suites; course tests build all twenty holes and play them with ideal strikes |

Everything under `src/course` and `src/physics` is free of browser APIs, so it is tested directly in Node.

### Physics in brief

Units are yards and seconds. Flight integrates gravity, drag and spin lift (`Cd = 0.22 + 0.2·S`, `Cl = 1.25·S`, where
`S` is the spin ratio) against the wind, which strengthens with height. Each club's launch angle and spin are fixed;
ball speed is solved so a full swing carries the club's stock distance. On landing, the ball bounces off the terrain
normal with surface-specific restitution and spin-dependent grip, skids, then rolls with per-surface rolling
resistance and the slope's pull. Putts start rolling directly; the cup captures balls under 1.75 yd/s.

### Graphics quality

`Automatic` picks a level for the device and steps down once if the first seconds run slowly. Levels change pixel
ratio, shadow resolution, sea reflections, bloom, how much live grass grows around the ball and vegetation density.

## Credits

- Ground, sand, rock and bark textures: [Poly Haven](https://polyhaven.com) (CC0).
- 3D engine: [three.js](https://threejs.org) (MIT).
- Fonts: Big Shoulders Display, Instrument Sans, Cinzel and Caveat via Google Fonts (SIL Open Font License).
