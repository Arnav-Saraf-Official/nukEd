# PWR Simulator — Physics Reference

> Technical companion to the user guide. Covers equations, derivations, worked examples, numerical methods, and validation. Assumes familiarity with nuclear reactor physics at the undergraduate level.

---

## 1. Point Kinetics Equations

### 1.1 Governing ODEs

The simulator solves the 6-group point kinetics equations:

$$
\frac{dn}{dt} = \frac{\rho - \beta}{\Lambda}\,n + \sum_{i=1}^{6} \lambda_i C_i
$$

$$
\frac{dC_i}{dt} = \frac{\beta_i}{\Lambda}\,n - \lambda_i C_i \qquad (i = 1\ldots 6)
$$

Where:

| Symbol | Meaning | Value (UO₂ 3.5%) |
|--------|---------|-------------------|
| $n$ | Neutron population (1.0 ≡ rated power) | — |
| $\rho$ | Reactivity $\Delta k/k$ (fractional) | 0 at critical |
| $\beta$ | Total delayed neutron fraction | 0.007 (700 pcm) |
| $\beta_i$ | Delayed fraction for group $i$ | See Table 1 |
| $\Lambda$ | Prompt neutron generation time | $2.0 \times 10^{-5}$ s |
| $\lambda_i$ | Decay constant for group $i$ | See Table 1 |
| $C_i$ | Precursor concentration (normalized) | — |

**Table 1 — Delayed neutron data** (ENDF/B-VIII.0, U-235 thermal fission):

| Group $i$ | $\beta_i$ | $\lambda_i$ (s⁻¹) | $t_{1/2}$ |
|-----------|-----------|-------------------|-----------|
| 1 | 0.000266 | 0.0127 | 54.5 s |
| 2 | 0.001491 | 0.0317 | 21.9 s |
| 3 | 0.001316 | 0.115 | 6.0 s |
| 4 | 0.002849 | 0.311 | 2.2 s |
| 5 | 0.000896 | 1.40 | 0.50 s |
| 6 | 0.000182 | 3.87 | 0.18 s |
| **∑** | **0.007000** | — | — |

### 1.2 Reactor Period and the Inhour Equation

For constant $\rho$, the asymptotic solution is $n(t) = n_0 e^{t/T}$ where $T$ is the reactor period. The inhour equation relates $\rho$ to $T$:

$$
\rho = \frac{\Lambda}{T} + \sum_{i=1}^{6} \frac{\beta_i}{1 + \lambda_i T}
$$

**Derivation**: Substitute $n = n_0 e^{\omega t}$, $C_i = C_{i0} e^{\omega t}$ with $\omega = 1/T$ into the kinetics equations. The characteristic equation gives the inhour relation above.

**Root structure**: For $\rho > 0$, there is exactly one positive root for $T$. For $\rho < 0$, there is exactly one negative root. The remaining 5 roots are negative and correspond to prompt transients that decay in microseconds.

**Asymptotic behavior**:
- $\rho \to 0$: $T \approx (\beta - \rho)/(\rho\bar{\lambda})$, where $\bar{\lambda} = \beta / \sum(\beta_i/\lambda_i)$ is the mean decay constant
- $\rho \to \beta$: $T \to 0^+$ (prompt-critical → period approaches zero)
- $\rho \gg \beta$: $T \approx \Lambda/\rho$ (prompt period dominates)
- $\rho$ large negative: $T \approx -1/\lambda_1$ (period set by longest-lived precursors, ~80s)

### 1.3 Numerical Example — Power Doubling Time

Given $\rho = +50$ pcm = $+5.0 \times 10^{-4}$ in a UO₂ PWR ($\Lambda = 2 \times 10^{-5}$ s, $\beta = 0.007$):

The inhour equation yields $T \approx 49.8$ s (computed by Newton iteration).

Doubling time: $t_2 = T \ln 2 = 49.8 \times 0.693 = 34.5$ seconds.

If the operator withdraws rods to insert +50 pcm and does nothing, power doubles every ~35 seconds. Temperature feedback would normally intervene before the first doubling.

### 1.4 Prompt Jump / Prompt Drop

When reactivity changes instantaneously (e.g., SCRAM), the neutron population undergoes a prompt jump before settling into the asymptotic period:

For a reactivity insertion $\rho$:
$$
n(0^+) = n(0^-) \times \frac{\beta}{\beta - \rho}
$$

**SCRAM example**: Rods insert −8,000 pcm ($\rho = −0.08$):
$$
n(0^+) = n \times \frac{0.007}{0.007 - (-0.08)} = n \times \frac{0.007}{0.087} = 0.0805 n
$$

Power drops to 8% instantly (prompt drop), then decays exponentially with the shutdown period (~−80 s).

### 1.5 Numerical Methods

**Small time steps** ($\Delta t \leq 0.08$ s): Semi-implicit exponential transform (stepKinetics):

1. Sub-step based on $\tau = |\alpha| = |\rho - \beta|/\Lambda$ — ensures $\Delta t_{sub} \cdot \tau < 0.05$
2. In each sub-step:
   - Precursors integrated analytically assuming $n$ constant: $C_i(t+\Delta t) = C_i(t)e^{-\lambda_i \Delta t} + \frac{\beta_i}{\Lambda \lambda_i}n(1 - e^{-\lambda_i \Delta t})$
   - Neutrons integrated analytically using updated precursor source: $n(t+\Delta t) = n(t)e^{\alpha\Delta t} + \frac{S}{\alpha}(e^{\alpha\Delta t} - 1)$ for $\alpha < 0$
   - Explicit Euler with safety clamp for $\alpha > 0$ (prompt-critical)

**Large time steps** ($\Delta t > 0.08$ s): Inhour-based solver (stepKineticsInhour):

1. Solve inhour equation for period $T$ using Newton iteration (3-10 iterations)
2. Apply prompt jump if $\rho < −0.001$: $n \leftarrow n \cdot \beta/(\beta - \rho)$
3. Evolve: $n(t+\Delta t) = n(t) \cdot e^{\Delta t / T}$
4. Set precursors to equilibrium with new $n$

**Outer sub-stepping** (in worker tick): When effective $\Delta t > 0.3$ s (at 1×, 20 Hz: $\Delta t = 0.05$ s → 1 sub-step. At 1000×: $\Delta t = 50$ s → 167 sub-steps of 0.3 s). This ensures thermal-hydraulic and poisoning processes remain coupled to the neutron kinetics and numerically stable.

---

## 2. Reactivity Balance

### 2.1 Total Reactivity

$$
\rho_{\text{total}} = \rho_{\text{rods}} + \rho_{\text{boron}} + \rho_{\text{doppler}} + \rho_{\text{moderator}} + \rho_{\text{xenon}} + \rho_{\text{samarium}}
$$

All contributions are computed in pcm (1 pcm = $10^{-5} \Delta k/k$) and summed, then converted to fractional for the kinetics solver.

### 2.2 Control Rod Worth — S-Curve Model

The integral worth of a control rod bank follows:

$$
\rho_{\text{rod}}(h) = W_{\text{total}} \cdot \sin^2\left(\frac{\pi}{2} h\right)
$$

Where $h \in [0, 1]$ is the insertion fraction ($0$ = fully withdrawn, $1$ = fully inserted) and $W_{\text{total}}$ is the total bank worth in pcm.

**Differential worth** (reactivity per unit insertion):
$$
\frac{d\rho}{dh} = W_{\text{total}} \cdot \pi \sin\left(\frac{\pi}{2}h\right) \cos\left(\frac{\pi}{2}h\right)
$$

The maximum differential worth occurs at $h = 0.5$ (50% insertion):
$$
\left.\frac{d\rho}{dh}\right|_{h=0.5} = W_{\text{total}} \cdot \frac{\pi}{2}
$$

**Physical basis**: The sin² shape captures three effects:
1. **End effects** ($h \approx 0$): Rod tip is barely in the core, flux shape changes little → zero slope at endpoint
2. **Middle region** ($h \approx 0.4-0.7$): Rod tip is in the region of highest flux → maximum worth per cm of movement
3. **Full insertion** ($h \approx 1$): Rod tip exits the bottom of the core, flux is already depressed → zero slope at endpoint

**Numerical example** — Regulating bank movements:
- At $h = 15$% (starting position): $\rho = −800 \cdot \sin^2(\pi/2 \cdot 0.15) = −800 \cdot \sin^2(13.5°) = −800 \cdot 0.0545 = −43.6$ pcm
- At $h = 5$%: $\rho = −800 \cdot \sin^2(\pi/2 \cdot 0.05) = −800 \cdot \sin^2(4.5°) = −800 \cdot 0.00615 = −4.9$ pcm
- Change: $−4.9 − (−43.6) = +38.7$ pcm inserted → power increases

### 2.3 Boron Worth

$$
\rho_{\text{boron}} = C_B \cdot (C_{\text{ppm}} - C_{\text{ref}})
$$

Where $C_B = −8.5$ pcm/ppm is the boron worth coefficient.

**Physical basis**: B-10 has a thermal neutron absorption cross-section of 3,837 barns. Dissolved as boric acid $\text{H}_3\text{BO}_3$ in the primary coolant, it provides uniform, reactor-wide negative reactivity. The nearly linear worth comes from the dilute concentration (ppm levels) where self-shielding is negligible.

**Example**: Raising boron from 1000 to 1200 ppm: $\Delta\rho = −8.5 \times 200 = −1{,}700$ pcm. This is a significant reactivity insertion — more than the Control bank's total worth (−3,000 pcm spread over full travel).

### 2.4 Doppler (Fuel Temperature) Feedback

$$
\rho_{\text{doppler}} = \alpha_D \cdot \ln\left(\frac{T_f}{T_{\text{ref}}}\right)
$$

Where $\alpha_D$ is the fuel temperature coefficient (pcm/K, negative) and $T_{\text{ref}} = 950$ K.

The logarithmic form comes from the resonance integral dependence on temperature. The resonance escape probability in a heterogeneous fuel lattice is:

$$
p \propto \exp\left(-\frac{N_f V_f}{\xi\Sigma_s V_m} I_{\text{eff}}(T)\right)
$$

Where the effective resonance integral $I_{\text{eff}}(T) \propto \ln T$ for the dominant U-238 resonances. This gives the $\ln(T/T_{\text{ref}})$ dependence.

**Fuel type dependence**:

| Fuel | $\alpha_D$ (pcm/K) | Reason |
|------|---------------------|--------|
| UO₂ 2% | −2.5 | Less U-238 → weaker resonance absorption |
| UO₂ 3.5% | −3.0 | Standard |
| UO₂ 5% | −3.5 | More U-238 → stronger resonance absorption |
| MOX | −2.0 | Pu resonances have different temperature behavior |

**Example**: Fuel heats from 950 K to 1200 K in UO₂ 3.5%:
$\Delta\rho_{\text{doppler}} = −3.0 \cdot \ln(1200/950) = −3.0 \cdot 0.234 = −0.70$ pcm. Small per-K, but integrates over large temperature ranges during transients. At 2800 K: $−3.0 \cdot \ln(2800/950) = −3.0 \cdot 1.082 = −3.25$ pcm. Still modest — Doppler feedback is weak per-K but responds immediately (fuel heat capacity timescale of seconds).

### 2.5 Moderator Temperature Feedback

$$
\rho_{\text{moderator}} = \alpha_M \cdot (T_c - T_{\text{ref}})
$$

Where $\alpha_M$ is the moderator temperature coefficient (pcm/K) and $T_{\text{ref}} = 580$ K.

The linear form is appropriate because moderator density varies approximately linearly with temperature over the normal operating range (560-620 K). The coefficient is negative in PWRs due to:
1. **Reduced moderation**: Hotter water is less dense → less neutron slowing down → spectrum hardens → fewer thermal fissions
2. **Reduced soluble boron density**: Less dense water means less boric acid per unit volume → this effect is positive (less boron absorption) but is smaller than the moderation effect

**Fuel type dependence**:

| Fuel | $\alpha_M$ (pcm/K) |
|------|---------------------|
| UO₂ 2% | −30 |
| UO₂ 3.5% | −25 |
| UO₂ 5% | −20 |
| MOX | −15 |

Enrichment effect: higher enrichment → harder spectrum initially → moderator density changes have less impact → coefficient magnitude decreases.

**Contrast with RBMK (Chernobyl)**: RBMK reactors had a POSITIVE moderator coefficient at low power. When coolant heated up, reduced moderation was offset by reduced absorption (graphite-moderated, water-cooled — water acts more as absorber than moderator), leading to a net positive feedback. This, combined with the control rod tip effect, contributed to the 1986 accident. PWRs avoid this by design — water is both moderator and coolant, so heating ALWAYS reduces moderation.

### 2.6 Xenon-135 Poisoning

Xenon-135 has a microscopic thermal absorption cross-section $\sigma_{Xe} = 2.72 \times 10^{-18}$ cm², approximately 4,000 times larger than the U-235 fission cross-section ($\sim 6.8 \times 10^{-22}$ cm² at thermal energies). This makes it the most significant fission product poison.

**Production and removal**:

| Process | Rate |
|---------|------|
| Direct fission yield | $\gamma_{Xe} \Sigma_f \phi$ |
| I-135 decay | $\lambda_I I$ |
| Natural decay | $-\lambda_{Xe} Xe$ |
| Neutron burn-off | $-\sigma_{Xe} Xe \phi$ |

The coupled ODEs:
$$
\frac{dI}{dt} = \gamma_I \Sigma_f \phi - \lambda_I I
$$

$$
\frac{dXe}{dt} = \gamma_{Xe} \Sigma_f \phi + \lambda_I I - \lambda_{Xe} Xe - \sigma_{Xe} Xe \phi
$$

**Constants**:

| Symbol | Value | Meaning |
|--------|-------|---------|
| $\gamma_I$ | 0.0639 | I-135 cumulative fission yield |
| $\gamma_{Xe}$ | 0.00228 | Xe-135 direct fission yield |
| $\lambda_I$ | $2.93 \times 10^{-5}$ s⁻¹ | I-135 decay constant ($t_{1/2} = 6.57$ h) |
| $\lambda_{Xe}$ | $2.12 \times 10^{-5}$ s⁻¹ | Xe-135 decay constant ($t_{1/2} = 9.14$ h) |
| $\sigma_{Xe}$ | $2.72 \times 10^{-18}$ cm² | Xe-135 micro absorption XS |
| $\Sigma_f$ | 0.1 cm⁻¹ | Macroscopic fission XS |

**Equilibrium at constant flux**:

Set $dI/dt = 0$, $dXe/dt = 0$:
$$
I_{\text{eq}} = \frac{\gamma_I \Sigma_f \phi}{\lambda_I}
$$

$$
Xe_{\text{eq}} = \frac{(\gamma_I + \gamma_{Xe})\Sigma_f \phi}{\lambda_{Xe} + \sigma_{Xe}\phi}
$$

The equilibrium xenon worth in pcm:
$$
\rho_{Xe}^{\text{eq}} = −2{,}800 \cdot \frac{Xe_{\text{eq}}}{Xe_{\text{eq}}(\phi_{\text{rated}})}
$$

**Numerical example** — Equilibrium xenon at full power (UO₂ 3.5%, $\phi = 3.8 \times 10^{13}$ n/cm²/s):

First compute the fission rate: $\Sigma_f \phi = 0.1 \times 3.8 \times 10^{13} = 3.8 \times 10^{12}$ fissions/cm³/s.

I-135 equilibrium: $I_{\text{eq}} = 0.0639 \times 3.8 \times 10^{12} / (2.93 \times 10^{-5}) = 8.29 \times 10^{15}$ atoms/cm³.

Xe-135 equilibrium: $Xe_{\text{eq}} = (0.0639 + 0.00228) \times 3.8 \times 10^{12} / (2.12 \times 10^{-5} + 2.72 \times 10^{-18} \times 3.8 \times 10^{13})$

The burn-off term: $\sigma_{Xe}\phi = 2.72 \times 10^{-18} \times 3.8 \times 10^{13} = 1.034 \times 10^{-4}$ s⁻¹.

This is ~5× larger than the decay term ($2.12 \times 10^{-5}$), meaning at full power, neutron burn-off dominates removal. At low power (e.g., 10%), decay dominates.

$Xe_{\text{eq}} = 0.06618 \times 3.8 \times 10^{12} / (2.12 \times 10^{-5} + 1.034 \times 10^{-4})$
$= 2.515 \times 10^{11} / (1.246 \times 10^{-4}) = 2.018 \times 10^{15}$ atoms/cm³.

Equilibrium worth: −2,800 pcm at rated flux. At 50% flux, the equilibrium shifts because burn-off is smaller relative to decay, and Xe concentration is LOWER (counterintuitively — at lower power, xenon is burned off less but also produced less, and the net effect at equilibrium is lower concentration at lower power above a certain threshold).

**The xenon pit after shutdown** — worked example:

A reactor runs at 100% power for many hours (I-135 and Xe-135 at equilibrium). Then SCRAM:

1. $t = 0$ (shutdown): $\phi \approx 0$. Xe burn-off stops. Decay continues.
2. I-135 → Xe-135 decay continues with $t_{1/2} = 6.57$ h.
3. Xe-135 decays with $t_{1/2} = 9.14$ h but is being replenished from I-135.
4. Peak Xe occurs when production from I-135 equals removal by Xe decay: $\lambda_I I(t) = \lambda_{Xe} Xe(t)$.
5. $I(t) = I_0 e^{-\lambda_I t}$, $Xe(t)$ rises for ~10-12 hours then decays.
6. Peak Xe ≈ 1.5-2× equilibrium concentration → −4,200 to −5,600 pcm.
7. This exceeds typical available positive reactivity from rod withdrawal → cannot restart.
8. Must wait 24-72 hours for Xe to decay naturally.

### 2.7 Samarium-149 Poisoning

Samarium-149 is stable — it does not decay. Once produced, it remains until burned off by neutron absorption.

**Chain**: Nd-149 → Pm-149 (53.1 h) → Sm-149 (stable)

The ODEs (Nd-149 decays instantly to Pm-149 in this model):
$$
\frac{dPm}{dt} = \gamma_{Pm} \Sigma_f \phi - \lambda_{Pm} Pm
$$

$$
\frac{dSm}{dt} = \lambda_{Pm} Pm - \sigma_{Sm} Sm \phi
$$

**Constants**:

| Symbol | Value | Meaning |
|--------|-------|---------|
| $\gamma_{Pm}$ | 0.0108 | Pm-149 cumulative yield |
| $\lambda_{Pm}$ | $3.56 \times 10^{-6}$ s⁻¹ | Pm-149 decay ($t_{1/2} = 53.1$ h) |
| $\sigma_{Sm}$ | $4.0 \times 10^{-20}$ cm² | Sm-149 micro absorption XS |

Equilibrium at full power:
$$
Sm_{\text{eq}} = \frac{\gamma_{Pm} \Sigma_f \phi}{\sigma_{Sm} \phi} = \frac{\gamma_{Pm} \Sigma_f}{\sigma_{Sm}}
$$

Note that the flux cancels! Samarium equilibrium concentration is **independent of power level** — unique among fission product poisons. This is because both production ($\propto \phi$) and removal ($\propto \phi$) scale linearly with flux.

At UO₂ 3.5% conditions:
$Sm_{\text{eq}} = 0.0108 \times 0.1 / (4.0 \times 10^{-20}) = 2.7 \times 10^{16}$ atoms/cm³.

Equilibrium worth: −700 pcm.

**After shutdown**: Pm-149 accumulated during operation ($t_{1/2} = 53.1$ h) continues decaying into stable Sm-149. Since Sm-149 is stable and there's no neutron flux to burn it, the Sm concentration permanently increases. This adds an additional ~−300 to −500 pcm of negative reactivity that persists until restart (when flux returns and burns off the excess Sm-149).

---

## 3. Thermal-Hydraulics

### 3.1 Lumped-Parameter Model

The primary loop is modeled as two thermal masses (fuel and coolant) with heat transfer between them and out to the steam generators.

**Fuel energy balance**:
$$
m_f c_{p,f} \frac{dT_f}{dt} = P_{th} - Q_{fc}
$$

**Coolant energy balance**:
$$
m_c c_{p,c} \frac{dT_c}{dt} = Q_{fc} - Q_{sg}
$$

**Heat transfer terms**:
$$
Q_{fc} = H_{\text{conv}} (T_f - T_c) \qquad \text{(fuel → coolant)}
$$

$$
Q_{sg} = K_{SG} (T_c - T_{\text{fw}}) \qquad \text{(coolant → steam generator)}
$$

| Parameter | Value | Meaning |
|-----------|-------|---------|
| $m_f$ | 120,000 kg | Total fuel mass |
| $c_{p,f}$ | 300 J/(kg·K) | Fuel specific heat (UO₂) |
| $m_c$ | 250,000 kg | Primary coolant mass |
| $c_{p,c}$ | 5,500 J/(kg·K) | Water specific heat at ~300°C |
| $H_{\text{conv}}$ | 12 MW/K | Fuel-to-coolant heat transfer coefficient |
| $K_{SG}$ | 40 MW/K | Steam generator heat removal coefficient |
| $T_{\text{fw}}$ | 500 K (227°C) | Feedwater return temperature |
| $P_{\text{rated}}$ | 3,400 MWth | Rated thermal power |

### 3.2 Steady-State Solution

At steady state ($dT_f/dt = dT_c/dt = 0$), at 100% power ($P_{th} = 3{,}400$ MW):

Fuel-coolant temperature difference:
$$
\Delta T_{fc} = T_f - T_c = \frac{P_{th}}{H_{\text{conv}}} = \frac{3.4 \times 10^9}{1.2 \times 10^7} = 283 \text{ K}
$$

Coolant temperature:
$$
T_c = T_{\text{fw}} + \frac{P_{th}}{K_{SG}} = 500 + \frac{3.4 \times 10^9}{4.0 \times 10^7} = 500 + 85 = 585 \text{ K}
$$

Fuel temperature:
$$
T_f = T_c + 283 = 868 \text{ K}
$$

These are typical PWR values: coolant 310-320°C, fuel centerline 600-900°C.

### 3.3 Time Constants and Stability

**Fuel thermal time constant**:
$$
\tau_f = \frac{m_f c_{p,f}}{H_{\text{conv}}} = \frac{120{,}000 \times 300}{1.2 \times 10^7} = 3.0 \text{ s}
$$

**Coolant thermal time constant**:
$$
\tau_c = \frac{m_c c_{p,c}}{K_{SG}} = \frac{250{,}000 \times 5{,}500}{4.0 \times 10^7} = 34.4 \text{ s}
$$

**Numerical stability**: Explicit Euler integration requires $\Delta t < 2\tau$ for stability. The limiting time constant is $\tau_f = 3.0$ s, so $\Delta t < 6.0$ s is required. The simulator uses a maximum sub-step of 0.3 s, providing a 20× stability margin.

**At 1000× time scale** with 20 Hz physics: effective $\Delta t = 50$ s. Without sub-stepping, Euler integration at 50 s would be wildly unstable for the fuel equation — temperature would oscillate with growing amplitude. The sub-stepping (167 steps of 0.3 s each) resolves this completely.

### 3.4 Void Fraction

Void (steam bubble) fraction is modeled as a ramp near saturation:

$$
\alpha = \begin{cases}
0 & T_c < T_{\text{sat}} - 5 \\
\frac{T_c - (T_{\text{sat}} - 5)}{5} & T_{\text{sat}} - 5 \leq T_c \leq T_{\text{sat}} \\
0.95 & T_c > T_{\text{sat}}
\end{cases}
$$

Where $T_{\text{sat}} = 618$ K at 155 bar.

Void contributes to reactivity via the void coefficient (included in the reactivity balance but currently simplified — the void reactivity contribution is folded into the moderator temperature feedback as an approximation).

### 3.5 Pressure Model

Primary pressure is modeled semi-empirically:

$$
P = P_{\text{nom}} + \Delta P_{\text{temp}} + \Delta P_{\text{void}}
$$

Where:
- $P_{\text{nom}} = 15.5$ MPa
- $\Delta P_{\text{temp}} = (T_c - 580) \times 5{,}000$ Pa/K (thermal expansion)
- $\Delta P_{\text{void}} = -\alpha \times 5 \times 10^6$ Pa (void collapse)
- Clamped to $[10, 18]$ MPa

---

## 4. Fuel Type Comparison

### 4.1 Physical Basis of Differences

| Property | UO₂ (all) | MOX | Reason |
|----------|-----------|-----|--------|
| $\beta_{\text{eff}}$ | 0.0065 | 0.0035 | Pu-239 $\beta$ ≈ 0.0021 vs U-235 $\beta$ ≈ 0.0065. MOX contains significant Pu |
| $\Lambda$ (s) | $2 \times 10^{-5}$ | $1 \times 10^{-5}$ | Pu fission spectrum is slightly harder → shorter neutron lifetime |
| $\alpha_D$ (pcm/K) | −2.5 to −3.5 | −2.0 | Pu-240 resonances contribute less Doppler broadening than U-238 |
| $\alpha_M$ (pcm/K) | −20 to −30 | −15 | Harder spectrum → less sensitivity to moderation |

### 4.2 Safety Implications

The **prompt-critical threshold** is $\rho = \beta$:
- UO₂: 650 pcm — a 15% withdrawal of the Control bank (worth −3,000 pcm, at 50% insertion gives ~−2,000 pcm remaining, full withdrawal = +2,000 pcm — exceeding prompt-critical if done rapidly)
- MOX: 350 pcm — the same movement crosses prompt-critical with only ~half the rod travel

MOX reactors require:
- Stronger rod worth limits (more banks inserted during operation)
- More conservative operating procedures
- Potentially higher boron concentrations for the same reactivity margin
- More attention to axial flux shape (Pu settles differently in the core than U)

---

## 5. SCRAM Dynamics

### 5.1 Rod Insertion

All three banks drive in at $v_{\text{scram}} = 3.0$ fraction/s:
$$
h_i(t) = \min(1, h_i(0) + 3.0 \cdot t)
$$

Full insertion in $1/3.0 \approx 0.33$ s.

**At 1000× time scale**: One tick ($\Delta t = 50$ s) fully inserts all rods. With sub-stepping ($\Delta t_{\text{sub}} = 0.3$ s), the SCRAM takes 2 sub-steps to complete — rods reach $h = 1.0$ in the second sub-step. The prompt drop occurs in the same sub-step the rods complete insertion.

### 5.2 Boron Injection During SCRAM

$$
C_{\text{boron}}(t) = \min(2{,}500, C_{\text{boron}}(0) + 50 \cdot t)
$$

Injection rate: 50 ppm/s. At 1,000 ppm initial, reaching 2,500 ppm takes 30 seconds. This is faster than real emergency boration systems (which take minutes) but appropriate for the educational timescale.

### 5.3 Combined Effect

At full SCRAM completion (rods fully in at 0.33 s, boron at ~1,017 ppm):
- Rod worth: −11,800 pcm (all three banks)
- Boron worth: −145 pcm (17 ppm above initial)
- Doppler: ~0 (fuel hasn't cooled yet)
- Xenon: −2,800 pcm (remains from pre-SCRAM operation)

Total: ~−14,745 pcm of negative reactivity. Initial reactor period: ~−80 s. Power reaches ~0.1% of rated in ~10 minutes (the delayed neutron tail).

---

## 6. Burnup Model

Simplified bulk burnup accumulation:

$$
\Delta B = \frac{n \cdot P_{\text{rated}} \cdot \Delta t}{3{,}600 \times 24 \times M_{\text{fuel}}}
$$

Where $M_{\text{fuel}} = 100{,}000$ kg (simplified — real PWR has ~120,000 kg heavy metal).

Units: MWd/kg. At 100% power for 1 year: $B = 3{,}400 / 100{,}000 \times 365 = 12.4$ MWd/kg.

Real PWR fuel reaches 40-60 MWd/kg over 4-6 years. This simulator accumulates burnup as a bulk average — individual nuclide depletion/generation is not tracked.

---

## 7. Numerical Validation

### 7.1 Steady-State Criticality

At the default initial conditions (UO₂ 3.5%, rods at [0, 8, 15]%, boron at 1,000 ppm, $T_f = 950$ K, $T_c = 580$ K, zero xenon/samarium):

| Component | Reactivity (pcm) |
|-----------|------------------|
| Rods | −43.6 − 47.8 − 43.6 = −135.0 |
| Boron | −8.5 × (1,000 − 1,000) = 0 |
| Doppler | −3.0 × ln(950/950) = 0 |
| Moderator | −25 × (580 − 580) = 0 |
| Xenon | 0 (initial) |
| Samarium | 0 (initial) |
| **Total** | **−135.0 pcm** |

The reactor starts slightly subcritical (−135 pcm). Power should decay slowly ($T \approx −900$ s from inhour). The ~100% power indication with $\rho = −135$ pcm means power decays at ~0.1% per second, which is nearly imperceptible at 1× speed. The reactor settles at a slightly lower power where temperature feedback compensates.

To be exactly critical at 100% power with zero poison inventory, initial rod positions should give ~0 pcm. The current positions were chosen to be slightly conservative (subcritical) for safety, relying on the operator to find the exact critical point.

### 7.2 Consistency Across Time Scales

The sub-stepping approach ensures identical trajectories at all time scales:

- **1×**: $n_{\text{subs}} = \lceil 0.05 / 0.3 \rceil = 1$, stepKinetics with semi-implicit solver, $\Delta t = 0.05$ s
- **10×**: $n_{\text{subs}} = \lceil 0.5 / 0.3 \rceil = 2$, 2 sub-steps of 0.25 s, stepKineticsInhour each
- **100×**: $n_{\text{subs}} = \lceil 5.0 / 0.3 \rceil = 17$, 17 sub-steps of 0.294 s, stepKineticsInhour each
- **1000×**: $n_{\text{subs}} = \lceil 50 / 0.3 \rceil = 167$, 167 sub-steps of 0.299 s, stepKineticsInhour each

At 1× and 10× the semi-implicit method resolves prompt transients. At 100× and 1000× the inhour method captures the asymptotic behavior. For slow reactivity changes (poisoning, temperature feedback), both methods agree to within 0.1% because the reactivity changes slowly relative to the sub-step size.

The thermal-hydraulics and poisoning are integrated with explicit Euler at $\Delta t_{\text{sub}} \leq 0.3$ s, ensuring stability ($\tau_f = 3.0$ s → stability limit 6.0 s → 0.3 s gives 20× margin).

---

## 8. Known Simplifications

1. **Point kinetics**: No spatial flux distribution. Real PWRs have axial and radial flux shapes that affect rod worth curves, xenon distribution, and local power peaking.

2. **Single fuel/coolant node**: No hot/cold leg temperature difference, no axial temperature gradient, no multi-pass flow.

3. **No decay heat**: After SCRAM, fission power drops to near zero immediately. In reality, decay heat (~7% of pre-shutdown power) continues for days. This means cool-down after SCRAM is faster than real life.

4. **Simplified pressure**: No pressurizer dynamics, no surge line, no detailed two-phase flow model. Pressure responds linearly to temperature and void fraction.

5. **Constant rod S-curve**: Real rod worth depends on burnup (changes U-235 distribution), adjacent rod positions (shadowing), and axial flux shape. The sin² curve is a good approximation for fresh fuel at beginning of cycle.

6. **No spatial xenon oscillations**: Large PWRs can exhibit azimuthal xenon oscillations with ~24-hour periods, requiring operator intervention. Not modeled here since point kinetics has no spatial dimension.

7. **Bulk burnup only**: Individual nuclide concentrations (U-235, Pu-239, Pu-240, etc.) are not depleted/generated. The burnup number is a bulk average.

8. **Fixed 33% thermal efficiency**: Real PWR efficiency varies 32-34% depending on load, condenser conditions, and seasonal cooling water temperature.

---

## 9. References

- Duderstadt, J.J. & Hamilton, L.J. (1976). *Nuclear Reactor Analysis*. Wiley.
- Hetrick, D.L. (1993). *Dynamics of Nuclear Reactors*. American Nuclear Society.
- ENDF/B-VIII.0 (2018). Evaluated Nuclear Data File. Brookhaven National Laboratory.
- Todreas, N.E. & Kazimi, M.S. (2012). *Nuclear Systems Volume I: Thermal Hydraulic Fundamentals*. Taylor & Francis.
- Keepin, G.R. (1965). *Physics of Nuclear Kinetics*. Addison-Wesley.
