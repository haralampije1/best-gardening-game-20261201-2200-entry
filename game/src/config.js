// Game Configuration - All constants and data definitions
export const CONFIG = {
  // Canvas & Rendering
  TILE_SIZE: 48,
  GRID_WIDTH: 16,
  GRID_HEIGHT: 12,
  UI_HEIGHT: 80,

  // Time
  DAY_DURATION: 30000, // 30 seconds per day
  SEASON_DAYS: 7,
  TICK_RATE: 1000, // Game logic tick every second

  // Starting Resources
  STARTING_GOLD: 100,
  STARTING_SEEDS: { carrot: 5, tomato: 3, sunflower: 2 },

  // Soil
  MAX_SOIL_QUALITY: 100,
  SOIL_DECAY_PER_DAY: 2,
  BASE_WATER_RETENTION: 50,

  // Experience & Leveling
  BASE_XP_PER_LEVEL: 100,
  XP_MULTIPLIER: 1.5,
  MAX_LEVEL: 50,

  // Plant Definitions
  PLANTS: {
    carrot: {
      name: 'Carrot',
      icon: '🥕',
      tier: 'common',
      seedCost: 5,
      sellPrice: 12,
      growthStages: 4,
      baseGrowthTime: 3, // days
      waterNeed: 30,
      nutrientNeed: 20,
      seasonBonus: { spring: 1.2, summer: 1.0, autumn: 1.1, winter: 0.7 },
      xpReward: 15,
      description: 'Fast-growing root vegetable. Perfect for beginners.',
      unlockLevel: 1,
      color: '#ff6b35',
      harvestCount: 1
    },
    tomato: {
      name: 'Tomato',
      icon: '🍅',
      tier: 'common',
      seedCost: 8,
      sellPrice: 20,
      growthStages: 5,
      baseGrowthTime: 5,
      waterNeed: 45,
      nutrientNeed: 35,
      seasonBonus: { spring: 1.1, summer: 1.3, autumn: 0.9, winter: 0.5 },
      xpReward: 25,
      description: 'Juicy fruit that loves summer sun. High yield.',
      unlockLevel: 2,
      color: '#e74c3c',
      harvestCount: 3
    },
    sunflower: {
      name: 'Sunflower',
      icon: '🌻',
      tier: 'uncommon',
      seedCost: 15,
      sellPrice: 35,
      growthStages: 6,
      baseGrowthTime: 7,
      waterNeed: 40,
      nutrientNeed: 30,
      seasonBonus: { spring: 1.0, summer: 1.4, autumn: 0.8, winter: 0.4 },
      xpReward: 40,
      description: 'Tall and majestic. Produces seeds for replanting.',
      unlockLevel: 4,
      color: '#f39c12',
      harvestCount: 1,
      producesSeeds: true,
      seedYield: 2
    },
    strawberry: {
      name: 'Strawberry',
      icon: '🍓',
      tier: 'uncommon',
      seedCost: 25,
      sellPrice: 45,
      growthStages: 5,
      baseGrowthTime: 6,
      waterNeed: 50,
      nutrientNeed: 40,
      seasonBonus: { spring: 1.3, summer: 1.1, autumn: 0.7, winter: 0.5 },
      xpReward: 50,
      description: 'Sweet berries with multiple harvests per plant.',
      unlockLevel: 6,
      color: '#e91e63',
      harvestCount: 4
    },
    pumpkin: {
      name: 'Pumpkin',
      icon: '🎃',
      tier: 'rare',
      seedCost: 50,
      sellPrice: 100,
      growthStages: 7,
      baseGrowthTime: 10,
      waterNeed: 60,
      nutrientNeed: 55,
      seasonBonus: { spring: 0.8, summer: 1.0, autumn: 1.5, winter: 0.3 },
      xpReward: 80,
      description: 'Massive autumn crop. Great for festivals.',
      unlockLevel: 10,
      color: '#ff8c00',
      harvestCount: 1
    },
    blueberry: {
      name: 'Blueberry Bush',
      icon: '🫐',
      tier: 'rare',
      seedCost: 75,
      sellPrice: 60,
      growthStages: 6,
      baseGrowthTime: 8,
      waterNeed: 55,
      nutrientNeed: 45,
      seasonBonus: { spring: 1.0, summer: 1.3, autumn: 1.1, winter: 0.6 },
      xpReward: 100,
      description: 'Perennial bush. Harvests for many seasons.',
      unlockLevel: 12,
      color: '#3f51b5',
      harvestCount: 5,
      perennial: true
    },
    rose: {
      name: 'Rose',
      icon: '🌹',
      tier: 'epic',
      seedCost: 150,
      sellPrice: 200,
      growthStages: 8,
      baseGrowthTime: 12,
      waterNeed: 50,
      nutrientNeed: 60,
      seasonBonus: { spring: 1.4, summer: 1.2, autumn: 0.9, winter: 0.5 },
      xpReward: 150,
      description: 'Elegant flower. High value, multiple blooms.',
      unlockLevel: 18,
      color: '#c62828',
      harvestCount: 6,
      perennial: true
    },
    golden_apple: {
      name: 'Golden Apple Tree',
      icon: '🍎',
      tier: 'legendary',
      seedCost: 500,
      sellPrice: 800,
      growthStages: 10,
      baseGrowthTime: 20,
      waterNeed: 70,
      nutrientNeed: 80,
      seasonBonus: { spring: 1.2, summer: 1.1, autumn: 1.3, winter: 0.8 },
      xpReward: 500,
      description: 'Mythical tree bearing golden fruit. The ultimate prize.',
      unlockLevel: 30,
      color: '#ffd700',
      harvestCount: 8,
      perennial: true,
      producesSeeds: true,
      seedYield: 1
    }
  },

  // Tool Definitions
  TOOLS: {
    select: { name: 'Select', icon: '👆', description: 'Select and inspect plants' },
    shovel: { name: 'Shovel', icon: '🔧', description: 'Remove plants, till soil', cost: 0 },
    water: { name: 'Water Can', icon: '💧', description: 'Water plants', cost: 1, waterAmount: 25 },
    fertilize: { name: 'Fertilizer', icon: '🌿', description: 'Add nutrients to soil', cost: 3, nutrientAmount: 20 },
    harvest: { name: 'Harvest', icon: '🧺', description: 'Harvest ripe produce', cost: 0 }
  },

  // Upgrade Definitions
  UPGRADES: {
    soil_quality_1: { name: 'Rich Soil I', icon: '🌱', cost: 200, effect: { soilQualityBonus: 10 }, maxLevel: 3, desc: '+10% base soil quality' },
    soil_quality_2: { name: 'Rich Soil II', icon: '🌿', cost: 500, effect: { soilQualityBonus: 15 }, maxLevel: 3, desc: '+15% base soil quality', requires: 'soil_quality_1' },
    soil_quality_3: { name: 'Rich Soil III', icon: '🌳', cost: 1200, effect: { soilQualityBonus: 20 }, maxLevel: 3, desc: '+20% base soil quality', requires: 'soil_quality_2' },
    water_retention_1: { name: 'Irrigation I', icon: '💧', cost: 150, effect: { waterRetention: 15 }, maxLevel: 3, desc: '+15% water retention' },
    water_retention_2: { name: 'Irrigation II', icon: '💦', cost: 400, effect: { waterRetention: 20 }, maxLevel: 3, desc: '+20% water retention', requires: 'water_retention_1' },
    water_retention_3: { name: 'Irrigation III', icon: '🌊', cost: 1000, effect: { waterRetention: 25 }, maxLevel: 3, desc: '+25% water retention', requires: 'water_retention_2' },
    nutrient_efficiency_1: { name: 'Compost I', icon: '🍂', cost: 180, effect: { nutrientEfficiency: 0.15 }, maxLevel: 3, desc: '15% less fertilizer needed' },
    nutrient_efficiency_2: { name: 'Compost II', icon: '♻️', cost: 450, effect: { nutrientEfficiency: 0.25 }, maxLevel: 3, desc: '25% less fertilizer needed', requires: 'nutrient_efficiency_1' },
    nutrient_efficiency_3: { name: 'Compost III', icon: '💎', cost: 1100, effect: { nutrientEfficiency: 0.35 }, maxLevel: 3, desc: '35% less fertilizer needed', requires: 'nutrient_efficiency_2' },
    seed_discount_1: { name: 'Bulk Seeds I', icon: '🌰', cost: 300, effect: { seedDiscount: 0.1 }, maxLevel: 3, desc: '10% cheaper seeds' },
    seed_discount_2: { name: 'Bulk Seeds II', icon: '📦', cost: 800, effect: { seedDiscount: 0.2 }, maxLevel: 3, desc: '20% cheaper seeds', requires: 'seed_discount_1' },
    seed_discount_3: { name: 'Bulk Seeds III', icon: '🏪', cost: 2000, effect: { seedDiscount: 0.3 }, maxLevel: 3, desc: '30% cheaper seeds', requires: 'seed_discount_2' },
    harvest_bonus_1: { name: 'Green Thumb I', icon: '👍', cost: 400, effect: { harvestBonus: 0.25 }, maxLevel: 3, desc: '+25% harvest yield' },
    harvest_bonus_2: { name: 'Green Thumb II', icon: '🌟', cost: 1000, effect: { harvestBonus: 0.5 }, maxLevel: 3, desc: '+50% harvest yield', requires: 'harvest_bonus_1' },
    harvest_bonus_3: { name: 'Master Gardener', icon: '👑', cost: 2500, effect: { harvestBonus: 1.0 }, maxLevel: 3, desc: 'Double harvest yield', requires: 'harvest_bonus_2' },
    auto_water_1: { name: 'Sprinklers I', icon: '🚿', cost: 600, effect: { autoWater: 0.1 }, maxLevel: 2, desc: '10% daily auto-water', unlockLevel: 8 },
    auto_water_2: { name: 'Sprinklers II', icon: '⛲', cost: 1500, effect: { autoWater: 0.25 }, maxLevel: 2, desc: '25% daily auto-water', requires: 'auto_water_1', unlockLevel: 15 },
    pest_resistance_1: { name: 'Companion Planting', icon: '🐛', cost: 350, effect: { pestResistance: 0.3 }, maxLevel: 2, desc: '30% pest resistance', unlockLevel: 5 },
    pest_resistance_2: { name: 'Organic Pesticides', icon: '🛡️', cost: 900, effect: { pestResistance: 0.6 }, maxLevel: 2, desc: '60% pest resistance', requires: 'pest_resistance_1', unlockLevel: 12 },
    season_extension_1: { name: 'Cold Frames', icon: '🏠', cost: 500, effect: { seasonExtension: 1 }, maxLevel: 2, desc: '+1 day per season', unlockLevel: 7 },
    season_extension_2: { name: 'Greenhouse', icon: '🏭', cost: 1300, effect: { seasonExtension: 2 }, maxLevel: 2, desc: '+2 days per season', requires: 'season_extension_1', unlockLevel: 14 },
    xp_boost_1: { name: 'Gardening Books', icon: '📚', cost: 250, effect: { xpBoost: 0.2 }, maxLevel: 3, desc: '+20% XP gain' },
    xp_boost_2: { name: 'Master Classes', icon: '🎓', cost: 700, effect: { xpBoost: 0.4 }, maxLevel: 3, desc: '+40% XP gain', requires: 'xp_boost_1' },
    xp_boost_3: { name: 'Legendary Knowledge', icon: '🧠', cost: 1800, effect: { xpBoost: 0.6 }, maxLevel: 3, desc: '+60% XP gain', requires: 'xp_boost_2' },
    gold_bonus_1: { name: 'Market Access I', icon: '🏪', cost: 300, effect: { goldBonus: 0.15 }, maxLevel: 3, desc: '+15% sell prices' },
    gold_bonus_2: { name: 'Market Access II', icon: '🏬', cost: 800, effect: { goldBonus: 0.3 }, maxLevel: 3, desc: '+30% sell prices', requires: 'gold_bonus_1' },
    gold_bonus_3: { name: 'Trade Empire', icon: '🌍', cost: 2000, effect: { goldBonus: 0.5 }, maxLevel: 3, desc: '+50% sell prices', requires: 'gold_bonus_2' }
  },

  // Weather Types
  WEATHER: {
    clear: { name: 'Clear', icon: '☀️', waterChange: -5, nutrientChange: -2, desc: 'Sunny day. Plants lose water.' },
    cloudy: { name: 'Cloudy', icon: '☁️', waterChange: -2, nutrientChange: -1, desc: 'Overcast. Less water loss.' },
    light_rain: { name: 'Light Rain', icon: '🌦️', waterChange: 15, nutrientChange: 2, desc: 'Gentle rain waters plants.' },
    heavy_rain: { name: 'Heavy Rain', icon: '🌧️', waterChange: 35, nutrientChange: 5, desc: 'Heavy downpour. Great for water!' },
    storm: { name: 'Storm', icon: '⛈️', waterChange: 40, nutrientChange: 8, damageChance: 0.15, desc: 'Dangerous! May damage plants.' },
    drought: { name: 'Drought', icon: '🏜️', waterChange: -15, nutrientChange: -5, desc: 'Heat wave! Plants thirsty.' },
    frost: { name: 'Frost', icon: '❄️', waterChange: -5, nutrientChange: -3, damageChance: 0.2, coldDamage: true, desc: 'Freezing! Cold-sensitive plants hurt.' }
  },

  // Season Weather Weights
  SEASON_WEATHER: {
    spring: { clear: 30, cloudy: 25, light_rain: 30, heavy_rain: 10, storm: 5, drought: 0, frost: 0 },
    summer: { clear: 35, cloudy: 20, light_rain: 15, heavy_rain: 10, storm: 15, drought: 5, frost: 0 },
    autumn: { clear: 25, cloudy: 30, light_rain: 20, heavy_rain: 15, storm: 5, drought: 0, frost: 5 },
    winter: { clear: 20, cloudy: 30, light_rain: 5, heavy_rain: 5, storm: 5, drought: 0, frost: 35 }
  },

  // Pests & Diseases
  PESTS: {
    aphids: { name: 'Aphids', icon: '🐜', damagePerDay: 5, spreadChance: 0.15, treatment: 'fertilize', desc: 'Tiny sap-sucking insects' },
    slugs: { name: 'Slugs', icon: '🐌', damagePerDay: 8, spreadChance: 0.1, treatment: 'water', desc: 'Night feeders, love moisture' },
    beetles: { name: 'Beetles', icon: '🪲', damagePerDay: 12, spreadChance: 0.08, treatment: 'fertilize', desc: 'Chew through leaves rapidly' },
    fungus: { name: 'Fungus', icon: '🍄', damagePerDay: 10, spreadChance: 0.2, treatment: 'water', desc: 'Spreads in wet conditions' },
    blight: { name: 'Blight', icon: '☠️', damagePerDay: 20, spreadChance: 0.25, treatment: 'fertilize', desc: 'Devastating plant disease' }
  },

  // Achievements
  ACHIEVEMENTS: {
    first_plant: { name: 'First Steps', icon: '🌱', desc: 'Plant your first seed', xp: 50 },
    first_harvest: { name: 'First Harvest', icon: '🧺', desc: 'Harvest your first crop', xp: 100 },
    master_gardener: { name: 'Master Gardener', icon: '👑', desc: 'Reach level 10', xp: 500 },
    legendary_farmer: { name: 'Legendary Farmer', icon: '🏆', desc: 'Reach level 30', xp: 2000 },
    golden_touch: { name: 'Golden Touch', icon: '🍎', desc: 'Grow a Golden Apple', xp: 1000 },
    rich_soil: { name: 'Rich Soil', icon: '💰', desc: 'Accumulate 10,000 gold', xp: 500 },
    collector: { name: 'Collector', icon: '📚', desc: 'Unlock all plant types', xp: 1000 },
    perfectionist: { name: 'Perfectionist', icon: '💎', desc: 'Max all upgrades', xp: 2000 },
    survivor: { name: 'Survivor', icon: '🛡️', desc: 'Save a plant from blight', xp: 300 },
    seed_hoarder: { name: 'Seed Hoarder', icon: '🌰', desc: 'Own 100+ seeds at once', xp: 200 }
  },

  // Colors for rendering
  COLORS: {
    bg: '#1a1a2e',
    soil: '#3d2817',
    soilWet: '#2d1f12',
    soilDry: '#4a3520',
    grass: '#1a3a1a',
    water: '#1a3a5a',
    ui: '#141423',
    uiBorder: '#3a3a5a',
    text: '#e8e8f0',
    textDim: '#a8a8c8',
    gold: '#ffd700',
    goldDark: '#b89600',
    green: '#4ade80',
    red: '#ef4444',
    blue: '#60a5fa',
    purple: '#a855f7',
    orange: '#fb923c',
    white: '#ffffff',
    black: '#000000'
  },

  // Particle Settings
  PARTICLES: {
    maxCount: 200,
    types: {
      water: { color: '#60a5fa', size: [3, 6], life: [300, 600], gravity: 0.3 },
      fertilizer: { color: '#84cc16', size: [2, 5], life: [400, 800], gravity: 0.2 },
      harvest: { color: '#ffd700', size: [4, 8], life: [500, 1000], gravity: 0.4 },
      xp: { color: '#a855f7', size: [3, 7], life: [600, 1200], gravity: 0.1 },
      levelup: { color: '#ffd700', size: [6, 12], life: [1000, 2000], gravity: 0.05 },
      pest: { color: '#ef4444', size: [2, 4], life: [200, 400], gravity: 0.1 },
      seed: { color: '#f39c12', size: [3, 6], life: [400, 800], gravity: 0.3 }
    }
  }
};

// Helper functions
export function getPlant(id) {
  return CONFIG.PLANTS[id];
}

export function getAllPlants() {
  return Object.entries(CONFIG.PLANTS).map(([id, data]) => ({ id, ...data }));
}

export function getUnlockedPlants(level) {
  return getAllPlants().filter(p => p.unlockLevel <= level);
}

export function getUpgrade(id) {
  return CONFIG.UPGRADES[id];
}

export function getAllUpgrades() {
  return Object.entries(CONFIG.UPGRADES).map(([id, data]) => ({ id, ...data }));
}

export function getWeather(type) {
  return CONFIG.WEATHER[type];
}

export function getSeasonWeatherWeights(season) {
  return CONFIG.SEASON_WEATHER[season] || CONFIG.SEASON_WEATHER.spring;
}

export function getPest(type) {
  return CONFIG.PESTS[type];
}

export function getAchievement(id) {
  return CONFIG.ACHIEVEMENTS[id];
}