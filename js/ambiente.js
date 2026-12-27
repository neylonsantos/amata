// Paisagem sonora noturna da mata: grilos espaciais, vento/coro e sons raros — cala perto do jogador e com O Vulto.
import { X0, X1, Z0, Z1, sorte as seedRand, clamp, mix, suave as smoothstep, POND, CABANA, POSTE, altura as getHeight } from './base.js';

const PERIGO = 13;
const ALIVIO = 17;
const ac = (a, b) => a + Math.random() * (b - a);
const raro = (m) => -Math.log(1 - Math.random()) * m;

const CANTOR = [
  ['grilo1', 1.5, 1.25, 0.1, 3],
  ['grilo2', 1.45, 1.15, 0.1, 3],
  ['grilo3', 0.7, 2.3, 0.1, 1],
  ['grilo4', 0.62, 1.15, 1.6, 1],
  ['grilo5', 0.38, 1.3, 2.6, 2],
];

export class Ambiente {
  constructor(som, celular) {
    this.s = som;
    this.max = celular ? 4 : 6;
    this.t = 0;
    this.medo = 0;
    this.calma = 1;
    this.aviso = false;
    this.ult = {};
    this.saco = {};

    const R = seedRand(97);
    const fila = CANTOR.flatMap((c, i) => Array(c[4]).fill(i));
    this.grilos = [];
    let n = 0;
    const nasce = (X, Z, e) =>
      this.grilos.push({
        x: X,
        z: Z,
        y: getHeight(X, Z) + e[3],
        n: e[0],
        vol: e[1] * (0.7 + R() * 0.5),
        taxa: 0.95 + R() * 0.1,
        passo: e[2] * (0.85 + R() * 0.35),
        brio: 0.8 + R() * 0.45,
        tarda: 3 + R() * 13,
        i: (R() * 20) | 0,
        prox: R() * 4,
        mudo: 0,
        volta: -99,
        turno: R() * 50,
        voz: null,
      });

    nasce(POSTE.x + 3.2, POSTE.z - 2, CANTOR[0]);

    for (let z = Z0 + 12; z < Z1 - 6; z += 13) {
      for (let x = X0 + 11; x < X1 - 6; x += 13) {
        const X = x + R() * 9;
        const Z = z + R() * 9;
        if (Math.hypot(X - POND.x, Z - POND.z) < POND.r + 9) continue;
        if (Math.hypot(X - CABANA.x, Z - CABANA.z) < CABANA.safeR + 5) continue;
        if (Math.hypot(X, Z) < 10) continue;
        const e = CANTOR[fila[(n++ + (R() * 3) | 0) % 10]];
        nasce(X, Z, e);
      }
    }
  }

  liga() {
    const s = this.s;
    const c = s.c;
    this.vozes = [];
    for (let i = 0; i < this.max; i++) this.vozes.push({ ...this.canal(), g: null, ate: 0 });
    this.soltos = [this.canal(), this.canal(), this.canal()].map((v) => ({ ...v, ate: 0 }));
    this.lados = [0, 1, 2].map((i) => {
      const a = 0.6 + i * 2.094;
      const mk = (nome, f) => {
        const l = s.L[nome];
        const q = c.createBufferSource();
        const g = c.createGain();
        const b = c.createBiquadFilter();
        const p = c.createPanner();
        q.buffer = s.b[nome];
        q.loop = true;
        q.loopStart = l.ini;
        q.loopEnd = l.ini + l.dur;
        q.playbackRate.value = [1, 0.963, 1.031][i];
        g.gain.value = 0;
        b.type = 'lowpass';
        b.frequency.value = f;
        p.panningModel = 'equalpower';
        p.rolloffFactor = 0;
        q.connect(b).connect(g).connect(p).connect(s.saida);
        q.start(0, l.ini + ((i / 3 + Math.random() * 0.2) % 1) * l.dur);
        return { g: g.gain, f: b.frequency, p };
      };
      return {
        x: Math.cos(a) * 20,
        z: Math.sin(a) * 20,
        coro: mk('coro', 5200),
        vento: mk('vento', 1400),
        r: 0,
      };
    });
    this.rajada = { t: -99, dur: 12, forca: 0, ini: 0, folha: true, range: true };
    this.proxRajada = ac(5, 14);
    this.proxima = ac(9, 18);
    this.quando = {
      coruja: ac(20, 60),
      quebra: ac(35, 90),
      bicho: ac(30, 80),
      range: ac(10, 40),
      folha: ac(4, 20),
    };
    this.estalo = 0;
    this.pronto = true;
  }

  canal() {
    const c = this.s.c;
    const f = c.createBiquadFilter();
    const g = c.createGain();
    const e = c.createGain();
    const p = c.createPanner();
    f.type = 'lowpass';
    p.panningModel = 'HRTF';
    p.rolloffFactor = 0;
    f.connect(g).connect(p).connect(this.s.saida);
    f.connect(e).connect(this.s.eco);
    return { f, vo: g, e, p };
  }

  poe(v, q, vol, d, eco = mix(0.04, 1.1, smoothstep(4, 32, d))) {
    const t = this.s.c.currentTime;
    const k = 3 / (3 + Math.max(0, d - 1));
    const P = v.p;
    v.f.frequency.setValueAtTime(clamp(19000 * Math.exp(-d / 19), 900, 16000), t);
    v.vo.gain.setValueAtTime(vol * k, t);
    v.e.gain.setValueAtTime(vol * k * eco, t);
    P.positionX.setValueAtTime(q.x, t);
    P.positionY.setValueAtTime(q.y, t);
    P.positionZ.setValueAtTime(q.z, t);
  }

  pedaco(n, i, para, taxa = 1) {
    const s = this.s;
    const [a, d] = s.L[n].p[i];
    const q = s.c.createBufferSource();
    q.buffer = s.b[n];
    q.playbackRate.value = taxa;
    q.connect(para);
    q.start(0, a - 0.045, d + 0.09);
    return (d + 0.09) / taxa;
  }

  sorteia(n) {
    let q = this.saco[n];
    if (!q?.length) {
      q = this.saco[n] = this.s.L[n].p.map((_, i) => i).sort(() => Math.random() - 0.5);
      if (q.at(-1) === this.ult[n]) q.unshift(q.pop());
    }
    return (this.ult[n] = q.pop());
  }

  solta(n, vol, d, o = {}) {
    const v = this.soltos.find((x) => x.ate < this.t);
    if (!v) return;
    const a = o.a ?? Math.random() * 6.283;
    const q = {
      x: this.x + Math.cos(a) * d,
      z: this.z + Math.sin(a) * d,
      y: getHeight(this.x, this.z) + (o.y ?? 0.2),
    };
    const i = this.sorteia(n);
    this.poe(v, q, vol, d);
    v.ate = this.t + this.pedaco(n, i, v.f, o.taxa ?? ac(0.94, 1.06)) + 0.1;
  }

  quebra(vol) {
    if (!this.pronto) return;
    const v = this.soltos.find((x) => x.ate < this.t) || this.soltos[0];
    this.poe(v, { x: this.x, y: getHeight(this.x, this.z), z: this.z + 0.1 }, vol * 1.15, 1, 0.3);
    v.ate = this.t + this.pedaco('quebra', this.sorteia('quebra'), v.f, ac(0.9, 1.1));
  }

  anda(dt, eu, perigo = {}) {
    if (!this.pronto || (this.junta = (this.junta || 0) + dt) < 0.03) return;
    dt = this.junta;
    this.junta = 0;
    this.x = eu.x;
    this.z = eu.z;
    const t = (this.t += dt);
    const s = this.s;
    const gente = perigo.gente ?? [];
    const caca = perigo.caca;
    const fim = perigo.fim;

    let pd = 99;
    for (const p of gente) if (p.sobe == null) pd = Math.min(pd, Math.hypot(p.x - eu.x, p.z - eu.z));

    const antes = this.aviso;
    this.aviso = !!(caca || fim || pd < (antes ? ALIVIO : PERIGO));
    if (this.aviso) this.ate = t + 5;
    const quieto = this.aviso || t < (this.ate || 0);
    this.calma += ((quieto ? 0 : 1) - this.calma) * (1 - Math.exp(-dt * (quieto ? 2.6 : 0.16)));

    const abertoLago = smoothstep(9, 28, Math.hypot(eu.x - POND.x, eu.z - POND.z));

    const raio = eu.v < 0.25 ? 0 : eu.corre ? 10 : eu.baixo ? 1.8 : 4.2;
    const perto = [];
    for (const g of this.grilos) {
      g.d = Math.hypot(g.x - eu.x, g.z - eu.z);
      if (this.aviso) {
        if (!antes) {
          g.mudo = Math.max(g.mudo, t + g.tarda);
          g.cala = t + ac(0, 0.9);
        } else g.mudo = Math.max(g.mudo, t + g.tarda);
      }
      if (g.d < raio * g.brio || g.d < 0.9) {
        g.mudo = Math.max(g.mudo, t + 4 + g.tarda * 0.7);
        g.cala = Math.min(g.cala ?? t, t);
      }
      if (t < g.mudo) g.volta = g.mudo;
      else g.cala = undefined;
      if (g.d < 30 && !(g.voz && g.voz.ate > t)) perto.push(g);
    }
    perto.sort((a, b) => a.d - b.d);
    const quem = new Set(perto.slice(0, this.max));
    for (const v of this.vozes) {
      if (v.g && v.ate < t && !quem.has(v.g)) {
        v.g.voz = null;
        v.g = null;
      }
    }
    for (const g of perto) {
      if (!quem.has(g)) continue;
      if (!g.voz) {
        const v = this.vozes.find((x) => !x.g);
        if (!v) continue;
        v.g = g;
        g.voz = v;
        g.prox = Math.max(g.prox, t + ac(0.1, 1.5));
      }
      if ((t < g.mudo && !(g.cala > t)) || t < g.prox) continue;
      if (t > g.turno) {
        g.prox = t + ac(4, 16);
        g.turno = g.prox + ac(18, 65);
        g.i = (Math.random() * s.L[g.n].p.length) | 0;
        continue;
      }
      const L = s.L[g.n];
      const i = (g.i = (g.i + 1) % L.p.length);
      const k = clamp((t - g.volta) / 11);
      this.poe(g.voz, g, 0.95 * g.vol * mix(0.3, 1, k), g.d);
      const d = this.pedaco(g.n, i, g.voz.f, g.taxa);
      g.voz.ate = t + d;
      g.prox = t + Math.max(d + 0.03, L.v[i] * g.passo * mix(2.2, 1, k) * ac(0.94, 1.07));
    }

    const r = this.rajada;
    if (t > this.proxRajada) {
      r.t = t;
      r.dur = ac(9, 19);
      r.forca = ac(0.35, 1) ** 1.4;
      r.ini = (Math.random() * 3) | 0;
      r.folha = r.range = false;
      this.proxRajada = t + r.dur + 4 + raro(17);
    }
    const abafado = fim ? 0 : mix(0.42, 1, this.calma);
    for (let i = 0; i < 3; i++) {
      const l = this.lados[(r.ini + i) % 3];
      const u = (t - r.t - i * 2.1) / r.dur;
      const alvo = u > 0 && u < 1 ? r.forca * Math.sin(Math.PI * u ** 0.75) ** 2 : 0;
      l.r += (alvo - l.r) * (1 - Math.exp(-dt * 1.6));
      const lento = 0.5 + 0.5 * Math.sin(t * (0.071 + 0.023 * i) + i * 2.4);
      s.poe(l.vento.g, (0.03 + 0.03 * lento + 0.33 * l.r) * abafado, 0.5, 0.004);
      s.poe(l.vento.f, 900 + 500 * lento + 5200 * l.r, 0.5, 40);
      s.poe(
        l.coro.g,
        fim ? 0 : 0.06 * (0.7 + 0.3 * Math.sin(t * (0.05 + 0.017 * i) + i)) * mix(0.1, 1, this.calma) * mix(0.25, 1, abertoLago),
        this.calma < 0.6 && quieto ? 0.25 : 1,
        0.0015,
      );
      for (const q of [l.vento, l.coro]) {
        s.poe(q.p.positionX, eu.x + l.x, 0.2, 0.4);
        s.poe(q.p.positionY, getHeight(eu.x, eu.z) + (q === l.vento ? 9 : 2), 0.2, 0.4);
        s.poe(q.p.positionZ, eu.z + l.z, 0.2, 0.4);
      }
    }
    if (fim) return;
    const ur = (t - r.t) / r.dur;
    if (!r.folha && ur > 0.3 && ur < 0.8) {
      r.folha = true;
      if (Math.random() < 0.75) this.solta('folha', 0.34 * r.forca + 0.1, ac(4, 11));
    }
    if (!r.range && ur > 0.45 && ur < 1 && t > this.quando.range) {
      r.range = true;
      if (Math.random() < 0.6 * r.forca + 0.2) {
        this.solta('range', 0.5, ac(9, 24), { y: 3 });
        this.quando.range = t + ac(30, 70);
      }
    }

    if (t > this.proxima) {
      this.proxima = t + 6 + raro(9);
      if (this.calma > 0.75) {
        const q = this.quando;
        const k = ['coruja', 'bicho', 'quebra', 'folha'].filter((key) => t > q[key] && (key !== 'coruja' || abertoLago > 0.3));
        if (k.length) {
          const n = k[(Math.random() * k.length) | 0];
          if (n === 'coruja') {
            this.solta(n, 2.2, ac(26, 44), { y: 8, taxa: ac(0.96, 1.03) });
            q[n] = t + 45 + raro(60);
          } else if (n === 'bicho') {
            this.solta(n, 0.55, ac(10, 20));
            q[n] = t + 50 + raro(60);
          } else if (n === 'quebra') {
            this.solta(n, 1, ac(20, 36));
            q[n] = t + 55 + raro(70);
          } else {
            this.solta(n, 0.22, ac(5, 12));
            q[n] = t + 25 + raro(30);
          }
        }
      }
    }

    const dPoste = Math.hypot(eu.x - POSTE.x, eu.z - POSTE.z);
    if (dPoste < 26 && t > this.estalo) {
      this.estalo = t + 0.25 + raro(1.7);
      const v = this.soltos.find((x) => x.ate < t);
      if (v) {
        this.poe(
          v,
          { x: POSTE.x + ac(-0.8, 0.8), y: getHeight(POSTE.x, POSTE.z) + 0.6, z: POSTE.z + ac(-0.8, 0.8) },
          ac(0.25, 1) ** 2 * 1.2,
          dPoste,
        );
        v.ate = t + this.pedaco('estalo', this.sorteia('estalo'), v.f, ac(0.85, 1.15));
      }
    }
  }
}