export class ParticleField {
	/** @param {HTMLCanvasElement} canvas */
	constructor(canvas) {
		this.canvas = canvas;
		this.ctx = canvas.getContext('2d');
		this.particles = [];
		this.animId = null;
		this.t = 0;
		this.baseSpeed = 0.8; // Reduced speed for a more "floating" feel

		this.mouse = { x: -1000, y: -1000 };
		this._onMouseMove = (e) => {
			const rect = this.canvas.getBoundingClientRect();
			this.mouse.x = e.clientX - rect.left;
			this.mouse.y = e.clientY - rect.top;
		};
	}

	init() {
		this._resize();
		this._spawn();
		window.addEventListener('mousemove', this._onMouseMove);
	}

	_resize() {
		this.canvas.width = this.canvas.offsetWidth;
		this.canvas.height = this.canvas.offsetHeight;
		this.W = this.canvas.width;
		this.H = this.canvas.height;
	}

	_spawn() {
		const count = Math.floor((this.W * this.H) / 1000);
		this.particles = [];

		for (let i = 0; i < count; i++) {
			const isOrbital = Math.random() < 0.15;
			const r = isOrbital ? Math.random() * 3 + 2.5 : Math.random() * 2 + 1.2;

			this.particles.push({
				x: Math.random() * this.W,
				y: Math.random() * this.H,
				vx: (Math.random() - 0.5) * this.baseSpeed,
				vy: (Math.random() - 0.5) * this.baseSpeed,
				r: r,
				// 3D Flake props
				rotation: Math.random() * Math.PI * 2,
				spinSpeed: (Math.random() - 0.5) * 0.05,
				tilt: Math.random() * Math.PI,

				alpha: Math.random() * 0.5 + 0.15,
				pulseSpeed: Math.random() * 0.012 + 0.004,
				pulseOffset: Math.random() * Math.PI * 2,
				wobbleAmp: (Math.random() - 0.5) * 0.08,
				wobbleFreq: Math.random() * 0.006 + 0.002,
				hue: Math.random() < 0.08 ? 'white' : Math.random() < 0.12 ? 'cherenkov' : 'orange'
			});
		}
	}

	_colorOf(p, alpha) {
		if (p.hue === 'orange') return `rgba(255,107,43,${alpha})`;
		if (p.hue === 'cherenkov') return `rgba(0,207,255,${alpha})`;
		return `rgba(220,215,205,${alpha})`;
	}

	tick() {
		const { ctx, W, H, mouse, baseSpeed } = this;
		this.t += 1;

		ctx.clearRect(0, 0, W, H);

		for (const p of this.particles) {
			// Eddy Currents
			const dx = p.x - mouse.x;
			const dy = p.y - mouse.y;
			const distSq = dx * dx + dy * dy;
			const radius = 220;

			if (distSq < radius * radius) {
				const dist = Math.sqrt(distSq);
				const force = (radius - dist) / radius;
				const eddyX = -dy / dist;
				const eddyY = dx / dist;
				p.vx += eddyX * force * 0.1;
				p.vy += eddyY * force * 0.1;
			}

			// Maintain Speed
			const currSpeed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
			const speedFactor = currSpeed < baseSpeed ? 1.01 : 0.98;
			p.vx *= speedFactor;
			p.vy *= speedFactor;

			// Position update
			p.x += p.vx + Math.sin(this.t * p.wobbleFreq + p.pulseOffset) * p.wobbleAmp;
			p.y += p.vy + Math.cos(this.t * p.wobbleFreq + p.pulseOffset) * p.wobbleAmp;

			// Update 3D spin
			p.rotation += p.spinSpeed;

			// Wall Bounce
			if (p.x < p.r) {
				p.x = p.r;
				p.vx *= -1;
			} else if (p.x > W - p.r) {
				p.x = W - p.r;
				p.vx *= -1;
			}
			if (p.y < p.r) {
				p.y = p.r;
				p.vy *= -1;
			} else if (p.y > H - p.r) {
				p.y = H - p.r;
				p.vy *= -1;
			}

			// Draw Logic
			const a = p.alpha + Math.sin(this.t * p.pulseSpeed + p.pulseOffset) * 0.12;
			const finalAlpha = Math.max(0, Math.min(1, a));

			// Calculate 3D "flatness"
			const yScale = Math.abs(Math.cos(p.rotation));

			ctx.save();
			ctx.translate(p.x, p.y);
			// Tilt the flake based on its travel direction
			ctx.rotate(Math.atan2(p.vy, p.vx) + p.tilt);
			ctx.scale(1.2, yScale); // Stretch X slightly, oscillate Y for 3D effect

			ctx.beginPath();
			ctx.arc(0, 0, p.r, 0, Math.PI * 2);
			ctx.fillStyle = this._colorOf(p, finalAlpha);
			ctx.fill();

			// Conditional glow
			if (finalAlpha > 0.4 && yScale > 0.5) {
				ctx.beginPath();
				ctx.arc(0, 0, p.r * 2, 0, Math.PI * 2);
				const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 2);
				g.addColorStop(0, this._colorOf(p, finalAlpha * 0.15));
				g.addColorStop(1, this._colorOf(p, 0));
				ctx.fillStyle = g;
				ctx.fill();
			}

			ctx.restore();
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
		window.removeEventListener('mousemove', this._onMouseMove);
		this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
	}

	onResize() {
		this._resize();
		this._spawn();
	}
}
