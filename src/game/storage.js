// Storage Manager with Electron IPC disk save and fallback localStorage
class StorageManager {
  constructor() {
    this.defaultData = {
      pet: {
        name: 'PixelPup',
        skin: 'dog', // 'dog' (Cyber Pup), 'retriever' (Golden Retriever), 'shiba' (Shiba Inu), 'robo' (Robo Hound)
        level: 1,
        xp: 0,
        hunger: 80,
        happiness: 90,
        energy: 100,
        totalTreatsFed: 0,
        totalClipboardObserved: 0,
        totalClicks: 0
      },
      highScores: {
        laserBlitz: 0,
        treatCatcher: 0,
        glitchDodge: 0
      },
      achievements: {
        first_copy: { title: 'Watchdog', desc: 'Copy text to clipboard while pup is watching', unlocked: false, icon: '📋' },
        laser_master: { title: 'Laser Chaser', desc: 'Score 10+ hits in Laser Blitz', unlocked: false, icon: '🚨' },
        treat_lover: { title: 'Good Boy', desc: 'Feed PixelPup 10 delicious bones', unlocked: false, icon: '🦴' },
        arcade_champ: { title: 'Arcade Champion', desc: 'Score 500+ in any minigame', unlocked: false, icon: '🏆' },
        level_up: { title: 'Growing Up', desc: 'Reach Pup Level 2', unlocked: false, icon: '⭐' },
        napper: { title: 'Power Napper', desc: 'Let pup fully restore energy to 100%', unlocked: false, icon: '💤' }
      }
    };
    this.data = JSON.parse(JSON.stringify(this.defaultData));
  }

  async init() {
    try {
      if (window.electronAPI && window.electronAPI.loadGameData) {
        const saved = await window.electronAPI.loadGameData();
        if (saved) {
          this.data = this.mergeData(this.defaultData, saved);
        }
      } else {
        const savedLocal = localStorage.getItem('pixel_paws_data');
        if (savedLocal) {
          this.data = this.mergeData(this.defaultData, JSON.parse(savedLocal));
        }
      }
    } catch (e) {
      console.warn('Could not load save file, using default data:', e);
    }
  }

  mergeData(defaults, saved) {
    const result = JSON.parse(JSON.stringify(defaults));
    if (saved.pet) Object.assign(result.pet, saved.pet);
    if (saved.highScores) Object.assign(result.highScores, saved.highScores);
    if (saved.achievements) {
      for (const key in saved.achievements) {
        if (result.achievements[key]) {
          result.achievements[key].unlocked = saved.achievements[key].unlocked;
        }
      }
    }
    return result;
  }

  async save() {
    try {
      if (window.electronAPI && window.electronAPI.saveGameData) {
        await window.electronAPI.saveGameData(this.data);
      } else {
        localStorage.setItem('pixel_paws_data', JSON.stringify(this.data));
      }
    } catch (e) {
      console.error('Error writing save data:', e);
    }
  }

  unlockAchievement(key) {
    if (this.data.achievements[key] && !this.data.achievements[key].unlocked) {
      this.data.achievements[key].unlocked = true;
      this.save();
      soundEngine.playAchievement();
      return this.data.achievements[key];
    }
    return null;
  }

  updateHighScore(gameKey, score) {
    if (score > (this.data.highScores[gameKey] || 0)) {
      this.data.highScores[gameKey] = score;
      if (score >= 500) {
        this.unlockAchievement('arcade_champ');
      }
      this.save();
      return true;
    }
    return false;
  }

  addXP(amount) {
    this.data.pet.xp += amount;
    const nextLevelXP = this.data.pet.level * 100;
    if (this.data.pet.xp >= nextLevelXP) {
      this.data.pet.level += 1;
      this.data.pet.xp -= nextLevelXP;
      this.unlockAchievement('level_up');
      soundEngine.playAchievement();
      return true;
    }
    this.save();
    return false;
  }
}

const storageManager = new StorageManager();
