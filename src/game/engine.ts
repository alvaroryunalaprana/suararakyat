import { retroAudio } from './audio';
import { getOfficeById } from './offices';
import {
  getAngkotSprite,
  getBallotBoxSprite,
  getBossSprite,
  getBuzzerSprite,
  getCandidateSprite,
  getPickupSprite,
  getRumorSprite,
  getVoterSprite,
} from './pixelArt';
import {
  Baliho,
  BossState,
  CandidateId,
  Enemy,
  FloatingText,
  GameState,
  HudSnapshot,
  OfficeConfig,
  OfficeId,
  Particle,
  Pickup,
  Platform,
  PlayerState,
  Projectile,
  Voter,
} from './types';

export const VIRTUAL_W = 480;
export const VIRTUAL_H = 270;
const GROUND_Y = 226;
const GRAVITY = 820;

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onVictory: (summary: HudSnapshot) => void;
  onGameOver: (summary: HudSnapshot) => void;
  onPauseRequest: () => void;
}

export class CampaignGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTime = 0;
  private mode: GameState = 'TITLE_MENU';

  private office: OfficeConfig = getOfficeById('lurah');
  private candidateId: CandidateId = 'budi';

  private held = new Set<string>();
  private justPressed = new Set<string>();

  private player!: PlayerState;
  private platforms: Platform[] = [];
  private voters: Voter[] = [];
  private enemies: Enemy[] = [];
  private balihos: Baliho[] = [];
  private pickups: Pickup[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private boss!: BossState;

  private cameraX = 0;
  private arenaMinX = 0;
  private arenaLocked = false;
  private shakeTimer = 0;
  private shakeMagnitude = 0;
  private hitstopTimer = 0;
  private rallyFlashTimer = 0;
  private rallyBannerTimer = 0;
  private rallyBannerText = '';

  private electability = 18;
  private votes = 0;
  private votersConverted = 0;
  private balihosFlipped = 0;
  private elapsedSeconds = 0;
  private titlePanX = 0;
  private titleTime = 0;
  private nextEntityId = 1;
  private hudSyncTimer = 0;
  private ballotBoxX = 2700;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.canvas.width = VIRTUAL_W;
    this.canvas.height = VIRTUAL_H;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D context unavailable');
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = false;
    this.callbacks = callbacks;

    this.initLevel('lurah', 'budi');
    this.attachInput();
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();
      this.justPressed.clear();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.detachInput();
    retroAudio.stopMusic();
  }

  public setMode(mode: GameState) {
    this.mode = mode;
    if (mode === 'PLAYING') {
      retroAudio.startMusic();
    } else {
      retroAudio.stopMusic();
      this.held.clear();
    }
  }

  public configurePreview(officeId: OfficeId, candidateId: CandidateId) {
    if (this.mode === 'TITLE_MENU') {
      this.office = getOfficeById(officeId);
      this.candidateId = candidateId;
    }
  }

  public startCampaign(officeId: OfficeId, candidateId: CandidateId) {
    this.initLevel(officeId, candidateId);
    this.mode = 'PLAYING';
    retroAudio.startMusic();
    this.emitHud();
  }

  public triggerVirtualInput(action: 'left' | 'right' | 'jump' | 'orasi' | 'toss' | 'rally', pressed: boolean) {
    const keyMap: Record<typeof action, string> = {
      left: 'ArrowLeft',
      right: 'ArrowRight',
      jump: 'Space',
      orasi: 'KeyJ',
      toss: 'KeyK',
      rally: 'KeyL',
    };
    const code = keyMap[action];
    if (pressed) {
      if (!this.held.has(code)) {
        this.justPressed.add(code);
      }
      this.held.add(code);
    } else {
      this.held.delete(code);
    }
  }

  public triggerMualaf() {
    if (this.mode !== 'PLAYING') return;
    this.performMualaf();
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const relevant = [
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'KeyA',
      'KeyD',
      'KeyW',
      'KeyS',
      'Space',
      'KeyJ',
      'KeyZ',
      'KeyK',
      'KeyX',
      'KeyL',
      'KeyC',
      'KeyE',
      'KeyM',
      'Escape',
      'KeyP',
    ];
    if (relevant.includes(e.code)) {
      if (this.mode === 'PLAYING') {
        e.preventDefault();
      }
    }

    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      if (this.mode === 'PLAYING' || this.mode === 'PAUSED') {
        this.callbacks.onPauseRequest();
        return;
      }
    }

    if (!this.held.has(e.code)) {
      this.justPressed.add(e.code);
    }
    this.held.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.held.delete(e.code);
  };

  private onBlur = () => {
    this.held.clear();
    this.justPressed.clear();
  };

  private attachInput() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private detachInput() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  private initLevel(officeId: OfficeId, candidateId: CandidateId) {
    this.office = getOfficeById(officeId);
    this.candidateId = candidateId;
    this.nextEntityId = 1;

    this.player = {
      x: 56,
      y: GROUND_Y - 22,
      w: 14,
      h: 22,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpsLeft: 2,
      hp: 5,
      maxHp: 5,
      stamina: 100,
      maxStamina: 100,
      hype: 30,
      invulnTimer: 0,
      hitFlash: 0,
      actionTimer: 0,
      actionKind: 'none',
      animTimer: 0,
      squashX: 1,
      squashY: 1,
      orasiCooldown: 0,
      tossCooldown: 0,
      mualafCooldown: 0,
    };

    this.platforms = [];
    this.voters = [];
    this.enemies = [];
    this.balihos = [];
    this.pickups = [];
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];

    this.cameraX = 0;
    this.arenaMinX = this.office.stageLength - 460;
    this.arenaLocked = false;
    this.ballotBoxX = this.office.stageLength - 64;
    this.shakeTimer = 0;
    this.hitstopTimer = 0;
    this.rallyFlashTimer = 0;
    this.rallyBannerTimer = 0;
    this.rallyBannerText = '';

    this.electability = 18;
    this.votes = 1200 * this.office.tier;
    this.votersConverted = 0;
    this.balihosFlipped = 0;
    this.elapsedSeconds = 0;
    this.hudSyncTimer = 0;

    this.boss = {
      active: false,
      defeated: false,
      x: this.office.stageLength - 135,
      y: GROUND_Y - 26,
      vx: 0,
      vy: 0,
      hp: this.office.bossMaxHp,
      maxHp: this.office.bossMaxHp,
      state: 'idle',
      stateTimer: 1.2,
      hitFlash: 0,
      facing: -1,
      attackPattern: 0,
    };

    this.populateStage();
  }

  private populateStage() {
    const len = this.office.stageLength;
    const platKinds: Platform['kind'][] = ['gerobak', 'halte', 'awning', 'bridge'];

    // Campaign street platforms up to the boss arena
    let px = 190;
    let idx = 0;
    while (px < this.arenaMinX - 100) {
      const kind = platKinds[idx % platKinds.length];
      const w = kind === 'halte' ? 76 : kind === 'bridge' ? 88 : 54;
      const y = idx % 3 === 1 ? GROUND_Y - 72 : GROUND_Y - 42;
      this.platforms.push({
        id: this.nextEntityId++,
        x: px,
        y,
        w,
        h: 8,
        kind,
        label: kind === 'gerobak' ? 'BAKSO' : kind === 'halte' ? 'HALTE' : undefined,
      });

      // Place a pickup on top of every other platform
      if (idx % 2 === 0) {
        const pKind = idx % 4 === 0 ? 'kopi' : 'ballot';
        this.pickups.push({
          id: this.nextEntityId++,
          kind: pKind,
          x: px + w / 2 - 5,
          y: y - 16,
          baseY: y - 16,
          bobPhase: idx * 0.9,
          collected: false,
        });
      } else {
        // Place a voter on elevated platform
        this.voters.push({
          id: this.nextEntityId++,
          x: px + w / 2,
          y: y - 16,
          vx: 14,
          vy: 0,
          facing: 1,
          converted: false,
          animTimer: idx * 0.3,
          cheerJump: 0,
          shirtVariant: idx % 3,
        });
      }

      px += 135 + (idx % 3) * 38;
      idx++;
    }

    // Debate Arena platforms
    this.platforms.push(
      { id: this.nextEntityId++, x: this.arenaMinX + 60, y: GROUND_Y - 48, w: 72, h: 8, kind: 'podium', label: 'PODIUM A' },
      { id: this.nextEntityId++, x: this.arenaMinX + 205, y: GROUND_Y - 78, w: 80, h: 8, kind: 'podium', label: 'DEBAT KPU' },
      { id: this.nextEntityId++, x: this.arenaMinX + 340, y: GROUND_Y - 48, w: 72, h: 8, kind: 'podium', label: 'PODIUM B' }
    );

    // Street Voters
    let vx = 140;
    let vIdx = 0;
    while (vx < this.arenaMinX - 40) {
      this.voters.push({
        id: this.nextEntityId++,
        x: vx,
        y: GROUND_Y - 16,
        vx: (vIdx % 2 === 0 ? 1 : -1) * (16 + (vIdx % 3) * 4),
        vy: 0,
        facing: vIdx % 2 === 0 ? 1 : -1,
        converted: false,
        animTimer: vIdx * 0.5,
        cheerJump: 0,
        shirtVariant: vIdx % 3,
      });
      vx += 115 + (vIdx % 2) * 35;
      vIdx++;
    }

    // Baliho (Rival billboards to flip!)
    let bx = 280;
    while (bx < this.arenaMinX - 90) {
      this.balihos.push({
        id: this.nextEntityId++,
        x: bx,
        y: GROUND_Y - 58,
        flipped: false,
        flipAnim: 0,
      });
      bx += 360;
    }

    // Street Pickups (Ballots & Nasi Kotak)
    for (let x = 230; x < this.arenaMinX - 60; x += 260) {
      this.pickups.push({
        id: this.nextEntityId++,
        kind: x % 520 === 230 ? 'nasikotak' : 'ballot',
        x,
        y: GROUND_Y - 16,
        baseY: GROUND_Y - 16,
        bobPhase: x * 0.02,
        collected: false,
      });
    }

    // Enemies & Hazards (scaled by difficultyMult)
    const spacing = Math.max(150, Math.round(235 / this.office.difficultyMult));
    let ex = 310;
    let eIdx = 0;
    while (ex < this.arenaMinX - 80) {
      const mod = eIdx % 4;
      if (mod === 0) {
        this.enemies.push({
          id: this.nextEntityId++,
          kind: 'buzzer',
          x: ex,
          y: GROUND_Y - 56,
          baseY: GROUND_Y - 56,
          w: 14,
          h: 12,
          vx: -28 * this.office.difficultyMult,
          vy: 0,
          hp: 2,
          maxHp: 2,
          state: 'patrol',
          stateTimer: 1.5,
          hitFlash: 0,
          facing: -1,
        });
      } else if (mod === 1) {
        this.enemies.push({
          id: this.nextEntityId++,
          kind: 'rumor',
          x: ex,
          y: GROUND_Y - 16,
          baseY: GROUND_Y - 16,
          w: 14,
          h: 16,
          vx: -24,
          vy: 0,
          hp: 2,
          maxHp: 2,
          state: 'patrol',
          stateTimer: 1.8,
          hitFlash: 0,
          facing: -1,
        });
      } else if (mod === 2) {
        this.enemies.push({
          id: this.nextEntityId++,
          kind: 'pothole',
          x: ex,
          y: GROUND_Y - 4,
          baseY: GROUND_Y - 4,
          w: 24,
          h: 6,
          vx: 0,
          vy: 0,
          hp: 1,
          maxHp: 1,
          state: 'patrol',
          stateTimer: 0,
          hitFlash: 0,
          facing: 1,
        });
      } else {
        this.enemies.push({
          id: this.nextEntityId++,
          kind: 'angkot',
          x: ex,
          y: GROUND_Y - 15,
          baseY: GROUND_Y - 15,
          w: 30,
          h: 15,
          vx: -48 * this.office.difficultyMult,
          vy: 0,
          hp: 4,
          maxHp: 4,
          state: 'patrol',
          stateTimer: 2.0,
          hitFlash: 0,
          facing: -1,
        });
      }
      ex += spacing;
      eIdx++;
    }
    void len;
  }

  private update(dt: number) {
    if (this.mode === 'TITLE_MENU') {
      this.titleTime += dt;
      this.titlePanX = (this.titlePanX + 32 * dt) % 1600;
      return;
    }

    if (this.mode !== 'PLAYING') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticles(dt * 0.25);
      return;
    }

    this.elapsedSeconds += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.rallyFlashTimer > 0) this.rallyFlashTimer = Math.max(0, this.rallyFlashTimer - dt);
    if (this.rallyBannerTimer > 0) this.rallyBannerTimer = Math.max(0, this.rallyBannerTimer - dt);

    this.updatePlayer(dt);
    this.updateVoters(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    p.animTimer += dt;
    p.stamina = Math.min(p.maxStamina, p.stamina + 16 * dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
    if (p.actionTimer > 0) {
      p.actionTimer = Math.max(0, p.actionTimer - dt);
      if (p.actionTimer === 0) p.actionKind = 'none';
    }
    if (p.orasiCooldown > 0) p.orasiCooldown = Math.max(0, p.orasiCooldown - dt);
    if (p.tossCooldown > 0) p.tossCooldown = Math.max(0, p.tossCooldown - dt);
    if (p.mualafCooldown > 0) p.mualafCooldown = Math.max(0, p.mualafCooldown - dt);

    // Recover squash & stretch smoothly
    p.squashX += (1 - p.squashX) * Math.min(1, 14 * dt);
    p.squashY += (1 - p.squashY) * Math.min(1, 14 * dt);

    // Horizontal movement
    const left = this.held.has('ArrowLeft') || this.held.has('KeyA');
    const right = this.held.has('ArrowRight') || this.held.has('KeyD');
    const moveDir = (right ? 1 : 0) - (left ? 1 : 0);

    const maxSpeed = 138;
    if (moveDir !== 0) {
      p.facing = moveDir as 1 | -1;
      p.vx += moveDir * 780 * dt;
      if (Math.abs(p.vx) > maxSpeed) p.vx = moveDir * maxSpeed;
    } else {
      const friction = p.grounded ? 920 : 320;
      if (Math.abs(p.vx) <= friction * dt) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * friction * dt;
    }

    // Jump buffering & coyote time
    const jumpPressed =
      this.justPressed.has('Space') || this.justPressed.has('ArrowUp') || this.justPressed.has('KeyW');
    if (jumpPressed) {
      p.jumpBufferTimer = 0.11;
    } else if (p.jumpBufferTimer > 0) {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    if (p.grounded) {
      p.coyoteTimer = 0.1;
      p.jumpsLeft = 2;
    } else if (p.coyoteTimer > 0) {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (p.jumpBufferTimer > 0 && (p.coyoteTimer > 0 || p.jumpsLeft > 0)) {
      p.vy = p.coyoteTimer > 0 ? -275 : -245;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.jumpsLeft = Math.max(0, p.jumpsLeft - 1);
      p.squashX = 0.78;
      p.squashY = 1.25;
      retroAudio.playJump();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#e2e8f0', 5, 45);
    }

    // Actions
    const orasiPressed = this.justPressed.has('KeyJ') || this.justPressed.has('KeyZ');
    const tossPressed = this.justPressed.has('KeyK') || this.justPressed.has('KeyX');
    const rallyPressed =
      this.justPressed.has('KeyL') || this.justPressed.has('KeyC') || this.justPressed.has('KeyE');

    if (orasiPressed && p.orasiCooldown <= 0) {
      this.performOrasi();
    }
    if (tossPressed && p.tossCooldown <= 0 && p.stamina >= 15) {
      this.performToss();
    }
    if (rallyPressed && p.hype >= 100) {
      this.performRallyBurst();
    }
    if (this.justPressed.has('KeyM')) {
      this.performMualaf();
    }

    // Gravity & Integrate
    const prevY = p.y;
    p.vy = Math.min(440, p.vy + GRAVITY * dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Clamp to world / locked arena
    const minWorldX = this.arenaLocked ? this.arenaMinX : 8;
    const maxWorldX = this.office.stageLength - p.w - 8;
    if (p.x < minWorldX) {
      p.x = minWorldX;
      p.vx = 0;
    }
    if (p.x > maxWorldX) {
      p.x = maxWorldX;
      p.vx = 0;
    }

    // One-way platform collision
    const wasGrounded = p.grounded;
    p.grounded = false;

    if (p.vy >= 0) {
      const prevBottom = prevY + p.h;
      const newBottom = p.y + p.h;
      for (const plat of this.platforms) {
        if (p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2) {
          if (prevBottom <= plat.y + 4 && newBottom >= plat.y) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.grounded = true;
            break;
          }
        }
      }

      // Rideable Angkot roofs!
      if (!p.grounded) {
        for (const en of this.enemies) {
          if (en.kind === 'angkot' && en.hp > 0) {
            if (p.x + p.w > en.x + 2 && p.x < en.x + en.w - 2) {
              if (prevBottom <= en.y + 4 && newBottom >= en.y) {
                p.y = en.y - p.h;
                p.vy = 0;
                p.grounded = true;
                p.x += en.vx * dt;
                break;
              }
            }
          }
        }
      }
    }

    // Ground collision
    if (p.y + p.h >= GROUND_Y) {
      p.y = GROUND_Y - p.h;
      p.vy = 0;
      p.grounded = true;
    }

    if (!wasGrounded && p.grounded) {
      p.squashX = 1.24;
      p.squashY = 0.78;
      retroAudio.playLand();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#94a3b8', 4, 30);
    }

    // Enter Boss Debate Arena
    if (!this.arenaLocked && p.x >= this.arenaMinX + 34) {
      this.arenaLocked = true;
      this.boss.active = true;
      this.rallyBannerText = `DEBAT KPU: VS ${this.office.rivalName.toUpperCase()}!`;
      this.rallyBannerTimer = 2.6;
      retroAudio.playBossWarn();
      this.triggerShake(4, 0.35);
      this.emitHud();
    }

    // Victory check: touch Kotak Suara after boss defeated
    if (this.boss.defeated && p.x + p.w >= this.ballotBoxX && p.x <= this.ballotBoxX + 24) {
      this.winStage();
    }
  }

  private performOrasi() {
    const p = this.player;
    p.orasiCooldown = 0.28;
    p.actionTimer = 0.22;
    p.actionKind = 'orasi';
    const slogan = this.office.slogans[Math.floor(Math.random() * this.office.slogans.length)];
    retroAudio.playOrasi();

    this.projectiles.push({
      id: this.nextEntityId++,
      owner: 'player',
      kind: 'orasi',
      x: p.x + (p.facing === 1 ? p.w + 4 : -4),
      y: p.y + 9,
      vx: p.facing * 235,
      vy: 0,
      radius: 11,
      life: 0.36,
      maxLife: 0.36,
      damage: 1,
      text: slogan,
    });

    this.spawnBurst(p.x + (p.facing === 1 ? p.w : 0), p.y + 9, '#fbbf24', 6, 55);
  }

  private performToss() {
    const p = this.player;
    p.stamina -= 15;
    p.tossCooldown = 0.22;
    p.actionTimer = 0.18;
    p.actionKind = 'toss';
    retroAudio.playToss();

    this.projectiles.push({
      id: this.nextEntityId++,
      owner: 'player',
      kind: 'visimisi',
      x: p.x + p.w / 2,
      y: p.y + 8,
      vx: p.facing * 255,
      vy: -55,
      radius: 6,
      life: 1.0,
      maxLife: 1.0,
      damage: 2,
    });
  }

  private performRallyBurst() {
    const p = this.player;
    p.hype = 0;
    p.invulnTimer = 2.0;
    p.actionTimer = 0.4;
    p.actionKind = 'rally';
    this.hitstopTimer = 0.065;
    this.rallyFlashTimer = 0.28;
    this.rallyBannerText = 'PANGGUNG RAKYAT! SUARA MENYALA!';
    this.rallyBannerTimer = 2.0;
    this.triggerShake(6, 0.4);
    retroAudio.playRallyBurst();

    // Confetti burst
    const colors = ['#ef4444', '#ffffff', '#fbbf24', '#10b981'];
    for (let i = 0; i < 36; i++) {
      const ang = (Math.PI * 2 * i) / 36;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x: p.x + p.w / 2,
        y: p.y + p.h / 2,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 3,
        color: colors[i % colors.length],
        life: 0.75,
        maxLife: 0.75,
        gravity: 220,
      });
    }

    // Convert all visible voters & flip visible balihos
    const leftEdge = this.cameraX - 20;
    const rightEdge = this.cameraX + VIRTUAL_W + 20;
    for (const v of this.voters) {
      if (!v.converted && v.x >= leftEdge && v.x <= rightEdge) {
        this.convertVoter(v);
      }
    }
    for (const b of this.balihos) {
      if (!b.flipped && b.x >= leftEdge && b.x <= rightEdge) {
        this.flipBaliho(b);
      }
    }
    // Clear enemy projectiles and damage visible enemies/boss
    this.projectiles = this.projectiles.filter((pr) => pr.owner === 'player');
    for (const en of this.enemies) {
      if (en.hp > 0 && en.x >= leftEdge && en.x <= rightEdge) {
        this.damageEnemy(en, 3);
      }
    }
    if (this.boss.active && !this.boss.defeated) {
      this.damageBoss(4);
    }
    this.emitHud();
  }

  private performMualaf() {
    const p = this.player;
    if (p.mualafCooldown > 0 || p.hp >= p.maxHp) return;
    p.hp = Math.min(p.maxHp, p.hp + 1);
    p.mualafCooldown = 10;
    retroAudio.playPickup();
    this.addFloat(p.x, p.y - 12, 'MUALAF! +1 REPUTASI', '#10b981');
    this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#10b981', 12, 70);
    this.emitHud();
  }

  private convertVoter(v: Voter) {
    if (v.converted) return;
    v.converted = true;
    v.cheerJump = 1;
    v.vy = -120;
    this.votersConverted++;
    this.addVotes(250 * this.office.tier, 2);
    this.player.hype = Math.min(100, this.player.hype + 12);
    retroAudio.playConvert();
    this.addFloat(v.x, v.y - 10, '+2% SUARA!', '#fbbf24');
    this.spawnBurst(v.x + 6, v.y + 4, '#ef4444', 6, 65);
  }

  private flipBaliho(b: Baliho) {
    if (b.flipped) return;
    b.flipped = true;
    b.flipAnim = 0.3;
    this.balihosFlipped++;
    this.addVotes(500 * this.office.tier, 4);
    this.player.hype = Math.min(100, this.player.hype + 18);
    retroAudio.playConvert();
    this.addFloat(b.x + 14, b.y - 6, 'BALIHO +4%!', '#34d399');
    this.spawnBurst(b.x + 14, b.y + 16, '#fbbf24', 10, 80);
  }

  private addVotes(voteDelta: number, electabilityDelta: number) {
    this.votes += voteDelta;
    this.electability = Math.min(99, this.electability + electabilityDelta);
  }

  private updateVoters(dt: number) {
    for (const v of this.voters) {
      v.animTimer += dt;
      if (v.converted) {
        if (v.y < GROUND_Y - 16 && v.vy !== 0) {
          v.vy += GRAVITY * dt;
          v.y += v.vy * dt;
          if (v.y >= GROUND_Y - 16) {
            v.y = GROUND_Y - 16;
            v.vy = 0;
          }
        }
        continue;
      }

      v.x += v.vx * dt;
      if (Math.floor(v.animTimer * 0.6) % 2 === 0) {
        v.facing = v.vx >= 0 ? 1 : -1;
      }
      // Keep patrol tidy
      if (v.x < 40 || v.x > this.arenaMinX - 20) {
        v.vx *= -1;
      }
    }
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    for (const en of this.enemies) {
      if (en.hp <= 0) continue;
      if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);

      if (en.kind === 'pothole') {
        if (en.state === 'fixed') continue;
        if (this.aabb(p.x + 2, p.y + 2, p.w - 4, p.h - 2, en.x + 2, en.y - 2, en.w - 4, en.h)) {
          this.hurtPlayer(1);
        }
        continue;
      }

      const distToPlayer = p.x - en.x;
      const inView = Math.abs(distToPlayer) < 280;

      if (en.kind === 'buzzer') {
        en.stateTimer -= dt;
        en.y = en.baseY + Math.sin(this.elapsedSeconds * 4 + en.id) * 6;
        if (en.state === 'patrol') {
          en.x += en.vx * dt;
          en.facing = en.vx >= 0 ? 1 : -1;
          if (en.x < 80 || en.x > this.arenaMinX - 40) en.vx *= -1;
          if (inView && en.stateTimer <= 0) {
            en.state = 'windup';
            en.stateTimer = 0.55; // Visible telegraph!
            en.facing = distToPlayer >= 0 ? 1 : -1;
          }
        } else if (en.state === 'windup') {
          if (en.stateTimer <= 0) {
            en.state = 'patrol';
            en.stateTimer = 2.1 / this.office.difficultyMult;
            const angle = Math.atan2(p.y + 8 - en.y, p.x + 7 - en.x);
            this.projectiles.push({
              id: this.nextEntityId++,
              owner: 'enemy',
              kind: 'hoax',
              x: en.x + 7,
              y: en.y + 8,
              vx: Math.cos(angle) * 125,
              vy: Math.sin(angle) * 125,
              radius: 5,
              life: 2.2,
              maxLife: 2.2,
              damage: 1,
              text: 'HOAX',
            });
          }
        }
      } else if (en.kind === 'rumor') {
        en.stateTimer -= dt;
        if (en.state === 'patrol') {
          en.x += en.vx * dt;
          en.facing = en.vx >= 0 ? 1 : -1;
          if (en.x < 60 || en.x > this.arenaMinX - 40) en.vx *= -1;
          if (Math.abs(distToPlayer) < 160 && en.stateTimer <= 0) {
            en.state = 'windup';
            en.stateTimer = 0.5;
            en.facing = distToPlayer >= 0 ? 1 : -1;
          }
        } else if (en.state === 'windup') {
          if (en.stateTimer <= 0) {
            en.state = 'patrol';
            en.stateTimer = 2.4 / this.office.difficultyMult;
            this.projectiles.push({
              id: this.nextEntityId++,
              owner: 'enemy',
              kind: 'hoax',
              x: en.x + 7,
              y: en.y + 4,
              vx: en.facing * 135,
              vy: -50,
              radius: 5,
              life: 1.8,
              maxLife: 1.8,
              damage: 1,
              text: 'FITNAH',
            });
          }
        }
      } else if (en.kind === 'angkot') {
        en.x += en.vx * dt;
        if (en.x < 80) {
          en.x = this.arenaMinX - 60;
        }
      }

      // Body collision with player (Angkot top is rideable, side hurts)
      if (en.kind === 'angkot') {
        if (
          this.aabb(p.x + 2, p.y + 4, p.w - 4, p.h - 6, en.x + 2, en.y + 4, en.w - 4, en.h - 4) &&
          p.y + p.h > en.y + 6
        ) {
          this.hurtPlayer(1);
        }
      } else if (this.aabb(p.x + 2, p.y + 2, p.w - 4, p.h - 4, en.x + 1, en.y + 1, en.w - 2, en.h - 2)) {
        this.hurtPlayer(1);
      }
    }
  }

  private updateBoss(dt: number) {
    const b = this.boss;
    if (!b.active || b.defeated) return;

    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.facing = this.player.x < b.x ? -1 : 1;
    b.stateTimer -= dt;

    // Gravity for boss hops
    b.vy += GRAVITY * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.y >= GROUND_Y - 24) {
      b.y = GROUND_Y - 24;
      b.vy = 0;
    }

    const leftWall = this.arenaMinX + 20;
    const rightWall = this.office.stageLength - 40;
    if (b.x < leftWall) {
      b.x = leftWall;
      b.vx = Math.abs(b.vx);
    }
    if (b.x > rightWall) {
      b.x = rightWall;
      b.vx = -Math.abs(b.vx);
    }

    if (b.state === 'idle') {
      b.vx = Math.sin(this.elapsedSeconds * 2) * 32;
      if (b.stateTimer <= 0) {
        b.state = 'windup';
        b.stateTimer = 0.6; // Clear telegraph!
        b.vx = 0;
        b.attackPattern = (b.attackPattern + 1) % 3;
      }
    } else if (b.state === 'windup') {
      if (b.stateTimer <= 0) {
        b.state = 'attack';
        b.stateTimer = 0.45;
        if (b.attackPattern === 0) {
          // Triple Spin Fan
          for (let i = -1; i <= 1; i++) {
            this.projectiles.push({
              id: this.nextEntityId++,
              owner: 'enemy',
              kind: 'spin',
              x: b.x + 10,
              y: b.y + 8,
              vx: b.facing * 145,
              vy: i * 48 - 20,
              radius: 6,
              life: 2.2,
              maxLife: 2.2,
              damage: 1,
              text: 'JANJI!',
            });
          }
        } else if (b.attackPattern === 1) {
          // Leaping Slam + Shockwaves
          b.vy = -250;
          b.vx = b.facing * 110;
          this.projectiles.push(
            {
              id: this.nextEntityId++,
              owner: 'enemy',
              kind: 'hoax',
              x: b.x,
              y: GROUND_Y - 8,
              vx: -135,
              vy: 0,
              radius: 6,
              life: 2.0,
              maxLife: 2.0,
              damage: 1,
              text: 'HOAX',
            },
            {
              id: this.nextEntityId++,
              owner: 'enemy',
              kind: 'hoax',
              x: b.x + 16,
              y: GROUND_Y - 8,
              vx: 135,
              vy: 0,
              radius: 6,
              life: 2.0,
              maxLife: 2.0,
              damage: 1,
              text: 'HOAX',
            }
          );
        } else {
          // Targeted Spin Bomb
          const angle = Math.atan2(this.player.y - b.y, this.player.x - b.x);
          this.projectiles.push({
            id: this.nextEntityId++,
            owner: 'enemy',
            kind: 'spin',
            x: b.x + 10,
            y: b.y + 8,
            vx: Math.cos(angle) * 165,
            vy: Math.sin(angle) * 165,
            radius: 7,
            life: 2.3,
            maxLife: 2.3,
            damage: 1,
            text: 'SPIN!',
          });
        }
      }
    } else if (b.state === 'attack') {
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = Math.max(0.75, 1.45 - this.office.tier * 0.14);
      }
    }

    // Player contact with boss
    if (this.aabb(this.player.x + 2, this.player.y + 2, this.player.w - 4, this.player.h - 4, b.x + 2, b.y + 2, 16, 22)) {
      this.hurtPlayer(1);
    }
  }

  private updateProjectiles(dt: number) {
    const alive: Projectile[] = [];
    for (const pr of this.projectiles) {
      pr.life -= dt;
      if (pr.life <= 0) continue;

      if (pr.kind === 'visimisi') {
        pr.vy += 260 * dt;
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      let consumed = false;

      if (pr.owner === 'player') {
        // Orasi converts voters & clears enemy projectiles
        if (pr.kind === 'orasi') {
          for (const v of this.voters) {
            if (!v.converted && this.dist(pr.x, pr.y, v.x + 6, v.y + 8) < 28) {
              this.convertVoter(v);
            }
          }
          for (const other of this.projectiles) {
            if (other.owner === 'enemy' && this.dist(pr.x, pr.y, other.x, other.y) < 18) {
              other.life = 0;
              this.spawnBurst(other.x, other.y, '#fbbf24', 5, 45);
              this.addFloat(other.x, other.y - 6, 'KLARIFIKASI!', '#38bdf8');
            }
          }
        }

        // Visi-Misi flips Baliho & fixes potholes!
        if (pr.kind === 'visimisi') {
          for (const b of this.balihos) {
            if (!b.flipped && this.aabb(pr.x - 5, pr.y - 5, 10, 10, b.x, b.y, 28, 36)) {
              this.flipBaliho(b);
              consumed = true;
              break;
            }
          }
        }

        // Hit enemies
        if (!consumed) {
          for (const en of this.enemies) {
            if (en.hp <= 0) continue;
            if (en.kind === 'pothole') {
              if (en.state !== 'fixed' && pr.kind === 'visimisi' && this.aabb(pr.x - 6, pr.y - 6, 12, 12, en.x, en.y - 8, en.w, 16)) {
                en.state = 'fixed';
                this.addVotes(200 * this.office.tier, 2);
                this.addFloat(en.x + 8, en.y - 12, 'JALAN MULUS! +2%', '#34d399');
                this.spawnBurst(en.x + 12, en.y, '#34d399', 8, 55);
                retroAudio.playConvert();
                consumed = true;
                break;
              }
              continue;
            }
            if (en.kind === 'angkot') continue;
            if (this.aabb(pr.x - pr.radius, pr.y - pr.radius, pr.radius * 2, pr.radius * 2, en.x, en.y, en.w, en.h)) {
              this.damageEnemy(en, pr.damage);
              consumed = true;
              break;
            }
          }
        }

        // Hit Boss
        if (!consumed && this.boss.active && !this.boss.defeated) {
          if (this.aabb(pr.x - pr.radius, pr.y - pr.radius, pr.radius * 2, pr.radius * 2, this.boss.x, this.boss.y, 20, 24)) {
            this.damageBoss(pr.damage);
            consumed = true;
          }
        }
      } else {
        // Enemy projectile vs Player
        const p = this.player;
        if (this.aabb(pr.x - pr.radius, pr.y - pr.radius, pr.radius * 2, pr.radius * 2, p.x + 2, p.y + 2, p.w - 4, p.h - 4)) {
          this.hurtPlayer(pr.damage);
          consumed = true;
        }
      }

      if (!consumed && pr.y < GROUND_Y + 8) {
        alive.push(pr);
      }
    }
    this.projectiles = alive;
  }

  private damageEnemy(en: Enemy, dmg: number) {
    en.hp -= dmg;
    en.hitFlash = 0.14;
    this.spawnBurst(en.x + en.w / 2, en.y + en.h / 2, '#f8fafc', 6, 60);
    if (en.hp <= 0) {
      retroAudio.playEnemyDown();
      this.addVotes(180 * this.office.tier, 1);
      this.player.hype = Math.min(100, this.player.hype + 10);
      this.addFloat(en.x, en.y - 8, 'HOAX BERES!', '#38bdf8');
      this.spawnBurst(en.x + en.w / 2, en.y + en.h / 2, '#ef4444', 12, 85);
    } else {
      retroAudio.playLand();
    }
  }

  private damageBoss(dmg: number) {
    const b = this.boss;
    if (!b.active || b.defeated) return;
    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlash = 0.14;
    this.player.hype = Math.min(100, this.player.hype + 6);
    this.spawnBurst(b.x + 10, b.y + 12, '#fbbf24', 7, 70);
    retroAudio.playEnemyDown();

    if (b.hp <= 0) {
      b.defeated = true;
      this.hitstopTimer = 0.08;
      this.triggerShake(7, 0.5);
      this.addVotes(1800 * this.office.tier, 22);
      this.rallyBannerText = 'DEBAT DIMENANGKAN! MENUJU KOTAK SUARA!';
      this.rallyBannerTimer = 3.0;
      this.spawnBurst(b.x + 10, b.y + 10, '#fbbf24', 28, 125);
      this.projectiles = this.projectiles.filter((pr) => pr.owner === 'player');
      retroAudio.playRallyBurst();
      this.emitHud();
    }
  }

  private hurtPlayer(dmg: number) {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    p.hp = Math.max(0, p.hp - dmg);
    p.invulnTimer = 1.1;
    p.hitFlash = 0.25;
    p.vy = -150;
    this.hitstopTimer = 0.045;
    this.triggerShake(5, 0.28);
    retroAudio.playHit();
    this.addFloat(p.x, p.y - 10, '-1 REPUTASI', '#ef4444');
    this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#ef4444', 10, 75);
    this.emitHud();

    if (p.hp <= 0) {
      this.mode = 'GAME_OVER';
      retroAudio.stopMusic();
      retroAudio.playGameOver();
      this.callbacks.onGameOver(this.getHudSnapshot());
    }
  }

  private winStage() {
    if (this.mode !== 'PLAYING') return;
    this.mode = 'VICTORY';
    retroAudio.stopMusic();
    retroAudio.playVictory();
    this.electability = Math.max(this.office.targetPercent, Math.min(99, this.electability));
    const snap = this.getHudSnapshot();
    this.emitHud();
    this.callbacks.onVictory(snap);
  }

  private updatePickups(dt: number) {
    const p = this.player;
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      pk.bobPhase += dt * 4;
      pk.y = pk.baseY + Math.sin(pk.bobPhase) * 3;
      if (this.aabb(p.x, p.y, p.w, p.h, pk.x, pk.y, 12, 10)) {
        pk.collected = true;
        retroAudio.playPickup();
        if (pk.kind === 'ballot') {
          this.addVotes(300 * this.office.tier, 2);
          p.hype = Math.min(100, p.hype + 10);
          this.addFloat(pk.x, pk.y - 6, '+SUARA!', '#fbbf24');
        } else if (pk.kind === 'kopi') {
          p.stamina = p.maxStamina;
          p.hype = Math.min(100, p.hype + 20);
          this.addFloat(pk.x, pk.y - 6, 'KOPI SUSU! STAMINA MAX', '#38bdf8');
        } else if (pk.kind === 'nasikotak') {
          p.hp = Math.min(p.maxHp, p.hp + 1);
          p.stamina = Math.min(p.maxStamina, p.stamina + 40);
          this.addFloat(pk.x, pk.y - 6, '+1 REPUTASI!', '#10b981');
        }
        this.spawnBurst(pk.x + 6, pk.y + 4, '#fbbf24', 8, 50);
      }
    }
  }

  private updateParticles(dt: number) {
    const nextP: Particle[] = [];
    for (const pt of this.particles) {
      pt.life -= dt;
      if (pt.life <= 0) continue;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      nextP.push(pt);
    }
    this.particles = nextP;

    const nextF: FloatingText[] = [];
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      if (ft.life <= 0) continue;
      ft.y += ft.vy * dt;
      nextF.push(ft);
    }
    this.floatingTexts = nextF;
  }

  private updateCamera(dt: number) {
    const targetX = this.arenaLocked
      ? this.arenaMinX
      : Math.max(0, Math.min(this.office.stageLength - VIRTUAL_W, this.player.x - VIRTUAL_W * 0.34));
    this.cameraX += (targetX - this.cameraX) * Math.min(1, 8 * dt);
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: Math.random() > 0.5 ? 2 : 3,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        gravity: 240,
      });
    }
  }

  private addFloat(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({
      x,
      y,
      vy: -24,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  private triggerShake(mag: number, dur: number) {
    this.shakeMagnitude = mag;
    this.shakeTimer = dur;
  }

  private aabb(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  private dist(ax: number, ay: number, bx: number, by: number) {
    return Math.hypot(ax - bx, ay - by);
  }

  private getHudSnapshot(): HudSnapshot {
    return {
      officeId: this.office.id,
      officeTitle: this.office.title,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      stamina: Math.round(this.player.stamina),
      maxStamina: this.player.maxStamina,
      hype: Math.round(this.player.hype),
      electability: Math.round(this.electability),
      targetPercent: this.office.targetPercent,
      votes: this.votes,
      votersConverted: this.votersConverted,
      balihosFlipped: this.balihosFlipped,
      progress: Math.min(100, Math.round((this.player.x / this.ballotBoxX) * 100)),
      bossActive: this.boss.active,
      bossName: this.boss.active ? this.office.rivalName : '',
      bossHp: this.boss.hp,
      bossMaxHp: this.boss.maxHp,
      bossDefeated: this.boss.defeated,
      rallyBannerText: this.rallyBannerTimer > 0 ? this.rallyBannerText : '',
      timeSeconds: Math.floor(this.elapsedSeconds),
      mualafCooldown: Math.ceil(this.player.mualafCooldown),
    };
  }

  private emitHud() {
    this.callbacks.onHudUpdate(this.getHudSnapshot());
  }

  // ==================== RENDERING ====================

  private render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    if (this.mode === 'TITLE_MENU') {
      this.renderTitleBackdrop(ctx);
      return;
    }

    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      sx = Math.round((Math.random() - 0.5) * 2 * this.shakeMagnitude);
      sy = Math.round((Math.random() - 0.5) * 2 * this.shakeMagnitude);
    }

    ctx.save();
    ctx.translate(sx, sy);

    this.drawSkyAndParallax(ctx, this.cameraX, this.elapsedSeconds);

    const cam = Math.round(this.cameraX);
    ctx.save();
    ctx.translate(-cam, 0);

    this.drawStreetAndUmbul(ctx, cam);
    this.drawBalihos(ctx);
    this.drawPlatforms(ctx);
    this.drawBallotBox(ctx);
    this.drawVoters(ctx);
    this.drawPickups(ctx);
    this.drawEnemies(ctx);
    this.drawBoss(ctx);
    this.drawPlayer(ctx);
    this.drawProjectiles(ctx);
    this.drawParticles(ctx);

    ctx.restore();

    if (this.rallyFlashTimer > 0) {
      ctx.fillStyle = `rgba(251, 191, 36, ${Math.min(0.45, this.rallyFlashTimer * 1.4)})`;
      ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
    }

    ctx.restore();
  }

  private renderTitleBackdrop(ctx: CanvasRenderingContext2D) {
    this.drawSkyAndParallax(ctx, this.titlePanX, this.titleTime);
    const cam = Math.round(this.titlePanX);
    ctx.save();
    ctx.translate(-cam, 0);
    this.drawStreetAndUmbul(ctx, cam);

    // Animated candidate jogging smoothly on the boulevard
    const runFrame = Math.floor(this.titleTime * 10) % 6;
    const spr = getCandidateSprite(this.candidateId, `run_${runFrame}`);
    const runnerX = cam + 92;
    const runnerY = GROUND_Y - 22;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(runnerX + 2, GROUND_Y - 2, 12, 3);
    ctx.drawImage(spr, runnerX, runnerY);

    // Cheering supporters waving flags along the street
    for (let i = 0; i < 6; i++) {
      const vx = Math.floor((cam + 160 + i * 260) / 260) * 260 + 80;
      const frame = Math.floor(this.titleTime * 5 + i) % 2;
      const vspr = getVoterSprite(true, frame, i);
      ctx.drawImage(vspr, vx, GROUND_Y - 16);
    }
    ctx.restore();

    // Subtle dark gradient at bottom/left for crisp title legibility without obscuring scene
    const grad = ctx.createLinearGradient(0, 0, VIRTUAL_W, 0);
    grad.addColorStop(0, 'rgba(9, 13, 22, 0.78)');
    grad.addColorStop(0.55, 'rgba(9, 13, 22, 0.42)');
    grad.addColorStop(1, 'rgba(9, 13, 22, 0.15)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_W, VIRTUAL_H);
  }

  private drawSkyAndParallax(ctx: CanvasRenderingContext2D, camX: number, time: number) {
    // 16-bit sky gradient bands
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, this.office.skyTop);
    grad.addColorStop(1, this.office.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_W, GROUND_Y);

    // Sun / Golden Hour disc
    ctx.fillStyle = 'rgba(254, 240, 138, 0.25)';
    ctx.fillRect(360, 32, 34, 34);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(365, 37, 24, 24);

    // Pixel Clouds (parallax 0.12)
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 110 - camX * 0.12 + time * 4) % (VIRTUAL_W + 80)) - 40;
      const cy = 26 + (i % 3) * 18;
      ctx.fillRect(Math.round(cx), cy, 28, 7);
      ctx.fillRect(Math.round(cx) + 6, cy - 4, 16, 4);
    }

    // Far Horizon Silhouettes: Monas / Towers / Mountains (parallax 0.22)
    const farShift = Math.round(camX * 0.22) % 240;
    ctx.fillStyle = this.office.horizonColor;
    for (let i = -1; i < 4; i++) {
      const bx = i * 240 - farShift;
      // Distant buildings
      ctx.fillRect(bx + 10, GROUND_Y - 58, 28, 58);
      ctx.fillRect(bx + 44, GROUND_Y - 82, 22, 82);
      ctx.fillRect(bx + 72, GROUND_Y - 46, 34, 46);
      // Monas-inspired monument silhouette
      ctx.fillRect(bx + 132, GROUND_Y - 22, 32, 22);
      ctx.fillRect(bx + 143, GROUND_Y - 96, 10, 74);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bx + 146, GROUND_Y - 102, 4, 6);
      ctx.fillStyle = this.office.horizonColor;

      ctx.fillRect(bx + 178, GROUND_Y - 64, 26, 64);
      ctx.fillRect(bx + 210, GROUND_Y - 48, 24, 48);
    }

    // Midground Indonesian Shophouses (Ruko) & Palm Trees (parallax 0.45)
    const midShift = Math.round(camX * 0.45) % 180;
    for (let i = -1; i < 5; i++) {
      const rx = i * 180 - midShift;
      // Ruko building with terracotta roof
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(rx + 14, GROUND_Y - 44, 52, 44);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(rx + 12, GROUND_Y - 49, 56, 6);
      // Lit windows
      ctx.fillStyle = '#fde047';
      ctx.fillRect(rx + 20, GROUND_Y - 36, 8, 8);
      ctx.fillRect(rx + 36, GROUND_Y - 36, 8, 8);
      ctx.fillRect(rx + 52, GROUND_Y - 36, 8, 8);

      // Tropical Palm Tree
      ctx.fillStyle = '#451a03';
      ctx.fillRect(rx + 106, GROUND_Y - 48, 5, 48);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(rx + 94, GROUND_Y - 54, 28, 6);
      ctx.fillRect(rx + 98, GROUND_Y - 58, 20, 4);
    }
  }

  private drawStreetAndUmbul(ctx: CanvasRenderingContext2D, camX: number) {
    const startX = Math.max(0, Math.floor(camX / 32) * 32 - 32);
    const endX = camX + VIRTUAL_W + 64;

    // Ground Asphalt & Curb
    ctx.fillStyle = this.office.groundTop;
    ctx.fillRect(startX, GROUND_Y, endX - startX, 8);
    ctx.fillStyle = this.office.groundBody;
    ctx.fillRect(startX, GROUND_Y + 8, endX - startX, VIRTUAL_H - GROUND_Y - 8);

    // Road lane dashes & sidewalk bricks
    for (let x = startX; x < endX; x += 32) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + 4, GROUND_Y + 2, 16, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x + 8, GROUND_Y + 20, 14, 2);

      // Fluttering Red-White Umbul-umbul banners every 128px
      if (x % 128 === 0) {
        const wave = Math.round(Math.sin(this.elapsedSeconds * 5 + x * 0.05) * 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 2, GROUND_Y - 48, 2, 48);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x + 4, GROUND_Y - 47, 10 + wave, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 4, GROUND_Y - 42, 10 + wave, 5);
      }
    }
  }

  private drawBalihos(ctx: CanvasRenderingContext2D) {
    for (const b of this.balihos) {
      if (b.x + 36 < this.cameraX || b.x > this.cameraX + VIRTUAL_W) continue;
      // Bamboo / steel posts
      ctx.fillStyle = '#475569';
      ctx.fillRect(b.x + 4, b.y + 34, 3, 24);
      ctx.fillRect(b.x + 23, b.y + 34, 3, 24);

      // Billboard Frame
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(b.x, b.y, 30, 34);
      ctx.fillStyle = b.flipped ? '#dc2626' : '#4c1d95';
      ctx.fillRect(b.x + 2, b.y + 2, 26, 30);

      // Inner portrait / checkmark
      if (b.flipped) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x + 4, b.y + 4, 22, 18);
        const icon = getCandidateSprite(this.candidateId, 'idle_0');
        ctx.drawImage(icon, b.x + 7, b.y + 3);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(b.x + 4, b.y + 24, 22, 5);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(b.x + 6, b.y + 6, 18, 16);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(b.x + 8, b.y + 24, 14, 4);
      }
    }
  }

  private drawPlatforms(ctx: CanvasRenderingContext2D) {
    for (const pl of this.platforms) {
      if (pl.x + pl.w < this.cameraX || pl.x > this.cameraX + VIRTUAL_W) continue;
      if (pl.kind === 'gerobak') {
        // Bakso cart with roof & wheels
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(pl.x, pl.y, pl.w, 6);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(pl.x + 4, pl.y + 6, pl.w - 8, 14);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(pl.x + 6, pl.y + 8, pl.w - 12, 4);
        ctx.fillStyle = '#334155';
        ctx.fillRect(pl.x + 8, pl.y + 20, 4, GROUND_Y - (pl.y + 20));
        ctx.fillRect(pl.x + pl.w - 12, pl.y + 20, 4, GROUND_Y - (pl.y + 20));
      } else if (pl.kind === 'halte') {
        // Bus Shelter
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(pl.x, pl.y, pl.w, 5);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(pl.x + 2, pl.y + 5, pl.w - 4, 3);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(pl.x + 6, pl.y + 8, 3, GROUND_Y - (pl.y + 8));
        ctx.fillRect(pl.x + pl.w - 9, pl.y + 8, 3, GROUND_Y - (pl.y + 8));
      } else if (pl.kind === 'podium') {
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(pl.x, pl.y, pl.w, 5);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(pl.x + 2, pl.y + 5, pl.w - 4, 3);
      } else {
        // Awning / Bridge
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(pl.x, pl.y, pl.w, 4);
        ctx.fillStyle = '#f8fafc';
        for (let sx = pl.x + 4; sx < pl.x + pl.w - 4; sx += 10) {
          ctx.fillRect(sx, pl.y, 5, 4);
        }
        ctx.fillStyle = '#334155';
        ctx.fillRect(pl.x + 2, pl.y + 4, pl.w - 4, 3);
      }
    }
  }

  private drawBallotBox(ctx: CanvasRenderingContext2D) {
    const bx = this.ballotBoxX;
    if (bx + 32 < this.cameraX || bx > this.cameraX + VIRTUAL_W) return;
    // Stage Booth
    ctx.fillStyle = this.boss.defeated ? '#10b981' : '#475569';
    ctx.fillRect(bx - 6, GROUND_Y - 40, 32, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(bx - 6, GROUND_Y - 40, 2, 40);
    ctx.fillRect(bx + 24, GROUND_Y - 40, 2, 40);

    const spr = getBallotBoxSprite();
    const bob = this.boss.defeated ? Math.round(Math.sin(this.elapsedSeconds * 6) * 2) : 0;
    ctx.drawImage(spr, bx, GROUND_Y - 16 + bob);

    if (this.boss.defeated) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 7px Silkscreen, monospace';
      ctx.fillText('KOTAK SUARA!', bx - 14, GROUND_Y - 46);
    }
  }

  private drawVoters(ctx: CanvasRenderingContext2D) {
    for (const v of this.voters) {
      if (v.x + 20 < this.cameraX || v.x > this.cameraX + VIRTUAL_W) continue;
      const frame = Math.floor(v.animTimer * (v.converted ? 6 : 3)) % 2;
      const spr = getVoterSprite(v.converted, frame, v.shirtVariant);
      ctx.save();
      ctx.translate(Math.round(v.x + 6), Math.round(v.y));
      ctx.scale(v.facing, 1);
      ctx.drawImage(spr, -6, 0);
      ctx.restore();
    }
  }

  private drawPickups(ctx: CanvasRenderingContext2D) {
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      if (pk.x + 16 < this.cameraX || pk.x > this.cameraX + VIRTUAL_W) continue;
      const spr = getPickupSprite(pk.kind);
      ctx.drawImage(spr, Math.round(pk.x), Math.round(pk.y));
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D) {
    for (const en of this.enemies) {
      if (en.hp <= 0) continue;
      if (en.x + 40 < this.cameraX || en.x > this.cameraX + VIRTUAL_W) continue;

      if (en.kind === 'pothole') {
        if (en.state === 'fixed') {
          ctx.fillStyle = '#10b981';
          ctx.fillRect(Math.round(en.x), Math.round(en.y), en.w, 4);
        } else {
          ctx.fillStyle = '#09090b';
          ctx.fillRect(Math.round(en.x), Math.round(en.y), en.w, 5);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(Math.round(en.x) + 2, Math.round(en.y) - 6, 2, 4);
        }
        continue;
      }

      const frame = Math.floor(this.elapsedSeconds * 8) % 2;
      let spr: HTMLCanvasElement;
      if (en.kind === 'buzzer') spr = getBuzzerSprite(frame, en.state === 'windup');
      else if (en.kind === 'rumor') spr = getRumorSprite(frame, en.state === 'windup');
      else spr = getAngkotSprite(frame);

      ctx.save();
      ctx.translate(Math.round(en.x + en.w / 2), Math.round(en.y));
      if (en.kind !== 'angkot') ctx.scale(en.facing, 1);
      if (en.hitFlash > 0) ctx.filter = 'brightness(2.5)';
      ctx.drawImage(spr, Math.round(-spr.width / 2), 0);
      ctx.restore();

      // Telegraph `!` indicator before attack
      if (en.state === 'windup') {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 8px Silkscreen, monospace';
        ctx.fillText('!', Math.round(en.x + en.w / 2 - 2), Math.round(en.y - 4));
      }
    }
  }

  private drawBoss(ctx: CanvasRenderingContext2D) {
    const b = this.boss;
    if (!b.active && !this.arenaLocked) return;
    if (b.defeated) return;

    const spr = getBossSprite(this.office.id, b.state === 'windup' || b.state === 'attack');
    ctx.save();
    ctx.translate(Math.round(b.x + 10), Math.round(b.y));
    ctx.scale(b.facing, 1);
    if (b.hitFlash > 0) ctx.filter = 'brightness(2.6)';
    ctx.drawImage(spr, -10, 0);
    ctx.restore();

    if (b.state === 'windup') {
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 8px Silkscreen, monospace';
      ctx.fillText('AWAS!', Math.round(b.x - 4), Math.round(b.y - 5));
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0 && p.hitFlash <= 0) {
      return;
    }

    let pose: 'idle_0' | 'idle_1' | 'jump' | 'orasi' | `run_${number}` = 'idle_0';
    if (p.actionKind === 'orasi' || p.actionKind === 'rally') {
      pose = 'orasi';
    } else if (!p.grounded) {
      pose = 'jump';
    } else if (Math.abs(p.vx) > 12) {
      const f = Math.floor(p.animTimer * 12) % 6;
      pose = `run_${f}`;
    } else {
      pose = Math.floor(p.animTimer * 3) % 2 === 0 ? 'idle_0' : 'idle_1';
    }

    const spr = getCandidateSprite(this.candidateId, pose);

    // Ground shadow
    if (p.y < GROUND_Y) {
      const distRatio = Math.max(0.25, 1 - (GROUND_Y - (p.y + p.h)) / 120);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(Math.round(p.x + 2), GROUND_Y - 2, Math.round(10 * distRatio), 2);
    }

    ctx.save();
    ctx.translate(Math.round(p.x + p.w / 2), Math.round(p.y + p.h));
    ctx.scale(p.facing * p.squashX, p.squashY);
    if (p.hitFlash > 0) ctx.filter = 'brightness(2.6)';
    ctx.drawImage(spr, -8, -22);
    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D) {
    for (const pr of this.projectiles) {
      const px = Math.round(pr.x);
      const py = Math.round(pr.y);
      if (pr.kind === 'orasi') {
        const progress = 1 - pr.life / pr.maxLife;
        const r = 6 + progress * 10;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, r, -0.7, 0.7);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, r * 0.65, -0.7, 0.7);
        ctx.stroke();

        if (pr.text && progress < 0.75) {
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 6px Silkscreen, monospace';
          ctx.fillText(pr.text, px - 14, py - 10);
        }
      } else if (pr.kind === 'visimisi') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 4, py - 3, 8, 6);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(px - 3, py - 2, 6, 2);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(px - 3, py + 1, 4, 1);
      } else {
        ctx.fillStyle = pr.kind === 'spin' ? '#a855f7' : '#ef4444';
        ctx.fillRect(px - 5, py - 4, 10, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 3, py - 2, 6, 4);
      }
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    ctx.font = 'bold 7px Silkscreen, monospace';
    for (const ft of this.floatingTexts) {
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
  }
}
