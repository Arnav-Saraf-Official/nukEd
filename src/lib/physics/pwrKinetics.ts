import type { DelayedGroup } from './pwrTypes.js';
import { BETA_TOTAL, DELAYED_GROUPS } from './pwrConstants.js';

interface KineticsParams {
	Lambda: number;
	groups: DelayedGroup[];
}

interface KineticsResult {
	n: number;
	C: number[];
	period: number;
}

/**
 * Single step of point kinetics with 6-group delayed neutrons.
 * Uses semi-implicit exponential transform for stiffness handling.
 * Best for dt < ~0.5s — above that, use stepKineticsInhour.
 */
export function stepKinetics(
	n: number,
	C: number[],
	rho: number,
	dt: number,
	params: KineticsParams
): KineticsResult {
	const { Lambda, groups } = params;
	const beta = BETA_TOTAL;
	const alpha = (rho - beta) / Lambda;

	if (n <= 0) n = 1e-9;

	// ── Sub-stepping if reaction rate is fast relative to dt ────────────
	const tau = Math.abs(alpha);
	const subSteps = tau * dt > 0.05 ? Math.max(1, Math.ceil((tau * dt) / 0.05)) : 1;
	const subDt = dt / subSteps;

	let nCurr = n;
	const CCurr = [...C];

	for (let s = 0; s < subSteps; s++) {
		// Integrate precursors analytically assuming n constant over subDt
		let delayedSource = 0;
		for (let i = 0; i < groups.length; i++) {
			const g = groups[i];
			const expTerm = Math.exp(-g.lambda * subDt);
			// C(t+dt) = C(t)·e^(-λdt) + (β_i / (Λ·λ))·n·(1 - e^(-λdt))
			const nTerm = (g.beta / (Lambda * g.lambda)) * nCurr * (1 - expTerm);
			CCurr[i] = CCurr[i] * expTerm + nTerm;
			delayedSource += g.lambda * CCurr[i];
		}

		// Integrate n using the updated precursor source
		if (Math.abs(alpha) < 1e-9) {
			// Exactly prompt-critical (rho ≈ beta) — n grows from delayed source alone
			nCurr = nCurr + subDt * delayedSource;
		} else if (alpha < 0) {
			// Sub-prompt-critical: integrate analytically over subDt
			const expAlpha = Math.exp(alpha * subDt);
			nCurr = nCurr * expAlpha + (delayedSource / alpha) * (expAlpha - 1);
		} else {
			// Prompt-critical: explicit Euler with safety clamp
			const dn = alpha * nCurr + delayedSource;
			nCurr = nCurr + dn * subDt;
			if (nCurr > 1e6) nCurr = 1e6; // prevent explosion
		}

		if (nCurr < 1e-12) nCurr = 1e-12;
	}

	// ── Compute reactor period ───────────────────────────────────────────
	let period: number;
	if (Math.abs(nCurr - n) < 1e-9 && n > 0) {
		period = Infinity;
	} else if (nCurr <= 0 || n <= 0) {
		period = -1;
	} else {
		const rate = Math.log(nCurr / n) / dt;
		period = Math.abs(rate) > 1e-12 ? 1 / rate : Infinity;
	}

	return { n: nCurr, C: CCurr, period };
}

/**
 * Compute equilibrium precursor concentrations for given neutron population.
 */
export function equilibriumPrecursors(n: number, params: KineticsParams): number[] {
	const { Lambda, groups } = params;
	return groups.map((g) => (g.beta * n) / (Lambda * g.lambda));
}

/**
 * Solve the inhour equation for reactor period T given reactivity rho.
 *    rho = Lambda/T + Σᵢ βᵢ/(1 + λᵢ·T)
 * Uses Newton iteration. Returns stable period (positive if supercritical,
 * negative if subcritical). Returns Infinity for exactly critical.
 */
export function solveInhourPeriod(rho: number, Lambda: number, groups: DelayedGroup[]): number {
	const beta = groups.reduce((s, g) => s + g.beta, 0);

	// Exactly critical → infinite period
	if (Math.abs(rho) < 1e-12) return 1e12;

	// Prompt-critical or beyond → prompt period dominates
	if (Math.abs(rho) >= beta * 0.999) {
		return Lambda / (rho - beta);
	}

	// Initial guess: prompt-jump approximation
	// For small rho: T ≈ (beta - rho) / (rho * lambda_eff)
	const lambdaEff = beta / groups.reduce((s, g) => s + g.beta / g.lambda, 0);
	let T = (beta - rho) / (rho * lambdaEff + 1e-20);

	// Ensure sign matches: positive T for positive rho, negative T for negative rho
	if (rho > 0 && T < 0) T = Lambda / rho;
	if (rho < 0 && T > 0) T = Lambda / rho;

	// Newton iteration (3-4 iterations sufficient)
	for (let iter = 0; iter < 10; iter++) {
		let f = Lambda / T - rho;
		let fp = -Lambda / (T * T);
		for (const g of groups) {
			const denom = 1 + g.lambda * T;
			f += g.beta / denom;
			fp -= (g.beta * g.lambda) / (denom * denom);
		}
		const dT = f / fp;
		T -= dT;
		if (Math.abs(dT) < 1e-6 * Math.abs(T) + 1e-9) break;
	}

	return T;
}

/**
 * Step neutron kinetics using inhour equation (stable period) for large dt.
 * Suitable for dt > ~0.1s. Handles the prompt jump at SCRAM correctly.
 */
export function stepKineticsInhour(
	n: number,
	C: number[],
	rho: number,
	dt: number,
	params: KineticsParams
): KineticsResult {
	const { Lambda, groups } = params;
	const beta = groups.reduce((s, g) => s + g.beta, 0);

	// Handle SCRAM / large negative rho: prompt jump first
	let nCurr = n;
	if (rho < -0.001) {
		// Prompt drop: n drops instantaneously by factor beta/(beta - rho)
		const jumpFactor = beta / (beta - rho);
		nCurr = n * jumpFactor;
		if (nCurr < 1e-12) nCurr = 1e-12;
	}

	// Solve inhour equation for asymptotic period
	const period = solveInhourPeriod(rho, Lambda, groups);

	if (Math.abs(period) < 1e-9) {
		// Effectively zero period → immediate change
		nCurr = rho > 0 ? 1e6 : 1e-12;
	} else if (isFinite(period) && Math.abs(period) < 1e8) {
		nCurr = nCurr * Math.exp(dt / period);
	} else {
		// Infinite period → constant power
		// nCurr unchanged
	}

	// Clamp
	if (nCurr > 1e6) nCurr = 1e6;
	if (nCurr < 1e-12) nCurr = 1e-12;

	// Precursors track n in equilibrium (valid for large dt after prompt transient)
	const CNew = equilibriumPrecursors(nCurr, params);

	// Compute displayed period
	let displayPeriod = period;
	if (!isFinite(period) || Math.abs(period) > 1e8) displayPeriod = Infinity;

	return { n: nCurr, C: CNew, period: displayPeriod };
}
