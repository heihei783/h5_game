// 统一输入层：触摸 / 鼠标 / 键盘 -> 语义事件队列
// 每帧固定时间步前通过 flushFrame() 派发，避免重复消费

const SWIPE_THRESHOLD_PX = 24;
const SWIPE_WINDOW_MS = 220;

export class Input {
  constructor(canvas, uiRoot) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;

    this.onJumpStart = () => {};
    this.onJumpEnd = () => {};
    this.onSlideStart = () => {};
    this.onSlideEnd = () => {};
    this.onPause = () => {};
    this.onMute = () => {};
    this.onAnyGesture = () => {};
    this.onBlur = () => {};

    this._queue = [];
    this._jumpKeys = new Set();
    this._slideKeys = new Set();
    this._rightMouseDown = false;

    // 活跃主指针（防止多点触控错乱）
    this._activePointerId = null;
    this._ptrStartX = 0;
    this._ptrStartY = 0;
    this._ptrStartTime = 0;
    this._ptrMode = null; // 'jump' | 'slide'

    this._bind();
  }

  _isInteractiveTarget(target) {
    if (!target || !(target instanceof Element)) return false;
    return Boolean(target.closest('button, a, input, select, textarea, [data-ui-interactive]'));
  }

  _enqueue(type) {
    this._queue.push(type);
  }

  _bind() {
    this._onPointerDown = (e) => {
      if (this._isInteractiveTarget(e.target)) return;
      this.onAnyGesture();

      // 鼠标右键 -> 滑铲
      if (e.pointerType === 'mouse' && e.button === 2) {
        e.preventDefault();
        if (!this._rightMouseDown) {
          this._rightMouseDown = true;
          this._enqueue('slideStart');
        }
        return;
      }

      if (e.pointerType === 'mouse' && e.button !== 0) return;

      // 已有活跃跳跃指针时，忽略其余指针（除非想在空中下滑）
      if (this._activePointerId !== null) return;

      this._activePointerId = e.pointerId;
      this._ptrStartX = e.clientX;
      this._ptrStartY = e.clientY;
      this._ptrStartTime = performance.now();
      this._ptrMode = 'jump';
      this._enqueue('jumpStart');
    };

    this._onPointerMove = (e) => {
      if (e.pointerId !== this._activePointerId) return;
      if (this._ptrMode === 'slide') return;

      const elapsed = performance.now() - this._ptrStartTime;
      if (elapsed > SWIPE_WINDOW_MS) return;

      const dx = e.clientX - this._ptrStartX;
      const dy = e.clientY - this._ptrStartY;
      if (dy >= SWIPE_THRESHOLD_PX && dy > Math.abs(dx) * 1.1) {
        this._ptrMode = 'slide';
        this._enqueue('jumpEnd');
        this._enqueue('slideStart');
      }
    };

    this._onPointerUpOrCancel = (e) => {
      if (e.pointerType === 'mouse' && e.button === 2) {
        if (this._rightMouseDown) {
          this._rightMouseDown = false;
          this._enqueue('slideEnd');
        }
        return;
      }

      if (e.pointerId !== this._activePointerId) return;
      const mode = this._ptrMode;
      this._activePointerId = null;
      this._ptrMode = null;

      if (mode === 'jump') {
        this._enqueue('jumpEnd');
      } else if (mode === 'slide') {
        this._enqueue('slideEnd');
      }
    };

    this._onContextMenu = (e) => {
      if (!this._isInteractiveTarget(e.target)) {
        e.preventDefault();
      }
    };

    this._onKeyDown = (e) => {
      if (e.repeat) return;
      this.onAnyGesture();

      const code = e.code;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        // 如果焦点在按钮上，Space 允许触发按钮点击，不拦截
        if (document.activeElement && document.activeElement.tagName === 'BUTTON' && code === 'Space') {
          return;
        }
        e.preventDefault();
        if (this._jumpKeys.size === 0) {
          this._enqueue('jumpStart');
        }
        this._jumpKeys.add(code);
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        e.preventDefault();
        if (this._slideKeys.size === 0) {
          this._enqueue('slideStart');
        }
        this._slideKeys.add(code);
      } else if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        this._enqueue('pause');
      } else if (code === 'KeyM') {
        e.preventDefault();
        this._enqueue('mute');
      }
    };

    this._onKeyUp = (e) => {
      const code = e.code;
      if (this._jumpKeys.has(code)) {
        this._jumpKeys.delete(code);
        if (this._jumpKeys.size === 0) {
          this._enqueue('jumpEnd');
        }
      }
      if (this._slideKeys.has(code)) {
        this._slideKeys.delete(code);
        if (this._slideKeys.size === 0) {
          this._enqueue('slideEnd');
        }
      }
    };

    this._onBlur = () => {
      this.resetHeld();
      this.onBlur();
    };

    const target = this.canvas;
    target.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUpOrCancel);
    window.addEventListener('pointercancel', this._onPointerUpOrCancel);
    target.addEventListener('contextmenu', this._onContextMenu);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  resetHeld() {
    if (this._jumpKeys.size > 0 || this._ptrMode === 'jump') {
      this._enqueue('jumpEnd');
    }
    if (this._slideKeys.size > 0 || this._ptrMode === 'slide' || this._rightMouseDown) {
      this._enqueue('slideEnd');
    }
    this._jumpKeys.clear();
    this._slideKeys.clear();
    this._rightMouseDown = false;
    this._activePointerId = null;
    this._ptrMode = null;
  }

  flushFrame() {
    if (this._queue.length === 0) return;
    const events = this._queue.splice(0, this._queue.length);
    for (const ev of events) {
      switch (ev) {
        case 'jumpStart': this.onJumpStart(); break;
        case 'jumpEnd': this.onJumpEnd(); break;
        case 'slideStart': this.onSlideStart(); break;
        case 'slideEnd': this.onSlideEnd(); break;
        case 'pause': this.onPause(); break;
        case 'mute': this.onMute(); break;
      }
    }
  }

  destroy() {
    const target = this.canvas;
    target.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUpOrCancel);
    window.removeEventListener('pointercancel', this._onPointerUpOrCancel);
    target.removeEventListener('contextmenu', this._onContextMenu);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
