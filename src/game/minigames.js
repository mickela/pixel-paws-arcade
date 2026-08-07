// Multi-Minigame Engine: Laser Blitz, Treat Catcher, Glitch Dodge
class MinigameEngine {
  constructor() {
    this.activeGame = null; // null, 'laserBlitz', 'treatCatcher', 'glitchDodge'
    this.score = 0;
    this.timer = 30;
    this.combo = 0;
    this.targets = [];
    this.lives = 3;
    this.popups = []; // Floating score texts (+15, +25, etc.)
    this.bannerTimer = 0;
    this.bannerText = '';
  }

  start(gameKey) {
    this.activeGame = gameKey;
    this.score = 0;
    this.timer = 30;
    this.combo = 0;
    this.targets = [];
    this.lives = 3;
    this.popups = [];
    this.bannerTimer = 2.5;

    // FORCE Electron to capture mouse events on full screen during minigame
    if (window.electronAPI && window.electronAPI.setIgnoreMouseEvents) {
      window.electronAPI.setIgnoreMouseEvents(false);
    }

    const overlay = document.getElementById('minigameOverlay');
    if (overlay) {
      overlay.classList.add('active');
      const nameElem = document.getElementById('mgName');

      if (gameKey === 'laserBlitz') {
        nameElem.innerText = 'LASER BLITZ';
        this.bannerText = 'Click the glowing laser targets fast!';
        for (let i = 0; i < 3; i++) this.spawnLaserTarget();
      } else if (gameKey === 'treatCatcher') {
        nameElem.innerText = 'TREAT CATCHER';
        this.bannerText = 'Move Pup left & right to catch bones 🦴!';
      } else if (gameKey === 'glitchDodge') {
        nameElem.innerText = 'GLITCH DODGE';
        this.bannerText = 'Dodge red glitches 👾 & catch data cubes 🟩!';
      }
      this.updateHUD();
    }

    const pet = window.gameEngine ? window.gameEngine.pet : null;
    if (pet) {
      pet.setState('MINIGAME');
      pet.say(`Let's play ${gameKey}! 🎮`, 2.5);
    }
  }

  update(dt, pet, mouseX) {
    if (!this.activeGame) return;

    this.timer -= dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    // Update Floating Score Popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 30 * dt;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / 0.8);
      if (p.life <= 0) this.popups.splice(i, 1);
    }

    this.updateHUD();

    if (this.timer <= 0 || this.lives <= 0) {
      this.endGame();
      return;
    }

    // Direct Pet Movement for Treat Catcher & Glitch Dodge
    if ((this.activeGame === 'treatCatcher' || this.activeGame === 'glitchDodge') && pet) {
      const targetPetX = Math.max(20, Math.min(window.innerWidth - 60, mouseX - 24));
      pet.x += (targetPetX - pet.x) * 0.25; // Smooth follow
      pet.facing = targetPetX > pet.x ? 1 : -1;
      pet.y = window.innerHeight - 65;
    }

    if (this.activeGame === 'laserBlitz') {
      // Auto pulse and respawn laser targets
      this.targets.forEach(t => { t.life -= dt; });
      this.targets = this.targets.filter(t => t.life > 0);
      while (this.targets.length < 4) {
        this.spawnLaserTarget();
      }

    } else if (this.activeGame === 'treatCatcher') {
      // Spawn falling bone treats & stars
      if (Math.random() < 0.08) {
        this.targets.push({
          x: Math.random() * (window.innerWidth - 100) + 50,
          y: -30,
          vy: 4 + Math.random() * 4,
          type: Math.random() < 0.25 ? 'star' : 'bone',
          size: 36
        });
      }

      // Move treats down and hit-test pet
      this.targets.forEach(t => {
        t.y += t.vy;
        if (pet) {
          const dx = Math.abs(t.x - (pet.x + pet.width / 2));
          const dy = Math.abs(t.y - (pet.y + pet.height / 2));
          if (dx < 40 && dy < 40) {
            t.caught = true;
            const pts = t.type === 'star' ? 35 : 20;
            this.score += pts;
            this.addPopup(t.x, t.y, `+${pts}`, t.type === 'star' ? '#ffe600' : '#00ff88');
            soundEngine.playCatch();
            particleEngine.spawnHearts(t.x, t.y, 6);
          }
        }
      });
      this.targets = this.targets.filter(t => !t.caught && t.y < window.innerHeight + 40);

    } else if (this.activeGame === 'glitchDodge') {
      // Spawn glitches and data cubes
      if (Math.random() < 0.09) {
        this.targets.push({
          x: Math.random() * (window.innerWidth - 100) + 50,
          y: -30,
          vy: 5 + Math.random() * 4,
          isGlitch: Math.random() < 0.6,
          size: 34
        });
      }

      this.targets.forEach(t => {
        t.y += t.vy;
        if (pet) {
          const dx = Math.abs(t.x - (pet.x + pet.width / 2));
          const dy = Math.abs(t.y - (pet.y + pet.height / 2));
          if (dx < 35 && dy < 35) {
            t.hit = true;
            if (t.isGlitch) {
              this.lives -= 1;
              this.addPopup(t.x, t.y, 'GLITCH HIT! -1 HP', '#ff0055');
              pet.setState('EXCITED', 0.5);
              soundEngine.playLaserZap();
            } else {
              this.score += 30;
              this.addPopup(t.x, t.y, '+30 DATA', '#00f0ff');
              soundEngine.playCatch();
              particleEngine.spawnSparkles(t.x, t.y, 8);
            }
          }
        }
      });
      this.targets = this.targets.filter(t => !t.hit && t.y < window.innerHeight + 40);
    }
  }

  spawnLaserTarget() {
    this.targets.push({
      x: Math.random() * (window.innerWidth - 140) + 70,
      y: Math.random() * (window.innerHeight - 240) + 80,
      radius: 28,
      maxLife: 3.5,
      life: 3.5
    });
  }

  handleCanvasClick(x, y) {
    if (this.activeGame === 'laserBlitz') {
      for (let i = this.targets.length - 1; i >= 0; i--) {
        const t = this.targets[i];
        const dist = Math.hypot(x - t.x, y - t.y);
        if (dist <= t.radius + 15) {
          this.targets.splice(i, 1);
          this.combo += 1;
          const pts = 15 + this.combo * 5;
          this.score += pts;
          this.addPopup(t.x, t.y, `+${pts} (${this.combo}x)`, '#00f0ff');
          soundEngine.playLaserZap();
          particleEngine.spawnSparkles(t.x, t.y, 10);
          this.spawnLaserTarget();

          if (this.combo >= 10) {
            storageManager.unlockAchievement('laser_master');
          }
          return true;
        }
      }
    }
    return false;
  }

  addPopup(x, y, text, color = '#00f0ff') {
    this.popups.push({ x, y, text, color, life: 0.8 });
  }

  updateHUD() {
    document.getElementById('mgScore').innerText = this.score;
    document.getElementById('mgTime').innerText = Math.max(0, Math.ceil(this.timer));
  }

  endGame() {
    const finalScore = this.score;
    const gameKey = this.activeGame;
    this.activeGame = null;

    const overlay = document.getElementById('minigameOverlay');
    if (overlay) overlay.classList.remove('active');

    const isNewHigh = storageManager.updateHighScore(gameKey, finalScore);
    storageManager.addXP(Math.floor(finalScore / 5));

    soundEngine.playAchievement();

    const pet = window.gameEngine ? window.gameEngine.pet : null;
    if (pet) {
      pet.setState('EXCITED', 2.0);
      pet.say(isNewHigh ? `New High Score: ${finalScore}! 🎉` : `Game Over! Score: ${finalScore}`, 4);
    }
  }

  draw(ctx) {
    if (!this.activeGame) return;

    ctx.save();

    // 1. Draw Instructions Banner for first few seconds
    if (this.bannerTimer > 0) {
      ctx.fillStyle = 'rgba(18, 22, 36, 0.85)';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      const bw = 420;
      const bh = 50;
      const bx = (window.innerWidth - bw) / 2;
      const by = 90;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffe600';
      ctx.font = 'bold 15px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.bannerText, window.innerWidth / 2, by + 30);
    }

    // 2. Render Laser Blitz Targets
    if (this.activeGame === 'laserBlitz') {
      this.targets.forEach(t => {
        const pulse = Math.sin(Date.now() * 0.01) * 5;

        // Outer Glow Aura
        ctx.fillStyle = 'rgba(255, 0, 127, 0.2)';
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius + 14 + pulse, 0, Math.PI * 2);
        ctx.fill();

        // Concentric Rings
        ctx.strokeStyle = '#ff007f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius + pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius * 0.6, 0, Math.PI * 2);
        ctx.stroke();

        // Crosshairs
        ctx.strokeStyle = '#ffe600';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(t.x - t.radius - 8, t.y); ctx.lineTo(t.x + t.radius + 8, t.y);
        ctx.moveTo(t.x, t.y - t.radius - 8); ctx.lineTo(t.x, t.y + t.radius + 8);
        ctx.stroke();

        // Center Dot
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 6, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // 3. Render Treat Catcher Objects
    else if (this.activeGame === 'treatCatcher') {
      this.targets.forEach(t => {
        // Outer glowing ring
        ctx.fillStyle = t.type === 'star' ? 'rgba(255, 230, 0, 0.25)' : 'rgba(0, 255, 136, 0.25)';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 22, 0, Math.PI * 2);
        ctx.fill();

        // Emoji Treat Icon
        ctx.font = '32px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(t.type === 'star' ? '⭐' : '🦴', t.x, t.y + 10);
      });
    }

    // 4. Render Glitch Dodge Objects
    else if (this.activeGame === 'glitchDodge') {
      this.targets.forEach(t => {
        ctx.textAlign = 'center';
        if (t.isGlitch) {
          // Red Glitch Hazard
          ctx.fillStyle = 'rgba(255, 0, 85, 0.3)';
          ctx.beginPath();
          ctx.arc(t.x, t.y, 24, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '32px sans-serif';
          ctx.fillText('👾', t.x, t.y + 10);
        } else {
          // Green Data Cube
          ctx.fillStyle = 'rgba(0, 240, 255, 0.3)';
          ctx.beginPath();
          ctx.arc(t.x, t.y, 22, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '30px sans-serif';
          ctx.fillText('🟩', t.x, t.y + 10);
        }
      });
    }

    // 5. Draw Floating Score Popups
    this.popups.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.font = "bold 18px 'Press Start 2P', cursive, sans-serif";
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    });

    ctx.restore();
  }
}

const minigameEngine = new MinigameEngine();
