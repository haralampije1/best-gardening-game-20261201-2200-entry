// World System - Grid, Tiles, Plants, Soil
import { CONFIG, getPlant, getWeather, getSeasonWeatherWeights, getPest } from './config.js';
import { RNG } from './random.js';

export class Tile {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.plant = null;
    this.soilQuality = CONFIG.MAX_SOIL_QUALITY;
    this.water = CONFIG.BASE_WATER_RETENTION;
    this.nutrients = CONFIG.MAX_SOIL_QUALITY;
    this.tilled = false;
    this.pest = null;
    this.pestSeverity = 0;
    this.curedPest = false;
    this.lastWatered = 0;
    this.lastFertilized = 0;
  }

  canPlant() {
    return this.tilled && !this.plant;
  }

  plantSeed(plantId, day) {
    const plantData = getPlant(plantId);
    if (!plantData) return false;
    if (!this.canPlant()) return false;

    this.plant = {
      id: plantId,
      stage: 0,
      maxStages: plantData.growthStages,
      plantedDay: day,
      age: 0,
      watered: false,
      fertilized: false,
      health: 100,
      harvestsRemaining: plantData.harvestCount,
      isPerennial: plantData.perennial || false,
      totalGrowth: 0
    };
    this.water = Math.min(100, this.water + 10);
    this.nutrients = Math.min(100, this.nutrients + 5);
    return true;
  }

  removePlant() {
    const plant = this.plant;
    this.plant = null;
    this.pest = null;
    this.pestSeverity = 0;
    return plant;
  }

  till() {
    if (!this.tilled) {
      this.tilled = true;
      this.soilQuality = Math.min(CONFIG.MAX_SOIL_QUALITY, this.soilQuality + 5);
      return true;
    }
    return false;
  }

  addWater(amount) {
    this.water = Math.min(100, this.water + amount);
    this.lastWatered = Date.now();
  }

  addNutrients(amount) {
    this.nutrients = Math.min(100, this.nutrients + amount);
    this.lastFertilized = Date.now();
  }

  applyWeather(weather, season) {
    this.water = Math.max(0, Math.min(100, this.water + weather.waterChange));
    this.nutrients = Math.max(0, Math.min(100, this.nutrients + weather.nutrientChange));

    // Soil quality slowly decays
    this.soilQuality = Math.max(20, this.soilQuality - CONFIG.SOIL_DECAY_PER_DAY);

    // Pest/disease damage
    if (weather.damageChance && RNG.bool(weather.damageChance)) {
      if (this.plant) {
        this.plant.health = Math.max(0, this.plant.health - 15);
      }
      // Chance to spawn pest
      if (RNG.bool(0.3)) {
        this.spawnRandomPest();
      }
    }

    // Frost damage
    if (weather.coldDamage && this.plant) {
      const plantData = getPlant(this.plant.id);
      if (plantData.seasonBonus.winter < 0.8) {
        this.plant.health = Math.max(0, this.plant.health - 20);
      }
    }
  }

  spawnRandomPest() {
    const pests = Object.keys(CONFIG.PESTS);
    const weights = pests.map(p => getPest(p).spreadChance * 100);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = RNG.float(0, total);
    for (let i = 0; i < pests.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        this.pest = pests[i];
        this.pestSeverity = RNG.int(1, 3);
        break;
      }
    }
  }

  treatPest(treatment) {
    if (!this.pest) return false;
    const pestData = getPest(this.pest);
    if (pestData.treatment === treatment) {
      this.pestSeverity = Math.max(0, this.pestSeverity - 1);
      if (this.pestSeverity === 0) {
        this.pest = null;
        this.curedPest = true;
        return true; // Cured
      }
    }
    return false; // Not cured yet
  }

  tick(day, upgrades = {}) {
    // Natural water/nutrient decay
    this.water = Math.max(0, this.water - 3);
    this.nutrients = Math.max(0, this.nutrients - 2);

    // Auto-water from upgrades
    if (upgrades.autoWater) {
      this.water = Math.min(100, this.water + upgrades.autoWater * 100);
    }

    // Pest spread
    if (this.pest && RNG.bool(getPest(this.pest).spreadChance)) {
      this.pestSeverity = Math.min(5, this.pestSeverity + 1);
    }

    // Pest damage to plant
    if (this.pest && this.plant) {
      const pestData = getPest(this.pest);
      const resistance = upgrades.pestResistance || 0;
      const damage = pestData.damagePerDay * (1 - resistance);
      this.plant.health = Math.max(0, this.plant.health - damage);
    }

    // Plant growth
    if (this.plant) {
      this.growPlant(day, upgrades);
    }

    // Update tile visual state based on water
  }

  growPlant(day, upgrades) {
    const plantData = getPlant(this.plant.id);
    if (!plantData) return;

    this.plant.age++;

    // Calculate growth rate based on conditions
    let growthRate = 1.0;

    // Water factor (0-1)
    const waterFactor = this.water / plantData.waterNeed;
    growthRate *= Math.min(1.5, Math.max(0.2, waterFactor));

    // Nutrient factor
    const nutrientFactor = this.nutrients / plantData.nutrientNeed;
    growthRate *= Math.min(1.3, Math.max(0.3, nutrientFactor));

    // Soil quality factor
    growthRate *= (this.soilQuality / 100) * 0.5 + 0.5;

    // Season bonus
    const season = this.getSeason(day);
    growthRate *= plantData.seasonBonus[season] || 1.0;

    // Health factor
    growthRate *= Math.max(0.1, this.plant.health / 100);

    // Upgrade bonuses
    if (upgrades.nutrientEfficiency) {
      growthRate *= 1 + upgrades.nutrientEfficiency * 0.5;
    }

    this.plant.totalGrowth += growthRate;

    // Check stage progression
    const growthPerStage = plantData.baseGrowthTime / plantData.growthStages;
    const newStage = Math.min(plantData.growthStages - 1,
      Math.floor(this.plant.totalGrowth / growthPerStage));

    if (newStage > this.plant.stage) {
      this.plant.stage = newStage;
      // Small health boost on stage up
      this.plant.health = Math.min(100, this.plant.health + 5);
    }

    // Reset daily flags
    this.plant.watered = false;
    this.plant.fertilized = false;
  }

  canHarvest() {
    return this.plant && this.plant.stage === this.plant.maxStages - 1 && this.plant.harvestsRemaining > 0;
  }

  harvest(upgrades = {}) {
    if (!this.canHarvest()) return null;

    const plantData = getPlant(this.plant.id);
    let yieldCount = plantData.harvestCount;
    const harvestBonus = upgrades.harvestBonus || 0;
    yieldCount = Math.floor(yieldCount * (1 + harvestBonus));

    const produce = {
      plantId: this.plant.id,
      count: yieldCount,
      sellPrice: plantData.sellPrice,
      xpReward: plantData.xpReward,
      producesSeeds: plantData.producesSeeds || false,
      seedYield: plantData.seedYield || 0
    };

    this.plant.harvestsRemaining--;

    if (this.plant.harvestsRemaining <= 0) {
      if (this.plant.isPerennial) {
        // Perennial: reset to stage 1, keep growing
        this.plant.stage = 1;
        this.plant.totalGrowth = plantData.baseGrowthTime / plantData.growthStages;
        this.plant.harvestsRemaining = plantData.harvestCount;
        this.plant.health = 80;
      } else {
        // Annual: remove plant, soil loses quality
        this.removePlant();
        this.soilQuality = Math.max(30, this.soilQuality - 10);
        this.tilled = false;
      }
    } else {
      // Multi-harvest: reset to previous stage
      this.plant.stage = Math.max(1, this.plant.stage - 1);
      this.plant.totalGrowth = (this.plant.stage + 0.5) * (plantData.baseGrowthTime / plantData.growthStages);
    }

    return produce;
  }

  getSeason(day) {
    const seasonIndex = Math.floor((day - 1) / CONFIG.SEASON_DAYS) % 4;
    return ['spring', 'summer', 'autumn', 'winter'][seasonIndex];
  }

  getState() {
    return {
      x: this.x, y: this.y,
      plant: this.plant,
      soilQuality: this.soilQuality,
      water: this.water,
      nutrients: this.nutrients,
      tilled: this.tilled,
      pest: this.pest,
      pestSeverity: this.pestSeverity,
      curedPest: this.curedPest
    };
  }

  setState(state) {
    Object.assign(this, state);
  }
}

export class World {
  constructor(width = CONFIG.GRID_WIDTH, height = CONFIG.GRID_HEIGHT) {
    this.width = width;
    this.height = height;
    this.tiles = [];
    this.day = 1;
    this.season = 'spring';
    this.weather = 'clear';
    this.weatherTimer = 0;
    this.init();
  }

  init() {
    this.tiles = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        this.tiles.push(new Tile(x, y));
      }
    }
    // Till center area for starting player
    const cx = Math.floor(this.width / 2);
    const cy = Math.floor(this.height / 2);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const tile = this.getTile(cx + dx, cy + dy);
        if (tile) tile.till();
      }
    }
  }

  getTile(x, y) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return null;
    return this.tiles[y * this.width + x];
  }

  getTileAtScreen(screenX, screenY, camera) {
    const worldX = screenX + camera.x;
    const worldY = screenY + camera.y;
    const tileX = Math.floor(worldX / CONFIG.TILE_SIZE);
    const tileY = Math.floor(worldY / CONFIG.TILE_SIZE);
    return this.getTile(tileX, tileY);
  }

  tick(upgrades = {}) {
    this.day++;
    this.updateSeason();
    this.updateWeather();
    this.tiles.forEach(tile => tile.tick(this.day, upgrades));
  }

  updateSeason() {
    const seasonIndex = Math.floor((this.day - 1) / CONFIG.SEASON_DAYS) % 4;
    this.season = ['spring', 'summer', 'autumn', 'winter'][seasonIndex];
  }

  updateWeather() {
    const weights = getSeasonWeatherWeights(this.season);
    const weatherTypes = Object.keys(weights);
    const total = weatherTypes.reduce((sum, w) => sum + weights[w], 0);
    let r = RNG.float(0, total);
    for (const w of weatherTypes) {
      r -= weights[w];
      if (r <= 0) {
        this.weather = w;
        break;
      }
    }
    this.weatherTimer = CONFIG.DAY_DURATION;
  }

  applyWeather() {
    const weather = getWeather(this.weather);
    this.tiles.forEach(tile => tile.applyWeather(weather, this.season));
  }

  getState() {
    return {
      width: this.width,
      height: this.height,
      day: this.day,
      season: this.season,
      weather: this.weather,
      weatherTimer: this.weatherTimer,
      tiles: this.tiles.map(t => t.getState())
    };
  }

  setState(state) {
    this.width = state.width;
    this.height = state.height;
    this.day = state.day;
    this.season = state.season;
    this.weather = state.weather;
    this.weatherTimer = state.weatherTimer;
    this.tiles = state.tiles.map(t => {
      const tile = new Tile(t.x, t.y);
      tile.setState(t);
      return tile;
    });
  }
}