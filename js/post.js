import * as THREE from 'three';

function halton(i, base) {
  let f = 1;
  let r = 0;
  let n = i;
  while (n > 0) {
    f /= base;
    r += f * (n % base);
    n = (n / base) | 0;
  }
  return r;
}

const VS = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const TAA_FS = `
precision highp float;
uniform sampler2D uCur;
uniform sampler2D uHist;
uniform vec2 uTexel;
uniform float uBlend;
varying vec2 vUv;
vec3 toYCoCg(vec3 c) {
  return vec3(dot(c, vec3(0.25, 0.5, 0.25)), c.r - c.b, c.g - (c.r + c.b) * 0.5);
}
vec3 toRgb(vec3 c) {
  float t = c.x - c.z * 0.5;
  return vec3(t + c.y * 0.5, c.x + c.z * 0.5, t - c.y * 0.5);
}
void main() {
  vec3 c = toYCoCg(texture2D(uCur, vUv).rgb);
  vec3 mn = c;
  vec3 mx = c;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec3 s = toYCoCg(texture2D(uCur, vUv + vec2(float(x), float(y)) * uTexel).rgb);
      mn = min(mn, s);
      mx = max(mx, s);
    }
  }
  vec3 h = clamp(toYCoCg(texture2D(uHist, vUv).rgb), mn, mx);
  gl_FragColor = vec4(max(toRgb(mix(c, h, uBlend)), 0.0), 1.0);
}`;

const FXAA_FS = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform vec2 uResolution;
varying vec2 vUv;
#define FXAA_SPAN_MAX 8.0
#define FXAA_REDUCE_MUL (1.0/8.0)
#define FXAA_REDUCE_MIN (1.0/128.0)
void main() {
  vec2 uv = vUv;
  vec3 rgbNW = texture2D(uTex, uv + vec2(-1.0, -1.0) * uTexel).rgb;
  vec3 rgbNE = texture2D(uTex, uv + vec2(1.0, -1.0) * uTexel).rgb;
  vec3 rgbSW = texture2D(uTex, uv + vec2(-1.0, 1.0) * uTexel).rgb;
  vec3 rgbSE = texture2D(uTex, uv + vec2(1.0, 1.0) * uTexel).rgb;
  vec3 rgbM = texture2D(uTex, uv).rgb;
  vec3 luma = vec3(0.299, 0.587, 0.114);
  float lNW = dot(rgbNW, luma);
  float lNE = dot(rgbNE, luma);
  float lSW = dot(rgbSW, luma);
  float lSE = dot(rgbSE, luma);
  float lM = dot(rgbM, luma);
  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
  float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
  if (lMax - lMin < max(0.0312, lMax * 0.125)) {
    gl_FragColor = vec4(rgbM, 1.0);
    return;
  }
  vec2 dir;
  dir.x = -((lNW + lNE) - (lSW + lSE));
  dir.y = ((lNW + lSW) - (lNE + lSE));
  float dirReduce = max((lNW + lNE + lSW + lSE) * (0.25 * FXAA_REDUCE_MUL), FXAA_REDUCE_MIN);
  float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
  dir = min(vec2(FXAA_SPAN_MAX), max(vec2(-FXAA_SPAN_MAX), dir * rcpDirMin)) * uTexel;
  vec3 result =
    (texture2D(uTex, uv + dir * (1.0/3.0 - 0.5)).rgb +
     texture2D(uTex, uv + dir * (2.0/3.0 - 0.5)).rgb) * 0.5;
  float lResult = dot(result, luma);
  if (lResult < lMin || lResult > lMax) {
    result =
      (texture2D(uTex, uv + dir * -0.5).rgb +
       texture2D(uTex, uv + dir * 0.5).rgb) * 0.5;
  }
  gl_FragColor = vec4(mix(rgbM, result, 0.55), 1.0);
}`;

const BLUR_FS = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uDir;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb * 0.227;
  c += texture2D(uTex, vUv + uDir * uTexel * 1.384615).rgb * 0.316;
  c += texture2D(uTex, vUv - uDir * uTexel * 1.384615).rgb * 0.316;
  c += texture2D(uTex, vUv + uDir * uTexel * 3.230769).rgb * 0.070;
  c += texture2D(uTex, vUv - uDir * uTexel * 3.230769).rgb * 0.070;
  gl_FragColor = vec4(c, 1.0);
}`;

const BLOOM_THRESH_FS = `
precision highp float;
uniform sampler2D uTex;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb;
  float br = max(c.r, max(c.g, c.b));
  float t = smoothstep(1.0, 2.0, br);
  gl_FragColor = vec4(c * t * t, 1.0);
}`;

const COMPOSE_FS = `
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uResolution;
uniform float uTime;
uniform float uPerigo;
uniform float uSusto;
uniform float uFalha;
uniform float uZoom;
uniform float uFx;
varying vec2 vUv;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 acesFilm(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 linearToSrgb(vec3 c) {
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
void main() {
  vec2 uv = vUv;
  vec2 center = uv - 0.5;
  float r = length(center * vec2(1.0, uResolution.y / max(uResolution.x, 1.0))) * 2.0;
  float fx = clamp(uFx, 0.0, 1.0);
  vec2 ca = center * smoothstep(0.75, 1.25, r) * 0.0007 * fx;
  vec3 col = vec3(texture2D(uScene, uv - ca).r, texture2D(uScene, uv).g,
                  texture2D(uScene, uv + ca).b);
  col += texture2D(uBloom, uv).rgb * 0.035;
  col *= 1.0 - 0.12 * pow(min(r, 1.2), 2.4) * fx;
  col = linearToSrgb(acesFilm(max(col, 0.0)));

  float tick = floor(uTime * 27.0);
  vec2 pixel = floor(gl_FragCoord.xy);
  vec2 seed = vec2(tick * 17.13, tick * 39.17);
  float n = hash(pixel + seed) + hash(pixel + seed + 91.7) - 1.0;
  float nr = hash(pixel + seed + 37.1) - 0.5;
  float nb = hash(pixel + seed + 73.9) - 0.5;
  float shadow = 1.0 - smoothstep(0.04, 0.65, lum(col));
  float amount = (0.0015 + 0.007 * shadow) * fx;
  col += (vec3(n) + vec3(nr, 0.0, nb) * 0.22) * amount;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function rtPars() {
  return {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
  };
}

export function createPost(renderer, scene, camera) {
  const jit = [];
  for (let i = 1; i <= 8; i++) jit.push([halton(i, 2) - 0.5, halton(i, 3) - 0.5]);

  const fsScene = new THREE.Scene();
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const copyMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copyMat);
  fsScene.add(quad);

  const u2 = () => new THREE.Vector2();
  const texel = u2();
  const res = u2();

  const matTaa = new THREE.ShaderMaterial({
    uniforms: {
      uCur: { value: null },
      uHist: { value: null },
      uTexel: { value: texel },
      uBlend: { value: 0.9 },
    },
    vertexShader: VS,
    fragmentShader: TAA_FS,
    depthTest: false,
    depthWrite: false,
  });
  const matFxaa = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: null }, uTexel: { value: texel }, uResolution: { value: res } },
    vertexShader: VS,
    fragmentShader: FXAA_FS,
    depthTest: false,
    depthWrite: false,
  });
  const matBlur = new THREE.ShaderMaterial({
    uniforms: {
      uTex: { value: null },
      uDir: { value: new THREE.Vector2(1, 0) },
      uTexel: { value: u2() },
    },
    vertexShader: VS,
    fragmentShader: BLUR_FS,
    depthTest: false,
    depthWrite: false,
  });
  const matBloomTh = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: null } },
    vertexShader: VS,
    fragmentShader: BLOOM_THRESH_FS,
    depthTest: false,
    depthWrite: false,
  });
  const matCompose = new THREE.ShaderMaterial({
    uniforms: {
      uScene: { value: null },
      uBloom: { value: null },
      uResolution: { value: res },
      uTime: { value: 0 },
      uPerigo: { value: 0 },
      uSusto: { value: 0 },
      uFalha: { value: 0 },
      uZoom: { value: 1 },
      uFx: { value: 1 },
    },
    vertexShader: VS,
    fragmentShader: COMPOSE_FS,
    depthTest: false,
    depthWrite: false,
  });

  let w = 4;
  let h = 4;
  let bw = 4;
  let bh = 4;
  let rtScene;
  let rtHist;
  let rtTaa;
  let rtFxaa;
  let rtBloom0;
  let rtBloom1;
  let rtBloom2;
  let frame = 0;
  let histOk = false;
  const prevQ = new THREE.Quaternion();
  const currentQ = new THREE.Quaternion();
  const prevPos = new THREE.Vector3();
  const currentPos = new THREE.Vector3();

  function disposeRT(rt) {
    rt?.dispose();
  }

  function alloc() {
    disposeRT(rtScene);
    disposeRT(rtHist);
    disposeRT(rtTaa);
    disposeRT(rtFxaa);
    disposeRT(rtBloom0);
    disposeRT(rtBloom1);
    disposeRT(rtBloom2);
    const color = rtPars();
    rtScene = new THREE.WebGLRenderTarget(w, h, color);
    const nocolor = { ...color, depthBuffer: false };
    rtHist = new THREE.WebGLRenderTarget(w, h, nocolor);
    rtTaa = new THREE.WebGLRenderTarget(w, h, nocolor);
    rtFxaa = new THREE.WebGLRenderTarget(w, h, nocolor);
    rtBloom0 = new THREE.WebGLRenderTarget(bw, bh, nocolor);
    rtBloom1 = new THREE.WebGLRenderTarget(bw, bh, nocolor);
    rtBloom2 = new THREE.WebGLRenderTarget(bw, bh, nocolor);
    texel.set(1 / w, 1 / h);
    res.set(w, h);
    matBlur.uniforms.uTexel.value.set(1 / bw, 1 / bh);
  }

  function blit(mat, target) {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(fsScene, fsCam);
  }

  function resize(width, height) {
    w = Math.max(4, width | 0);
    h = Math.max(4, height | 0);
    bw = Math.max(4, (w / 4) | 0);
    bh = Math.max(4, (h / 4) | 0);
    alloc();
    histOk = false;
  }

  function reset() {
    histOk = false;
    frame = 0;
    camera.getWorldQuaternion(prevQ);
    camera.getWorldPosition(prevPos);
  }

  function render(dt, nowSec, opts = {}) {
    const perigo = opts.perigo ?? 0;
    const susto = opts.susto ?? 0;
    const falha = opts.falha ?? 0;
    const zoom = opts.zoom ?? 1;
    const fx = opts.fx !== false ? 1 : 0;

    camera.getWorldQuaternion(currentQ);
    camera.getWorldPosition(currentPos);
    const spin = prevQ.angleTo(currentQ);
    const movement = prevPos.distanceTo(currentPos);
    const motion = Math.max(spin / 0.025, movement / 0.08);
    prevQ.copy(currentQ);
    prevPos.copy(currentPos);

    const j = jit[frame++ % 8];
    camera.setViewOffset(w, h, j[0] * 0.7, j[1] * 0.7, w, h);
    camera.updateProjectionMatrix();

    const prevTM = renderer.toneMapping;
    const prevCS = renderer.outputColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    renderer.setRenderTarget(rtScene);
    renderer.clear();
    renderer.render(scene, camera);

    camera.clearViewOffset();
    camera.updateProjectionMatrix();

    const blend = histOk ? 0.82 * Math.max(0, 1 - motion) : 0.0;
    matTaa.uniforms.uCur.value = rtScene.texture;
    matTaa.uniforms.uHist.value = rtHist.texture;
    matTaa.uniforms.uBlend.value = blend;
    blit(matTaa, rtTaa);
    copyMat.map = rtTaa.texture;
    quad.material = copyMat;
    renderer.setRenderTarget(rtHist);
    renderer.render(fsScene, fsCam);
    histOk = true;

    matFxaa.uniforms.uTex.value = rtTaa.texture;
    blit(matFxaa, rtFxaa);

    matBloomTh.uniforms.uTex.value = rtFxaa.texture;
    blit(matBloomTh, rtBloom0);
    matBlur.uniforms.uTex.value = rtBloom0.texture;
    matBlur.uniforms.uDir.value.set(1, 0);
    blit(matBlur, rtBloom1);
    matBlur.uniforms.uTex.value = rtBloom1.texture;
    matBlur.uniforms.uDir.value.set(0, 1);
    blit(matBlur, rtBloom2);

    matCompose.uniforms.uScene.value = rtFxaa.texture;
    matCompose.uniforms.uBloom.value = rtBloom2.texture;
    matCompose.uniforms.uTime.value = nowSec;
    matCompose.uniforms.uPerigo.value = perigo;
    matCompose.uniforms.uSusto.value = susto;
    matCompose.uniforms.uFalha.value = falha;
    matCompose.uniforms.uZoom.value = zoom;
    matCompose.uniforms.uFx.value = fx;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    blit(matCompose, null);

    renderer.toneMapping = prevTM;
    renderer.outputColorSpace = prevCS;
  }

  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  resize(size.x, size.y);
  reset();

  return { resize, reset, render };
}