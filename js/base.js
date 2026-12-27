import { POND, CABANA, POSTE, START, ITEM_DEFS, addObstacle } from './config.js';
export { POND, CABANA, POSTE, START, ITEM_DEFS, addObstacle };
export const noLago = (x,z,pad=0) => Math.hypot(x-POND.x,z-POND.z)<POND.r+pad;
// Terreno, trilha e onde fica cada coisa. Metros; Y para cima; a fogueira fica em (0,0) e a trilha comeca em z = 128.
export const X0=-52,X1=52,Z0=-34,Z1=142,INICIO=126,CLAREIRA=8.2;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,t)=>a+(b-a)*t, suave=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function sorte(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const h=(i,j,s)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0&0xffffff)/0xffffff};
export function ruido(x,y,s=0){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);return(mix(h(i,j,s),h(i+1,j,s),u)*(1-v)+mix(h(i,j+1,s),h(i+1,j+1,s),u)*v)*2-1}
export function fbm(x,y,s=0,o=3){let r=0;for(let k=0;k<o;k++)r+=ruido(x*2**k+7.3*k,y*2**k-3.1*k,s+k)*.5**k;return r}
// a trilha: x em funcao de z; chega reta na clareira
export const trilha=z=>{const k=suave(6,30,z)*(1-.55*suave(108,126,z));return k*(8.5*Math.sin(z*.052+.6)+3.2*Math.sin(z*.137+2))+.6*(1-k)};
export const longe=(x,z)=>{if(z<4)return Math.hypot(x-trilha(4),z-4);const d=(trilha(z+.5)-trilha(z-.5));return Math.abs(x-trilha(z))/Math.sqrt(1+d*d)};
// lugares das cenas pelo caminho, sem arvore em cima
export const CENA={boneco:{x:trilha(101),z:101},vulto:{x:trilha(82)+8.5,z:80.5},fila:{z:59},deitado:{x:trilha(37)+3.4,z:36.5},poste:POSTE,casa:CABANA};
// a casa do Elias: 3,6 x 4,6 m, porta para +x. em volta dela, um anel de arvores riscadas de branco que eles nao cruzam
export const ANEL=17,naCasa=(x,z)=>Math.hypot(x-CENA.casa.x,z-CENA.casa.z)<ANEL;const noTerreno=(x,z)=>Math.hypot(x-CABANA.x,z-CABANA.z)<CABANA.safeR || (Math.abs(x-CABANA.doorX)<3 && Math.abs(z-CABANA.doorZ)<3);
export const terreno=noTerreno;export const LIVRES=[{...CENA.vulto,r:1.4},{...CENA.deitado,r:2.6},{...CENA.poste,r:3},{...CABANA,r:CABANA.safeR},{x:CABANA.doorX,z:CABANA.doorZ,r:3},{...POND,r:POND.r+1},{...START,r:3}];
function bruta(x,z){const r=Math.hypot(x,z),w=suave(5,13,r),d=longe(x,z),p=suave(2.2,.5,d)*suave(6,9,z);
  const g=1.5*fbm(x/19,z/19,3,2)+.35*fbm(x/6.5,z/6.5,9,2)*(1-.55*p),m=(.10*fbm(x/2.1,z/2.1,17,2)+.035*fbm(x/.75,z/.75,23,1))*(1-.6*p);
  return(g+m+.45*suave(8,24,r))*w+(1-w)*(.05*fbm(x/2.6,z/2.6,31,2))-.09*p}
const Z=bruta(0,0),HC=bruta(CENA.casa.x,CENA.casa.z),plana=(x,z)=>{const k=suave(8.5,3.8,Math.hypot(x-CENA.casa.x,z-CENA.casa.z));return k?mix(bruta(x,z),HC,k):bruta(x,z)};
// a altura sai de uma grade fina: o chao desenhado e o chao pisado sao o mesmo
export const PASSO=.36,NX=Math.round((X1-X0)/PASSO)+1,NZ=Math.round((Z1-Z0)/PASSO)+1,ALT=new Float32Array(NX*NZ);
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=X0+i*PASSO,z=Z0+j*PASSO,d=Math.hypot(x-POND.x,z-POND.z),k=1-suave(POND.r-1.5,POND.r+5.5,d),basin=POND.waterY-.58*(1-suave(0,POND.r,d));ALT[j*NX+i]=mix(plana(x,z)-Z,basin,k);}
export function altura(x,z){const a=clamp((x-X0)/PASSO,0,NX-1.001),b=clamp((z-Z0)/PASSO,0,NZ-1.001),i=a|0,j=b|0,u=a-i,v=b-j,k=j*NX+i;return mix(mix(ALT[k],ALT[k+1],u),mix(ALT[k+NX],ALT[k+NX+1],u),v)}
export const normal=(x,z,e=.3)=>{const a=altura(x-e,z)-altura(x+e,z),b=altura(x,z-e)-altura(x,z+e),l=Math.hypot(a,2*e,b);return[a/l,2*e/l,b/l]};

// ---------- arvores: distancia minima entre si, trilha e clareira livres
export const arvores=[];const grade=new Map(),CEL=4,chave=(x,z)=>Math.floor(x/CEL)*4096+Math.floor(z/CEL);
const poe=a=>{arvores.push(a);const k=chave(a.x,a.z);(grade.get(k)||grade.set(k,[]).get(k)).push(a)};
export function perto(x,z,r,f){const n=Math.ceil(r/CEL);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const c=grade.get(chave(x+i*CEL,z+j*CEL));if(c)for(const a of c)if((a.x-x)**2+(a.z-z)**2<r*r)f(a)}}
export function semeia(raios){const R=sorte(41);
  // na beira da trilha, dos dois lados, para fechar o caminho
  for(let z=10;z<INICIO+8;z+=3.1){for(const s of[-1,1]){if(R()<.18)continue;const d=trilha(z+.5)-trilha(z-.5),l=Math.sqrt(1+d*d),o=s*(1.75+R()*1.3);const X=trilha(z)+o/l,Q=z+(R()-.5)*1.6-o*d/l;if(noLago(X,Q,1)||noTerreno(X,Q)||LIVRES.some(l=>Math.hypot(X-l.x,Q-l.z)<l.r)||Math.abs(Q-CENA.fila.z)<1.5)continue;poe({x:X,z:Q,k:R()*raios.length|0,g:R()*6.283,e:.8+R()*.4})}}
  for(let n=0;n<26000;n++){const x=mix(X0+1,X1-1,R()),z=mix(Z0+1,Z1-1,R()),r=Math.hypot(x,z);if(noLago(x,z,1)||r<CLAREIRA+.4||longe(x,z)<1.9||LIVRES.some(l=>Math.hypot(x-l.x,z-l.z)<l.r))continue;
    if(Math.abs(z-CENA.fila.z)<1.5&&Math.abs(x-trilha(z))<26)continue;   // corredor por onde a fila passa
    // da para ver o fogo de longe por um corredor torto antes da clareira
    if(z>0&&z<22&&Math.abs(x-trilha(z))<2.4)continue;
    const dm=2.5+.8*ruido(x/7,z/7,55);let ok=true;perto(x,z,dm,()=>ok=false);if(ok){const a={x,z,k:R()*raios.length|0,g:R()*6.283,e:.78+R()*.46};if(!noTerreno(x,z))poe(a)}}
  for(const a of arvores){a.y=altura(a.x,a.z)-.06;a.r=raios[a.k]*a.e}}
// ate onde da para andar: 60 cm antes da cerca do parque
export const CERCA={x0:X0+4,x1:X1-4,z0:Z0+4,z1:Z1-6,f:.62};
// empurra um circulo para fora dos troncos e dos limites
export function colide(p,r){let bateu=null;perto(p.x,p.z,1.6,a=>{const dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz),m=a.r+r;if(d<m&&d>1e-4){bateu=a;p.x+=dx/d*(m-d);p.z+=dz/d*(m-d)}});const dx=p.x-POND.x,dz=p.z-POND.z,d=Math.hypot(dx,dz),lim=POND.r+r;if(d<lim){const k=lim/(d||1);p.x=POND.x+(d?dx*k:lim);p.z=POND.z+dz*k}p.x=clamp(p.x,CERCA.x0,CERCA.x1);p.z=clamp(p.z,CERCA.z0,CERCA.z1);return bateu}
// anda de verdade: o que o tronco tirou do passo vira passo em volta dele, para o lado que a pessoa ja ia. de frente em cheio, vai para o lado da trilha
export function passa(p,dx,dz,r){const q={x:p.x+dx,z:p.z+dz},n=Math.hypot(dx,dz);if(n<1e-6){colide(q,r);p.desvio=0;return q}
  const a=colide(q,r);if(!a){p.desvio=0;return q}
  const falta=n-((q.x-p.x)*dx+(q.z-p.z)*dz)/n;if(falta<n*.04)return q;
  const nx=q.x-a.x,nz=q.z-a.z,l=Math.hypot(nx,nz)||1,tx=-nz/l,tz=nx/l,k=(tx*dx+tz*dz)/n;
  if(!p.desvio)p.desvio=Math.abs(k)>.15?Math.sign(k):Math.sign(tx*(trilha(q.z)-q.x))||1;
  const s=Math.min(falta,n)*.85*p.desvio;q.x+=tx*s;q.z+=tz*s;colide(q,r);return q}
// tem tronco no caminho entre dois pontos?
export function tapado(ax,az,bx,bz){const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz)||1e-6;let t=false;const n=Math.ceil(L/5);for(let i=0;i<=n&&!t;i++)perto(ax+dx*i/n,az+dz*i/n,4,a=>{const u=clamp(((a.x-ax)*dx+(a.z-az)*dz)/(L*L));if(u>.02&&u<.98&&Math.hypot(ax+dx*u-a.x,az+dz*u-a.z)<a.r*.9)t=true});return t}
