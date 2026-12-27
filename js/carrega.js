// Busca arquivos. No ar, os modelos viajam dentro de PNGs (3 bytes por ponto), porque a pagina so abre para todo mundo com imagem, video, som e texto.
import * as T from 'three';
let pacote=null,feito=0,total=1;export const andamento=()=>Math.min(1,feito/total);export const espera=n=>total=n;
const pega=async u=>{for(let i=0;;i++){try{const r=await fetch(u);if(!r.ok)throw Error(u+': '+r.status);return r}catch(e){if(i>1)throw e;await new Promise(f=>setTimeout(f,600))}}};
export const tem=n=>!pacote||!!pacote[n];export async function abre(){try{const r=await fetch('dados/lista.json');if(r.ok)pacote=await r.json()}catch{}}
// abre o PNG pelos bytes, sem passar por canvas: o Brave (e o Safari privado) troca pontos de proposito quando a pagina le um canvas, e isso estragava os modelos
async function abrePng(b){const v=new DataView(b),W=v.getUint32(16),H=v.getUint32(20),ps=[];for(let o=8;o<b.byteLength;){const n=v.getUint32(o),t=v.getUint32(o+4);if(t===0x49444154)ps.push(new Uint8Array(b,o+8,n));o+=n+12}
  const r=new Uint8Array(await new Response(new Blob(ps).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),L=W*3,d=new Uint8Array(L*H);
  for(let y=0,q=0;y<H;y++){const f=r[q++],a=y*L,c=a-L;for(let x=0;x<L;x++,q++){const e=x>2?d[a+x-3]:0,u=y?d[c+x]:0;let k=0;if(f===1)k=e;else if(f===2)k=u;else if(f===3)k=e+u>>1;else if(f===4){const z=x>2&&y?d[c+x-3]:0,g=e+u-z,A=Math.abs(g-e),B=Math.abs(g-u),C=Math.abs(g-z);k=A<=B&&A<=C?e:B<=C?u:z}d[a+x]=r[q]+k}}
  return d}
export async function bytes(nome){let b;const p=pacote?.[nome];if(p){const out=new Uint8Array(p.n);let o=0;for(const d of await Promise.all(p.partes.map(async f=>abrePng(await(await pega('dados/'+f)).arrayBuffer())))){const n=Math.min(d.length,p.n-o);out.set(d.subarray(0,n),o);o+=n}b=out.buffer}else b=await(await pega('a/'+nome)).arrayBuffer();feito++;return b}
const txt=(im,cor)=>{const t=new T.Texture(im);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.minFilter=T.LinearMipmapLinearFilter;t.colorSpace=cor?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t};
const mapa=async(b,cor)=>txt(await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),cor);
export const imagem=async(u,cor=true)=>{const t=await mapa(await(await pega(u)).blob(),cor);feito++;return t};
export const som=async u=>{const b=await(await pega(u)).arrayBuffer();feito++;return b};
export const json=async u=>(await pega(u)).json();
// leitor de .glb: malhas {geo, mat, morfos} e imagens pelo nome
export async function glb(nome){const buf=await bytes(nome),dv=new DataView(buf),n=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n))),B=28+n,TA={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  const ac=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],K=TA[a.componentType],c=NC[a.type],o=B+(v.byteOffset||0)+(a.byteOffset||0),s=v.byteStride||0,z=K.BYTES_PER_ELEMENT;let x;if(s&&s!==c*z){x=new K(a.count*c);for(let q=0;q<a.count;q++)x.set(new K(buf.slice(o+q*s,o+q*s+c*z)),q*c)}else x=new K(buf.slice(o,o+a.count*c*z));return new T.BufferAttribute(x,c,!!a.normalized)};
  const im={};await Promise.all((j.images||[]).map(async(g,i)=>{const v=j.bufferViews[g.bufferView],nm=g.name||'img'+i;im[nm]=await mapa(new Blob([new Uint8Array(buf,B+(v.byteOffset||0),v.byteLength)],{type:g.mimeType}),!/_(n|orm|nor|rug)$/.test(nm))}));
  const t=x=>x&&im[j.images[j.textures[x.index].extensions?.EXT_texture_webp?.source??j.textures[x.index].source].name||''];
  const malhas={};for(const nd of j.nodes){if(nd.mesh==null)continue;const m=j.meshes[nd.mesh];malhas[nd.name||m.name]=m.primitives.map(p=>{const g=new T.BufferGeometry(),A=p.attributes;g.setAttribute('position',ac(A.POSITION));if(A.NORMAL!=null)g.setAttribute('normal',ac(A.NORMAL));if(A.TEXCOORD_0!=null)g.setAttribute('uv',ac(A.TEXCOORD_0));if(A.COLOR_0!=null)g.setAttribute('color',ac(A.COLOR_0));if(p.indices!=null)g.setIndex(ac(p.indices));
      (p.targets||[]).slice(0,3).forEach((q,i)=>g.setAttribute('m'+(i+1),ac(q.POSITION)));g.computeBoundingSphere();g.computeBoundingBox();const M=j.materials?.[p.material]||{},b=M.pbrMetallicRoughness||{};
      return{geo:g,nome:M.name,corta:M.alphaMode==='MASK',morfos:(p.targets||[]).length,mapa:t(b.baseColorTexture),rugo:t(b.metallicRoughnessTexture),norm:t(M.normalTexture),pos:nd.translation,alvos:m.extras?.targetNames}})}
  return malhas}
