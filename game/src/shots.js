// Scene staging for screenshots
import { CONFIG } from './config.js';
import { SeededRandom } from './random.js';
import { World } from './world.js';

/**
 * @param {string} name
 * @param {World} world
 * @param {number} [seed=12345]
 */
export function stageShot(name, world, seed = 12345) {
  const rng = new SeededRandom(seed);

  // Fast-forward world to desired day
  let targetDay = 1;
  let targetSeason = 'spring';

  if (name === 'play') {
    targetDay = 14;
    targetSeason = 'summer';
  } else if (name === 'end') {
    targetDay = 50;
    targetSeason = 'autumn';
  }

  // Advance day counter
  while (world.day < targetDay) {
    world.tick({});
  }
  world.season = targetSeason;

  // Plant seeds for the scene
  const plantLayouts = {
    start: [
      { id: 'carrot', x: 7, y: 5, growth: 0.1 },
      { id: 'carrot', x: 8, y: 5, growth: 0.1 },
      { id: 'tomato', x: 7, y: 6, growth: 0.1 },
      { id: 'sunflower', x: 8, y: 6, growth: 0.1 },
    ],
    play: [
      { id: 'carrot', x: 3, y: 3, growth: 0.9 },
      { id: 'carrot', x: 4, y: 3, growth: 0.8 },
      { id: 'tomato', x: 8, y: 3, growth: 0.7 },
      { id: 'tomato', x: 9, y: 3, growth: 0.6 },
      { id: 'sunflower', x: 12, y: 3, growth: 0.5 },
      { id: 'strawberry', x: 5, y: 7, growth: 0.8 },
      { id: 'strawberry', x: 6, y: 7, growth: 0.7 },
      { id: 'pumpkin', x: 10, y: 7, growth: 0.4 },
    ],
    end: [
      { id: 'carrot', x: 2, y: 2, growth: 1.0 },
      { id: 'tomato', x: 5, y: 2, growth: 1.0 },
      { id: 'sunflower', x: 8, y: 2, growth: 1.0 },
      { id: 'strawberry', x: 11, y: 2, growth: 1.0 },
      { id: 'blueberry', x: 3, y: 6, growth: 1.0 },
      { id: 'blueberry', x: 4, y: 6, growth: 1.0 },
      { id: 'rose', x: 7, y: 6, growth: 1.0 },
      { id: 'rose', x: 8, y: 6, growth: 1.0 },
      { id: 'pumpkin', x: 11, y: 6, growth: 1.0 },
      { id: 'golden_apple', x: 7, y: 10, growth: 1.0 },
    ]
  };

  const layout = plantLayouts[name] || [];
  layout.forEach(p => {
    const tile = world.getTile(p.x, p.y);
    if (tile) {
      tile.till();
      tile.plantSeed(p.id, world.day);
      // Fast-forward plant growth
      if (tile.plant) {
        const plantData = CONFIG.PLANTS[p.id];
        if (plantData) {
          tile.plant.totalGrowth = p.growth * plantData.baseGrowthTime;
          tile.plant.stage = Math.min(plantData.growthStages - 1,
            Math.floor(tile.plant.totalGrowth / (plantData.baseGrowthTime / plantData.growthStages)));
          tile.plant.health = 100;
        }
      }
    }
  });
}

// Read URL params and stage the world
export function stageFromURL(world) {
  if (typeof window !== 'undefined' && window.location.search) {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    const seed = parseInt(params.get('seed') || '12345', 10);
    if (shot) {
      stageShot(shot, world, seed);
    }
  }
}