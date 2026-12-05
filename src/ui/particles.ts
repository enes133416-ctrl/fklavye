/** Hafif parçacık efekti: yalnız parçacık varken çizim döngüsü çalışır. */
interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export class Particles {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private ps: P[] = [];
  private running = false;
  enabled = true;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'particles';
    this.ctx = this.canvas.getContext('2d')!;
    const resize = () => {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
  }

  burst(x: number, y: number, color: string, n = 10): void {
    if (!this.enabled) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 2.5;
      this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2, life: 1, color, size: 2 + Math.random() * 3 });
    }
    if (!this.running) {
      this.running = true;
      requestAnimationFrame(this.frame);
    }
  }

  burstAt(el: Element | null | undefined, color: string, n = 10): void {
    if (!el) return;
    const r = el.getBoundingClientRect();
    this.burst(r.left + r.width / 2, r.top + r.height / 2, color, n);
  }

  private frame = () => {
    const c = this.ctx;
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const p of this.ps) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life -= 0.025;
      c.globalAlpha = Math.max(0, p.life);
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, Math.max(0.1, p.size * p.life), 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    this.ps = this.ps.filter((p) => p.life > 0);
    if (this.ps.length) requestAnimationFrame(this.frame);
    else {
      this.running = false;
      c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  };
}
