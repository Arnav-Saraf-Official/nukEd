# PWR Nuclear Reactor Simulator — Guide

## What is this?

This is a simulation of a **nuclear reactor** — specifically a Pressurized Water Reactor (PWR), the most common type used in power plants around the world. You are the operator. You control the chain reaction using rods, boron, and other tools. If you make a mistake, the reactor can overheat, trip, or even melt down. Your job is to keep the reaction **stable and safe** while generating electricity.

### What is a nuclear reactor?

A nuclear reactor is a machine that splits atoms to make heat. That heat turns water into steam, which spins a turbine, which makes electricity.

Here's the chain:

```
Split atom → heat → boil water → spin turbine → electricity
```

The "splitting atoms" part happens inside **fuel pellets** — small ceramic cylinders made of uranium dioxide. When a uranium atom splits (this is called **fission**), it releases:
1. **Two smaller atoms** (fission products) that fly apart at high speed → this is where the heat comes from
2. **Two or three neutrons** — these go on to split more atoms
3. **Energy** (the heat that powers everything)

The neutrons are the key. Each fission releases more neutrons, which find more uranium atoms, which release more neutrons, and so on. This is the **chain reaction**.

### The chain reaction, explained with dominoes

Think of it like dominoes:

- You set up dominoes in a line. You tip one, it knocks over the next, and the chain continues.
- One fission (one domino falling) releases neutrons that cause more fissions (more dominoes).
- If each falling domino knocks over **exactly one** more domino, the chain goes on forever at the same speed. This is called **critical**.
- If each falling domino knocks over **more than one**, the reaction speeds up. This is **supercritical**.
- If each falling domino knocks over **less than one**, the reaction slows down and eventually stops. This is **subcritical**.

The number that tells you which regime you're in is called **k-effective** (or k-eff):

| k-eff | What it means | What happens to power |
|-------|---------------|----------------------|
| **1.0** | Critical — each fission causes exactly one more fission | Power stays the same |
| **> 1.0** | Supercritical — each fission causes more than one more | Power is rising |
| **< 1.0** | Subcritical — each fission causes fewer than one more | Power is falling |

A reactor running at steady 100% power is exactly critical (k-eff = 1.0). This might sound wrong — shouldn't "critical" mean something bad? No. A reactor at 100% power IS critical by design. It's like driving at a steady 60 mph — you're not accelerating (supercritical) or decelerating (subcritical), you're maintaining speed.

---

## Why delayed neutrons make reactors controllable

There are two kinds of neutrons from fission:

**Prompt neutrons** (99.3%): Released instantly when the atom splits. They appear within microseconds.

**Delayed neutrons** (0.7%): Released seconds to minutes later, when certain fission products decay. These are the reactor operator's best friend.

Here's why: without delayed neutrons, the reactor would respond to changes in microseconds — far too fast for any human or mechanical system to control. But because 0.7% of neutrons arrive late, the reactor's response time stretches to seconds or even minutes. This gives you time to move rods, adjust boron, and keep things stable.

Think of it like steering a car:
- Prompt neutrons alone = steering a car that responds in 0.00002 seconds (impossible to control)
- With delayed neutrons = steering a normal car that responds in a few seconds (manageable)

The fraction of delayed neutrons is called **β (beta)**. For uranium-235 fuel, β ≈ 0.007, which means delayed neutrons make up 0.7% of all neutrons. This is also written as **700 pcm** (pcm = per cent mille, a tiny unit of reactivity — 1 pcm = 0.001% change in neutron multiplication).

If you add more positive reactivity than β (more than ~700 pcm), the reactor becomes **prompt-critical** — the prompt neutrons alone are enough to sustain and accelerate the chain reaction without waiting for delayed neutrons. The reactor's response time drops from seconds to microseconds. This is extremely dangerous and should never happen during operation.

---

## How the sliders affect the reaction

Every control you have does one thing: it either **adds neutrons that are "wasted"** (absorbed before they can split atoms) or **removes something that wastes neutrons**. If you waste more neutrons, the reaction slows down. If you waste fewer, it speeds up.

### Control rods

**What are they?** Control rods are metal tubes containing materials that absorb (eat up) neutrons greedily — typically boron carbide, silver-indium-cadmium, or hafnium. They slide up and down through the reactor core.

**How do they work?** Imagine you're running a chain of dominoes, but between some dominoes you place sponges. When a domino falls on a sponge, it stops — the chain breaks there. Control rods are the sponges. They absorb neutrons so those neutrons can't go on to split more atoms.

**What happens when you move the sliders?**

- **Slide UP (decrease %)** = **Withdraw rods** (pull them out of the core): Fewer neutrons are absorbed → more neutrons available to split atoms → k-eff rises → power goes up. This adds POSITIVE reactivity.

- **Slide DOWN (increase %)** = **Insert rods** (push them deeper in): More neutrons are absorbed → fewer neutrons available → k-eff drops → power goes down. This adds NEGATIVE reactivity.

**The three banks:**

| Bank | Color | Worth (how much it can change reactivity) | Speed | What it's for |
|------|-------|------------------------------------------|-------|---------------|
| **Shutdown** | Red | −8,000 pcm | Very fast | Emergency only — fully withdrawn during normal operation |
| **Control** | Yellow | −3,000 pcm | Medium | Big adjustments — keeps the reactor roughly where you want it |
| **Regulating** | Cyan | −800 pcm | Fast | Fine-tuning — small, precise power changes |

**The S-curve**: Control rods don't have the same effect at all positions. When a rod is almost all the way out (0-20%) or almost all the way in (80-100%), moving it doesn't change much. But when it's about halfway in (40-70%), small movements make big differences. This is called the S-curve and it's important: a 5% movement near the middle might change reactivity by 5× more than a 5% movement near the ends.

**What to watch**: The reactivity breakdown panel shows a bar for "rods." Negative values mean rods are absorbing neutrons (inserted). Zero means they're fully withdrawn and not affecting the reaction. When you move the regulating bank, you'll see the rods number change, and — if power changes — you'll also see doppler and moderator numbers change in response.

---

### Boron (chemical shim)

**What is it?** Boron is an element that absorbs neutrons very well. In a PWR, boric acid (boron dissolved in the coolant water) provides a uniform, reactor-wide way to control reactivity. This is called "chemical shim" because it's like shimming — making fine adjustments — using chemistry rather than moving parts.

**How does it work?** Imagine you're running your domino chain in a shallow pool of water. If you dissolve something in the water that absorbs the energy of domino falls, fewer dominoes will tip over. Boron in the coolant absorbs neutrons everywhere at once, evenly throughout the reactor. Every neutron that gets absorbed by a boron atom is a neutron that can't split uranium.

**What happens when you move the slider?**

- **Increase boron**: More boron in the water → more neutrons absorbed → k-eff drops → power goes down. Adds NEGATIVE reactivity (−8.5 pcm per ppm).

- **Decrease boron**: Less boron in the water → fewer neutrons absorbed → k-eff rises → power goes up. Adds POSITIVE reactivity.

**When do you use boron vs. rods?**

| Boron is better for... | Rods are better for... |
|------------------------|------------------------|
| Slow, long-term changes | Fast changes |
| Compensating for fuel burnup (days/weeks) | Power maneuvers (seconds/minutes) |
| Uniform reactivity change across entire core | Local reactivity change |

**Warning: Boron dilution accident.** If you rapidly drop boron from 1000 ppm to 0, you inject +8,500 pcm of positive reactivity. That's more than the total delayed neutron fraction (700 pcm) — the reactor goes **prompt-critical** immediately. Power spikes exponentially until either Doppler feedback (fuel heating) stops it, fuel melts, or you SCRAM. Try this with auto-SCRAM OFF to see what an uncontrolled reactivity insertion looks like.

**What to watch**: The reactivity breakdown shows "boron" as a negative value. The more negative, the more boron is holding back the reaction. At the starting 1000 ppm, the absolute value is small because we measure relative to the starting concentration — the boron is "baked in" to the initial balance.

---

### Fuel type

**What does this change?** The fuel selector changes what kind of nuclear fuel is loaded in the reactor. Different fuels have different physical properties that affect how the reactor behaves.

**The options:**

| Fuel | What it is | Enrichment | Key behavior |
|------|-----------|------------|--------------|
| **UO₂ 2%** | Uranium dioxide, 2% U-235 | Low | Least reactive, needs most help from rods/boron to stay critical. Strong moderator feedback. |
| **UO₂ 3.5%** | Uranium dioxide, 3.5% U-235 | Medium | Standard modern PWR fuel. Good balance. |
| **UO₂ 5%** | Uranium dioxide, 5% U-235 | High | Most reactive, strongest Doppler feedback (safest against power spikes) |
| **MOX** | Mixed oxide—plutonium + uranium | N/A (reprocessed) | **Most dangerous.** Lower delayed neutron fraction → much faster response → easier to go prompt-critical |

**What enrichment means**: Natural uranium is 0.7% U-235 (the kind that splits easily) and 99.3% U-238 (which mostly just absorbs neutrons without splitting). "Enrichment" means we increase the U-235 percentage. 3.5% enrichment means 3.5% of the uranium atoms are U-235 — enough to sustain a chain reaction with normal water as the moderator. Higher enrichment = more fuel atoms ready to split = easier to keep the reaction going.

**Why MOX is different (and harder to control)**:
- Normal uranium fission: about 0.7% of neutrons are delayed (β = 0.0065)
- Plutonium fission: only about 0.35% of neutrons are delayed (β = 0.0035)
- This means MOX has only **half** the delayed neutron cushion
- Prompt-critical at ~350 pcm instead of ~650 pcm
- Same rod movement → roughly 2× faster power change
- MOX reactors are twitchy. Try switching to MOX and compare.

**What to watch**: After switching fuel, the reactor reinitializes. The old rod/boron positions might not be well-matched to the new fuel. You may need to adjust. Switching from UO₂ to MOX with the same rod positions will likely send the reactor supercritical because MOX has a shorter prompt neutron lifetime (Λ = 10 µs vs 20 µs) and the kinetics respond faster.

---

### Time scale

**What does this do?** In a real reactor, some processes happen in seconds (power changes from rod movement), some in hours (xenon buildup), and some in weeks (fuel burnup). The time scale lets you speed up the simulation so you can see slow processes happen in a reasonable time.

| Speed | Real time to simulate 1 hour | What you can observe |
|-------|------------------------------|----------------------|
| **1×** | 1 hour (real time) | Rod movements, power transients, SCRAM |
| **10×** | 6 minutes | Xenon starting to move, slow power drifts |
| **100×** | 36 seconds | Xenon transients, poison buildup |
| **1000×** | 3.6 seconds | Full xenon pit cycle (10+ hours), burnup accumulation, long-term poisoning |

**Behind the scenes**: At speeds above 10×, the simulator switches to a simplified mode for the neutron kinetics. The neutrons are assumed to be at equilibrium (since they settle in milliseconds) while the slow processes — poisoning, temperatures, burnup — continue to evolve accurately. This prevents numerical errors from too-large time steps.

---

### Auto-SCRAM toggle

**What is SCRAM?** SCRAM is emergency shutdown — all control rods slam into the core at maximum speed, killing the chain reaction as fast as mechanically possible. (The name supposedly comes from "Safety Control Rod Axe Man" — the person who would cut a rope to drop rods in early reactors.)

**What does the toggle do?** When the toggle is ON (green), the reactor will SCRAM itself automatically if any safety limit is exceeded. When OFF, you can push the reactor past safety limits without automatic shutdown.

**The four trip conditions:**

| Trip | Setpoint | Why this limit exists |
|------|----------|----------------------|
| **High neutron flux** | 120% power | Power excursion — reactor producing more power than designed for |
| **High fuel temperature** | 2800 K | Fuel damage — UO₂ melts at ~3100 K, and damage begins below that |
| **High coolant temperature** | 620 K (347°C) | Coolant boiling — at 155 bar, water boils at ~618 K. Boiling = loss of cooling |
| **Low coolant pressure** | 13 MPa (130 bar) | Loss of coolant — if pressure drops, water may be leaking out |

**When should you turn it off?** When you want to explore accident scenarios or see what happens beyond the limits. For example: how fast does power rise during a boron dilution accident? What temperature does the fuel reach before Doppler feedback stops the excursion? These are educational experiments — in a real reactor, you would never disable safety systems.

**Important**: The manual SCRAM button ALWAYS works, even when auto-SCRAM is off. You can shut down at any time.

---

## How temperature affects the reaction

Nuclear reactors have built-in safety because of something remarkable: **as the fuel gets hotter, the reaction naturally wants to slow down**. This is the single most important safety feature and it happens automatically, without any human intervention or mechanical systems.

### Doppler broadening (fuel temperature feedback)

**What it is**: When uranium atoms get hotter, they vibrate more. These vibrations make the atoms "look bigger" to passing neutrons, which means neutrons are more likely to be absorbed by U-238 (which doesn't fission) instead of finding U-235 (which does). More U-238 absorption = fewer neutrons available for fission = reaction slows down.

**The analogy**: Imagine trying to catch a ball. If someone is standing still, you might miss them. If they're waving their arms wildly, you're more likely to hit them. Hotter atoms "wave their arms" more, so neutrons are more likely to "hit" U-238 atoms and get absorbed uselessly (for chain reaction purposes).

**Why it matters**: This feedback is **instant** (as fast as the fuel can heat up, which is seconds). If power starts rising, the fuel heats up, Doppler broadens the U-238 resonances, more neutrons get captured, and the power rise is blunted — all before any operator or control system responds.

- **Coefficient**: −2.5 to −3.5 pcm per Kelvin (depends on fuel enrichment)
- **Higher enrichment = stronger Doppler feedback**: UO₂ 5% has more U-238 per unit of U-235 than MOX, so the feedback is stronger.
- **This feedback is negative**: it OPPOSES changes. Power up → fuel hotter → reactivity down → power comes back down. This is what makes reactors stable.

### Moderator temperature feedback

**What it is**: The moderator (water) slows down neutrons so they can efficiently split U-235. But water expands when heated — hot water is less dense, meaning there are fewer water molecules per cubic centimeter. Fewer water molecules = less slowing down = fewer neutrons reach the right speed to cause fission = the reaction slows.

**The analogy**: Think of the water molecules like a crowd of people. If you're trying to slow down a runner (a neutron), a dense crowd (cold water) does a better job than a sparse crowd (hot water). When the water heats up, the crowd spreads out, neutrons don't slow down as well, and fewer of them can split uranium atoms.

- **Coefficient**: −15 to −30 pcm per Kelvin
- **Slower than Doppler**: The coolant takes 10-30 seconds to heat up after power changes (there's a lot of water, and water holds heat well)
- **Also negative in PWRs** (good): Both fuel and coolant feedback push in the same direction — opposing power changes.

Together, Doppler and moderator feedback are like a thermostat that can't be turned off. They constantly push the reactor back toward equilibrium. When you withdraw rods to raise power, the feedbacks fight you. You have to withdraw MORE than you'd think to overcome them, and the reactor settles at a new, higher equilibrium.

---

## Xenon and Samarium: The poisons

When uranium splits, the fragments are new atoms — fission products. Some of these fission products absorb neutrons very well, which means they act like a poison to the chain reaction. Two are especially important:

### Xenon-135 — the poison that peaks after shutdown

**Where it comes from**: Xenon-135 is produced two ways:
1. **Directly** from fission (about 0.2% of fissions produce Xe-135 directly)
2. **From decay of Iodine-135** (about 6.4% of fissions produce I-135, which decays into Xe-135 with a 6.6-hour half-life)

**How it's removed**: Two ways:
1. **Natural decay** — Xe-135 decays into Cs-135 with a 9.1-hour half-life
2. **Neutron burn-off** — Xe-135 absorbs neutrons (it's REALLY good at this, ~4000× better than U-235) and when it does, it stops being xenon and stops being a problem

**Why it matters**: At full power, xenon production and removal balance at about −2,800 pcm (that's like having 4 dollars of negative reactivity — a lot). But after shutdown...

**The Xenon Pit** — what happens after SCRAM:

1. Reactor running at 100% power: xenon at equilibrium (−2,800 pcm). Production from fission + I-135 decay balances removal by decay + neutron burn-off.
2. You SCRAM: neutron flux drops to nearly zero instantly.
3. Xenon burn-off STOPS (no neutrons to burn it).
4. But I-135 is still there, and it keeps decaying into MORE xenon.
5. Xenon concentration RISES for the next 10-12 hours.
6. At its peak, xenon can reach −4,000 pcm or more — a deep "pit" of negative reactivity.
7. If you try to restart during the pit, you might not have enough control rod worth to overcome the xenon.
8. Operators must either:
   - Wait for xenon to decay naturally (2-3 days)
   - Withdraw rods early, before the pit deepens (called "riding out the pit")

**Try this in the simulator**: Run at 100% power for a while, SCRAM, speed up to 1000×, and watch the Xe %Eq chart. You'll see it rise, peak around 10-12 simulated hours, then slowly fall. While it's peaking, look at the reactivity breakdown — xenon will be heavily negative.

### Samarium-149 — the permanent poison

**Where it comes from**: Promethium-149 (from fission, ~1% yield) decays into Samarium-149 with a 53-hour half-life.

**Key difference from xenon**: Samarium-149 is STABLE — it does not decay away. Once it's produced, it stays there forever (until it absorbs a neutron, which requires the reactor to be running).

After shutdown:
- Pm-149 (already accumulated) continues decaying into Sm-149
- But Sm-149 can no longer be burned off (no neutrons)
- This causes a permanent reactivity penalty of about −700 pcm
- Unlike xenon, this doesn't go away — you have to restart the reactor to burn off the samarium

---

## Understanding the display

### The core view (top 72% of the screen)

The big circle in the middle is the **reactor vessel** — a massive steel pressure vessel, about 4 meters across and 12 meters tall in a real PWR, containing the nuclear fuel.

Inside it you see a **17×17 grid of squares**. Each square is a **fuel assembly** — a bundle of ~264 fuel rods, 4 meters tall. A real PWR has about 193 fuel assemblies (only the ones inside the circle — corner positions are empty). Each square shows:

- **F** = Fuel cell. Color shows how hot it is: blue (cool, ~560 K) → yellow (warm, ~1500 K) → red (hot, ~2800 K). Hotter fuel means more power being produced in that region.
- **C** = Control rod position. A dark cell with a "C" means a control rod occupies this position and is more than 30% inserted. The label color tells you which bank: red (shutdown), yellow (control), cyan (regulating).

The **blue glow** (Cherenkov radiation) represents neutron flux intensity — brighter = more neutrons = more power. It pulses slightly and fades to nothing when SCRAMmed. In real reactors, Cherenkov radiation is the eerie blue glow seen in the water around the core, caused by particles moving faster than light in water (similar to a sonic boom, but with light).

The **small dots orbiting the vessel** represent coolant flow — water circulating through the core and out to the steam generators.

The **vertical gauge on the right** is the electric output meter. Thermal power (from fission) × 33% efficiency = electrical power. Normal maximum is about 1,120 MWe.

### The strip charts (bottom 28%)

Six scrolling charts show the history of key measurements. They scroll right-to-left — the latest value is on the right edge. Each chart holds 300 data points.

| Chart | What it tells you |
|-------|-------------------|
| **Power %** | Neutron power level. Should be steady at 100% during normal operation. |
| **k-eff** | The multiplication factor. The dashed line at 1.0 is where you want to be. |
| **T Fuel** | Fuel centerline temperature. Below 2800 K is safe. |
| **T Cool** | Coolant water temperature. Below 620 K is safe. |
| **React pcm** | Total reactivity. Zero = exactly critical. Negative = subcritical. |
| **Xe %Eq** | Xenon concentration as percentage of full-power equilibrium. 100% = normal at full power. Watch this spike after SCRAM. |

### The readouts (top-right corner)

- **ρ (reactivity)**: Total reactivity in pcm. Zero is exactly critical.
- **T_f**: Fuel temperature in Kelvin. (Subtract 273 to get Celsius, roughly: 950 K ≈ 677°C)
- **T_c**: Coolant temperature in Kelvin.
- **Xe**: Xenon-135 concentration (×10⁻⁶)

### The HUD (top-left inside the vessel)

- **Power**: Current power as % of rated (100% = 3,400 MW thermal)
- **Period**: Reactor period — how fast power is changing. "∞" means steady. 100s means power doubles every ~69 seconds. Negative means power is falling.
- **Boron**: Current boron concentration in ppm.

### The control panel (left side)

From top to bottom:

1. **k-effective display**: Big number + color bar. Green = critical, yellow = subcritical but close, orange = supercritical, red = far from critical.
2. **Reactor Status**: Power, period, fuel/coolant temps, pressure, burnup, electric output.
3. **Reactivity breakdown**: Shows what's contributing to the total reactivity. Green bars = positive reactivity (pushing power up), red bars = negative (pulling power down). This tells you exactly WHY the reactor is behaving the way it is.
4. **Control Rods**: Three sliders for the three rod banks.
5. **Chemical Shim**: Boron concentration slider.
6. **Fuel**: Dropdown to change fuel type (resets the simulation).
7. **Time Scale**: Four speed presets.
8. **Auto-SCRAM toggle**: Green = on (safety systems active).
9. **Action buttons**: Start/Pause, Reset Trip, SCRAM, Reset.

---

## Readouts explained simply

### k-effective (k-eff) — the most important number

k-eff tells you whether the chain reaction is growing, shrinking, or steady.

```
k-eff = number of neutrons in THIS generation / number of neutrons in PREVIOUS generation
```

- **k-eff = 1.0000**: Each fission causes exactly one more fission. Power is constant. This is where you want to be.
- **k-eff = 1.0010**: Each fission causes 1.001 more fissions. Power is very slowly rising.
- **k-eff = 1.0070**: Prompt-critical for U-235 fuel. Power doubling on microsecond timescale. SCRAM NOW.
- **k-eff = 0.9990**: Each fission causes 0.999 more fissions. Power is very slowly falling.
- **k-eff = 0.9500**: Deeply subcritical. Power falling rapidly.

### Reactivity (pcm — per cent mille)

Reactivity is another way of expressing k-eff, in more convenient units:

```
reactivity (pcm) = (k-eff - 1) × 100,000
```

So k-eff = 1.0010 means reactivity = +100 pcm.

- **0 pcm**: Critical
- **+700 pcm**: Prompt-critical for U-235 (equals β, the delayed neutron fraction)
- **+350 pcm**: Prompt-critical for MOX
- **−1000 pcm**: Moderately subcritical (power decaying meaningfully)
- **−8000 pcm**: All shutdown rods fully inserted (deeply subcritical, safe shutdown)

Think of reactivity like the accelerator pedal in a car: positive = pressing the gas, negative = pressing the brake, zero = cruising at constant speed.

### Reactor period (seconds)

How fast power is changing. Specifically: the time it takes for power to change by a factor of **e** (≈2.718, Euler's number).

- **τ = ∞**: Power constant (critical)
- **τ = +100s**: Power rising — doubles every ~69 seconds
- **τ = +20s**: Power rising noticeably — doubles every ~14 seconds  
- **τ = −50s**: Power falling — halves every ~35 seconds
- **τ < 1s**: Very fast change — either rapid rise (danger) or SCRAM in progress

### Fuel temperature (Kelvin)

How hot the uranium fuel pellets are at their center (the hottest point).

- **900-1200 K**: Normal operating range
- **~2000 K**: Very hot, significant Doppler feedback
- **2800 K**: Trip setpoint (the automatic safety limit)
- **~3100 K**: UO₂ melting point (fuel damage begins before this)

### Coolant temperature (Kelvin)

How hot the water is that flows around the fuel rods.

- **560-600 K (287-327°C)**: Normal range
- **~618 K (345°C)**: Boiling point at 155 bar pressure
- **620 K (347°C)**: Trip setpoint

The water doesn't boil during normal operation because it's kept under very high pressure (155 bar, about 2,250 psi — like being 1,500 meters underwater). Higher pressure = higher boiling point.

---

## Scenarios to try

### 1. Your first critical reactor (learn the basics)
1. Don't change anything — the default settings are already near critical
2. Click **▶ Start**
3. Watch k-eff: it should settle near 1.0000
4. Power stays at ~100%
5. Fuel temperature stabilizes around 950 K
6. All strip charts are flat
7. **You're critical!** This is a reactor at steady state.

### 2. Raise power with the regulating bank
1. Slowly pull the Regulating bank slider from 15% down to 5% (withdrawing rods)
2. Watch k-eff: it briefly jumps above 1.0 → then comes back down
3. Watch power: rises from 100% to maybe 110-115%
4. Watch fuel temperature: rises as power increases
5. Watch the reactivity breakdown: "rods" becomes less negative (positive change), "doppler" becomes more negative (negative change — this is the feedback pushing back)
6. **Why it settled**: You added positive reactivity with rods, power rose, fuel got hotter, Doppler feedback added negative reactivity, and the two balanced at a new higher power.

### 3. Lower power with boron
1. Push boron from 1000 ppm to 1500 ppm (adding negative reactivity)
2. Power drops as k-eff falls below 1.0
3. Eventually stabilizes at lower power (or you may need to withdraw rods to compensate)
4. **This is how operators compensate for fuel burnup over months**: slowly reduce boron as the fuel is used up

### 4. The SCRAM and xenon pit (classic reactor behavior)
1. Let the reactor run at 100% power for a few seconds (real time)
2. Set time scale to **1000×** (1 hour = ~3.6 real seconds)
3. Wait ~10-15 real seconds to build up some I-135 and burnup (1-2 simulated hours)
4. Click **⚠ SCRAM**
5. Watch: rods slam in, power drops to near zero, blue glow fades instantly
6. Keep watching at 1000×
7. The Xe %Eq chart rises... 50%... 100%... 150%... peaks around 180-200%
8. Reactivity goes deeply negative (the xenon pit)
9. Now try clicking **Reset Trip** and **Start** to restart
10. **You may not be able to** — the xenon pit can be deeper than all your available rod worth. You'd have to wait for xenon to decay (2-3 simulated days at 1000×, or just hit Reset).

### 5. MOX fuel — feel the difference
1. Switch fuel to **MOX** (this resets the simulation)
2. Click **▶ Start**
3. Try the same regulating rod movement as Scenario 2 (15% → 5%)
4. Compare: power changes are faster, larger, and less stable
5. Temperature feedback is weaker (less negative Doppler and moderator coefficients)
6. The reactor feels "looser" — easier to push around but harder to keep stable
7. **If you go prompt-critical**: reduce time scale to 1× and try to catch the exact moment power spikes. With MOX, prompt-criticality is at only +350 pcm — a small rod withdrawal can cross this threshold.

### 6. Boron dilution accident (dangerous — turn off auto-SCRAM first)
1. Toggle **Auto-SCRAM OFF**
2. Start the reactor at default settings (UO₂ 3.5%, 100% power)
3. Rapidly slide boron from 1000 ppm to 0 ppm
4. This instantly adds +8,500 pcm of positive reactivity
5. The reactor goes prompt-critical (ρ > 700 pcm)
6. Watch power and fuel temperature spike
7. Watch Doppler feedback grow (negative) as fuel heats — it's trying to save the reactor
8. Either Doppler stops the excursion at a very high power level, or... you intervene
9. Try SCRAMming before fuel reaches 2800 K
10. Reset and try again, this time reducing boron slowly — notice the difference. This is why real reactor procedures require controlled, slow dilution.

### 7. Find the limits — how far can you push it?
1. Start at 100% power, UO₂ 3.5%, with Auto-SCRAM OFF
2. Withdraw all rods (set all three banks to 0%)
3. Drop boron to 0
4. Set time scale to 1000×
5. Watch what happens over simulated days
6. Can you melt the fuel? (Reach 3100 K)
7. Does the reactor destroy itself or does feedback eventually stabilize things?
8. **This is the ultimate test of the simulator's physics**: a severe reactivity accident with all safety systems disabled.

---

## Common questions

### "Why does power settle instead of running away when I withdraw rods?"
Because of temperature feedback. Withdrawing rods adds positive reactivity → power rises → fuel and coolant heat up → Doppler and moderator feedback add negative reactivity → the two balance out. The reactor finds a new equilibrium at a higher power where the positive reactivity from rods is exactly canceled by the negative reactivity from hotter fuel/coolant. This self-regulating behavior is why PWRs are considered inherently safe.

### "Why does the k-eff bar go above 1.0 then come back?"
That's the feedback in action. When you first withdraw rods, k-eff jumps above 1.0 because the rod worth change is immediate. But as power rises and heat builds up, the temperature feedback increases (becomes more negative), bringing k-eff back toward 1.0. The bar's movement tells the story: spike → settle.

### "Why can't I restart during the xenon pit?"
Because xenon is absorbing so many neutrons that even with ALL rods fully withdrawn (maximum positive reactivity available from the rod system), the reactor can't reach criticality. The xenon worth at its peak (−4,000+ pcm) exceeds the total positive reactivity you can add by pulling rods. You have to wait for xenon to decay.

### "What does 'prompt-critical' actually mean?"
It means the prompt neutrons alone (the 99.3% that appear instantly) are enough to make the chain reaction grow — without needing any delayed neutrons. Since prompt neutrons appear in microseconds, the reactor power can double in less than a millisecond. In a real reactor, this would cause fuel damage or melting before any mechanical system could respond. It's the one scenario every operator is trained to prevent.

### "Why does the fuel selector reset everything?"
Changing fuel type completely changes the reactor's physics (delayed neutron fraction, generation time, temperature coefficients, rated flux). The old state is no longer physically consistent, so the simulation reinitializes. It's like swapping the engine in a car — you can't just keep driving with the old settings.

### "Is this how real reactor operators control a plant?"
Yes, fundamentally. Real operators use control rods for power changes, boron for long-term reactivity management (compensating for fuel burnup over the 18-24 month fuel cycle), and monitor the same parameters: power, period, temperatures, pressure, and reactivity balance. The main differences: real control rooms have hundreds of additional instruments, redundant safety systems, and procedural requirements that make operation more methodical. But the physics is the same physics.

---

## Quick reference card

| You want to... | What to do | What to watch |
|----------------|-----------|---------------|
| Raise power | Withdraw rods (slide left) or reduce boron | k-eff briefly >1.0, power rises, temps rise |
| Lower power | Insert rods (slide right) or increase boron | k-eff briefly <1.0, power falls, temps fall |
| Emergency stop | Click ⚠ SCRAM | Rods slam in, power drops, xenon starts building |
| Speed up time | Click 10×, 100×, or 1000× | Processes that take hours happen in seconds |
| See what's slowing the reaction | Watch reactivity breakdown bars | Red bars = things holding the reaction back |
| Know if you're critical | Check k-eff display (top of panel) | 1.0000 = critical, 0.9500-0.9999 = subcritical |
| Check if you're safe | Look at fuel temp and coolant temp | Fuel <2800 K, coolant <620 K, pressure >13 MPa |
| Recover from a trip | Click Reset Trip, then Start | Trip was warning you — fix the problem first |
| Start over | Click Reset | Everything returns to defaults |
| Experiment with danger | Toggle Auto-SCRAM off | Manual SCRAM still works, but nobody's watching the limits |

---

## Behind the scenes

This simulator solves real physics equations 20 times per second in a background thread (Web Worker) so the display stays smooth at 60 fps. The physics model includes:

- **6-group point kinetics**: The neutron population and 6 groups of delayed neutron precursors are tracked through coupled differential equations. The solver uses a semi-implicit exponential method to handle the stiffness (some processes happen in microseconds, others in hours).
- **Reactivity balance**: Six contributions (rods, boron, Doppler, moderator, xenon, samarium) are computed and summed each tick.
- **Lumped thermal-hydraulics**: Fuel and coolant are each modeled as a single thermal mass with heat transfer between them and out to the steam generators.
- **Xenon-135 and Samarium-149 poisoning**: Production from fission, production from precursor decay, removal by natural decay, and removal by neutron absorption are all tracked.
- **SCRAM rod stepping**: Rods move at 3.0 fraction/second with simultaneous boron injection at 50 ppm/s.

All physical constants are from ENDF/B-VIII.0 (Evaluated Nuclear Data File), the standard reference for nuclear data.

For more details on the equations and implementation, see the source files:
- `src/lib/physics/pwrKinetics.ts` — point kinetics solver
- `src/lib/physics/pwrThermalHydraulics.ts` — heat transfer model
- `src/lib/physics/pwrPoisoning.ts` — xenon and samarium poisoning
- `src/lib/physics/pwrControl.ts` — reactivity balance and trip logic
- `src/lib/physics/pwrConstants.ts` — physical constants and fuel data
- `src/lib/physics/pwrEngine.worker.ts` — worker message loop and tick orchestration
