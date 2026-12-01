// Render System - All drawing logic
import { CONFIG } from './config.js';
import { RNG } from './random.js';

export class Particle {
  constructor(x, y, type, angle = null, speed = null) {
    this.x = x;
    this.y = y;
    this.type = type;
    const config = CONFIG.PARTICLES.types[type] || CONFIG.PARTICLES.types.water;
    this.color = config.color;
    this.size = RNG.float(...config.size);
    this.life = RNG.int(...config.life);
    this.maxLife = this.life;
    this.gravity = config.gravity;
    this.vx = (angle !== null ? Math.cos(angle) : (RNG.float(-1, 1))) * (speed || RNG.float(0.5, 2));
    this.vy = (angle !== null ? Math.sin(angle) : (RNG.float(-2, 0))) * (speed || RNG.float(0.5, 2));
    this.rotation = RNG.float(0, Math.PI * 2);
    this.rotationSpeed = RNG.float(-0.1, 0.1);
  }

  update(dt) {
    this.x += this.vx * dt * 60;
    this.y += this.vy * dt * 60;
    this.vy += this.gravity * dt * 60;
    this.life -= dt * 1000;
    this.rotation += this.rotationSpeed * dt * 60;
    return this.life > 0;
  }

  draw(ctx, alpha = 1) {
    const progress = 1 - this.life / this.maxLife;
    const size = this.size * (1 - progress * 0.5);
    const opacity = alpha * (1 - progress);

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.globalAlpha = opacity;

    if (this.type === 'xp' || this.type === 'levelup') {
      // Star shape
      ctx.fillStyle = this.color;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = (i * 2 * Math.PI / 5) - Math.PI / 2;
        const r = i % 2 === 0 ? size : size * 0.5;
        ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (this.type === 'harvest') {
      // Coin shape
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8';
      ctx.font = `${size}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, size * 0.3);
    } else {
      // Circle for water, fertilizer, seed, pest
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export class ParticleSystem {
  constructor(maxParticles = CONFIG.PARTICLES.maxCount) {
    this.particles = [];
    this.maxParticles = maxParticles;
  }

  emit(x, y, type, count = 1, options = {}) {
    if (this.particles.length + count > this.maxParticles) {
      // Remove oldest particles
      this.particles.splice(0, this.particles.length + count - this.maxParticles);
    }
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, type, options.angle, options.speed));
    }
  }

  emitBurst(x, y, type, count, spread = Math.PI * 2) {
    // Respect maxParticles cap like emit()
    if (this.particles.length + count > this.maxParticles) {
      this.particles.splice(0, this.particles.length + count - this.maxParticles);
    }
    for (let i = 0; i < count; i++) {
      const angle = RNG.float(0, spread);
      const speed = RNG.float(1, 3);
      this.particles.push(new Particle(x, y, type, angle, speed));
    }
  }

  update(dt) {
    this.particles = this.particles.filter(p => p.update(dt));
  }

  draw(ctx, alpha = 1) {
    this.particles.forEach(p => p.draw(ctx, alpha));
  }

  clear() {
    this.particles = [];
  }
}

export class Renderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = world;
    this.camera = { x: 0, y: 0 };
    this.targetCamera = { x: 0, y: 0 };
    this.particles = new ParticleSystem();
    this.quality = 'high';
    this.showGrid = true;
    this.time = 0;
    this.screenShake = 0;
    this.lastHoveredTile = null;
  }

  setQuality(q) {
    this.quality = q;
    this.particles.maxParticles = {
      low: 50,
      medium: 100,
      high: 200
    }[q] || 200;
  }

  resize(width, height) {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  screenToWorld(screenX, screenY) {
    return {
      x: screenX + this.camera.x,
      y: screenY + this.camera.y
    };
  }

  worldToScreen(worldX, worldY) {
    return {
      x: worldX - this.camera.x,
      y: worldY - this.camera.y
    };
  }

  getTileAtScreen(screenX, screenY) {
    const world = this.screenToWorld(screenX, screenY);
    const tileX = Math.floor(world.x / CONFIG.TILE_SIZE);
    const tileY = Math.floor(world.y / CONFIG.TILE_SIZE);
    return this.world.getTile(tileX, tileY);
  }

  updateCamera(targetX, targetY, dt) {
    const canvasW = this.canvas.width;
    const canvasH = this.canvas.height;
    const worldW = this.world.width * CONFIG.TILE_SIZE;
    const worldH = this.world.height * CONFIG.TILE_SIZE;

    this.targetCamera.x = Math.max(0, Math.min(worldW - canvasW, targetX - canvasW / 2));
    this.targetCamera.y = Math.max(0, Math.min(worldH - canvasH, targetY - canvasH / 2));

    // Smooth camera follow
    const lerp = 0.1;
    this.camera.x += (this.targetCamera.x - this.camera.x) * lerp * dt * 60;
    this.camera.y += (this.targetCamera.y - this.camera.y) * lerp * dt * 60;

    // Screen shake
    if (this.screenShake > 0) {
      this.camera.x += RNG.float(-this.screenShake, this.screenShake);
      this.camera.y += RNG.float(-this.screenShake, this.screenShake);
      this.screenShake *= 0.9;
      if (this.screenShake < 0.5) this.screenShake = 0;
    }
  }

  shake(intensity) {
    this.screenShake = Math.max(this.screenShake, intensity);
  }

  drawBackground() {
    const ctx = this.ctx;
    const { width, height } = this.canvas;

    // Sky gradient based on season/time
    const seasonColors = {
      spring: ['#2a4a2a', '#1a3a1a'],
      summer: ['#3a3a1a', '#2a2a1a'],
      autumn: ['#4a2a1a', '#3a1a1a'],
      winter: ['#1a2a3a', '#1a1a2a']
    };
    const [top, bottom] = seasonColors[this.world.season] || seasonColors.spring;

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Decorative elements - distant trees/hills
    this.drawDistantScenery();

    // Weather effects
    this.drawWeather();
  }

  drawDistantScenery() {
    const ctx = this.ctx;
    const { width, height } = this.canvas;
    const time = this.time;

    // Parallax hills
    ctx.fillStyle = this.world.season === 'winter' ? '#2a3a4a' : '#1a3a2a';
    ctx.globalAlpha = 0.3;

    for (let i = 0; i < 5; i++) {
      const x = (Math.sin(time * 0.001 + i) * 100 + i * 200 - this.camera.x * 0.1) % (width + 400) - 200;
      const y = height - 100 - i * 30;
      ctx.beginPath();
      ctx.moveTo(x, height);
      ctx.lineTo(x + 100, y);
      ctx.lineTo(x + 200, height);
      ctx.closePath();
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  drawWeather() {
    if (this.quality === 'low') return;

    const ctx = this.ctx;
    const { width, height } = this.canvas;
    const weather = this.world.weather;

    // Initialize weather particles if needed
    if (!this.weatherParticles) {
      this.weatherParticles = [];
      this.lastWeather = null;
    }

    // Recreate particles when weather changes
    if (this.lastWeather !== weather) {
      this.weatherParticles = [];
      this.lastWeather = weather;

      if (weather === 'light_rain' || weather === 'heavy_rain' || weather === 'storm') {
        const drops = weather === 'storm' ? 100 : (weather === 'heavy_rain' ? 60 : 30);
        for (let i = 0; i < drops; i++) {
          this.weatherParticles.push({
            x: RNG.float(0, width),
            y: RNG.float(0, height),
            speed: RNG.float(2, 5),
            length: weather === 'storm' ? 20 : (weather === 'heavy_rain' ? 15 : 10),
            width: weather === 'storm' ? 2 : 1
          });
        }
      } else if (weather === 'snow' || weather === 'frost') {
        for (let i = 0; i < 30; i++) {
          this.weatherParticles.push({
            x: RNG.float(0, width),
            y: RNG.float(0, height),
            speed: RNG.float(0.5, 1.5),
            radius: RNG.float(1, 2.5),
            sway: RNG.float(-0.5, 0.5)
          });
        }
      }
    }

    // Update and draw particles
    if (weather === 'light_rain' || weather === 'heavy_rain' || weather === 'storm') {
      ctx.strokeStyle = 'rgba(100, 150, 255, 0.4)';
      this.weatherParticles.forEach(p => {
        p.y += p.speed;
        p.x += p.sway || 0;
        if (p.y > height) {
          p.y = -p.length;
          p.x = RNG.float(0, width);
        }
        ctx.lineWidth = p.width;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 2, p.y + p.length);
        ctx.stroke();
      });
    } else if (weather === 'snow' || weather === 'frost') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      this.weatherParticles.forEach(p => {
        p.y += p.speed;
        p.x += p.sway;
        if (p.y > height) {
          p.y = -p.radius;
          p.x = RNG.float(0, width);
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  drawWorld() {
    const ctx = this.ctx;
    const ts = CONFIG.TILE_SIZE;
    const camX = this.camera.x;
    const camY = this.camera.y;

    // Calculate visible tile range
    const startX = Math.max(0, Math.floor(camX / ts) - 1);
    const endX = Math.min(this.world.width, Math.ceil((camX + this.canvas.width) / ts) + 1);
    const startY = Math.max(0, Math.floor(camY / ts) - 1);
    const endY = Math.min(this.world.height, Math.ceil((camY + this.canvas.height) / ts) + 1);

    // Draw tiles
    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        const tile = this.world.getTile(x, y);
        if (!tile) continue;

        const sx = x * ts - camX;
        const sy = y * ts - camY;

        this.drawTile(ctx, tile, sx, sy, ts);
      }
    }

    // Draw grid overlay
    if (this.showGrid && this.quality !== 'low') {
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let x = startX; x <= endX; x++) {
        const sx = x * ts - camX;
        ctx.beginPath();
        ctx.moveTo(sx, startY * ts - camY);
        ctx.lineTo(sx, endY * ts - camY);
        ctx.stroke();
      }
      for (let y = startY; y <= endY; y++) {
        const sy = y * ts - camY;
        ctx.beginPath();
        ctx.moveTo(startX * ts - camX, sy);
        ctx.lineTo(endX * ts - camX, sy);
        ctx.stroke();
      }
    }
  }

  drawTile(ctx, tile, sx, sy, ts) {
    // Base soil
    const soilColor = tile.water > 60 ? CONFIG.COLORS.soilWet :
                      tile.water < 20 ? CONFIG.COLORS.soilDry : CONFIG.COLORS.soil;

    if (tile.tilled) {
      ctx.fillStyle = soilColor;
      ctx.fillRect(sx, sy, ts, ts);

      // Soil texture
      if (this.quality === 'high') {
        ctx.fillStyle = this.adjustColor(soilColor, -15);
        for (let i = 0; i < 3; i++) {
          const px = sx + (tile.x * 7 + i * 13) % ts;
          const py = sy + (tile.y * 11 + i * 17) % ts;
          ctx.fillRect(px, py, 1, 1);
        }
      }
    } else {
      // Untilled - grass/dirt
      ctx.fillStyle = CONFIG.COLORS.grass;
      ctx.fillRect(sx, sy, ts, ts);

      // Grass blades
      if (this.quality === 'high') {
        ctx.fillStyle = '#2a5a2a';
        for (let i = 0; i < 5; i++) {
          const px = sx + (tile.x * 17 + i * 23) % ts;
          const py = sy + ts - 4 - (tile.y * 19 + i * 29) % 8;
          ctx.fillRect(px, py, 1, 4 + (i % 3) * 2);
        }
      }
    }

    // Soil quality indicator (subtle)
    if (tile.tilled && tile.soilQuality > 80 && this.quality === 'high') {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.1)';
      ctx.fillRect(sx + 2, sy + 2, ts - 4, ts - 4);
    }

    // Pest indicator
    if (tile.pest) {
      const pestColors = {
        aphids: '#ef4444',
        slugs: '#84cc16',
        beetles: '#f97316',
        fungus: '#a855f7',
        blight: '#7f1d1d'
      };
      ctx.fillStyle = pestColors[tile.pest] || '#ef4444';
      ctx.globalAlpha = 0.3 + tile.pestSeverity * 0.1;
      ctx.beginPath();
      ctx.arc(sx + ts - 8, sy + 8, 4 + tile.pestSeverity, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Plant
    if (tile.plant) {
      this.drawPlant(ctx, tile, sx, sy, ts);
    }

    // Selection highlight (handled externally)
  }

  drawPlant(ctx, tile, sx, sy, ts) {
    const plant = tile.plant;
    const plantData = CONFIG.PLANTS[plant.id];
    if (!plantData) return;

    const stageProgress = plant.stage / (plantData.growthStages - 1);
    const isMature = plant.stage === plantData.growthStages - 1;
    const healthFactor = plant.health / 100;

    // Plant base position
    const cx = sx + ts / 2;
    const cy = sy + ts - 4;

    // Size based on stage
    const baseSize = ts * 0.35;
    const size = baseSize * (0.3 + stageProgress * 0.9);

    // Health color tint
    const healthColor = healthFactor > 0.6 ? plantData.color :
                        healthFactor > 0.3 ? '#fbbf24' : '#ef4444';

    // Sway animation
    const sway = Math.sin(this.time * 0.003 + plant.plantedDay * 0.5) * 2 * stageProgress;

    ctx.save();
    ctx.translate(cx + sway, cy);

    // Draw roots (if high quality)
    if (this.quality === 'high' && stageProgress > 0.3) {
      ctx.strokeStyle = 'rgba(139, 90, 43, 0.3)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo((i - 1) * size * 0.5, size * (0.3 + i * 0.2));
        ctx.stroke();
      }
    }

    // Draw stem
    const stemHeight = size * (0.5 + stageProgress * 1.5);
    const stemWidth = Math.max(1, size * 0.08);

    const stemGrad = ctx.createLinearGradient(0, 0, 0, -stemHeight);
    stemGrad.addColorStop(0, '#2a5a2a');
    stemGrad.addColorStop(1, healthColor);
    ctx.fillStyle = stemGrad;
    ctx.fillRect(-stemWidth / 2, -stemHeight, stemWidth, stemHeight);

    // Draw leaves
    const leafCount = Math.floor(2 + stageProgress * 4);
    for (let i = 0; i < leafCount; i++) {
      const leafY = -stemHeight * (0.2 + i / (leafCount + 1) * 0.7);
      const leafSize = size * (0.3 + stageProgress * 0.4) * (0.7 + i * 0.1);
      const side = i % 2 === 0 ? -1 : 1;
      const angle = side * (0.3 + stageProgress * 0.2);

      ctx.save();
      ctx.translate(0, leafY);
      ctx.rotate(angle);

      const leafGrad = ctx.createLinearGradient(-leafSize, 0, leafSize, 0);
      leafGrad.addColorStop(0, healthColor);
      leafGrad.addColorStop(0.5, '#2a7a2a');
      leafGrad.addColorStop(1, healthColor);

      ctx.fillStyle = leafGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, leafSize, leafSize * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Draw produce/flowers for mature plants
    if (isMature) {
      this.drawProduce(ctx, plantData, size, healthColor, stageProgress);
    }

    // Harvest indicator
    if (tile.canHarvest && tile.canHarvest()) {
      const pulse = Math.sin(this.time * 0.01) * 0.2 + 0.8;
      ctx.fillStyle = `rgba(255, 215, 0, ${pulse})`;
      ctx.font = `${ts * 0.4}px Arial`;
      ctx.textAlign = 'center';
      ctx.fillText('✨', 0, -stemHeight - ts * 0.2);
    }

    ctx.restore();
  }

  drawProduce(ctx, plantData, size, color, progress) {
    const produceTypes = {
      carrot: () => this.drawCarrot(ctx, size, color),
      tomato: () => this.drawTomato(ctx, size, color),
      sunflower: () => this.drawSunflower(ctx, size, color, progress),
      strawberry: () => this.drawBerries(ctx, size, color, 3),
      pumpkin: () => this.drawPumpkin(ctx, size, color),
      blueberry: () => this.drawBerries(ctx, size, '#3f51b5', 5),
      rose: () => this.drawRose(ctx, size, color),
      golden_apple: () => this.drawGoldenApple(ctx, size)
    };

    const drawer = produceTypes[plantData.id] || (() => this.drawGeneric(ctx, size, color));
    drawer();
  }

  drawCarrot(ctx, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.5, size * 0.25, size * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Greens
    ctx.fillStyle = '#2a7a2a';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.9);
      ctx.lineTo((i - 1) * size * 0.15, -size * 1.3);
      ctx.stroke();
    }
  }

  drawTomato(ctx, size, color) {
    const count = 3;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const r = size * 0.4;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * r, -size * 0.6 + Math.sin(angle) * r * 0.3, size * 0.25, 0, Math.PI * 2);
      ctx.fill();
      // Highlight
      ctx.fillStyle = '#ff8888';
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * r - size * 0.05, -size * 0.6 + Math.sin(angle) * r * 0.3 - size * 0.05, size * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSunflower(ctx, size, color, progress) {
    // Petals
    ctx.fillStyle = '#f39c12';
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.7, size * 0.15, size * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Center
    ctx.fillStyle = '#8b4513';
    ctx.beginPath();
    ctx.arc(0, -size * 0.7, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Seeds pattern
    ctx.fillStyle = '#5d3a1a';
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * size * 0.1, -size * 0.7 + Math.sin(angle) * size * 0.1, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBerries(ctx, size, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const r = size * 0.35;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * r, -size * 0.5 + Math.sin(angle) * r * 0.5, size * 0.15, 0, Math.PI * 2);
      ctx.fill();
      // Highlight
      ctx.fillStyle = this.adjustColor(color, 40);
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * r - size * 0.03, -size * 0.5 + Math.sin(angle) * r * 0.5 - size * 0.03, size * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPumpkin(ctx, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.4, size * 0.5, size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ridges
    ctx.strokeStyle = this.adjustColor(color, -30);
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.4);
      ctx.lineTo(Math.cos(angle) * size * 0.5, -size * 0.4 + Math.sin(angle) * size * 0.5);
      ctx.stroke();
    }
    // Stem
    ctx.fillStyle = '#2a5a2a';
    ctx.fillRect(-2, -size * 0.9, 4, size * 0.3);
  }

  drawRose(ctx, size, color) {
    // Rose bud - layered petals
    const layers = 4;
    for (let layer = 0; layer < layers; layer++) {
      const petals = 5 + layer * 2;
      const radius = size * (0.25 - layer * 0.04);
      const shade = this.adjustColor(color, -layer * 20);
      ctx.fillStyle = shade;
      for (let i = 0; i < petals; i++) {
        const angle = (i / petals) * Math.PI * 2 + layer * 0.3;
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, -size * 0.5 - layer * 3, radius, radius * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  drawGoldenApple(ctx, size) {
    // Glowing golden apple
    const pulse = Math.sin(this.time * 0.005) * 0.2 + 0.8;

    // Glow
    const glowGrad = ctx.createRadialGradient(0, -size * 0.5, 0, 0, -size * 0.5, size * 1.2);
    glowGrad.addColorStop(0, `rgba(255, 215, 0, ${pulse * 0.5})`);
    glowGrad.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(0, -size * 0.5, size * 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Apple body
    const appleGrad = ctx.createRadialGradient(-size * 0.1, -size * 0.6, 0, 0, -size * 0.5, size * 0.6);
    appleGrad.addColorStop(0, '#fff8a0');
    appleGrad.addColorStop(0.5, '#ffd700');
    appleGrad.addColorStop(1, '#b8860b');
    ctx.fillStyle = appleGrad;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.5, size * 0.45, size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stem
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(-1.5, -size * 1.0, 3, size * 0.3);

    // Leaf
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(size * 0.2, -size * 0.9, size * 0.15, size * 0.08, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGeneric(ctx, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, -size * 0.5, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  adjustColor(hex, amount) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
    const b = Math.max(0, Math.min(255, (num & 255) + amount));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  drawParticles() {
    this.particles.draw(this.ctx);
  }

  render(dt, hoverTile = null, selectedTile = null, tool = 'select') {
    this.time += dt * 1000;

    // Clear
    this.ctx.fillStyle = CONFIG.COLORS.bg;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw layers
    this.drawBackground();
    this.drawWorld();

    // Highlight hovered tile
    if (hoverTile) {
      this.drawTileHighlight(hoverTile, 'rgba(255, 215, 0, 0.4)');
    }

    // Highlight selected tile
    if (selectedTile) {
      this.drawTileHighlight(selectedTile, 'rgba(74, 222, 128, 0.6)');
    }

    // Tool preview
    if (tool !== 'select' && hoverTile) {
      this.drawToolPreview(hoverTile, tool);
    }

    // Particles on top
    this.drawParticles();
  }

  drawTileHighlight(tile, color) {
    const ctx = this.ctx;
    const ts = CONFIG.TILE_SIZE;
    const sx = tile.x * ts - this.camera.x;
    const sy = tile.y * ts - this.camera.y;

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(sx + 1, sy + 1, ts - 2, ts - 2);

    // Corner brackets
    const bracketSize = 8;
    ctx.lineWidth = 4;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy + 2 + bracketSize);
    ctx.lineTo(sx + 2, sy + 2);
    ctx.lineTo(sx + 2 + bracketSize, sy + 2);
    ctx.stroke();
    // Top-right
    ctx.beginPath();
    ctx.moveTo(sx + ts - 2 - bracketSize, sy + 2);
    ctx.lineTo(sx + ts - 2, sy + 2);
    ctx.lineTo(sx + ts - 2, sy + 2 + bracketSize);
    ctx.stroke();
    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy + ts - 2 - bracketSize);
    ctx.lineTo(sx + 2, sy + ts - 2);
    ctx.lineTo(sx + 2 + bracketSize, sy + ts - 2);
    ctx.stroke();
    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(sx + ts - 2 - bracketSize, sy + ts - 2);
    ctx.lineTo(sx + ts - 2, sy + ts - 2);
    ctx.lineTo(sx + ts - 2, sy + ts - 2 - bracketSize);
    ctx.stroke();
  }

  drawToolPreview(tile, tool) {
    const ctx = this.ctx;
    const ts = CONFIG.TILE_SIZE;
    const sx = tile.x * ts - this.camera.x;
    const sy = tile.y * ts - this.camera.y;
    const cx = sx + ts / 2;
    const cy = sy + ts / 2;

    ctx.globalAlpha = 0.6;

    switch (tool) {
      case 'shovel':
        if (!tile.tilled || tile.plant) {
          ctx.fillStyle = '#ef4444';
          ctx.font = `${ts * 0.6}px Arial`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🔧', cx, cy);
        }
        break;
      case 'water':
        ctx.fillStyle = '#60a5fa';
        ctx.font = `${ts * 0.6}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💧', cx, cy);
        break;
      case 'fertilize':
        ctx.fillStyle = '#84cc16';
        ctx.font = `${ts * 0.6}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🌿', cx, cy);
        break;
      case 'harvest':
        if (tile.canHarvest && tile.canHarvest()) {
          ctx.fillStyle = '#ffd700';
          ctx.font = `${ts * 0.6}px Arial`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🧺', cx, cy);
        }
        break;
    }

    ctx.globalAlpha = 1;
  }

  getState() {
    return {
      camera: this.camera,
      targetCamera: this.targetCamera,
      quality: this.quality,
      showGrid: this.showGrid,
      time: this.time,
      particles: this.particles.particles.map(p => ({
        x: p.x, y: p.y, type: p.type, color: p.color,
        size: p.size, life: p.life, maxLife: p.maxLife,
        vx: p.vx, vy: p.vy, gravity: p.gravity,
        rotation: p.rotation, rotationSpeed: p.rotationSpeed
      }))
    };
  }

  setState(state) {
    this.camera = state.camera;
    this.targetCamera = state.targetCamera;
    this.quality = state.quality;
    this.showGrid = state.showGrid;
    this.time = state.time;
    this.particles.particles = state.particles.map(p => {
      const particle = new Particle(0, 0, p.type);
      Object.assign(particle, p);
      return particle;
    });
  }
}