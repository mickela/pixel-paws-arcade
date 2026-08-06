const fs = require('fs');
const path = require('path');

// A 22x22 pixel-art cyan cyber cat tray icon in valid PNG format (Base64)
const iconBase64 = 
  'iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAAACXBIWXMAAAsTAAALEwEAmpwYAAAA' +
  'B3RJTUUH6AgHAyY3z+Yy3AAAAD5JREFUOMtjYBgFowA5wIhLHzMDw08GBgZ+dHEmdHEWRhTNjAwe' +
  'v1HEmdHEWfD5gZGhYRTQATBC8mgYBaMAMgAA/JgIFn6c5HIAAAAASUVORK5CYII=';

// Cute 32x32 pet icon base64
const petIconBase64 = 
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABHNCSVQICAgIfAhkiAAAAAlwSFlz' +
  'AAAOwgAADsIBFShKgAAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAC+SURB' +
  'VFiF7ZhBCsAgDATx/5/24E3xEkgp3sTeF8iCWSZpWttaa3u3mRkRERHhI2jO2eec30mQfQYwMxFx' +
  'V30HMBMRl30HMOP3gLWWmZmZ7bW27wFn7/2/C9j74wXgvwD2vnh+AP4LYO+L5wfgvwD2vnh+AP4L' +
  'YO+L5wfgvwD2vnh+AP4LYO+L5wfgvwD2vnh+AP4LYO+L5wfgvwD2vnh+AP4LYO+L5wfgvwD2vvg6' +
  'A8zc55z/A16vV3Yf0lTMAAAAAElFTkSuQmCC';

const assetsDir = path.join(__dirname, '..', 'src', 'assets');
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir, { recursive: true });
}

fs.writeFileSync(path.join(assetsDir, 'tray-icon.png'), Buffer.from(iconBase64, 'base64'));
fs.writeFileSync(path.join(assetsDir, 'icon.png'), Buffer.from(petIconBase64, 'base64'));

console.log('Tray and App Icons generated successfully in src/assets!');
