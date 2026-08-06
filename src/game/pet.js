// Pixel Pup Companion AI State Machine & Physics Renderer
class Pet {
  constructor(canvas) {
    this.canvas = canvas;
    this.x = window.innerWidth / 2;
    this.y = window.innerHeight - 60;
    this.width = 48;
    this.height = 48;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left

    // Physics
    this.gravity = 0.5;
    this.bounce = 0.4;
    this.isGrounded = false;
    this.groundY = window.innerHeight - 60;

    // States: IDLE, ROAM, DRAGGING, FALLING, SLEEPING, EXCITED, LASER_CHASE, MINIGAME
    this.state = 'IDLE';
    this.stateTimer = 0;
    this.animFrame = 0;
    this.animTimer = 0;

    // Interaction targets
    this.targetX = null;
    this.targetY = null;
    this.isHeld = false;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;

    // Speech bubble state
    this.speechText = '';
    this.speechTimer = 0;
  }

  update(dt, batteryLevel = 1.0, isBatteryCharging = true) {
    this.groundY = window.innerHeight - 60;
    this.animTimer += dt;
    if (this.animTimer > 0.15) {
      this.animFrame = (this.animFrame + 1) % 4;
      this.animTimer = 0;
    }

    // Low battery check: auto-sleep if battery < 0.20 and not charging
    if (batteryLevel < 0.20 && !isBatteryCharging && this.state !== 'SLEEPING' && !this.isHeld) {
      this.setState('SLEEPING');
      this.say('Pup Low Battery... zZz 🐶', 3);
    }

    // Speech timer count down
    if (this.speechTimer > 0) {
      this.speechTimer -= dt;
      if (this.speechTimer <= 0) {
        this.hideSpeech();
      }
    }

    // Dragging physics overrides state
    if (this.isHeld) {
      this.vx = 0;
      this.vy = 0;
      return;
    }

    // Apply Gravity when in air
    if (!this.isGrounded && this.state !== 'MINIGAME') {
      this.vy += this.gravity;
      this.y += this.vy;

      if (this.y >= this.groundY) {
        this.y = this.groundY;
        this.vy = -this.vy * this.bounce;
        if (Math.abs(this.vy) < 1) {
          this.vy = 0;
          this.isGrounded = true;
          if (this.state === 'FALLING') {
            this.setState('IDLE');
          }
        }
      }
    }

    // State Machine logic
    this.stateTimer -= dt;
    switch (this.state) {
      case 'IDLE':
        this.vx = 0;
        if (this.stateTimer <= 0) {
          if (Math.random() < 0.6) {
            this.setState('ROAM');
          } else {
            this.stateTimer = 2 + Math.random() * 4;
            if (Math.random() < 0.3) soundEngine.playBark(1.1);
          }
        }
        break;

      case 'ROAM':
        this.x += this.vx;
        if (this.x < 40) {
          this.x = 40;
          this.facing = 1;
          this.vx = 1.5 + Math.random();
        } else if (this.x > window.innerWidth - 80) {
          this.x = window.innerWidth - 80;
          this.facing = -1;
          this.vx = -(1.5 + Math.random());
        }

        if (this.stateTimer <= 0) {
          this.setState('IDLE');
        }
        break;

      case 'LASER_CHASE':
        if (this.targetX !== null) {
          const dx = this.targetX - (this.x + this.width / 2);
          if (Math.abs(dx) > 10) {
            this.facing = dx > 0 ? 1 : -1;
            this.vx = this.facing * 4;
            this.x += this.vx;
          } else {
            this.vx = 0;
            if (this.isGrounded && Math.random() < 0.2) {
              this.vy = -5;
              this.isGrounded = false;
              soundEngine.playCatch();
            }
          }
        }
        break;

      case 'SLEEPING':
        this.vx = 0;
        if (storageManager.data.pet.energy < 100) {
          storageManager.data.pet.energy = Math.min(100, storageManager.data.pet.energy + dt * 5);
          if (storageManager.data.pet.energy === 100) {
            storageManager.unlockAchievement('napper');
          }
        }
        if (Math.random() < 0.05) {
          particleEngine.spawnZZZ(this.x + 20, this.y - 10);
        }
        break;

      case 'EXCITED':
        this.vx = 0;
        if (this.isGrounded && this.stateTimer > 0.5) {
          this.vy = -6;
          this.isGrounded = false;
          soundEngine.playBark(1.3);
          particleEngine.spawnHearts(this.x + 24, this.y, 4);
        }
        if (this.stateTimer <= 0) {
          this.setState('IDLE');
        }
        break;
    }
  }

  setState(newState, duration = 0) {
    this.state = newState;
    this.stateTimer = duration;

    if (newState === 'ROAM') {
      this.facing = Math.random() < 0.5 ? 1 : -1;
      this.vx = this.facing * (1.2 + Math.random() * 0.8);
      this.stateTimer = 3 + Math.random() * 5;
    } else if (newState === 'EXCITED') {
      this.stateTimer = duration || 2.0;
    } else if (newState === 'FALLING') {
      this.isGrounded = false;
    }
  }

  startDrag(mouseX, mouseY) {
    this.isHeld = true;
    this.isGrounded = false;
    this.dragOffsetX = mouseX - this.x;
    this.dragOffsetY = mouseY - this.y;
    this.setState('DRAGGING');
    soundEngine.playBark(1.4);
  }

  dragTo(mouseX, mouseY) {
    if (!this.isHeld) return;
    const oldX = this.x;
    this.x = mouseX - this.dragOffsetX;
    this.y = mouseY - this.dragOffsetY;
    if (this.x !== oldX) {
      this.facing = this.x > oldX ? 1 : -1;
    }
  }

  endDrag(releaseVx = 0, releaseVy = 0) {
    if (!this.isHeld) return;
    this.isHeld = false;
    this.vx = releaseVx * 0.5;
    this.vy = releaseVy * 0.5;
    this.setState('FALLING');
  }

  say(text, duration = 3) {
    this.speechText = text;
    this.speechTimer = duration;

    const elem = document.getElementById('speechBubble');
    if (elem) {
      elem.innerText = text;
      elem.style.left = `${Math.min(window.innerWidth - 180, Math.max(10, this.x - 20))}px`;
      elem.style.top = `${Math.max(10, this.y - 45)}px`;
      elem.classList.add('show');
    }
  }

  hideSpeech() {
    const elem = document.getElementById('speechBubble');
    if (elem) {
      elem.classList.remove('show');
    }
  }

  // Draw Pixel Dog on Canvas dynamically
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x + (this.facing === -1 ? this.width : 0), this.y);
    if (this.facing === -1) {
      ctx.scale(-1, 1);
    }

    const skin = storageManager.data.pet.skin || 'dog';
    const bounceOffset = (this.state === 'ROAM' || this.state === 'LASER_CHASE') ? (this.animFrame % 2) * 3 : 0;

    if (skin === 'retriever') {
      this.drawGoldenRetriever(ctx, bounceOffset);
    } else if (skin === 'shiba') {
      this.drawShibaInu(ctx, bounceOffset);
    } else if (skin === 'husky') {
      this.drawSiberianHusky(ctx, bounceOffset);
    } else {
      this.drawCyberPup(ctx, bounceOffset);
    }

    ctx.restore();
  }

  drawCyberPup(ctx, bounce) {
    const y = bounce;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(24, 44, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(4, 10 + y, 8, 18);
    ctx.fillRect(36, 10 + y, 8, 18);

    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(8, 18 + y, 32, 22);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(10, 8 + y, 28, 18);

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(18, 18 + y, 12, 8);
    ctx.fillStyle = '#000';
    ctx.fillRect(22, 18 + y, 4, 3);

    ctx.fillStyle = '#ff007f';
    ctx.fillRect(23, 22 + y, 3, 4);

    if (this.state === 'SLEEPING') {
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 14 + y); ctx.lineTo(19, 14 + y);
      ctx.moveTo(29, 14 + y); ctx.lineTo(34, 14 + y);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffe600';
      ctx.fillRect(14, 12 + y, 5, 5);
      ctx.fillRect(29, 12 + y, 5, 5);
      ctx.fillStyle = '#000';
      ctx.fillRect(16, 13 + y, 2, 3);
      ctx.fillRect(31, 13 + y, 2, 3);
    }

    const tailWag = Math.sin(Date.now() * 0.012) * 8;
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(8, 28 + y);
    ctx.quadraticCurveTo(-4, 18 + y, -8, 8 + y + tailWag);
    ctx.stroke();

    ctx.fillStyle = '#00ff88';
    ctx.fillRect(10, 38 + y, 7, 6);
    ctx.fillRect(31, 38 + y, 7, 6);
  }

  drawGoldenRetriever(ctx, bounce) {
    const y = bounce;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(24, 44, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d97706';
    ctx.fillRect(4, 10 + y, 8, 18);
    ctx.fillRect(36, 10 + y, 8, 18);

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(8, 18 + y, 32, 22);

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(10, 8 + y, 28, 18);

    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(18, 18 + y, 12, 8);
    ctx.fillStyle = '#000';
    ctx.fillRect(22, 18 + y, 4, 3);

    ctx.fillStyle = '#451a03';
    ctx.fillRect(14, 12 + y, 5, 5);
    ctx.fillRect(29, 12 + y, 5, 5);

    const tailWag = Math.sin(Date.now() * 0.012) * 8;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(8, 28 + y);
    ctx.quadraticCurveTo(-4, 18 + y, -8, 8 + y + tailWag);
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(10, 38 + y, 7, 6);
    ctx.fillRect(31, 38 + y, 7, 6);
  }

  drawShibaInu(ctx, bounce) {
    const y = bounce;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(24, 44, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(10, 10 + y); ctx.lineTo(15, 0 + y); ctx.lineTo(20, 10 + y); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(28, 10 + y); ctx.lineTo(33, 0 + y); ctx.lineTo(38, 10 + y); ctx.fill();

    ctx.fillStyle = '#f97316';
    ctx.fillRect(8, 18 + y, 32, 22);
    ctx.fillStyle = '#fff';
    ctx.fillRect(16, 22 + y, 16, 18);

    ctx.fillStyle = '#f97316';
    ctx.fillRect(10, 10 + y, 28, 16);

    ctx.fillStyle = '#fff';
    ctx.fillRect(18, 18 + y, 12, 7);
    ctx.fillStyle = '#000';
    ctx.fillRect(22, 18 + y, 4, 3);

    ctx.fillStyle = '#000';
    ctx.fillRect(15, 13 + y, 4, 4);
    ctx.fillRect(29, 13 + y, 4, 4);

    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(4, 20 + y, 8, Math.PI * 0.5, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.fillRect(10, 38 + y, 7, 6);
    ctx.fillRect(31, 38 + y, 7, 6);
  }

  // Siberian Husky Renderer (Black, Slate Gray, Pure White Mask, Ice-Blue Eyes)
  drawSiberianHusky(ctx, bounce) {
    const y = bounce;

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(24, 44, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pointed Husky Ears (Dark Slate Gray with Pink inner ear)
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(8, 10 + y); ctx.lineTo(13, -2 + y); ctx.lineTo(18, 10 + y); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(30, 10 + y); ctx.lineTo(35, -2 + y); ctx.lineTo(40, 10 + y); ctx.fill();

    // Pink inner ears
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.moveTo(11, 8 + y); ctx.lineTo(13, 2 + y); ctx.lineTo(16, 8 + y); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(32, 8 + y); ctx.lineTo(35, 2 + y); ctx.lineTo(38, 8 + y); ctx.fill();

    // Body (Dark Slate Coat with Pure White Belly)
    ctx.fillStyle = '#334155';
    ctx.fillRect(8, 18 + y, 32, 22);
    ctx.fillStyle = '#f8fafc'; // Crisp white chest
    ctx.fillRect(14, 22 + y, 20, 18);

    // Head (Black cap & white mask blaze)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(10, 8 + y, 28, 18);

    // White Husky Face Mask
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(12, 14 + y, 24, 12);
    ctx.fillRect(21, 9 + y, 6, 6); // White forehead blaze line

    // Snout & Nose
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(18, 18 + y, 12, 7);
    ctx.fillStyle = '#020617'; // Jet black nose
    ctx.fillRect(22, 18 + y, 4, 3);

    // Piercing Ice-Blue Husky Eyes
    if (this.state === 'SLEEPING') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 14 + y); ctx.lineTo(19, 14 + y);
      ctx.moveTo(29, 14 + y); ctx.lineTo(34, 14 + y);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#38bdf8'; // Ice blue
      ctx.fillRect(14, 12 + y, 5, 5);
      ctx.fillRect(29, 12 + y, 5, 5);
      ctx.fillStyle = '#000';
      ctx.fillRect(16, 13 + y, 2, 3);
      ctx.fillRect(31, 13 + y, 2, 3);
    }

    // Fluffy Bushy Tail with White Tip
    const tailWag = Math.sin(Date.now() * 0.012) * 8;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(8, 28 + y);
    ctx.quadraticCurveTo(-4, 18 + y, -8, 6 + y + tailWag);
    ctx.stroke();

    // White Tail Tip
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-6, 10 + y + tailWag);
    ctx.lineTo(-8, 6 + y + tailWag);
    ctx.stroke();

    // White Paws
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(10, 38 + y, 7, 6);
    ctx.fillRect(31, 38 + y, 7, 6);
  }
}
