// Glassmorphism HUD Controller, Movable Dock & Modal UI Manager
class HUDController {
  constructor() {
    this.activeModal = null;
    this.positions = ['pos-bottom', 'pos-top', 'pos-right', 'pos-left'];
    this.currentPosIndex = 0;
    this.isDraggingDock = false;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
  }

  init() {
    this.setupDockButtons();
    this.setupModalControls();
    this.setupDockPositionControls();
    this.setupTrayListeners();
    this.updateMeters();
    
    // Periodically decay pet hunger & update meters
    setInterval(() => {
      if (storageManager.data.pet.hunger > 10) {
        storageManager.data.pet.hunger -= 1;
        this.updateMeters();
      }
    }, 15000);
  }

  setupDockPositionControls() {
    const dock = document.getElementById('hudDock');
    const dragHandle = document.getElementById('dockDragHandle');
    const btnPos = document.getElementById('btnDockPos');
    const btnClose = document.getElementById('btnDockClose');
    const btnReopen = document.getElementById('dockReopenBtn');

    // 1. Cycle Position Presets (Bottom -> Top -> Right -> Left)
    btnPos.addEventListener('click', () => {
      this.currentPosIndex = (this.currentPosIndex + 1) % this.positions.length;
      const newPosClass = this.positions[this.currentPosIndex];
      
      // Reset inline drag styles so CSS snap classes take full effect
      dock.style.left = '';
      dock.style.top = '';
      dock.style.bottom = '';
      dock.style.right = '';
      dock.style.transform = '';

      dock.className = `interactive-element ${newPosClass}`;
      btnPos.innerText = 
        newPosClass === 'pos-bottom' ? '📍 Bottom' :
        newPosClass === 'pos-top' ? '📍 Top' :
        newPosClass === 'pos-right' ? '📍 Right' : '📍 Left';
      
      soundEngine.playCatch();
    });

    // 2. Close / Hide Dock & Show Floating Reopen Button
    btnClose.addEventListener('click', () => {
      this.hideDock();
    });

    btnReopen.addEventListener('click', () => {
      this.showDock();
    });

    // 3. Free Drag-and-Drop HUD Dock
    dragHandle.addEventListener('mousedown', (e) => {
      this.isDraggingDock = true;
      const rect = dock.getBoundingClientRect();
      this.dragOffsetX = e.clientX - rect.left;
      this.dragOffsetY = e.clientY - rect.top;

      // Remove CSS preset class transforms when freely dragging
      dock.className = 'interactive-element';
      dock.style.transform = 'none';
      dock.style.bottom = 'auto';
      dock.style.right = 'auto';
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isDraggingDock) return;
      const newLeft = Math.max(10, Math.min(window.innerWidth - dock.offsetWidth - 10, e.clientX - this.dragOffsetX));
      const newTop = Math.max(10, Math.min(window.innerHeight - dock.offsetHeight - 10, e.clientY - this.dragOffsetY));
      dock.style.left = `${newLeft}px`;
      dock.style.top = `${newTop}px`;
    });

    window.addEventListener('mouseup', () => {
      if (this.isDraggingDock) {
        this.isDraggingDock = false;
      }
    });
  }

  hideDock() {
    const dock = document.getElementById('hudDock');
    const btnReopen = document.getElementById('dockReopenBtn');
    if (dock) dock.classList.add('hidden');
    if (btnReopen) btnReopen.classList.add('show');
  }

  showDock() {
    const dock = document.getElementById('hudDock');
    const btnReopen = document.getElementById('dockReopenBtn');
    if (dock) dock.classList.remove('hidden');
    if (btnReopen) btnReopen.classList.remove('show');
  }

  toggleDockVisibility() {
    const dock = document.getElementById('hudDock');
    if (dock && dock.classList.contains('hidden')) {
      this.showDock();
    } else {
      this.hideDock();
    }
  }

  setupTrayListeners() {
    if (window.electronAPI && window.electronAPI.onTrayAction) {
      window.electronAPI.onTrayAction((action, payload) => {
        if (action === 'feed') {
          window.gameEngine.feedTreat();
        } else if (action === 'toggle-laser') {
          const active = window.gameEngine.toggleLaserMode();
          document.getElementById('btnLaser').classList.toggle('active', active);
        } else if (action === 'open-modal') {
          if (payload === 'modalAchievements') this.renderAchievements();
          if (payload === 'modalScores') this.renderHighScores();
          this.openModal(payload);
        } else if (action === 'set-skin') {
          storageManager.data.pet.skin = payload;
          storageManager.save();
          soundEngine.playBark(1.2);
          if (window.gameEngine.pet) {
            window.gameEngine.pet.say(`Switched skin to ${payload}! ✨`, 2.5);
          }
        } else if (action === 'reset-position') {
          if (window.gameEngine.pet) {
            window.gameEngine.pet.x = window.innerWidth / 2 - 24;
            window.gameEngine.pet.y = window.innerHeight / 2;
            window.gameEngine.pet.setState('FALLING');
            window.gameEngine.pet.say('Teleported home! 🏠', 2);
          }
        } else if (action === 'toggle-sound') {
          const isMuted = soundEngine.toggleMute();
          document.getElementById('btnAudio').innerText = isMuted ? '🔇 Sound' : '🔊 Sound';
        } else if (action === 'toggle-dock') {
          this.toggleDockVisibility();
        }
      });
    }
  }

  setupDockButtons() {
    document.getElementById('btnFeed').addEventListener('click', () => {
      window.gameEngine.feedTreat();
    });

    document.getElementById('btnLaser').addEventListener('click', (e) => {
      const active = window.gameEngine.toggleLaserMode();
      e.currentTarget.classList.toggle('active', active);
    });

    document.getElementById('btnMinigames').addEventListener('click', () => {
      this.openModal('modalMinigames');
    });

    document.getElementById('btnAchievements').addEventListener('click', () => {
      this.renderAchievements();
      this.openModal('modalAchievements');
    });

    document.getElementById('btnScores').addEventListener('click', () => {
      this.renderHighScores();
      this.openModal('modalScores');
    });

    document.getElementById('btnSkins').addEventListener('click', () => {
      this.openModal('modalSkins');
    });

    document.getElementById('btnAudio').addEventListener('click', (e) => {
      const isMuted = soundEngine.toggleMute();
      e.currentTarget.innerText = isMuted ? '🔇 Sound' : '🔊 Sound';
    });
  }

  setupModalControls() {
    document.querySelectorAll('.close-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.closeModals();
      });
    });

    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeModals();
      });
    });

    document.querySelectorAll('.mg-select-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const gameKey = e.currentTarget.dataset.game;
        this.closeModals();
        minigameEngine.start(gameKey);
      });
    });

    document.querySelectorAll('.skin-select-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const skin = e.currentTarget.dataset.skin;
        storageManager.data.pet.skin = skin;
        storageManager.save();
        soundEngine.playBark(1.2);
        if (window.gameEngine.pet) {
          window.gameEngine.pet.say(`Switched breed to ${skin}! ✨`, 2.5);
        }
        this.closeModals();
      });
    });
  }

  updateMeters() {
    const pet = storageManager.data.pet;
    document.getElementById('fillHunger').style.width = `${pet.hunger}%`;
    document.getElementById('fillHappiness').style.width = `${pet.happiness}%`;
    document.getElementById('fillEnergy').style.width = `${pet.energy}%`;
    document.getElementById('txtLevel').innerText = `Lvl ${pet.level}`;
  }

  openModal(modalId) {
    this.closeModals();
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('open');
      this.activeModal = modal;
    }
  }

  closeModals() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
    this.activeModal = null;
  }

  renderAchievements() {
    const container = document.getElementById('achievementsList');
    if (!container) return;

    container.innerHTML = '';
    const achs = storageManager.data.achievements;

    for (const key in achs) {
      const a = achs[key];
      const card = document.createElement('div');
      card.className = `item-card ${a.unlocked ? 'unlocked' : ''}`;
      card.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
          <div class="item-icon">${a.icon}</div>
          <div>
            <div class="item-title">${a.title} ${a.unlocked ? '✅' : '🔒'}</div>
            <div class="item-desc">${a.desc}</div>
          </div>
        </div>
      `;
      container.appendChild(card);
    }
  }

  renderHighScores() {
    const container = document.getElementById('scoresList');
    if (!container) return;

    const scores = storageManager.data.highScores;
    container.innerHTML = `
      <div class="score-row">
        <span class="score-rank">🚨 LASER BLITZ</span>
        <span class="score-val">${scores.laserBlitz || 0} pts</span>
      </div>
      <div class="score-row">
        <span class="score-rank">🦴 TREAT CATCHER</span>
        <span class="score-val">${scores.treatCatcher || 0} pts</span>
      </div>
      <div class="score-row">
        <span class="score-rank">👾 GLITCH DODGE</span>
        <span class="score-val">${scores.glitchDodge || 0} pts</span>
      </div>
    `;
  }
}

const hudController = new HUDController();
