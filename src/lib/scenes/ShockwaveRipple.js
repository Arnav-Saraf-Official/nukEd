/**
 * ShockwaveRipple.js
 * Trinity-test-inspired expanding ring pulses from random epicenters.
 * Rings fade and compress as they expand outward.
 * Background micro-particles persist for depth.
 */

export class ShockwaveRipple {
	/** @param {HTMLCanvasElement} canvas */
	constructor(canvas) {
		this.canvas = canvas;
		this.ctx = canvas.getContext('2d');
		this.waves = [];
		this.debris = [];
		this.animId = null;
		this.t = 0;
		this.nextBurst = 0;
	}

	init() {
		this._resize();
		this._spawnDebris();
	}

	_resize() {
		this.canvas.width = this.canvas.offsetWidth;
		this.canvas.height = this.canvas.offsetHeight;
		this.W = this.canvas.width;
		this.H = this.canvas.height;
	}

	_spawnDebris() {
		const count = Math.floor((this.W * this.H) / 14000);
		this.debris = Array.from({ length: count }, () => ({
			x: Math.random() * this.W,
			y: Math.random() * this.H,
			r: Math.random() * 0.7 + 0.2,
			a: Math.random() * 0.25 + 0.05
		}));
	}

	_burst() {
		// Bias burst origin toward center-ish
		const cx = this.W * (0.25 + Math.random() * 0.5);
		const cy = this.H * (0.25 + Math.random() * 0.5);
		const maxR = Math.hypot(this.W, this.H) * 0.65;
		const palette = ['orange', 'orange', 'orange', 'yellow', 'cherenkov'];
		const hue = palette[Math.floor(Math.random() * palette.length)];

		// Push 2–4 concentric rings per burst
		const rings = 2 + Math.floor(Math.random() * 3);
		for (let i = 0; i < rings; i++) {
			this.waves.push({
				cx,
				cy,
				r: 0,
				maxR,
				speed: 1.4 + Math.random() * 1.0 + i * 0.4,
				alpha: 0.75 - i * 0.12,
				hue,
				lineWidth: Math.max(0.5, 2.2 - i * 0.5),
				delay: i * 18, // staggered start
				age: -i * 18
			});
		}
	}

	_colorOf(hue, alpha) {
		if (hue === 'orange') return `rgba(255,107,43,${alpha.toFixed(3)})`;
		if (hue === 'yellow') return `rgba(245,197,24,${alpha.toFixed(3)})`;
		if (hue === 'cherenkov') return `rgba(0,207,255,${alpha.toFixed(3)})`;
		return `rgba(220,215,205,${alpha.toFixed(3)})`;
	}

	tick() {
		const { ctx, W, H } = this;
		this.t += 1;

		ctx.clearRect(0, 0, W, H);

		// Background debris dots
		for (const d of this.debris) {
			ctx.beginPath();
			ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
			ctx.fillStyle = `rgba(200,195,185,${d.a})`;
			ctx.fill();
		}

		// Auto-burst
		if (this.t >= this.nextBurst) {
			this._burst();
			this.nextBurst = this.t + 120 + Math.floor(Math.random() * 180);
		}

		// Render & update waves
		this.waves = this.waves.filter((w) => {
			w.age += 1;
			if (w.age < 0) return true; // delayed

			w.r += w.speed;
			const progress = w.r / w.maxR;
			if (progress >= 1) return false;

			const alpha = w.alpha * (1 - progress) * (1 - progress);
			if (alpha < 0.004) return false;

			ctx.beginPath();
			ctx.arc(w.cx, w.cy, w.r, 0, Math.PI * 2);
			ctx.strokeStyle = this._colorOf(w.hue, alpha);
			ctx.lineWidth = w.lineWidth * (1 - progress * 0.5);
			ctx.stroke();

			// Inner fill flash near origin
			if (progress < 0.08) {
				const gR = w.r * 1.4;
				const g = ctx.createRadialGradient(w.cx, w.cy, 0, w.cx, w.cy, gR);
				g.addColorStop(0, this._colorOf(w.hue, alpha * 0.35));
				g.addColorStop(1, this._colorOf(w.hue, 0));
				ctx.beginPath();
				ctx.arc(w.cx, w.cy, gR, 0, Math.PI * 2);
				ctx.fillStyle = g;
				ctx.fill();
			}

			return true;
		});
	}

	start() {
		// Trigger one burst immediately
		this._burst();
		const loop = () => {
			this.tick();
			this.animId = requestAnimationFrame(loop);
		};
		this.animId = requestAnimationFrame(loop);
	}

	stop() {
		if (this.animId) cancelAnimationFrame(this.animId);
		this.animId = null;
	}

	destroy() {
		this.stop();
		this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
	}

	onResize() {
		this._resize();
		this._spawnDebris();
	}
}
