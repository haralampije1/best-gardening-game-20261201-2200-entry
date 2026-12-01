// Main Game Entry Point
import { CONFIG, getPlant, getAllPlants, getAllUpgrades, getUpgrade, getWeather, getAchievement } from './config.js';
import { RNG, hashSeed } from './random.js';
import { InputManager } from './input.js';
import { World, Tile } from './world.js';
import { Renderer, ParticleSystem } from './render.js';
import { stageFromURL } from './shots.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');

    // Core systems
    this.input = new InputManager(this.canvas);
    this.world = new World();
    this.renderer = new Renderer(this.canvas, this.world);

    // Stage from URL params (for screenshots)
    stageFromURL(this.world);

    // Game state
    this.gold = CONFIG.STARTING_GOLD;
    this.xp = 0;
    this.level = 1;
    this.xpToNext = CONFIG.BASE_XP_PER_LEVEL;

    // Seeds inventory
    this.seeds = { ...CONFIG.STARTING_SEEDS };

    // Upgrades
    this.upgrades = {};
    this.upgradeLevels = {};

    // Achievements
    this.achievements = {};

    // UI State
    this.currentTool = 'select';
    this.selectedTile = null;
    this.hoveredTile = null;
    this.showPlantPanel = false;
    this.showSeedPanel = false;
    this.showUpgradePanel = false;
    this.showMenu = true;
    this.showSavePanel = false;
    this.showHelpPanel = false;
    this.showSettingsPanel = false;
    this.saveMode = 'load'; // 'load' or 'save'

    // Messages
    this.messages = [];

    // Auto-save
    this.autoSaveTimer = 0;
    this.autoSaveInterval = 30000;

    // Settings
    this.settings = {
      quality: 'high',
      particles: 'medium',
      sound: true,
      music: true,
      autoSave: 30
    };

    // Game loop
    this.lastTime = 0;
    this.running = false;
    this.paused = false;

    // Version for save compatibility
    this.saveVersion = 1;

    this.init();
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Load settings
    this.loadSettings();

    // Apply settings
    this.renderer.setQuality(this.settings.quality);

    // Try to load auto-save on startup
    this.tryLoadAutoSave();

    // Bind UI events
    this.bindUI();

    // Start game loop
    this.running = true;
    requestAnimationFrame((time) => this.gameLoop(time));
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.canvas.width = width;
    this.canvas.height = height;
    this.renderer.resize(width, height);
  }

  bindUI() {
    // Tool buttons
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.setTool(btn.dataset.tool);
      });
    });

    // Menu buttons
    document.getElementById('btn-new').addEventListener('click', () => this.newGame());
    document.getElementById('btn-load').addEventListener('click', () => this.openSavePanel('load'));
    document.getElementById('btn-settings').addEventListener('click', () => this.openSettings());
    document.getElementById('btn-help').addEventListener('click', () => this.openHelp());
    document.getElementById('btn-quit').addEventListener('click', () => window.close());

    // Save panel
    document.getElementById('btn-back-menu').addEventListener('click', () => this.closeSavePanel());
    document.getElementById('btn-help-back').addEventListener('click', () => this.closeHelp());
    document.getElementById('btn-settings-back').addEventListener('click', () => this.closeSettings());

    // Settings
    document.getElementById('setting-quality').addEventListener('change', (e) => {
      this.settings.quality = e.target.value;
      this.renderer.setQuality(this.settings.quality);
      this.saveSettings();
    });
    document.getElementById('setting-particles').addEventListener('change', (e) => {
      this.settings.particles = e.target.value;
      this.saveSettings();
    });
    document.getElementById('setting-sound').addEventListener('change', (e) => {
      this.settings.sound = e.target.checked;
      this.saveSettings();
    });
    document.getElementById('setting-music').addEventListener('change', (e) => {
      this.settings.music = e.target.checked;
      this.saveSettings();
    });
    document.getElementById('setting-autosave').addEventListener('input', (e) => {
      this.settings.autoSave = parseInt(e.target.value);
      document.getElementById('autosave-value').textContent = `${this.settings.autoSave}s`;
      this.autoSaveInterval = this.settings.autoSave * 1000;
      this.saveSettings();
    });

    // Canvas click for tile interaction
    this.canvas.addEventListener('click', (e) => {
      if (this.showMenu || this.showSavePanel || this.showHelpPanel || this.showSettingsPanel) return;
      this.handleCanvasClick(e);
    });

    // Right click for context
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.showMenu || this.showSavePanel || this.showHelpPanel || this.showSettingsPanel) return;
      this.setTool('select');
    });
  }

  setTool(tool) {
    this.currentTool = tool;
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });
    this.addMessage(`Tool: ${CONFIG.TOOLS[tool].name}`, 'info');
  }

  handleCanvasClick(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const tile = this.renderer.getTileAtScreen(x, y);
    if (!tile) return;

    this.selectedTile = tile;

    switch (this.currentTool) {
      case 'select':
        this.inspectTile(tile);
        break;
      case 'shovel':
        this.useShovel(tile);
        break;
      case 'water':
        this.useWater(tile);
        break;
      case 'fertilize':
        this.useFertilize(tile);
        break;
      case 'harvest':
        this.useHarvest(tile);
        break;
      case 'seeds':
        this.toggleSeedPanel();
        break;
      case 'upgrade':
        this.toggleUpgradePanel();
        break;
    }
  }

  inspectTile(tile) {
    if (tile.plant) {
      const plantData = getPlant(tile.plant.id);
      this.addMessage(`${plantData.icon} ${plantData.name} - Stage ${tile.plant.stage + 1}/${plantData.growthStages} - Health: ${Math.round(tile.plant.health)}%`, 'info');
    } else if (tile.tilled) {
      this.addMessage(`Tilled soil - Quality: ${Math.round(tile.soilQuality)}% - Water: ${Math.round(tile.water)}% - Nutrients: ${Math.round(tile.nutrients)}%`, 'info');
    } else {
      this.addMessage('Until soil with Shovel to plant', 'info');
    }
  }

  useShovel(tile) {
    if (tile.plant) {
      const plantData = getPlant(tile.plant.id);
      tile.removePlant();
      this.addMessage(`Removed ${plantData.icon} ${plantData.name}`, 'warning');
      this.renderer.particles.emitBurst(
        tile.x * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
        tile.y * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
        'pest', 8
      );
    } else if (!tile.tilled) {
      tile.till();
      this.addMessage('Soil tilled! Ready for planting.', 'info');
      this.renderer.particles.emitBurst(
        tile.x * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
        tile.y * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE,
        'water', 10
      );
      this.gainXP(5);
    } else {
      this.addMessage('Already tilled. Plant a seed!', 'info');
    }
  }

  useWater(tile) {
    if (!tile.tilled) {
      this.addMessage('Till soil first!', 'warning');
      return;
    }
    const cost = CONFIG.TOOLS.water.cost;
    if (this.gold < cost) {
      this.addMessage(`Not enough gold! Need ${cost}`, 'error');
      return;
    }
    this.gold -= cost;
    tile.addWater(CONFIG.TOOLS.water.waterAmount);
    if (tile.plant) tile.plant.watered = true;
    this.addMessage(`Watered! (${cost} gold)`, 'info');
    this.renderer.particles.emitBurst(
      tile.x * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
      tile.y * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
      'water', 12
    );
    this.updateHUD();
  }

  useFertilize(tile) {
    if (!tile.tilled) {
      this.addMessage('Till soil first!', 'warning');
      return;
    }
    const cost = CONFIG.TOOLS.fertilize.cost;
    if (this.gold < cost) {
      this.addMessage(`Not enough gold! Need ${cost}`, 'error');
      return;
    }
    this.gold -= cost;
    const nutrientAmount = CONFIG.TOOLS.fertilize.nutrientAmount;
    const efficiency = this.getUpgradeEffect('nutrientEfficiency') || 0;
    tile.addNutrients(nutrientAmount * (1 + efficiency));
    if (tile.plant) tile.plant.fertilized = true;
    this.addMessage(`Fertilized! (${cost} gold)`, 'info');
    this.renderer.particles.emitBurst(
      tile.x * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
      tile.y * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
      'fertilize', 12
    );
    this.updateHUD();
  }

  useHarvest(tile) {
    if (!tile.canHarvest()) {
      this.addMessage('Nothing to harvest yet!', 'warning');
      return;
    }

    const produce = tile.harvest(this.getAllUpgradeEffects());
    if (!produce) return;

    const plantData = getPlant(produce.plantId);
    const goldBonus = this.getUpgradeEffect('goldBonus') || 0;
    const sellPrice = Math.floor(produce.sellPrice * (1 + goldBonus));
    const totalGold = sellPrice * produce.count;
    const xpBonus = this.getUpgradeEffect('xpBoost') || 0;
    const totalXP = Math.floor(produce.xpReward * produce.count * (1 + xpBonus));

    this.gold += totalGold;
    this.gainXP(totalXP);

    this.addMessage(`Harvested ${produce.count}x ${plantData.icon} ${plantData.name}! +${totalGold} gold, +${totalXP} XP`, 'info');

    this.renderer.particles.emitBurst(
      tile.x * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
      tile.y * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
      'harvest', 15
    );
    this.renderer.particles.emitBurst(
      tile.x * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
      tile.y * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
      'xp', 10
    );

    // Check for seed production
    if (produce.producesSeeds && produce.seedYield > 0) {
      const seedCount = produce.seedYield * produce.count;
      this.seeds[produce.plantId] = (this.seeds[produce.plantId] || 0) + seedCount;
      this.addMessage(`Got ${seedCount}x ${plantData.icon} seeds!`, 'info');
      this.renderer.particles.emitBurst(
        tile.x * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
        tile.y * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
        'seed', 8
      );
    }

    // Check achievements
    this.checkAchievement('first_harvest');

    this.updateHUD();
    this.updateSeedPanel();
  }

  plantSeed(tile, plantId) {
    if (!tile.canPlant()) {
      this.addMessage('Cannot plant here!', 'warning');
      return false;
    }

    const plantData = getPlant(plantId);
    if (!plantData) return false;

    const seedDiscount = this.getUpgradeEffect('seedDiscount') || 0;
    const cost = Math.floor(plantData.seedCost * (1 - seedDiscount));

    if ((this.seeds[plantId] || 0) > 0) {
      // Use owned seed
      this.seeds[plantId]--;
    } else if (this.gold >= cost) {
      // Buy seed
      this.gold -= cost;
    } else {
      this.addMessage(`Need ${cost} gold or owned seed!`, 'error');
      return false;
    }

    if (tile.plantSeed(plantId, this.world.day)) {
      this.addMessage(`Planted ${plantData.icon} ${plantData.name}!`, 'info');
      this.renderer.particles.emitBurst(
        tile.x * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
        tile.y * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE,
        'seed', 8
      );
      this.gainXP(10);
      this.checkAchievement('first_plant');
      this.updateHUD();
      this.updateSeedPanel();
      return true;
    }
    return false;
  }

  toggleSeedPanel() {
    this.showSeedPanel = !this.showSeedPanel;
    this.showPlantPanel = false;
    this.showUpgradePanel = false;
    if (this.showSeedPanel) this.updateSeedPanel();
  }

  togglePlantPanel() {
    this.showPlantPanel = !this.showPlantPanel;
    this.showSeedPanel = false;
    this.showUpgradePanel = false;
    if (this.showPlantPanel) this.updatePlantPanel();
  }

  toggleUpgradePanel() {
    this.showUpgradePanel = !this.showUpgradePanel;
    this.showSeedPanel = false;
    this.showPlantPanel = false;
    if (this.showUpgradePanel) this.updateUpgradePanel();
  }

  updateSeedPanel() {
    const container = document.getElementById('seed-list');
    const unlockedPlants = getAllPlants().filter(p => p.unlockLevel <= this.level);

    container.innerHTML = unlockedPlants.map(plant => {
      const owned = this.seeds[plant.id] || 0;
      const seedDiscount = this.getUpgradeEffect('seedDiscount') || 0;
      const cost = Math.floor(plant.seedCost * (1 - seedDiscount));
      const canAfford = this.gold >= cost || owned > 0;

      return `
        <div class="seed-slot ${owned === 0 && !canAfford ? 'empty' : ''}" data-plant="${plant.id}" style="cursor: ${canAfford ? 'pointer' : 'not-allowed'};">
          <span class="seed-icon">${plant.icon}</span>
          <div class="seed-info">
            <div class="seed-name">${plant.name}</div>
            <div class="seed-count">Owned: ${owned} | Cost: ${cost}💰 ${owned > 0 ? '(Free)' : ''}</div>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.seed-slot').forEach(slot => {
      slot.addEventListener('click', () => {
        const plantId = slot.dataset.plant;
        if (this.selectedTile) {
          this.plantSeed(this.selectedTile, plantId);
        }
      });
    });
  }

  updatePlantPanel() {
    const container = document.getElementById('plant-list');
    const plants = getAllPlants();

    container.innerHTML = plants.map(plant => {
      const unlocked = plant.unlockLevel <= this.level;
      return `
        <div class="plant-type ${unlocked ? '' : 'locked'}" style="opacity: ${unlocked ? 1 : 0.5};">
          <div class="plant-type-header">
            <span class="plant-name">${plant.icon} ${plant.name}</span>
            <span class="plant-tier ${plant.tier}">${plant.tier.toUpperCase()}</span>
          </div>
          <div class="plant-desc">${plant.description}</div>
          <div class="plant-stats">
            <div class="plant-stat"><span class="plant-stat-label">Growth</span><span class="plant-stat-value">${plant.baseGrowthTime}d / ${plant.growthStages} stages</span></div>
            <div class="plant-stat"><span class="plant-stat-label">Water</span><span class="plant-stat-value">${plant.waterNeed}</span></div>
            <div class="plant-stat"><span class="plant-stat-label">Nutrients</span><span class="plant-stat-value">${plant.nutrients}</span></div>
            <div class="plant-stat"><span class="plant-stat-label">Sell</span><span class="plant-stat-value">${plant.sellPrice}💰 x${plant.harvestCount}</span></div>
            <div class="plant-stat"><span class="plant-stat-label">XP</span><span class="plant-stat-value">${plant.xpReward}</span></div>
            <div class="plant-stat"><span class="plant-stat-label">Unlock</span><span class="plant-stat-value">Level ${plant.unlockLevel}</span></div>
            ${plant.perennial ? '<div class="plant-stat"><span class="plant-stat-label">Type</span><span class="plant-stat-value" style="color:#4ade80">Perennial</span></div>' : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  updateUpgradePanel() {
    // Create upgrade panel dynamically
    if (!document.getElementById('upgrade-panel')) {
      const panel = document.createElement('div');
      panel.id = 'upgrade-panel';
      panel.className = 'panel';
      panel.style.cssText = 'position:absolute;top:60px;left:50%;transform:translateX(-50%);width:400px;max-height:400px;overflow-y:auto;z-index:10;display:none;';
      document.getElementById('ui').appendChild(panel);
    }
    const panel = document.getElementById('upgrade-panel');
    panel.style.display = this.showUpgradePanel ? 'block' : 'none';
    if (!this.showUpgradePanel) return;

    const upgrades = getAllUpgrades();
    const categories = {};
    upgrades.forEach(upg => {
      const cat = upg.id.split('_')[0];
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push(upg);
    });

    let html = '<div style="font-weight:600;color:#ffd700;margin-bottom:8px;border-bottom:1px solid #3a3a5a;padding-bottom:6px;display:flex;justify-content:space-between;">Upgrades <span id="upgrade-gold">💰 ' + this.gold + '</span></div>';
    for (const [cat, upgs] of Object.entries(categories)) {
      html += `<div style="margin-bottom:12px;"><div style="color:#fbbf24;font-size:11px;font-weight:600;margin-bottom:4px;text-transform:uppercase;">${cat}</div>`;
      upgs.forEach(upg => {
        const currentLevel = this.upgradeLevels[upg.id] || 0;
        const maxLevel = upg.maxLevel;
        const canAfford = this.gold >= upg.cost && currentLevel < maxLevel;
        const requires = upg.requires ? (this.upgradeLevels[upg.requires] >= maxLevel) : true;
        const unlocked = requires && (upg.unlockLevel || 1) <= this.level;

        html += `
          <div class="upgrade-item" style="border:1px solid ${canAfford && unlocked ? '#4ade80' : '#3a3a5a'};border-radius:6px;padding:8px;margin-bottom:6px;background:rgba(25,25,45,0.9);opacity:${unlocked ? 1 : 0.5};">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div>
                <span style="font-weight:600;color:${canAfford && unlocked ? '#4ade80' : '#ffd700'};">${upg.icon} ${upg.name}</span>
                <span style="font-size:10px;color:#8888a8;margin-left:8px;">Lv.${currentLevel}/${maxLevel}</span>
              </div>
              <span style="color:#ffd700;font-weight:600;">${upg.cost}💰</span>
            </div>
            <div style="font-size:11px;color:#a8a8c8;margin-top:4px;">${upg.desc}</div>
            <div style="display:flex;gap:4px;margin-top:6px;">
              ${Array.from({length: maxLevel}, (_, i) => `<div style="width:20px;height:6px;border-radius:3px;background:${i < currentLevel ? '#4ade80' : '#3a3a5a'};border:1px solid ${i < currentLevel ? '#2a7a2a' : '#1a1a3a'};"></div>`).join('')}
            </div>
          </div>
        `;
      });
      html += '</div>';
    }
    panel.innerHTML = html;

    panel.querySelectorAll('.upgrade-item').forEach((item, idx) => {
      const upg = upgrades[idx];
      if (!upg) return;
      item.style.cursor = (this.gold >= upg.cost && (this.upgradeLevels[upg.id] || 0) < upg.maxLevel && upg.unlockLevel <= this.level) ? 'pointer' : 'not-allowed';
      item.addEventListener('click', () => this.buyUpgrade(upg.id));
    });
  }

  buyUpgrade(upgradeId) {
    const upgrade = getUpgrade(upgradeId);
    if (!upgrade) return;

    const currentLevel = this.upgradeLevels[upgradeId] || 0;
    if (currentLevel >= upgrade.maxLevel) return;
    if (this.gold < upgrade.cost) {
      this.addMessage('Not enough gold!', 'error');
      return;
    }
    if ((upgrade.unlockLevel || 1) > this.level) {
      this.addMessage(`Requires level ${upgrade.unlockLevel}!`, 'error');
      return;
    }
    if (upgrade.requires && (this.upgradeLevels[upgrade.requires] || 0) < getUpgrade(upgrade.requires).maxLevel) {
      this.addMessage(`Requires ${getUpgrade(upgrade.requires).name} maxed!`, 'error');
      return;
    }

    this.gold -= upgrade.cost;
    this.upgradeLevels[upgradeId] = currentLevel + 1;
    this.applyUpgradeEffects();
    this.addMessage(`Upgraded ${upgrade.icon} ${upgrade.name} to level ${currentLevel + 1}!`, 'info');
    this.updateHUD();
    this.updateUpgradePanel();
    this.checkAchievement('perfectionist');
  }

  applyUpgradeEffects() {
    this.upgrades = {};
    for (const [id, level] of Object.entries(this.upgradeLevels)) {
      const upgrade = getUpgrade(id);
      if (!upgrade) continue;
      for (let i = 1; i <= level; i++) {
        const effect = upgrade.effect;
        for (const [key, value] of Object.entries(effect)) {
          if (!this.upgrades[key]) this.upgrades[key] = 0;
          this.upgrades[key] += value;
        }
      }
    }
  }

  getUpgradeEffect(key) {
    return this.upgrades[key] || 0;
  }

  getAllUpgradeEffects() {
    return { ...this.upgrades };
  }

  gainXP(amount) {
    this.xp += amount;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.xpToNext = Math.floor(this.xpToNext * CONFIG.XP_MULTIPLIER);
      this.addMessage(`Level Up! Now Level ${this.level}`, 'info');
      this.renderer.particles.emitBurst(
        this.canvas.width / 2, this.canvas.height / 2,
        'levelup', 20
      );
      this.checkAchievement('master_gardener');
      this.checkAchievement('legendary_farmer');
      this.updateHUD();
      this.updatePlantPanel();
      this.updateSeedPanel();
      this.updateUpgradePanel();
    }
    this.updateHUD();
  }

  checkAchievement(id) {
    if (this.achievements[id]) return;
    const achievement = getAchievement(id);
    if (!achievement) return;

    let earned = false;
    switch (id) {
      case 'first_plant':
      case 'first_harvest':
        earned = true;
        break;
      case 'master_gardener':
        earned = this.level >= 10;
        break;
      case 'legendary_farmer':
        earned = this.level >= 30;
        break;
      case 'golden_touch':
        earned = this.seeds.golden_apple > 0 || this.world.tiles.some(t => t.plant && t.plant.id === 'golden_apple');
        break;
      case 'rich_soil':
        earned = this.gold >= 10000;
        break;
      case 'collector':
        earned = Object.keys(this.seeds).length >= Object.keys(CONFIG.PLANTS).length;
        break;
      case 'perfectionist':
        earned = Object.entries(this.upgradeLevels).every(([id, l]) => l >= getUpgrade(id).maxLevel);
        break;
      case 'survivor':
        earned = this.world.tiles.some(t => t.pest === null && t.plant && t.plant.health > 50 && t.curedPest);
        break;
      case 'seed_hoarder':
        earned = Object.values(this.seeds).reduce((a, b) => a + b, 0) >= 100;
        break;
    }

    if (earned) {
      this.achievements[id] = true;
      this.gainXP(achievement.xp);
      this.showAchievementToast(achievement);
    }
  }

  checkAllAchievements() {
    const allIds = ['first_plant', 'first_harvest', 'master_gardener', 'legendary_farmer',
                    'golden_touch', 'rich_soil', 'collector', 'perfectionist', 'survivor', 'seed_hoarder'];
    allIds.forEach(id => this.checkAchievement(id));
  }

  showAchievementToast(achievement) {
    const container = document.getElementById('achievement-toast');
    const toast = document.createElement('div');
    toast.className = 'achievement';
    toast.innerHTML = `
      <span class="achievement-icon">${achievement.icon}</span>
      <div class="achievement-text">
        <div class="achievement-title">Achievement Unlocked: ${achievement.name}</div>
        <div class="achievement-desc">${achievement.desc}</div>
      </div>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'achievementPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) reverse';
      setTimeout(() => toast.remove(), 500);
    }, 4000);
  }

  addMessage(text, type = 'info') {
    const container = document.getElementById('message-log');
    const msg = document.createElement('div');
    msg.className = `msg ${type}`;
    msg.textContent = text;
    container.insertBefore(msg, container.firstChild);
    // Limit messages
    while (container.children.length > 20) {
      container.removeChild(container.lastChild);
    }
  }

  updateHUD() {
    document.getElementById('gold').textContent = this.gold;
    document.getElementById('day').textContent = `Day ${this.world.day}`;
    document.getElementById('level').textContent = `Lv.${this.level}`;
    document.getElementById('xp').textContent = `${this.xp}/${this.xpToNext}`;

    // Average soil quality
    const avgSoil = this.world.tiles.reduce((sum, t) => sum + t.soilQuality, 0) / this.world.tiles.length;
    document.getElementById('soil').textContent = `${Math.round(avgSoil)}%`;

    // Season badge
    const badge = document.getElementById('season-badge');
    badge.textContent = this.world.season.charAt(0).toUpperCase() + this.world.season.slice(1);
    badge.className = 'season-badge ' + this.world.season;

    // Weather
    const weather = getWeather(this.world.weather);
    document.getElementById('weather-indicator').textContent = `${weather.icon} ${weather.name}`;

    // Check all achievements periodically
    this.checkAllAchievements();
  }

  openSavePanel(mode) {
    this.saveMode = mode;
    this.showSavePanel = true;
    this.showMenu = false;
    this.refreshSaveSlots();
    document.getElementById('save-panel').classList.add('visible');
  }

  closeSavePanel() {
    this.showSavePanel = false;
    this.showMenu = true;
    document.getElementById('save-panel').classList.remove('visible');
  }

  refreshSaveSlots() {
    const container = document.getElementById('save-slots');
    container.innerHTML = '';

    for (let i = 0; i < 5; i++) {
      const saveData = this.loadSaveSlot(i);
      const slot = document.createElement('div');
      slot.className = 'save-slot' + (saveData ? '' : ' empty');
      if (saveData) {
        slot.innerHTML = `
          <div class="save-slot-header">
            <span class="save-slot-name">${saveData.name || `Save ${i + 1}`}</span>
            <span class="save-slot-date">${new Date(saveData.timestamp).toLocaleString()}</span>
          </div>
          <div class="save-slot-stats">
            <div class="save-stat"><div class="save-stat-label">Day</div><div class="save-stat-value">${saveData.day}</div></div>
            <div class="save-stat"><div class="save-stat-label">Gold</div><div class="save-stat-value">${saveData.gold}</div></div>
            <div class="save-stat"><div class="save-stat-label">Level</div><div class="save-stat-value">${saveData.level}</div></div>
            <div class="save-stat"><div class="save-stat-label">Plants</div><div class="save-stat-value">${saveData.plantCount}</div></div>
          </div>
        `;
      } else {
        slot.innerHTML = `
          <div class="save-slot-header">
            <span class="save-slot-name">Empty Slot</span>
          </div>
          <div class="save-slot-stats">
            <div class="save-stat"><div class="save-stat-label">--</div><div class="save-stat-value">--</div></div>
            <div class="save-stat"><div class="save-stat-label">--</div><div class="save-stat-value">--</div></div>
            <div class="save-stat"><div class="save-stat-label">--</div><div class="save-stat-value">--</div></div>
            <div class="save-stat"><div class="save-stat-label">--</div><div class="save-stat-value">--</div></div>
          </div>
        `;
      }
      slot.addEventListener('click', () => {
        if (this.saveMode === 'save') {
          this.saveGame(i);
        } else {
          this.loadGame(i);
        }
      });
      container.appendChild(slot);
    }
  }

  saveGame(slot) {
    const state = this.getFullState();
    state.name = `Garden Day ${this.world.day}`;
    state.timestamp = Date.now();
    state.slot = slot;
    localStorage.setItem(`garden_save_${slot}`, JSON.stringify(state));
    this.addMessage(`Game saved to slot ${slot + 1}!`, 'info');
    this.refreshSaveSlots();
  }

  loadGame(slot) {
    const saveData = localStorage.getItem(`garden_save_${slot}`);
    if (!saveData) {
      this.addMessage('No save data in this slot!', 'warning');
      return;
    }
    try {
      const state = JSON.parse(saveData);
      if (state.version !== this.saveVersion) {
        this.addMessage('Save version mismatch!', 'error');
        return;
      }
      this.setFullState(state);
      this.addMessage('Game loaded successfully!', 'info');
      this.closeSavePanel();
      this.showMenu = false;
      this.updateHUD();
      this.updateSeedPanel();
      this.updatePlantPanel();
      this.updateUpgradePanel();
    } catch (e) {
      this.addMessage('Failed to load save!', 'error');
      console.error(e);
    }
  }

  loadSaveSlot(slot) {
    const saveData = localStorage.getItem(`garden_save_${slot}`);
    if (!saveData) return null;
    try {
      return JSON.parse(saveData);
    } catch {
      return null;
    }
  }

  getFullState() {
    return {
      version: this.saveVersion,
      gold: this.gold,
      xp: this.xp,
      level: this.level,
      xpToNext: this.xpToNext,
      seeds: this.seeds,
      upgrades: this.upgrades,
      upgradeLevels: this.upgradeLevels,
      achievements: this.achievements,
      world: this.world.getState(),
      renderer: this.renderer.getState(),
      settings: this.settings,
      day: this.world.day
    };
  }

  setFullState(state) {
    this.gold = state.gold;
    this.xp = state.xp;
    this.level = state.level;
    this.xpToNext = state.xpToNext;
    this.seeds = state.seeds;
    this.upgrades = state.upgrades;
    this.upgradeLevels = state.upgradeLevels;
    this.achievements = state.achievements;
    this.settings = state.settings;
    this.world.setState(state.world);
    this.renderer.setState(state.renderer);
    this.applyUpgradeEffects();
    this.renderer.setQuality(this.settings.quality);
  }

  newGame() {
    if (confirm('Start a new game? Current progress will be lost.')) {
      this.gold = CONFIG.STARTING_GOLD;
      this.xp = 0;
      this.level = 1;
      this.xpToNext = CONFIG.BASE_XP_PER_LEVEL;
      this.seeds = { ...CONFIG.STARTING_SEEDS };
      this.upgrades = {};
      this.upgradeLevels = {};
      this.achievements = {};
      this.world = new World();
      this.renderer = new Renderer(this.canvas, this.world);
      this.renderer.setQuality(this.settings.quality);
      this.showMenu = false;
      this.addMessage('New game started! Welcome to Garden Tales!', 'info');
      this.updateHUD();
      this.updateSeedPanel();
      this.updatePlantPanel();
      this.updateUpgradePanel();
    }
  }

  openSettings() {
    this.showSettingsPanel = true;
    this.showMenu = false;
    document.getElementById('settings-panel').classList.add('visible');
    // Update UI to match settings
    document.getElementById('setting-quality').value = this.settings.quality;
    document.getElementById('setting-particles').value = this.settings.particles;
    document.getElementById('setting-sound').checked = this.settings.sound;
    document.getElementById('setting-music').checked = this.settings.music;
    document.getElementById('setting-autosave').value = this.settings.autoSave;
    document.getElementById('autosave-value').textContent = `${this.settings.autoSave}s`;
  }

  closeSettings() {
    this.showSettingsPanel = false;
    this.showMenu = true;
    document.getElementById('settings-panel').classList.remove('visible');
  }

  openHelp() {
    this.showHelpPanel = true;
    this.showMenu = false;
    document.getElementById('help-panel').classList.add('visible');
    this.renderHelp();
  }

  closeHelp() {
    this.showHelpPanel = false;
    this.showMenu = true;
    document.getElementById('help-panel').classList.remove('visible');
  }

  renderHelp() {
    const container = document.getElementById('help-content');
    container.innerHTML = `
      <div class="help-section">
        <h3>🌱 Welcome to Garden Tales</h3>
        <p>Build the ultimate garden! Plant seeds, tend to your crops, upgrade your tools, and discover rare plants.</p>
      </div>

      <div class="help-section">
        <h3>🎮 Controls</h3>
        <ul>
          <li><span class="keybind">WASD</span> / <span class="keybind">Arrow Keys</span> - Move camera</li>
          <li><span class="keybind">1-7</span> - Select tools</li>
          <li><span class="keybind">B</span> - Open seed shop</li>
          <li><span class="keybind">U</span> - Open upgrades</li>
          <li><span class="keybind">P</span> - Plant encyclopedia</li>
          <li><span class="keybind">Click</span> - Use current tool on tile</li>
          <li><span class="keybind">Right Click</span> - Deselect / Select tool</li>
          <li><span class="keybind">Mouse Wheel</span> - Zoom (future)</li>
          <li><span class="keybind">Esc</span> - Menu</li>
          <li><span class="keybind">Ctrl+S</span> - Quick save</li>
          <li><span class="keybind">Ctrl+L</span> - Quick load</li>
        </ul>
      </div>

      <div class="help-section">
        <h3>🔧 Tools</h3>
        <ul>
          <li><b>Select</b> - Inspect tiles and plants</li>
          <li><b>Shovel</b> - Till soil (empty) or remove plants</li>
          <li><b>Water</b> - Water plants (costs gold)</li>
          <li><b>Fertilize</b> - Add nutrients (costs gold)</li>
          <li><b>Harvest</b> - Collect ripe produce</li>
        </ul>
      </div>

      <div class="help-section">
        <h3>🌿 Plants & Seasons</h3>
        <ul>
          <li>Each plant has preferred seasons (check encyclopedia <span class="keybind">P</span>)</li>
          <li>Spring: Fast growth for most plants</li>
          <li>Summer: Heat-loving plants thrive</li>
          <li>Autumn: Pumpkins and root vegetables</li>
          <li>Winter: Most plants struggle, use greenhouse upgrades</li>
        </ul>
      </div>

      <div class="help-section">
        <h3>⬆️ Upgrades</h3>
        <ul>
          <li>Buy upgrades with gold to improve your garden permanently</li>
          <li>Categories: Soil, Water, Nutrients, Seeds, Harvest, Automation, Pest, Season, XP, Gold</li>
          <li>Some upgrades require others to be maxed first</li>
          <li>Unlock new upgrades as you level up</li>
        </ul>
      </div>

      <div class="help-section">
        <h3>🐛 Pests & Diseases</h3>
        <ul>
          <li>Pests appear randomly, especially in wet weather</li>
          <li>Each pest has a specific treatment (Water or Fertilize)</li>
          <li>Upgrade pest resistance to reduce damage</li>
        </ul>
      </div>

      <div class="help-section">
        <h3>💡 Tips</h3>
        <ul>
          <li>Start with carrots - they're fast and cheap</li>
          <li>Water and fertilize daily for best growth</li>
          <li>Invest in soil quality early - it affects everything</li>
          <li>Perennial plants (blueberry, rose, golden apple) keep producing!</li>
          <li>Save seeds from harvests to replant for free</li>
          <li>Check the weather forecast each day</li>
        </ul>
      </div>
    `;
  }

  loadSettings() {
    const saved = localStorage.getItem('garden_settings');
    if (saved) {
      try {
        this.settings = { ...this.settings, ...JSON.parse(saved) };
      } catch {}
    }
  }

  saveSettings() {
    localStorage.setItem('garden_settings', JSON.stringify(this.settings));
  }

  gameLoop(time) {
    if (!this.running) return;

    const dt = (time - this.lastTime) / 1000;
    this.lastTime = time;

    if (!this.paused && !this.showMenu && !this.showSavePanel && !this.showHelpPanel && !this.showSettingsPanel) {
      this.update(dt);
    }

    this.render(dt);
    this.input.update();

    requestAnimationFrame((t) => this.gameLoop(t));
  }

  update(dt) {
    // Handle input
    this.handleKeyboardInput();

    // Update world - day progression
    this.dayTimer += dt * 1000;
    if (this.dayTimer >= CONFIG.DAY_DURATION) {
      this.dayTimer -= CONFIG.DAY_DURATION;
      this.world.applyWeather();
      this.world.tick(this.getAllUpgradeEffects());
      this.updateHUD();
    }

    // Auto-save
    this.autoSaveTimer += dt * 1000;
    if (this.autoSaveTimer >= this.autoSaveInterval) {
      this.autoSaveTimer = 0;
      this.autoSave();
    }

    // Update particles
    this.renderer.particles.update(dt);
  }

  handleKeyboardInput() {
    // Tool hotkeys
    const toolHotkey = this.input.getToolHotkey();
    const tools = ['select', 'shovel', 'water', 'fertilize', 'harvest', 'seeds', 'upgrade'];
    if (toolHotkey >= 0 && toolHotkey < tools.length) {
      this.setTool(tools[toolHotkey]);
    }

    // Special keys
    if (this.input.isSeedKeyPressed()) this.toggleSeedPanel();
    if (this.input.isUpgradeKeyPressed()) this.toggleUpgradePanel();
    if (this.input.isHelpKeyPressed()) this.openHelp();
    if (this.input.isSaveKeyPressed()) this.saveGame(0); // Quick save to slot 0
    if (this.input.isLoadKeyPressed()) this.loadGame(0); // Quick load from slot 0

    // Menu
    if (this.input.isMenuPressed()) {
      this.showMenu = !this.showMenu;
      document.getElementById('menu-overlay').classList.toggle('hidden', !this.showMenu);
      this.showSavePanel = this.showHelpPanel = this.showSettingsPanel = false;
      document.getElementById('save-panel').classList.remove('visible');
      document.getElementById('help-panel').classList.remove('visible');
      document.getElementById('settings-panel').classList.remove('visible');
    }

    // Camera movement
    const move = this.input.getMovementVector();
    if (move.x !== 0 || move.y !== 0) {
      this.renderer.targetCamera.x += move.x * 300 * 1/60; // 300 px/sec
      this.renderer.targetCamera.y += move.y * 300 * 1/60;

      // Clamp
      const worldW = this.world.width * CONFIG.TILE_SIZE;
      const worldH = this.world.height * CONFIG.TILE_SIZE;
      this.renderer.targetCamera.x = Math.max(0, Math.min(worldW - this.canvas.width, this.renderer.targetCamera.x));
      this.renderer.targetCamera.y = Math.max(0, Math.min(worldH - this.canvas.height, this.renderer.targetCamera.y));
    }

    // Update hovered tile
    const mouse = this.input.getMousePos();
    this.hoveredTile = this.renderer.getTileAtScreen(mouse.x, mouse.y);
  }

  autoSave() {
    const state = this.getFullState();
    state.name = `Auto-save Day ${this.world.day}`;
    state.timestamp = Date.now();
    localStorage.setItem('garden_autosave', JSON.stringify(state));
  }

  tryLoadAutoSave() {
    const saveData = localStorage.getItem('garden_autosave');
    if (saveData) {
      try {
        const state = JSON.parse(saveData);
        if (state.version === this.saveVersion) {
          this.setFullState(state);
          this.addMessage('Auto-save loaded!', 'info');
        }
      } catch {}
    }
  }

  render(dt) {
    // Update camera
    this.renderer.updateCamera(
      this.renderer.targetCamera.x,
      this.renderer.targetCamera.y,
      dt
    );

    // Render world
    this.renderer.render(dt, this.hoveredTile, this.selectedTile, this.currentTool);
  }
}

// Start the game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.game = new Game();
});