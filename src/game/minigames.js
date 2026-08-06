// Multi-Minigame Engine: Laser Blitz, Treat Catcher, Glitch Dodge
class MinigameEngine {
  constructor() {
    this.activeGame = null; // null, 'laserBlitz', 'treatCatcher', 'glitchDodge'
    this.score = 0;
    this.timer = 30;
    this.combo = 0;
    this.targets = [];
    this.lives = 3;
  }

  start(gameKey) {
    this.activeGame = gameKey;
    this.score = 0;
    this.timer = 30;
    this.combo = 0;
    this.targets = [];
    this.lives = 3;

    const overlay = document.getElementById('minigameOverlay');
    if (overlay) {
      overlay.classList.add('active');
      document.getElementById('mgName').innerText = 
        gameKey === 'laserBlitz' ? 'LASER BLITZ' :
        gameKey === 'treatCatcher' ? 'TREAT CATCHER' : 'GLITCH DODGE';
      this.updateHUD();
    }

    if (gameKey === 'laserBlitz') {
      this.spawnLaserTarget();
    }
  }

  update(dt, pet) {
    if (!this.activeGame) return;

    this.timer -= dt;
    this.updateHUD();

    if (this.timer <= 0 || this.lives <= 0) {
      this.endGame();
      return;
    }

    if (this.activeGame === 'laserBlitz') {
      // Auto pulse laser targets
      this.targets.forEach(t => {
        t.life -= dt;
      });
      this.targets = this.targets.filter(t => t.life > 0);
      if (this.targets.length < 2 && Math.random() < 0.1) {
        this.spawnLaserTarget();
      }
    } else if (this.activeGame === 'treatCatcher') {
      // Spawn falling treats
      if (Math.random() < 0.04) {
        this.targets.push({
          x: Math.random() * (window.innerWidth - 80) + 40,
          y: -20,
          vy: 3 + Math.random() * 3,
          type: Math.random() < 0.2 ? 'star' : 'fish'
        });
      }

      // Move treats down and hit-test with pet
      this.targets.forEach(t => {
        t.y += t.vy;
        // Hit test pet
        const dx = Math.abs(t.x - (pet.x + pet.width / 2));
        const dy = Math.abs(t.y - (pet.y + pet.height / 2));
        if (dx < 35 && dy < 35) {
          t.caught = true;
          this.score += t.type === 'star' ? 30 : 15;
          soundEngine.playCatch();
          particleEngine.spawnHearts(t.x, t.y, 5);
        }
      });
      this.targets = this.targets.filter(t => !t.caught && t.y < window.innerHeight);

    } else if (this.activeGame === 'glitchDodge') {
      // Spawn glitches and data cubes
      if (Math.random() < 0.05) {
        this.targets.push({
          x: Math.random() * (window.innerWidth - 80) + 40,
          y: -20,
          vy: 4 + Math.random() * 4,
          isGlitch: Math.random() < 0.65
        });
      }

      this.targets.forEach(t => {
        t.y += t.vy;
        const dx = Math.abs(t.x - (pet.x + pet.width / 2));
        const dy = Math.abs(t.y - (pet.y + pet.height / 2));
        if (dx < 30 && dy < 30) {
          t.hit = true;
          if (t.isGlitch) {
            this.lives -= 1;
            pet.setState('EXCITED', 0.5);
            soundEngine.playLaserZap();
          } else {
            this.score += 25;
            soundEngine.playCatch();
            particleEngine.spawnSparkles(t.x, t.y, 6);
          }
        }
      });
      this.targets = this.targets.filter(t => !t.hit && t.y < window.innerHeight);
    }
  }

  spawnLaserTarget() {
    this.targets.push({
      x: Math.random() * (window.innerWidth - 120) + 60,
      y: Math.random() * (window.innerHeight - 200) + 60,
      radius: 18,
      life: 2.5
    });
  }

  handleCanvasClick(x, y) {
    if (this.activeGame === 'laserBlitz') {
      for (let i = this.targets.length - 1; i >= 0; i--) {
        const t = this.targets[i];
        const dist = Math.hypot(x - t.x, y - t.y);
        if (dist <= t.radius + 10) {
          this.targets.splice(i, 1);
          this.combo += 1;
          this.score += 10 + this.combo * 5;
          soundEngine.playLaserZap();
          particleEngine.spawnSparkles(t.x, t.y, 8);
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
      pet.say(isNewHigh ? `New High Score: ${finalScore}! 🎉` : `Game Over! Score: ${finalScore}`, 4);
      pet.setState('EXCITED', 2.0);
    }
  }

  draw(ctx) {
    if (!this.activeGame) return;

    if (this.activeGame === 'laserBlitz') {
      this.targets.forEach(t => {
        // Pulse outer ring
        ctx.strokeStyle = '#ff007f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius + Math.sin(Date.now() * 0.01) * 4, 0, Math.PI * 2);
        ctx.stroke();

        // Inner glowing dot
        ctx.fillStyle = '#00f0ff';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 6, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (this.activeGame === 'treatCatcher') {
      this.targets.forEach(t => {
        ctx.font = '24px sans-serif';
        ctx.fillText(t.type === 'star' ? '⭐' : '🦴', t.x - 12, t.y + 10);
      });
    } else if (this.activeGame === 'glitchDodge') {
      this.targets.forEach(t => {
        if (t.isGlitch) {
          ctx.fillStyle = '#ff0055';
          ctx.fillRect(t.x - 12, t.y - 12, 24, 24);
        } else {
          ctx.fillStyle = '#00ff88';
          ctx.beginPath();
          ctx.arc(t.x, t.y, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
  }
}

const minigameEngine = new MinigameEngine();
