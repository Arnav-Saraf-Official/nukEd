/**
 * ProbabilityCloud.js
 * Abstract quantum probability density visualization.
 * Gaussian electron-cloud blobs drift and breathe.
 * Represents the wave-function collapse aesthetic from the film.
 */

export class ProbabilityCloud {
	/** @param {HTMLCanvasElement} canvas */
	constructor(canvas) {
		this.canvas = canvas;
		this.ctx = canvas.getContext('2d');
		this.clouds = [];
		this.particles = [];
		this.animId = null;
		this.t = 0;
		this.offscreen = null;
		this.offCtx = null;
	}

	init() {
		this._resize();
		this._spawnClouds();
		this._spawnParticles();
	}

	_resize() {
		this.canvas.width = this.canvas.offsetWidth;
		this.canvas.height = this.canvas.offsetHeight;
		this.W = this.canvas.width;
		this.H = this.canvas.height;

		// Offscreen buffer for blur compositing
		this.offscreen = document.createElement('canvas');
		this.offscreen.width = this.W;
		this.offscreen.height = this.H;
		this.offCtx = this.offscreen.getContext('2d');
	}

	_spawnClouds() {
		const count = 5 + Math.floor(Math.random() * 4);
		this.clouds = [];
		for (let i = 0; i < count; i++) {
			const palette = ['orange', 'cherenkov', 'white', 'white', 'yellow'];
			this.clouds.push({
				x: Math.random() * this.W,
				y: Math.random() * this.H,
				vx: (Math.random() - 0.5) * 0.12,
				vy: (Math.random() - 0.5) * 0.12,
				baseRadius: 40 + Math.random() * 90,
				phase: Math.random() * Math.PI * 2,
				breathSpeed: 0.005 + Math.random() * 0.008,
				breathAmp: 0.15 + Math.random() * 0.2,
				alpha: 0.04 + Math.random() * 0.07,
				hue: palette[Math.floor(Math.random() * palette.length)],
				rotation: Math.random() * Math.PI * 2,
				rotSpeed: (Math.random() - 0.5) * 0.003,
				// ellipse squish
				scaleY: 0.6 + Math.random() * 0.8
			});
		}
	}

	_spawnParticles() {
		// Quantum "measurement" dots scattered across clouds
		const count = 200 + Math.floor(Math.random() * 150);
		this.particles = [];
		for (let i = 0; i < count; i++) {
			// Assign to a cloud, gaussian around cloud center
			const c = this.clouds[Math.floor(Math.random() * this.clouds.length)];
			const sigma = c.baseRadius * 0.6;
			this.particles.push({
				cx: c.x,
				cy: c.y,
				ox: this._gaussian() * sigma,
				oy: this._gaussian() * sigma,
				phase: Math.random() * Math.PI * 2,
				speed: 0.003 + Math.random() * 0.006,
				r: Math.random() * 1.1 + 0.2,
				alpha: Math.random() * 0.35 + 0.05,
				hue: c.hue
			});
		}
	}

	_gaussian() {
		// Box-Muller
		const u = 1 - Math.random();
		const v = Math.random();
		return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
	}

	_colorOf(hue, alpha) {
		if (hue === 'orange') return `rgba(255,107,43,${alpha.toFixed(3)})`;
		if (hue === 'cherenkov') return `rgba(0,207,255,${alpha.toFixed(3)})`;
		if (hue === 'yellow') return `rgba(245,197,24,${alpha.toFixed(3)})`;
		return `rgba(210,205,195,${alpha.toFixed(3)})`;
	}

	tick() {
		const { ctx, offCtx, W, H } = this;
		this.t += 1;

		ctx.clearRect(0, 0, W, H);
		offCtx.clearRect(0, 0, W, H);

		// Draw blurred cloud blobs onto offscreen
		for (const c of this.clouds) {
			c.x += c.vx;
			c.y += c.vy;
			c.rotation += c.rotSpeed;
			if (c.x < -150) c.x = W + 150;
			if (c.x > W + 150) c.x = -150;
			if (c.y < -150) c.y = H + 150;
			if (c.y > H + 150) c.y = -150;

			const breathe = Math.sin(this.t * c.breathSpeed + c.phase);
			const r = c.baseRadius * (1 + breathe * c.breathAmp);

			offCtx.save();
			offCtx.translate(c.x, c.y);
			offCtx.rotate(c.rotation);
			offCtx.scale(1, c.scaleY);

			const g = offCtx.createRadialGradient(0, 0, 0, 0, 0, r);
			g.addColorStop(0, this._colorOf(c.hue, c.alpha * 1.6));
			g.addColorStop(0.4, this._colorOf(c.hue, c.alpha * 0.9));
			g.addColorStop(1, this._colorOf(c.hue, 0));
			offCtx.beginPath();
			offCtx.arc(0, 0, r, 0, Math.PI * 2);
			offCtx.fillStyle = g;
			offCtx.fill();
			offCtx.restore();
		}

		// Composite offscreen with blur
		ctx.filter = 'blur(18px)';
		ctx.drawImage(this.offscreen, 0, 0);
		ctx.filter = 'none';

		// Draw sharp measurement particles on top
		for (const p of this.particles) {
			// Particles gently orbit their cloud center
			const px = p.cx + p.ox + Math.sin(this.t * p.speed + p.phase) * 6;
			const py = p.cy + p.oy + Math.cos(this.t * p.speed * 0.7 + p.phase) * 4;
			const a = p.alpha * (0.7 + 0.3 * Math.sin(this.t * p.speed * 2 + p.phase));

			ctx.beginPath();
			ctx.arc(px, py, p.r, 0, Math.PI * 2);
			ctx.fillStyle = this._colorOf(p.hue, Math.max(0, Math.min(1, a)));
			ctx.fill();
		}
	}

	start() {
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
		this.offscreen = null;
		this.offCtx = null;
	}

	onResize() {
		this._resize();
		this._spawnClouds();
		this._spawnParticles();
	}
}
