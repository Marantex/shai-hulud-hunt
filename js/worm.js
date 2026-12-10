(function () {
  'use strict';
  const SW = window.SW = window.SW || {};

  const CRUISE = 340;
  const BOOST_SPEED = 760;
  const STUN_SPEED = 150;
  const TURN = 3.2;
  const EXIT_MULT = 1.25;
  const EXIT_KICK = 70;
  const EXIT_MAX = 940;
  const BOOST_DRAIN = 22;
  const BOOST_REGEN = 2;
  const SPACING = 20;
  const AIR_STEER = 140;
  const MARGIN = 30;
  const HUNGER_RATE = 100 / 53;
  const INVULN = 2.5;
  const STUN = 0.8;
  const MAX_LIVES = 3;

  function segCount(lives) {
    return 10 + 6 * lives;
  }

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  class Worm {
    constructor() {
      this.reset(SW.WORLD.W / 2);
    }

    reset(x) {
      this.x = x;
      this.y = 260;
      this.vx = CRUISE;
      this.vy = 0;
      this.angle = 0;
      this.speed = CRUISE;
      this.state = 'sand';
      this.depth = 0;
      this.boost = 50;
      this.mods = { boostDrain: 1, hunger: 1, jump: 1, invuln: 0, food: 1 };
      this.boosting = false;
      this.hunger = 100;
      this.lives = 3;
      this.invuln = 0;
      this.stun = 0;
      this.mouth = 0;
      this.events = [];
      this.airTime = 0;
      this.airEaten = 0;
      this.exitBoost = false;
      this.segs = [];
      const n = segCount(this.lives);
      for (let i = 0; i < n; i++) {
        this.segs.push({ x: x - i * SPACING, y: this.y });
      }
    }

    update(dt, input) {
      const T = SW.terrain, Wd = SW.WORLD;
      this.invuln = Math.max(0, this.invuln - dt);
      this.stun = Math.max(0, this.stun - dt);
      this.vitals(dt);

      if (this.state === 'sand') {
        this.boosting = !!input.boost && this.boost > 0 && this.stun === 0;
        if (this.boosting) this.boost -= BOOST_DRAIN * this.mods.boostDrain * dt;
        else this.boost += BOOST_REGEN * dt;
        this.boost = clamp(this.boost, 0, 100);

        if (this.stun === 0 && Math.hypot(input.dx, input.dy) > 0.1) {
          const target = Math.atan2(input.dy, input.dx);
          let diff = target - this.angle;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          this.angle += clamp(diff, -TURN * dt, TURN * dt);
        }

        const want = this.stun > 0 ? STUN_SPEED : (this.boosting ? BOOST_SPEED : CRUISE);
        this.speed += (want - this.speed) * Math.min(1, dt * 3);
        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        if (this.x < Wd.WALL + MARGIN) {
          this.x = Wd.WALL + MARGIN;
          this.angle = Math.PI - this.angle;
        }
        if (this.x > Wd.W - Wd.WALL - MARGIN) {
          this.x = Wd.W - Wd.WALL - MARGIN;
          this.angle = Math.PI - this.angle;
        }
        if (this.y > Wd.BEDROCK - MARGIN) {
          this.y = Wd.BEDROCK - MARGIN;
          this.angle = -this.angle;
        }

        if (this.y > T.height(this.x) + 20) T.addTunnel(this.x, this.y);

        if (this.y < T.height(this.x) && this.vy < 0) {
          this.state = 'air';
          this.exitBoost = this.boosting;
          const mult = this.boosting ? EXIT_MULT : 1;
          this.vx = Math.cos(this.angle) * this.speed * mult;
          this.vy = Math.max(-EXIT_MAX * this.mods.jump, Math.sin(this.angle) * this.speed * mult * this.mods.jump - EXIT_KICK);
          this.airTime = 0;
          this.airEaten = 0;
          this.boosting = false;
          this.events.push({ type: 'exit', x: this.x, y: this.y, power: Math.hypot(this.vx, this.vy) });
        }
      } else {
        this.airTime += dt;
        this.boosting = false;

        this.vy += Wd.G * dt;
        this.vx += input.dx * AIR_STEER * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        if (this.x < Wd.WALL + MARGIN) {
          this.x = Wd.WALL + MARGIN;
          this.vx = -this.vx;
        }
        if (this.x > Wd.W - Wd.WALL - MARGIN) {
          this.x = Wd.W - Wd.WALL - MARGIN;
          this.vx = -this.vx;
        }

        this.angle = Math.atan2(this.vy, this.vx);
        this.speed = Math.hypot(this.vx, this.vy);

        if (this.vy > 0 && this.y > T.height(this.x)) {
          const power = Math.hypot(this.vx, this.vy);
          this.state = 'sand';
          this.speed = clamp(power * 0.8, CRUISE, BOOST_SPEED);
          this.angle = Math.atan2(this.vy, this.vx);
          this.events.push({ type: 'land', x: this.x, y: this.y, power });
        }
      }

      this.depth = this.y - T.height(this.x);

      const mt = this.state === 'air' ? 1 : (this.boosting ? 0.6 : 0.15);
      this.mouth += (mt - this.mouth) * Math.min(1, dt * 6);

      this.segs[0].x = this.x;
      this.segs[0].y = this.y;
      for (let i = 1; i < this.segs.length; i++) {
        const p = this.segs[i], q = this.segs[i - 1];
        const dx = q.x - p.x, dy = q.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > SPACING) {
          const k = SPACING / d;
          p.x = q.x - dx * k;
          p.y = q.y - dy * k;
        }
      }
    }

    get alive() {
      return this.lives > 0;
    }

    vitals(dt) {
      if (this.lives <= 0) return;
      this.hunger -= HUNGER_RATE * this.mods.hunger * dt;
      if (this.hunger <= 0) {
        this.hunger = 60;
        this.events.push({ type: 'starve' });
        this.hurt(true);
      }
    }

    hurt(force) {
      if (this.lives <= 0) return false;
      if (!force && this.invuln > 0) return false;
      this.lives -= 1;
      this.invuln = INVULN + this.mods.invuln;
      const tail = this.segs[this.segs.length - 1];
      this.events.push({ type: 'hurt', x: tail.x, y: tail.y });
      this.segs.length = segCount(Math.max(this.lives, 0));
      if (this.lives <= 0) {
        this.events.push({ type: 'dead' });
      }
      return true;
    }

    addLife() {
      if (this.lives >= MAX_LIVES) return false;
      this.lives += 1;
      const last = this.segs[this.segs.length - 1];
      const n = segCount(this.lives);
      while (this.segs.length < n) {
        this.segs.push({ x: last.x, y: last.y });
      }
      return true;
    }

    feed(amount) {
      this.hunger = Math.min(100, this.hunger + amount * this.mods.food);
      this.mouth = 1;
    }

    addBoost(amount) {
      this.boost = Math.min(100, this.boost + amount);
    }

    bounce(nx, ny) {
      let dx = Math.cos(this.angle);
      let dy = Math.sin(this.angle);
      const d = dx * nx + dy * ny;
      if (d < 0) {
        dx -= 2 * d * nx;
        dy -= 2 * d * ny;
      }
      this.angle = Math.atan2(dy, dx);
      this.speed = 150;
      this.stun = STUN;
      if (this.state === 'sand') {
        this.vx = dx * this.speed;
        this.vy = dy * this.speed;
      } else {
        const m = Math.hypot(this.vx, this.vy) * 0.5;
        this.vx = dx * m;
        this.vy = dy * m;
      }
      this.x += nx * 6;
      this.y += ny * 6;
    }
  }

  SW.Worm = Worm;
})();