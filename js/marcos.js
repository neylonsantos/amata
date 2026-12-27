import * as T from 'three';
import * as B from './base.js';
import { material, comum } from './render.js';
import { imagem } from './carrega.js';
import { Tubo, pau } from './galhos.js';

const V = T.Vector3;

// Agrupa tábuas mantendo uma faixa e escala de textura próprias em cada peça.
class Obra {
  constructor(seed) { this.p = []; this.n = []; this.u = []; this.i = []; this.R = B.sorte(seed); }
  caixa(w, h, d, x, y, z, eixo = 'y', rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    const p = g.attributes.position, n = g.attributes.normal, offset = this.p.length / 3;
    const matrix = new T.Matrix4().compose(new V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, 0, rz)), new V(1, 1, 1));
    const normal = new T.Matrix3().getNormalMatrix(matrix), q = new V();
    const faixa = Math.floor(this.R() * 13), du = this.R();
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
      const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
      const longitudinal = eixo === 'x' ? px : eixo === 'z' ? pz : py;
      const transversal = eixo === 'x' ? (ny > 0.5 ? pz / d : py / h) : eixo === 'z' ? (ny > 0.5 ? px / w : py / h) : (nx > 0.5 ? pz / d : px / w);
      this.u.push(du + longitudinal * 0.5, (faixa + 0.5 + transversal * 0.88) / 13);
      q.set(px, py, pz).applyMatrix4(matrix); this.p.push(q.x, q.y, q.z);
      q.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(normal).normalize(); this.n.push(q.x, q.y, q.z);
    }
    for (const i of g.index.array) this.i.push(i + offset);
    g.dispose();
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i); return g;
  }
}

export async function buildMarcos(cena, brilho, mata) {
  const textura = async (nome) => {
    const [mapa, norm, rugo] = await Promise.all(['cor', 'nor', 'rug'].map((s) => imagem(`a/casa/${nome}_${s}.webp`, s === 'cor')));
    for (const t of [mapa, norm, rugo]) t.wrapS = t.wrapT = T.RepeatWrapping;
    return { mapa, norm, rugo };
  };
  const [mad, zinco, ferro] = await Promise.all(['weathered_brown_planks', 'rusty_corrugated_iron', 'rusty_metal_02'].map(textura));
  const madeira = material({ ...mad, tinta: [0.5, 0.46, 0.42], rug: 1, fnor: 1.6, lados: 1 });
  const metal = material({ ...ferro, tinta: [0.28, 0.25, 0.22], rug: 0.55 });
  const telha = material({ ...zinco, tinta: [0.5, 0.42, 0.38], rug: 0.85, lados: 1 });
  const C = B.CABANA, W = 1.85, L = C.z - C.doorZ, varanda = 0.85, portaMeia = 0.48, portaAlt = 2.05;
  const alturas = [];
  for (let x = -W; x <= W + 0.01; x += 0.25) for (let z = -L - varanda; z <= L + 0.01; z += 0.25) alturas.push(B.altura(C.x + x, C.z + z));
  for (const x of [-W, W]) for (const z of [-L - varanda, L]) alturas.push(B.altura(C.x + x, C.z + z));
  const y = Math.max(...alturas) + 0.16, base = Math.min(...alturas) - y - 0.2;
  const h = (x) => 2.48 + 0.10 * x;
  const cabana = new T.Group(); cabana.position.set(C.x, y, C.z); cena.add(cabana);
  const o = new Obra(3), R = o.R;
  // Piso e varanda completos, em tábuas separadas e encostadas.
  for (let x = -W; x < W - 0.001; x += 0.185) o.caixa(0.187, 0.07, 2 * L, x + 0.0925, 0.035, 0, 'z');
  for (let x = -W - 0.15; x < W + 0.15 - 0.001; x += 0.2) o.caixa(0.202, 0.07, varanda, x + 0.1, 0.035, -L - varanda / 2, 'z');
  for (const x of [-W, W]) o.caixa(0.1, -base, 2 * L + varanda, x, base / 2, -varanda / 2, 'z');
  for (const z of [-L - varanda, L]) o.caixa(2 * W, -base, 0.1, 0, base / 2, z, 'x');
  // Paredes verticais seguem a inclinação do telhado; as tábuas se sobrepõem levemente.
  for (const x of [-W, W]) for (let z = -L; z < L - 0.001; z += 0.16) o.caixa(0.09, h(x) + 0.04, 0.164, x, h(x) / 2, z + 0.08);
  for (let x = -W; x < W - 0.001; x += 0.15) {
    const cx = x + 0.075, ht = h(cx) + 0.06;
    o.caixa(0.154, ht, 0.09, cx, ht / 2, L);
    if (Math.abs(cx) >= portaMeia) o.caixa(0.154, ht, 0.09, cx, ht / 2, -L);
    else o.caixa(0.154, ht - portaAlt, 0.09, cx, portaAlt + (ht - portaAlt) / 2, -L);
  }
  for (const x of [-portaMeia, portaMeia]) o.caixa(0.07, portaAlt, 0.15, x, portaAlt / 2 + 0.07, -L);
  o.caixa(1.03, 0.08, 0.15, 0, portaAlt + 0.07, -L, 'x');
  // Forro contínuo fecha eventuais frestas do zinco corrugado.
  for (let z = -L - varanda - 0.4; z < L + 0.4; z += 0.2) o.caixa(2 * W + 0.8, 0.06, 0.202, 0, 2.30, z + 0.1, 'x');
  for (const x of [-W + 0.1, W - 0.1]) o.caixa(0.12, 2.35, 0.12, x, 1.175, -L - varanda + 0.1);
  o.caixa(0.95, 0.08, 0.4, -0.65, 0.48, L * 0.42, 'x');
  for (const x of [-1.0, -0.3]) o.caixa(0.08, 0.45, 0.32, x, 0.225, L * 0.42);
  cabana.add(new T.Mesh(o.geo(), madeira));
  const porta = new T.Group(), po = new Obra(8);
  for (let x = 0; x < 0.88; x += 0.147) po.caixa(0.149, portaAlt - 0.05, 0.045, x + 0.0735, (portaAlt - 0.05) / 2, 0);
  for (const yy of [0.4, 1.55]) po.caixa(0.86, 0.1, 0.035, 0.44, yy, 0.045, 'x');
  porta.add(new T.Mesh(po.geo(), madeira));
  const mac = new T.Mesh(new T.TorusGeometry(0.045, 0.009, 8, 16), metal); mac.position.set(0.76, 1, -0.04); porta.add(mac);
  porta.position.set(C.x - portaMeia + 0.04, y + 0.07, C.doorZ); cena.add(porta);
  let alvoPorta = 0, eraFuga = false;
  const togglePorta = () => { alvoPorta = alvoPorta ? 0 : -1.55; return alvoPorta !== 0; };
  const isPortaAberta = () => alvoPorta !== 0;
  const portaPos = () => ({ x: C.doorX, y: y + 1, z: C.doorZ });
  for (let z = -L + 0.6; z <= L; z += 0.8) for (const x of [-W, W]) B.addObstacle(C.x + x, C.z + z, 0.35);
  for (let x = -W; x <= W; x += 0.8) B.addObstacle(C.x + x, C.z + L, 0.35);
  for (const x of [-W + 0.2, W - 0.2]) B.addObstacle(C.x + x, C.doorZ, 0.35);

  // Água: alturas de ondas em três escalas e gradiente espacial no G-buffer.
  const agua = material({ tinta: [1, 1, 1], transl: 0.72, rug: 0.12, lados: 1,
    uni: { _glsl: `float ondasAgua(vec2 p){
      float a=texture(ruido3,vec3(p*.14+vec2(T*.009,T*.004),.21)).r;
      float b=texture(ruido3,vec3(mat2(.80,-.60,.60,.80)*p*.42+vec2(-T*.017,T*.011),.56)).r;
      float c=texture(ruido3,vec3(mat2(.45,.89,-.89,.45)*p*1.25+vec2(T*.034,-T*.023),.83)).r;
      return .32*a+.13*b+.035*c;
    }` },
    corpo: `vec2 p=vW.xz;float e=.045;
      vec2 grad=vec2(ondasAgua(p+vec2(e,0.))-ondasAgua(p-vec2(e,0.)),ondasAgua(p+vec2(0.,e))-ondasAgua(p-vec2(0.,e)))/(2.*e);
      N=normalize(vec3(-grad.x,1.,-grad.y));
      float margem=smoothstep(${(B.POND.r-3).toFixed(3)},${(B.POND.r+1).toFixed(3)},distance(p,vec2(${B.POND.x.toFixed(3)},${B.POND.z.toFixed(3)})));
      float turva=texture(ruido3,vec3(p*.21,.37)).r;
      k=mix(vec3(.009,.027,.035),vec3(.045,.066,.052)*( .8+.4*turva),margem);r=.12;` });
  const lago = new T.Mesh(new T.CircleGeometry(B.POND.r + 2.8, 96).rotateX(-Math.PI / 2), agua);
  lago.position.set(B.POND.x, B.POND.waterY, B.POND.z); cena.add(lago);

  // Pedras parcialmente imersas quebram a linha regular da margem.
  const pedraAgua = material({ tinta: [0.12, 0.14, 0.12], rug: 0.88 });
  const sortePedra = B.sorte(171), geoPedra = new T.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 14; i++) {
    const ang = (i + sortePedra() * 0.6) * Math.PI * 2 / 14, dist = B.POND.r - 0.4 + sortePedra() * 1.1;
    const x = B.POND.x + Math.cos(ang) * dist, z = B.POND.z + Math.sin(ang) * dist;
    const pedra = new T.Mesh(geoPedra, pedraAgua), tam = 0.25 + sortePedra() * 0.38;
    pedra.position.set(x, B.POND.waterY - tam * 0.25, z);
    pedra.scale.set(tam * (1.1 + sortePedra() * 0.7), tam * 0.7, tam); pedra.rotation.y = sortePedra() * Math.PI;
    cena.add(pedra);
  }

  const positions = [], normals = [], uv = [], indices = [], n = 120;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= 8; j++) {
    const z = -L - varanda - 0.4 + (2 * L + varanda + 0.8) * i / n;
    const x = -W - 0.4 + (2 * W + 0.8) * j / 8;
    positions.push(x, h(x) + 0.06 + 0.016 * Math.sin(z * 62), z); normals.push(0, 1, 0); uv.push(z * 0.5, x * 0.5);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const k = i * 9 + j; indices.push(k, k + 9, k + 1, k + 1, k + 9, k + 10); }
  const roof = new T.BufferGeometry(); roof.setAttribute('position', new T.Float32BufferAttribute(positions, 3)); roof.setAttribute('normal', new T.Float32BufferAttribute(normals, 3)); roof.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); roof.setIndex(indices); roof.computeVertexNormals(); cabana.add(new T.Mesh(roof, telha));

  // Mesmo contrato de instanciamento e descarte por distância da mata.
  const mt = mata.grupos[0].m.material, lists = [[], []], obj = new T.Object3D(), up = new V(0, 1, 0), F = B.sorte(77);
  const vara = (list, a, b, r) => { const d = b.clone().sub(a); obj.position.copy(a); obj.scale.set(r, d.length(), r); obj.quaternion.setFromUnitVectors(up, d.normalize()); obj.updateMatrix(); list.push(...obj.matrix.elements); };
  const { x0, x1, z0, z1, f } = B.CERCA, a = x0 - f, b = x1 + f, c = z0 - f, d = z1 + f, gate = B.trilha(d);
  const lado = (x, z, X, Z) => {
    const count = Math.round(Math.hypot(X - x, Z - z) / 2.8); let previous = null;
    for (let i = 0; i <= count; i++) {
      const px = B.mix(x, X, i / count), pz = B.mix(z, Z, i / count), py = B.altura(px, pz), p = new V(px, py, pz);
      vara(lists[0], new V(px, py - 0.3, pz), new V(px + F() * 0.12 - 0.06, py + 1.7, pz + F() * 0.12 - 0.06), 0.08 + F() * 0.02);
      if (previous) for (const h of [0.42, 0.90, 1.38]) vara(lists[1], previous.clone().add(new V(0, h, 0)), p.clone().add(new V(0, h, 0)), 0.05);
      previous = p;
    }
  };
  lado(a, c, b, c); lado(a, c, a, d); lado(b, c, b, d); lado(a, d, gate - 1.7, d); lado(gate + 1.7, d, b, d);
  const gy = B.altura(gate, d);
  for (const x of [-1.7, 1.7]) vara(lists[0], new V(gate + x, B.altura(gate + x, d) - 0.3, d), new V(gate + x, B.altura(gate + x, d) + 2.25, d), 0.12);
  for (const h of [0.35, 0.8, 1.25, 1.7]) vara(lists[1], new V(gate - 1.62, gy + h, d), new V(gate + 1.62, gy + h, d), 0.05);
  vara(lists[1], new V(gate - 1.6, gy + 0.35, d + 0.06), new V(gate + 1.6, gy + 1.7, d + 0.06), 0.045);
  for (const [list, cor] of [[lists[0], 190], [lists[1], 225]]) {
    const geo = new T.CylinderGeometry(0.86, 1, 1, 9, 3).translate(0, 0.5, 0), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 1.6);
    geo.setAttribute('color', new T.BufferAttribute(new Uint8Array(geo.attributes.position.count * 3).fill(cor), 3, true));
    const count = list.length / 16, mesh = new T.InstancedMesh(geo, mt, count); mesh.frustumCulled = false; mesh.count = 0; cena.add(mesh);
    mata.grupos.push({ m: mesh, M: new Float32Array(list), n: count, de: 0, ate: 46, r: 3.4, cy: 0.8 });
  }
  for (let i = 0; i < 5; i++) { const link = new T.Mesh(new T.TorusGeometry(0.055, 0.012, 6, 10), metal); link.position.set(gate + (i - 2) * 0.075, gy + 1.02, d - 0.07); link.rotation.y = i % 2 ? Math.PI / 2 : 0; cena.add(link); }
  const cadeado = new T.Mesh(new T.BoxGeometry(0.1, 0.14, 0.05), metal); cadeado.position.set(gate, gy + 0.93, d - 0.08); cena.add(cadeado);

  const py = B.altura(B.POSTE.x, B.POSTE.z), posteGrupo = new T.Group();
  const postMat = material({ ...mad, tinta: [0.36, 0.31, 0.25], rug: 1 });
  for (const [r0, r1, h0, x, yy, rz] of [[0.13, 0.09, 6.4, 0, 3.1, 0], [0.035, 0.03, 1.5, -0.62, 6.05, 1.25]]) {
    const m = new T.Mesh(new T.CylinderGeometry(r1, r0, h0, 12), postMat); m.position.set(x, yy, 0); m.rotation.z = rz; posteGrupo.add(m);
  }
  posteGrupo.position.set(B.POSTE.x, py, B.POSTE.z); cena.add(posteGrupo);
  const chama = (x, yy, z, w, height, globe = false) => {
    const mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, side: T.DoubleSide,
      uniforms: { T: comum.T, k: { value: 1 }, tamanho: { value: new T.Vector2(w, height) } },
      vertexShader: `uniform vec2 tamanho;out vec2 u;void main(){u=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*tamanho;gl_Position=projectionMatrix*c;}`,
      fragmentShader: `precision highp float;in vec2 u;out vec4 o;uniform float T,k;void main(){vec2 p=(u-.5)*2.;float a=${globe ? 'smoothstep(1.,.0,length(p))' : 'smoothstep(1.,.0,length(vec2(p.x*(1.1+.35*p.y),p.y)))'};a*=.88+.12*sin(T*13.+p.y*5.);o=vec4(vec3(1.,.42,.12)*a*a*k,0.);}` });
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), mat); m.position.set(x, yy, z); m.frustumCulled = false; brilho.add(m); return m;
  };
  const poste = { x: B.POSTE.x - 1.3, y: py + 6.1, z: B.POSTE.z, alc: 27, cor: [15, 9.2, 3.9], fixa: 'poste', k: 1 };
  poste.m = chama(poste.x, poste.y, poste.z, 0.7, 0.7, true);
  const lamp = { x: C.x + 0.9, y: y + 2.0, z: C.doorZ - 0.45, alc: 12, cor: [0, 0, 0], fixa: 'casa', k: 0 };
  lamp.m = chama(lamp.x, lamp.y, lamp.z, 0.22, 0.32); lamp.m.visible = false;
  const bonecos = new T.Group(), offsets = [[-0.35, 0], [1.15, -1.1], [-1.5, -1.6], [0.55, -2.6], [-2.4, 0.6], [2.3, 0.4], [-0.6, -4.1]];
  offsets.forEach(([dx, dz], i) => {
    const tube = new Tubo(31 + i * 97), p = (a, b, r) => pau(tube, new V(...a), new V(...b), r, 0.04);
    p([0, -0.1, 0], [0, 0.64, 0], 0.013); p([-0.36, 0.39, 0], [0.35, 0.45, 0], 0.011);
    p([0, 0.03, 0], [-0.23, -0.54, 0], 0.011); p([0, 0.03, 0], [0.21, -0.57, 0], 0.01);
    p([0, 0.5, 0], [-0.18, 0.87, 0], 0.009); p([0, 0.5, 0], [0.19, 0.85, 0], 0.009);
    tube.cano([new V(0, 0.85, 0), new V(0, 2.7, 0)], [0.002, 0.002], 4);
    const x = B.CENA.boneco.x + dx, z = B.CENA.boneco.z + dz, g = new T.Group();
    g.position.set(x, B.altura(x, z) + 1.7 + i * 0.08, z); g.userData.phase = i; g.add(new T.Mesh(tube.geo(), mata.galho)); bonecos.add(g);
  });
  cena.add(bonecos);
  function update(dt, nowSec, fuga) {
    if (fuga && !eraFuga) alvoPorta = -1.55;
    eraFuga = !!fuga;
    porta.rotation.y += (alvoPorta - porta.rotation.y) * Math.min(1, dt * 2.5);
    poste.k = 0.8 + 0.2 * Math.sin(nowSec * 4.7) ** 2; poste.m.material.uniforms.k.value = poste.k;
    lamp.k += ((fuga ? 1 : 0) - lamp.k) * Math.min(1, dt * 2.5);
    lamp.cor = [12 * lamp.k, 6 * lamp.k, 2 * lamp.k]; lamp.m.visible = lamp.k > 0.01; lamp.m.material.uniforms.k.value = lamp.k * (0.85 + 0.15 * Math.sin(nowSec * 9));
    for (const boneco of bonecos.children) boneco.rotation.z = 0.025 * Math.sin(nowSec + boneco.userData.phase);
  }
  return { cabana, porta, lamp, poste, bonecos, togglePorta, isPortaAberta, portaPos, luzes: () => [poste, lamp], update };
}
