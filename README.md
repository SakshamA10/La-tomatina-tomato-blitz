# La Tomatina: Tomato Blitz

A fast-paced, comic-bright 3D arcade battle arena built with **Three.js**, inspired by Spain's world-famous **La Tomatina** tomato-throwing festival in Buñol.

Sprint through a sunlit Spanish plaza, slip-dash incoming volleys, hurl arcing ripe tomatoes, chain wild combos, paint the cobblestones in glossy crimson splats, and battle escalating festival squads when the giant tomato dump truck blows its horn!

---

## Project Overview & Objectives

Created for the **Round 2 Festival-Based Game Development Challenge**, **La Tomatina: Tomato Blitz** captures the chaotic, joyful energy of Buñol's iconic street battle as an immediate, replayable 3D browser game.

### Objectives
- Bring a globally beloved festival to life in vibrant **3D daylight** with zero external asset loading delays (100% procedural 3D models, textures, and audio).
- Deliver snappy, high-juice arcade action: responsive movement, ballistic mouse-aimed throwing, slip-dash dodging, combo multipliers, and explosive **Mega Tomato Bombs**.
- Track real-time **Plaza Mess %** as every tomato impact paints persistent glossy splat puddles across the cobblestone square.

---

## Festival Theme & Concept

Held every August in **Buñol, Spain**, **La Tomatina** turns the town's sunlit square into the world's biggest friendly tomato fight. Truckloads of ripe tomatoes roll into the plaza, horns blare, and thousands of participants throw tomatoes until the streets run crimson.

In **Tomato Blitz**, the parked **La Tomatina Dump Truck** anchors the north plaza edge: it bounces and blasts a two-tone brass horn at the start of each wave across a **50-wave festival battle**, launches fresh power-up crates into the square, and sends out the towering **El Gigante** captain boss every 2nd wave!

---

## Game Features & Gameplay Mechanics

### Combat & Movement
- **Physics-Driven Tomato Throws (`Left Click`)**: Low-arc fastball throws with swept line-of-fire collision detection and impact knockback—anyone or any barrel between you and your target circle always gets hit first.
- **Slip-Dash Dodge (`Space` / `Shift`)**: Slide diagonally across the plaza leaving red skid splats with brief invulnerability frames and a cooldown ring around your feet.
- **Golden Mega Tomato Bomb (`Right Click` / `E` / `Q`)**: Slowly recharges on its own and fills faster with every hit, shield crack, shield break, and knockout. Left and right mouse buttons work independently so you can hold left-click to spam tomatoes while firing Mega Bombs on right-click without interruption.
- **Get-Ready Intro Countdown**: Dramatic hero entrance leap, squash-and-stretch fighting stance, and `3 - 2 - 1 - ¡TOMATINA!` countdown before Wave 1.

### 4 Distinct Rival Archetypes
1. **Rookie Tosser** *(Blue stripes & straw sunhat)*: Classic flanking thrower.
2. **Turbo Runner** *(Yellow tank & backward visor)*: Fast sprinter that pressures you up close.
3. **Barrel Shielder** *(Chef apron & brass bucket lid)*: Breakable brass shield (3 hits in waves 1–19, 4 hits in waves 20–39, 5 hits in waves 40–50) that visibly cracks and shatters into a regular Rookie Tosser—or breaks immediately from a Mega Bomb.
4. **El Gigante Boss** *(Every 2nd wave: Wave 2, 4, 6…)*: Giant captain with twin-barrel launcher who telegraphs triple red mortar rings across the plaza and drops bonus power-ups on defeat.

### Truck-Dropped Power-Ups
- **Triple Sling**: Fires a 3-tomato fan spread for 9 seconds.
- **Golden Tomato**: Instantly fills your Mega Bomb meter to 100% + bonus points.
- **Chili Boost**: Blazing movement speed, faster throws, and fiery dash trails.
- **Fresh Towel**: Restores +1 heart.

### Technical Polish
- **Fading 3D Splat Decals & Pooled Droplets**: Up to 72 expiring glossy tomato puddles (`polygonOffset`, live **Plaza Mess %**) and 180 instanced juice droplets keep performance smooth across all 50 waves.
- **Zero-Churn Cached 3D Rigs & WebGL Safety**: Enemy rigs, shields, and tomatoes reuse shared geometries/materials, with WebGL context-loss recovery and a React ErrorBoundary.
- **Procedural Web Audio**: Synthesized wet *splat!* bursts (overlap-throttled with auto-disconnected nodes), ascending marimba combo chimes, two-tone brass truck horn, throw whooshes, metallic shield clangs, booming Mega explosions, and dash slides.
- **High-Score Persistence & Animated Guide**: Saves Best Score, Best Wave, Best Combo, Best Mess %, and sound toggle in `localStorage`, paired with an animated How-To-Play feature reel on the title screen.

---

## Controls

| Action | Input |
| :--- | :--- |
| Move (8-Direction Diagonal) | `WASD` / `Arrow Keys` |
| Aim | Mouse cursor (3D ground reticle) |
| Throw / Rapid-Fire | `Left Click` (tap or hold) |
| Slip-Dash (Invulnerable) | `Space` or `Shift` |
| Mega Tomato Bomb | `Right Click`, `E`, or `Q` (works alongside Left Click) |
| Pause / Resume | `P` or `Esc` |
| Toggle Sound | `M` |
| Collapse / Expand Action Bar | `H` |

---

## Technology Stack

- **3D Engine**: Three.js (`WebGLRenderer`, `RoomEnvironment` PMREM reflections, `InstancedMesh` particles/splats, ACES Filmic tone mapping)
- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Audio**: Web Audio API procedural synthesizer
- **Typography**: *Bricolage Grotesque*, *Plus Jakarta Sans*, *JetBrains Mono*

---

## System Architecture & Project Structure

```text
├── index.html                  # Inline tomato favicon, fonts, title, and OpenGraph tags
├── metadata.json               # App name, description, and capability metadata
├── package.json                # Dependencies and build scripts
├── LICENSE                     # MIT License
├── README.md                   # Competition documentation
└── src/
    ├── main.tsx                # React entry point
    ├── index.css               # Comic-bright daylight design tokens & animations
    ├── App.tsx                 # Isolated Three.js mount, HUD, callouts & recovery boundary
    ├── components/
    │   ├── HowToPlayReel.tsx   # Animated 6-feature how-to-play guide on title screen
    │   ├── TomatinaHud.tsx     # Edge-pinned zero-blur comic HUD & collapsible dock
    │   ├── TomatinaTitle.tsx   # Live sunlit plaza title screen
    │   └── TomatinaGameOver.tsx# Defeat & Wave 50 Victory summary with records
    └── game/
        ├── types.ts            # Shared state, archetype, and HUD interfaces
        ├── storage.ts          # localStorage high-score persistence
        ├── textures.ts         # Procedural CanvasTexture generators
        ├── models.ts           # Cached multi-part 3D Buñol plaza, truck & character rigs
        ├── audio.ts            # Procedural Web Audio festival sound engine
        └── arenaEngine.ts      # Decoupled Three.js physics, AI, combat & FX loop
```

---

## Installation, Setup & Execution

```bash
# Install dependencies
npm install

# Run development server on port 3000
npm run dev

# Type check
npm run lint

# Build production bundle
npm run build
```

---

## Credits & References

- **Cultural Inspiration**: The annual *La Tomatina* festival celebrated in Buñol, Valencia, Spain.
- **3D Rendering**: [Three.js](https://threejs.org/)
- **Icons**: [Lucide Icons](https://lucide.dev/)
- **Typography**: [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque), [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans), and [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono).
- **Audio & Visuals**: 100% procedurally generated in TypeScript (geometry, textures, and Web Audio synthesis).

---

## License

Released under the [MIT License](LICENSE).

---

## Screenshots

<img width="1917" height="902" alt="Screenshot 2026-12-27 180654" src="https://github.com/user-attachments/assets/58cb6c60-cc6c-4663-a41f-2ddfa4a95f3a" />
<img width="1917" height="912" alt="Screenshot 2026-12-27 180623" src="https://github.com/user-attachments/assets/a832ceb8-d537-45b2-b958-bd919bced8f8" />
<img width="1917" height="910" alt="Screenshot 2026-12-27 180535" src="https://github.com/user-attachments/assets/e12d1305-5e7d-488a-8441-193038a8a368" />
<img width="1917" height="911" alt="Screenshot 2026-12-27 180705" src="https://github.com/user-attachments/assets/38a74715-dd1c-4917-96a7-0c87074c2a13" />

