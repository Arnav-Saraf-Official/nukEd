/**
 * ChainReaction.js
 * Inspired by the rope-and-paperclip nuclear chain reaction demo.
 * Nodes sit dormant until a neutron hits them — they "fire" and
 * emit 2–3 child neutrons that travel outward and trigger neighbors.
 */

const NODE_RADIUS = 5;
const NEUTRON_SPEED = 2.2;
const TRIGGER_DIST = NODE_RADIUS + 3;
const FIRE_DURATION = 40; // frames a node glows after firing

export class ChainReaction {
	/** @param {HTMLCanvasElement} canvas */
	constructor(canvas) {
		this.canvas = canvas;
		this.ctx = canvas.getContext('2d');
		this.nodes = [];
		this.neutrons = [];
		this.animId = null;
		this.t = 0;
		this.resetTimer = 0;
	}

	init() {
		this._resize();
		this._buildGrid();
	}

	_resize() {
		this.canvas.width = this.canvas.offsetWidth;
		this.canvas.height = this.canvas.offsetHeight;
		this.W = this.canvas.width;
		this.H = this.canvas.height;
	}

	_buildGrid() {
		this.nodes = [];
		this.neutrons = [];

		const spacing = 52;
		const cols = Math.floor(this.W / spacing);
		const rows = Math.floor(this.H / spacing);
		const offX = (this.W - (cols - 1) * spacing) / 2;
		const offY = (this.H - (rows - 1) * spacing) / 2;

		// Sparse random grid — ~60% occupancy
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < cols; col++) {
				if (Math.random() > 0.6) continue;
				// Slight jitter so it doesn't look mechanical
				this.nodes.push({
					x: offX + col * spacing + (Math.random() - 0.5) * 14,
					y: offY + row * spacing + (Math.random() - 0.5) * 14,
					fired: false,
					fireAge: 0,
					// U-235 orange, Pu-239 yellow, absorber blue
					type: Math.random() < 0.08 ? 'absorber' : Math.random() < 0.15 ? 'pu' : 'u'
				});
			}
		}

		this.resetTimer = 0;
	}

	_colorOfNode(node) {
		if (node.type === 'absorber') return { core: '#007fa3', glow: '0,127,163' };
		if (node.type === 'pu') return { core: '#f5c518', glow: '245,197,24' };
		return { core: '#ff6b2b', glow: '255,107,43' };
	}

	_fire(node) {
		if (node.fired) return;
		if (node.type === 'absorber') {
			// absorber just absorbs — glows blue, no children
			node.fired = true;
			node.fireAge = 0;
			return;
		}

		node.fired = true;
		node.fireAge = 0;

		// Emit 2–3 neutrons in spread directions
		const count = node.type === 'pu' ? 3 : 2;
		const baseAngle = Math.random() * Math.PI * 2;
		for (let i = 0; i < count; i++) {
			const angle = baseAngle + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
			this.neutrons.push({
				x: node.x,
				y: node.y,
				vx: Math.cos(angle) * NEUTRON_SPEED,
				vy: Math.sin(angle) * NEUTRON_SPEED,
				energy: 0.9 + Math.random() * 0.1, // fast
				trail: [],
				dead: false
			});
		}
	}

	_seed() {
		// Find a center-ish unfired node to start the reaction
		const cx = this.W / 2,
			cy = this.H / 2;
		let best = null,
			bestDist = Infinity;
		for (const n of this.nodes) {
			const d = Math.hypot(n.x - cx, n.y - cy);
			if (d < bestDist) {
				bestDist = d;
				best = n;
			}
		}
		if (best) this._fire(best);
	}

	tick() {
		const { ctx, W, H } = this;
		this.t += 1;

		ctx.clearRect(0, 0, W, H);

		// Auto-reset once reaction dies out
		const allFired = this.nodes.every((n) => n.fired);
		if (allFired && this.neutrons.length === 0) {
			this.resetTimer += 1;
			if (this.resetTimer > 90) {
				this._buildGrid();
				setTimeout(() => this._seed(), 600);
			}
		}

		// Draw nodes
		for (const node of this.nodes) {
			const col = this._colorOfNode(node);
			const glowing = node.fired && node.fireAge < FIRE_DURATION;
			const gAlpha = glowing ? Math.max(0, 1 - node.fireAge / FIRE_DURATION) : 0;
			node.fireAge += 1;

			// Glow halo
			if (gAlpha > 0.01) {
				const gr = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, NODE_RADIUS * 4);
				gr.addColorStop(0, `rgba(${col.glow},${(gAlpha * 0.6).toFixed(3)})`);
				gr.addColorStop(1, `rgba(${col.glow},0)`);
				ctx.beginPath();
				ctx.arc(node.x, node.y, NODE_RADIUS * 4, 0, Math.PI * 2);
				ctx.fillStyle = gr;
				ctx.fill();
			}

			// Core
			ctx.beginPath();
			ctx.arc(node.x, node.y, NODE_RADIUS, 0, Math.PI * 2);
			ctx.fillStyle = node.fired
				? `rgba(${col.glow},${Math.max(0.2, gAlpha).toFixed(3)})`
				: `rgba(${col.glow},0.3)`;
			ctx.fill();
		}

		// Update & draw neutrons
		this.neutrons = this.neutrons.filter((n) => {
			if (n.dead) return false;

			n.trail.unshift({ x: n.x, y: n.y });
			if (n.trail.length > 18) n.trail.pop();

			n.x += n.vx;
			n.y += n.vy;
			n.energy *= 0.9985;

			// OOB
			if (n.x < -10 || n.x > W + 10 || n.y < -10 || n.y > H + 10) return false;

			// Check node collisions
			for (const node of this.nodes) {
				if (!node.fired && Math.hypot(n.x - node.x, n.y - node.y) < TRIGGER_DIST) {
					this._fire(node);
					n.dead = true;
					return false;
				}
			}

			// Draw trail
			for (let i = 0; i < n.trail.length - 1; i++) {
				const ratio = 1 - i / n.trail.length;
				const fast = n.energy > 0.6;
				const col = fast ? `255,34,26` : `0,207,255`;
				ctx.beginPath();
				ctx.moveTo(n.trail[i].x, n.trail[i].y);
				ctx.lineTo(n.trail[i + 1].x, n.trail[i + 1].y);
				ctx.strokeStyle = `rgba(${col},${(ratio * 0.85).toFixed(3)})`;
				ctx.lineWidth = ratio * 1.8;
				ctx.stroke();
			}

			// Neutron head dot
			ctx.beginPath();
			ctx.arc(n.x, n.y, 2, 0, Math.PI * 2);
			ctx.fillStyle = n.energy > 0.6 ? '#ff2222' : '#00cfff';
			ctx.fill();

			return true;
		});
	}

	start() {
		this._seed();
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
		this._buildGrid();
		this._seed();
	}
}
