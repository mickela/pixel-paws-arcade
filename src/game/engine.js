// Particle System & Main Game Render Loop Engine
class ParticleEngine {
  constructor() {
    this.particles = [];
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  spawnHearts(x, y, count = 5) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() * 20 - 10),
        y: y,
        vx: Math.random() * 2 - 1,
        vy: -1.5 - Math.random() * 2,
        life: 1.2,
        maxLife: 1.2,
        type: 'heart',
        size: 14 + Math.random() * 6
      });
    }
  }

  spawnSparkles(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.8,
        maxLife: 0.8,
        type: 'sparkle',
        size: 4 + Math.random() * 4,
        color: Math.random() < 0.5 ? '#00f0ff' : '#ffe600'
      });
    }
  }

  spawnZZZ(x, y) {
    this.particles.push({
      x: x,
      y: y,
      vx: 0.4 + Math.random() * 0.4,
      vy: -0.8 - Math.random() * 0.5,
      life: 2.0,
      maxLife: 2.0,
      type: 'zzz',
      size: 14 + Math.random() * 4
    });
  }

  draw(ctx) {
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      if (p.type === 'heart') {
        ctx.font = `${p.size}px sans-serif`;
        ctx.fillText('💖', p.x, p.y);
      } else if (p.type === 'zzz') {
        ctx.font = `${p.size}px 'Press Start 2P', cursive`;
        ctx.fillStyle = '#00f0ff';
        ctx.fillText('zZz', p.x, p.y);
      } else {
        ctx.fillStyle = p.color || '#00f0ff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }
}

const particleEngine = new ParticleEngine();

class GameEngine {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.pet = null;
    this.lastTime = 0;
    this.isLaserMode = false;
    this.mousePos = { x: 0, y: 0 };
    this.lastMousePos = { x: 0, y: 0 };
    this.mouseVelocity = { x: 0, y: 0 };
    this.isHoveringPet = false;
    this.batteryLevel = 1.0;
    this.isCharging = true;
  }

  async init() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.resizeCanvas();

    window.addEventListener('resize', () => this.resizeCanvas());

    await storageManager.init();
    this.pet = new Pet(this.canvas);

    this.setupMouseEvents();
    this.setupBatteryMonitor();
    this.setupClipboardMonitor();

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  setupBatteryMonitor() {
    if ('getBattery' in navigator) {
      navigator.getBattery().then(battery => {
        this.batteryLevel = battery.level;
        this.isCharging = battery.charging;

        battery.addEventListener('levelchange', () => {
          this.batteryLevel = battery.level;
        });
        battery.addEventListener('chargingchange', () => {
          this.isCharging = battery.charging;
        });
      }).catch(e => console.log('Battery API unavailable:', e));
    }
  }

  setupClipboardMonitor() {
    if (window.electronAPI && window.electronAPI.onClipboardChanged) {
      window.electronAPI.onClipboardChanged(data => {
        if (this.pet) {
          this.pet.setState('EXCITED', 2.5);
          this.pet.say(`Copied: "${data.text}"! 📋`, 3.5);
          storageManager.data.pet.totalClipboardObserved += 1;
          storageManager.unlockAchievement('first_copy');
        }
      });
    }
  }

  setupMouseEvents() {
    window.addEventListener('mousemove', (e) => {
      this.mouseVelocity.x = e.clientX - this.lastMousePos.x;
      this.mouseVelocity.y = e.clientY - this.lastMousePos.y;
      this.lastMousePos = { x: e.clientX, y: e.clientY };
      this.mousePos = { x: e.clientX, y: e.clientY };

      if (this.pet && this.pet.isHeld) {
        this.pet.dragTo(e.clientX, e.clientY);
      }

      if (this.isLaserMode && this.pet) {
        this.pet.targetX = e.clientX;
        this.pet.targetY = e.clientY;
      }

      this.checkHitTest(e.clientX, e.clientY);
    });

    window.addEventListener('mousedown', (e) => {
      const clickX = e.clientX;
      const clickY = e.clientY;

      // Check minigame clicks
      if (minigameEngine.activeGame) {
        minigameEngine.handleCanvasClick(clickX, clickY);
        return;
      }

      // Check pet grab
      if (this.pet && clickX >= this.pet.x && clickX <= this.pet.x + this.pet.width &&
          clickY >= this.pet.y && clickY <= this.pet.y + this.pet.height) {
        this.pet.startDrag(clickX, clickY);
        storageManager.data.pet.totalClicks += 1;
        storageManager.save();
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.pet && this.pet.isHeld) {
        this.pet.endDrag(this.mouseVelocity.x, this.mouseVelocity.y);
      }
    });
  }

  // Set Electron Window Click-Through dynamically
  checkHitTest(x, y) {
    if (!window.electronAPI || !window.electronAPI.setIgnoreMouseEvents) return;

    // Check if mouse is over pet bounds
    const isOverPet = this.pet && x >= this.pet.x - 10 && x <= this.pet.x + this.pet.width + 10 &&
                      y >= this.pet.y - 10 && y <= this.pet.y + this.pet.height + 10;

    // Check if mouse is over interactive DOM elements (dock, modals, overlay)
    const hoverElement = document.elementFromPoint(x, y);
    const isOverUI = hoverElement && hoverElement.closest('.interactive-element, #hudDock, .modal-content, #minigameOverlay');

    const shouldCaptureMouse = isOverPet || isOverUI || this.isLaserMode || minigameEngine.activeGame !== null;

    if (shouldCaptureMouse !== this.isHoveringPet) {
      this.isHoveringPet = shouldCaptureMouse;
      window.electronAPI.setIgnoreMouseEvents(!shouldCaptureMouse, { forward: true });
    }
  }

  toggleLaserMode() {
    this.isLaserMode = !this.isLaserMode;
    if (this.isLaserMode && this.pet) {
      this.pet.setState('LASER_CHASE');
      this.pet.say('Laser Time! 🚨', 2);
    } else if (this.pet) {
      this.pet.setState('IDLE');
    }
    return this.isLaserMode;
  }

  feedTreat() {
    if (!this.pet) return;
    this.pet.setState('EXCITED', 2.0);
    this.pet.say('Yummy bone treat! 🦴', 3);
    soundEngine.playBark(1.2);
    soundEngine.playTreatCrunch();
    particleEngine.spawnSparkles(this.pet.x + 24, this.pet.y + 24, 10);

    storageManager.data.pet.hunger = Math.min(100, storageManager.data.pet.hunger + 25);
    storageManager.data.pet.happiness = Math.min(100, storageManager.data.pet.happiness + 15);
    storageManager.data.pet.totalTreatsFed += 1;

    if (storageManager.data.pet.totalTreatsFed >= 10) {
      storageManager.unlockAchievement('treat_lover');
    }
    storageManager.save();
    hudController.updateMeters();
  }

  loop(timestamp) {
    const dt = Math.min(0.1, (timestamp - this.lastTime) / 1000);
    this.lastTime = timestamp;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Update & Draw Subsystems
    if (this.pet) {
      this.pet.update(dt, this.batteryLevel, this.isCharging);
      this.pet.draw(this.ctx);
    }

    minigameEngine.update(dt, this.pet, this.mousePos.x);
    minigameEngine.draw(this.ctx);

    particleEngine.update(dt);
    particleEngine.draw(this.ctx);

    // Draw Laser dot if laser mode active
    if (this.isLaserMode) {
      this.ctx.fillStyle = '#ff0055';
      this.ctx.shadowColor = '#ff0055';
      this.ctx.shadowBlur = 12;
      this.ctx.beginPath();
      this.ctx.arc(this.mousePos.x, this.mousePos.y, 6, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;
    }

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.gameEngine = new GameEngine();
