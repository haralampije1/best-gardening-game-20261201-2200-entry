// Input Handling - Keyboard, Mouse, Touch
export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.keysPressed = new Set();
    this.keysReleased = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false, rightClicked: false };
    this.touch = { x: 0, y: 0, active: false };
    this.gamepad = null;
    this.bindEvents();
  }

  bindEvents() {
    // Keyboard
    window.addEventListener('keydown', (e) => {
      const key = e.code;
      if (!this.keys.has(key)) {
        this.keysPressed.add(key);
      }
      this.keys.add(key);
      // Prevent default for game keys
      if (this.isGameKey(key)) e.preventDefault();
    });

    window.addEventListener('keyup', (e) => {
      const key = e.code;
      this.keys.delete(key);
      this.keysReleased.add(key);
    });

    // Mouse
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.mouse.down = true;
      if (e.button === 0) this.mouse.clicked = true;
      if (e.button === 2) this.mouse.rightClicked = true;
      e.preventDefault();
    });

    this.canvas.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.down = false;
      if (e.button === 2) this.mouse.rightClicked = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('wheel', (e) => {
      this.mouse.wheel = e.deltaY > 0 ? 1 : -1;
      e.preventDefault();
    }, { passive: false });

    // Touch
    this.canvas.addEventListener('touchstart', (e) => {
      const touch = e.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      this.touch.x = touch.clientX - rect.left;
      this.touch.y = touch.clientY - rect.top;
      this.touch.active = true;
      this.mouse.clicked = true;
      e.preventDefault();
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      const touch = e.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      this.touch.x = touch.clientX - rect.left;
      this.touch.y = touch.clientY - rect.top;
      this.mouse.x = this.touch.x;
      this.mouse.y = this.touch.y;
      e.preventDefault();
    }, { passive: false });

    this.canvas.addEventListener('touchend', (e) => {
      this.touch.active = false;
      this.mouse.down = false;
    });

    // Gamepad
    window.addEventListener('gamepadconnected', (e) => {
      this.gamepad = e.gamepad;
    });

    window.addEventListener('gamepaddisconnected', () => {
      this.gamepad = null;
    });
  }

  isGameKey(key) {
    const gameKeys = [
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Space', 'Enter', 'Escape', 'Tab',
      'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9',
      'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyF',
      'KeyS', 'KeyU', 'KeyH', 'KeyP', 'KeyM', 'KeyI', 'KeyO'
    ];
    return gameKeys.includes(key);
  }

  update() {
    this.keysPressed.clear();
    this.keysReleased.clear();
    this.mouse.clicked = false;
    this.mouse.rightClicked = false;
    this.mouse.wheel = 0;

    // Gamepad polling
    if (this.gamepad) {
      const gp = navigator.getGamepads()[this.gamepad.index];
      if (gp) this.gamepad = gp;
    }
  }

  // Keyboard
  isDown(key) { return this.keys.has(key); }
  isPressed(key) { return this.keysPressed.has(key); }
  isReleased(key) { return this.keysReleased.has(key); }

  // Mouse
  getMousePos() { return { x: this.mouse.x, y: this.mouse.y }; }
  isMouseDown() { return this.mouse.down; }
  isMouseClicked() { return this.mouse.clicked; }
  isRightClicked() { return this.mouse.rightClicked; }
  getWheel() { return this.mouse.wheel; }

  // Touch
  getTouchPos() { return { x: this.touch.x, y: this.touch.y }; }
  isTouchActive() { return this.touch.active; }

  // Gamepad
  getGamepad() { return this.gamepad; }
  isGamepadButtonPressed(index) {
    return this.gamepad && this.gamepad.buttons[index] && this.gamepad.buttons[index].pressed;
  }
  getGamepadAxis(index) {
    return this.gamepad && this.gamepad.axes[index] ? this.gamepad.axes[index] : 0;
  }

  // Convenience methods
  getMovementVector() {
    let x = 0, y = 0;
    if (this.isDown('ArrowLeft') || this.isDown('KeyA')) x -= 1;
    if (this.isDown('ArrowRight') || this.isDown('KeyD')) x += 1;
    if (this.isDown('ArrowUp') || this.isDown('KeyW')) y -= 1;
    if (this.isDown('ArrowDown') || this.isDown('KeyS')) y += 1;

    // Gamepad left stick
    if (this.gamepad) {
      const dx = this.getGamepadAxis(0);
      const dy = this.getGamepadAxis(1);
      if (Math.abs(dx) > 0.2) x += dx;
      if (Math.abs(dy) > 0.2) y += dy;
    }

    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  // Action buttons
  isActionPressed() {
    return this.isPressed('Space') || this.isPressed('Enter') ||
           this.isGamepadButtonPressed(0); // A button
  }

  isCancelPressed() {
    return this.isPressed('Escape') || this.isPressed('KeyQ') ||
           this.isGamepadButtonPressed(1); // B button
  }

  isMenuPressed() {
    return this.isPressed('Escape') || this.isPressed('KeyM') ||
           this.isGamepadButtonPressed(9); // Start button
  }

  // Tool hotkeys 1-7
  getToolHotkey() {
    for (let i = 1; i <= 7; i++) {
      if (this.isPressed(`Digit${i}`)) return i - 1;
    }
    return -1;
  }

  // Specific keys
  isSeedKeyPressed() { return this.isPressed('KeyB'); }
  isUpgradeKeyPressed() { return this.isPressed('KeyU'); }
  isHelpKeyPressed() { return this.isPressed('KeyH') || this.isPressed('F1'); }
  isSaveKeyPressed() { return this.isPressed('KeyL') && (this.isDown('ControlLeft') || this.isDown('ControlRight')); }
  isLoadKeyPressed() { return this.isPressed('KeyO') && (this.isDown('ControlLeft') || this.isDown('ControlRight')); }
}