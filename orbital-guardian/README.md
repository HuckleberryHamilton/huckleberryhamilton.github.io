# Orbital Guardian

Hold the sky for 30 years. Steer orbital defence platforms, grow the cities below, and build shields, flak batteries, labs and more on the ground, while the council keeps asking for decisions that are never free.

Play: <https://huckleberryhamilton.github.io/orbital-guardian/>

## What's new in v2

### Ground and population
- **Real population.** The single survival bar is now a world population of 8 billion, spread across every patch of land. Survival % is people on Earth plus people off-world, compared with the start. If it drops below 5%, civilisation collapses.
- **Cities grow.** About 26 cities start on the map. When a city is full and the land around it is healthy, it levels up from **Outpost → Town → City → Megacity**. New outposts appear in crowded countryside, and you can pay to grow a city yourself.
- **Where a hit lands matters.** 60% of every disaster's toll falls on the people nearby. Destroyed land kills part of its population; the rest flee to the nearest city.
- **Ground buildings.** Ten buildings in the new **Ground** tab, placed by tapping glowing patches of land:

| Building | Effect | Power |
|---|---|---|
| Settlement | Founds a new Outpost | – |
| Fusion Plant | Powers the grid. Explodes if destroyed | +8 |
| Defense Battery | Flak at rocks and aliens close overhead | 2 |
| Shield Generator | Dome that absorbs impacts, crashes and harvest beams | 4 |
| Bunker Network | 60% fewer casualties in range | – |
| Research Lab | Research +40% faster and 5% cheaper per lab | 2 |
| Spaceport | Cheaper launches and repairs, fast refuelling overhead | 2 |
| Medical Center | Stops outbreaks spreading, cures infested land | 1 |
| Weather Station | Defuses Megastorms in range | 3 |
| Ground Uplink | Platforms overhead reload faster and reach further | 2 |

- **Power grid.** The capital supplies 6 power, each Megacity adds 1, and Fusion Plants add 8 each. If demand is higher than supply, the newest buildings go dark.
- **Research takes time.** You can queue up to three projects in the Lab. Research Labs on the ground make research faster and cheaper.
- **Tap the planet** to open a card for that patch: its population, the city, what covers it, and the buildings you can put there.

### Visuals
- A smooth planet built from seeded terrain noise, with oceans, beaches, grassland, forest, desert, highlands, snowy peaks and ice caps.
- Craters glow and cool over about two years. Scorched land smoulders, spore colonies glow purple, and crust holes show the molten core.
- City skylines with lit windows at night, light-roads linking nearby cities, and night-side lights that follow the population.
- Hex-patterned shield domes that flash when hit, animated buildings, a population sparkline and a power gauge in the HUD.
- Shooting down a planet-killer triggers a short slow-motion moment. A toast at the end of each year sums up how the population changed.

### Fixes and balance
- **Autosave.** The game saves at the end of every year and whenever the tab is hidden. The start screen offers **Continue · Year N**. The save is cleared when the run ends.
- **Deferring a directive is no longer free money.** The council asks again in a year, and you can't defer twice in a row.
- **Rebuild scarred land** now scales with Command tier: 4 patches at tier 1, plus 2 for each tier above that.
- The threat strip warns when only a Kinetic Rod can reach a threat in time, which means it will scorch the land.
- Earth projects now move people off-world for good, so they count toward survival.
- Directive cards that used to add survival % now save a set number of people.
- Disaster tolls were rebalanced against the new population model. A headless bot playing the same strategy finishes in roughly the same survival range as v1.

## How the files fit together

There's no build step. `index.html` loads plain scripts in order, and they all share one global scope. Each file has a header comment describing what it holds.

```
orbital-guardian/
  index.html      markup only, plus the script tags in load order
  css/game.css    all styles
  js/content.js   1  constants, content tables, seeded RNG + noise, sound
  js/world.js     2  renderer, skybox, planet surface, state object S
  js/orbits.js    3  orbit maths, platform models, particles, beams
  js/threats.js   4  rocks, aliens, mothership, surface threats, targeting
  js/ground.js    5  population, cities, buildings, power, research
  js/sim.js       6  the simulation step, Deep Watch, directives, endings
  js/view.js      7  camera, bloom, per-frame visuals, map, radar
  js/ui.js        8  HUD, drawer, ground card, actions, input, tips
  js/save.js      9  autosave / resume
  js/main.js     10  loop and boot
```

Because the scripts share one scope, order matters: a file can *call* functions from later files at runtime, but its top-level code can only use what earlier files have declared.

three.js is pinned to r128 from a CDN. Newer versions drop the `examples/js` post-processing scripts this game uses for bloom, and they change the lighting model. Upgrading would mean moving to ES modules and re-tuning every material.

## Local play

Serve the folder with any static server (for example `python3 -m http.server`) and open `/orbital-guardian/`. Opening `index.html` straight from disk also works in most browsers.
