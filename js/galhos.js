// Galhos feitos por conta: arbusto seco, vara, galho morto no tronco, cipo, galho caido e graveto. Tubos que afinam, com filhos.
import * as T from 'three';import {sorte} from './base.js';
class Tubo{
  constructor(s){this.p=[];this.n=[];this.u=[];this.r=[];this.i=[];this.R=sorte(s);this.pontas=[]}
  // c: pontos do eixo; r: raio em cada um; o: {pe: alarga onde entra na terra, ponta: quebra em lasca}. galho grosso ganha no, calombo e curva miuda: nunca sai liso como cano
  cano(c,r,L,o={}){this.ini??=c[0].toArray();this.fim??=c[c.length-1].toArray();const R=this.R,g=R();let q=null;if(r[0]>.0062){const n=c.length-1,C=[],Q=[],M=Math.max(2,Math.min(5,Math.round(c[0].distanceTo(c[1])/.075))),nos=[];for(let i=0;i<n*.8;i++)nos.push([R()*n*M,.16+.34*R(),R()*6.283]);
      for(let i=0;i<=n*M;i++){const k=Math.min(n-1,i/M|0),f=i/M-k,p=c[Math.max(0,k-1)],a=c[k],b=c[k+1],d=c[Math.min(n,k+2)],h=(x,y,z,w)=>.5*(2*y+(z-x)*f+(2*x-5*y+4*z-w)*f*f+(3*y-x-3*z+w)*f*f*f),v=new T.Vector3(h(p.x,a.x,b.x,d.x),h(p.y,a.y,b.y,d.y),h(p.z,a.z,b.z,d.z)),e=r[k]+(r[k+1]-r[k])*f;if(i&&i<n*M){v.x+=(R()-.5)*e*.55;v.y+=(R()-.5)*e*.4;v.z+=(R()-.5)*e*.55}C.push(v);Q.push(e*(1+(o.pe?.75*Math.exp(-i*.9):0)))}
      c=C;r=Q;L=r[0]>.02?10:r[0]>.011?8:6;q=(i,a)=>{let k=1+.11*Math.sin(a*2+i*1.3+g*9)+.07*Math.sin(a*3-i*2.1+g*31);for(const[p,h,b]of nos){const d=i-p;if(Math.abs(d)<2)k+=h*Math.exp(-d*d*1.6)*(.45+.55*Math.cos(a-b))}return k}}
    const O=this.p.length/3,n=c.length,x=new T.Vector3(),y=new T.Vector3(),d=new T.Vector3(),I=[];let v=0;
    for(let i=0;i<n;i++){d.subVectors(c[Math.min(n-1,i+1)],c[Math.max(0,i-1)]).normalize();x.set(0,0,1);if(Math.abs(d.z)>.8)x.set(1,0,0);x.cross(d).normalize();y.crossVectors(d,x);if(i)v+=c[i].distanceTo(c[i-1]);
      for(let k=0;k<=L;k++){const a=k%L/L*6.2832,C=Math.cos(a),S=Math.sin(a),N=[x.x*C+y.x*S,x.y*C+y.y*S,x.z*C+y.z*S],e=r[i]*(q?q(i,a):1),s=q&&i===n-1?r[i]*(1.2+2.6*Math.abs(Math.sin(k%L*2.4+g*9))):0;this.p.push(c[i].x+N[0]*e+d.x*s,c[i].y+N[1]*e+d.y*s,c[i].z+N[2]*e+d.z*s);this.n.push(...N);this.u.push(k/L*Math.max(.12,r[0]*6.3)+g,v*.9);this.r.push(r[i])}}
    for(let i=0;i<n-1;i++)for(let k=0;k<L;k++){const a=O+i*(L+1)+k,b=a+L+1;I.push(a,a+1,b,a+1,b+1,b)}
    if(q)for(const[i,m]of[[0,-1],[n-1,1]]){const t=this.p.length/3;d.subVectors(c[Math.min(n-1,i+1)],c[Math.max(0,i-1)]).normalize();this.p.push(c[i].x+d.x*r[i]*m*.3,c[i].y+d.y*r[i]*m*.3,c[i].z+d.z*r[i]*m*.3);this.n.push(d.x*m,d.y*m,d.z*m);this.u.push(g,v*.9);this.r.push(r[i]);for(let k=0;k<L;k++){const a=O+i*(L+1)+k;m>0?I.push(a,a+1,t):I.push(a+1,a,t)}}   // ponta fechada
    this.i.push([r[0],I])}
  // cresce de p na direcao d; ex: puxa para cima (+) ou para baixo (-); f: filhos por nivel
  cresce(p,d,len,r,niv,{ex=.12,torto=.22,filhos=[5,4,3],seg=6,abre=[.6,1.15],de=.25,pe=0}={}){const R=this.R,c=[p.clone()],q=[r],D=d.clone().normalize(),P=p.clone(),n=Math.max(3,Math.round(seg*(niv?1:.7))),s=len/n;
    for(let i=1;i<=n;i++){D.x+=(R()-.5)*torto*2;D.z+=(R()-.5)*torto*2;D.y+=(R()-.5)*torto*1.4+ex*(i/n);D.normalize();P.addScaledVector(D,s);c.push(P.clone());q.push(Math.max(Math.min(r,.00125),r*Math.max(.18,1-.82*(i/n)**1.15)))}
    this.cano(c,q,r>.005?4:3,{pe});if(!niv||q[n]<.0022)this.pontas.push([c[n],D.clone(),r]);if(!niv)return c;
    const m=filhos[Math.min(filhos.length-1,3-niv)]||3,k=Math.max(1,Math.round(m*(.6+.8*R())));
    for(let j=0;j<k;j++){const t=de+(1-de)*(j+R())/k,f=Math.min(n-1,t*n|0),b=t*n-f,o=c[f].clone().lerp(c[f+1],b),e=c[f+1].clone().sub(c[f]).normalize(),a=R()*6.2832,x=new T.Vector3(0,0,1).cross(e).normalize(),y=new T.Vector3().crossVectors(e,x),an=abre[0]+(abre[1]-abre[0])*R();
      e.multiplyScalar(Math.cos(an)).addScaledVector(x,Math.sin(an)*Math.cos(a)).addScaledVector(y,Math.sin(an)*Math.sin(a));const rr=Math.max(.0015,(q[f]*(1-b)+q[f+1]*b)*(.45+.25*R()));this.cresce(o,e,len*(.30+.32*R())*(1-.45*t),rr,niv-1,{ex,torto,filhos,seg,abre,de:.2})}
    return c}
  geo(){const g=new T.BufferGeometry(),F=(a,n)=>new T.Float32BufferAttribute(a,n);g.setAttribute('position',F(this.p,3));g.setAttribute('normal',F(this.n,3));g.setAttribute('uv',F(this.u,2));g.setAttribute('raio',F(this.r,1));this.i.sort((a,b)=>b[0]-a[0]);g.setIndex(this.i.flatMap(q=>q[1]));g.computeBoundingSphere();g.computeBoundingBox();return g}
  // de longe: so os galhos mais grossos da mesma planta
  longe(g,k){let c=0;const lim=g.index.count*k;this.corte=9;for(const[r,I]of this.i){c+=I.length;if(c>lim)break;this.corte=r}const l=new T.BufferGeometry();for(const n in g.attributes)l.setAttribute(n,g.attributes[n]);l.setIndex([...g.index.array].slice(0,Math.round(g.index.count/6*k)*6));l.boundingSphere=g.boundingSphere;l.boundingBox=g.boundingBox;return l}
  // folhas secas que nao cairam, penduradas nas pontas
  folhas(atlas,chance,min=0){const p=[],n=[],u=[],I=[],R=sorte(99),q=new T.Quaternion(),v=new T.Vector3(),e=new T.Euler();for(const[c,,r]of this.pontas){const w=R(),l=R(),m=R();if(w>chance||(min&&r<=min))continue;const f=atlas[l*atlas.length|0],s=.65+m*.5,o=p.length/3;q.setFromEuler(e.set(1.1+l*7%1*1.1,m*37%6.28,(l*13%1-.5)*1.4,'YXZ'));
      for(let j=0;j<=2;j++)for(let i=0;i<=2;i++){const x=(i/2-.5)*f.m[0]*s,z=j/2*f.m[1]*s;v.set(x,Math.abs(i-1)*.3*f.m[0]*s+.012*Math.sin(j*2.),z).applyQuaternion(q).add(c);p.push(v.x,v.y,v.z);v.set((1-i)*.7,1,0).applyQuaternion(q);n.push(v.x,v.y,v.z);u.push(f.uv[0]+(f.uv[2]-f.uv[0])*i/2,f.uv[1]+(f.uv[3]-f.uv[1])*(1-j/2))}
      for(let j=0;j<2;j++)for(let i=0;i<2;i++){const a=o+j*3+i;I.push(a,a+3,a+1,a+1,a+3,a+4)}}
    if(!I.length)return null;const g=new T.BufferGeometry(),F=(a,k)=>new T.Float32BufferAttribute(a,k);g.setAttribute('position',F(p,3));g.setAttribute('normal',F(n,3));g.setAttribute('uv',F(u,2));g.setIndex(I);g.computeBoundingSphere();g.computeBoundingBox();return g}}
const V=(x,y,z)=>new T.Vector3(x,y,z);
export function faz(tipo,s){const t=new Tubo(s*977+tipo.length*31),R=t.R;
  if(tipo==='seco'){const n=5+R()*4|0;for(let i=0;i<n;i++){const a=i/n*6.283+R(),b=.35+R()*.55;t.cresce(V(Math.cos(a)*.05,-.13,Math.sin(a)*.05),V(Math.cos(a)*b,1,Math.sin(a)*b),.7+R()*1.1,.0045+R()*.006,2,{ex:-.04,torto:.24,filhos:[0,6,4],seg:7})}}
  if(tipo==='vara'){t.cresce(V(0,-.22,0),V((R()-.5)*.35,1,(R()-.5)*.35),2.5+R()*2.2,.011+R()*.013,3,{pe:1,ex:.05,torto:.085,filhos:[10,4,3],seg:12,abre:[.6,1.1],de:.28})}
  if(tipo==='morto'){t.cresce(V(0,0,0),V(1,.15+R()*.5,(R()-.5)*.3),.6+R()*1.3,.011+R()*.016,2,{ex:-.05,torto:.28,filhos:[0,4,3],seg:7,abre:[.5,1.2],de:.35})}
  // nasce com pe grosso, afina, e guarda umas poucas folhas mortas
  if(tipo==='muda'){t.cresce(V(0,-.16,0),V((R()-.5)*.5,1,(R()-.5)*.5),1.35+R()*1.3,.0066+R()*.006,2,{pe:1,ex:.03,torto:.15,filhos:[0,8,4],seg:10,abre:[.6,1.15],de:.22})}
  // o cipo sai de dentro do tronco la em cima e entra na terra: rente ao tronco, ou aberto como corda frouxa
  if(tipo==='cipo'){const c=[],r=[],H=4.7+R()*.5,f=.4+R()*1.1,b=R()*6,w=.008+R()*.007,n=34,longe=R()<.45;for(let i=0;i<=n;i++){const q=i/n,y=longe?-.55+(H+.55)*(1-q)**1.75:H-(H+.45)*q,s=Math.min(1,q*9,(1-q)*14);c.push(V((longe?1.9*q**1.2:.16*Math.sin(q*3.1416))-.42*Math.max(0,1-q*9)+s*(.09*Math.sin(y*f*2+b)+.035*Math.sin(y*7.3)),y,s*(.09*Math.cos(y*f*1.7+b)+.03*Math.sin(y*6.1+2))));r.push(w*(.62+.38*q)*(1+.18*Math.sin(i*2.3+b)))}t.cano(c,r,6);for(let i=5;i<n-3;i+=2)if(R()<.6)t.cresce(c[i],V(R()-.5,-.6,R()-.5),.12+R()*.3,w*.35,0,{ex:-.3})}
  if(tipo==='caido'){t.cresce(V(-1.6,.02,0),V(1,.05,0),3.2+R()*1.4,.034+R()*.02,3,{ex:.0,torto:.10,filhos:[8,5,3],seg:9,abre:[.5,1.1],de:.2})}
  if(tipo==='graveto'){t.cresce(V(-.16,.006,0),V(1,0,(R()-.5)*.3),.22+R()*.26,.0022+R()*.0026,1,{ex:0,torto:.16,filhos:[0,0,2],seg:5});for(let i=1;i<t.p.length;i+=3)t.p[i]=Math.abs(t.p[i])*.35+.004}
  return t}
// pedaco de galho entre dois pontos (boneco, corda): torto, com no e ponta quebrada
export function pau(t,a,b,r,torto=.03){const n=5,c=[],q=[],R=t.R,l=a.distanceTo(b),x=R()*6;for(let i=0;i<=n;i++){const k=i/n,p=a.clone().lerp(b,k);p.x+=Math.sin(k*3.1)*l*torto*Math.cos(x);p.z+=Math.sin(k*3.1)*l*torto*Math.sin(x);p.y+=Math.sin(k*6.2)*l*torto*.3;c.push(p);q.push(r*(1.12-.45*k))}t.cano(c,q,5)}
export {Tubo};
// divide so as arestas compridas perto do chao, sem abrir fresta na emenda da textura
export function afina(g,alvo,yMax){const A=['position','normal','uv','color'].filter(n=>g.attributes[n]),d=Object.fromEntries(A.map(n=>{const a=g.attributes[n],k=a.itemSize,o=[];for(let i=0;i<a.count;i++)for(let c=0;c<k;c++)o.push(a.getComponent(i,c));return[n,{k,o}]})),P=d.position.o,N=d.normal.o;let I=[...g.index.array];
  for(let v=0;v<4;v++){const m=new Map(),J=[];let fez=0;const meio=(a,b)=>{const L=Math.hypot(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2]),y=Math.min(P[a*3+1],P[b*3+1]);if(L<(y>2.6?alvo*2.2:alvo)||y>yMax)return-1;const h=a<b?a*1e6+b:b*1e6+a;let i=m.get(h);if(i===undefined){i=P.length/3;m.set(h,i);for(const n of A){const{k,o}=d[n];for(let c=0;c<k;c++)o.push((o[a*k+c]+o[b*k+c])/2)}
        if(N[a*3]*N[b*3]+N[a*3+1]*N[b*3+1]+N[a*3+2]*N[b*3+2]>.75)for(const e of[a,b]){const z=(P[i*3]-P[e*3])*N[e*3]+(P[i*3+1]-P[e*3+1])*N[e*3+1]+(P[i*3+2]-P[e*3+2])*N[e*3+2];for(let c=0;c<3;c++)d.position.o[i*3+c]-=.25*z*N[e*3+c]}fez++}return i};
    for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],x=meio(a,b),y=meio(b,c),z=meio(c,a),q=(x>=0)+(y>=0)*2+(z>=0)*4;
      if(!q)J.push(a,b,c);else if(q===7)J.push(a,x,z,x,b,y,z,y,c,x,y,z);else if(q===1)J.push(a,x,c,x,b,c);else if(q===2)J.push(a,b,y,a,y,c);else if(q===4)J.push(a,b,z,z,b,c);else if(q===3)J.push(x,b,y,a,x,y,a,y,c);else if(q===6)J.push(y,c,z,a,b,y,a,y,z);else J.push(a,x,z,x,b,c,x,c,z)}
    I=J;if(!fez)break}
  const o=new T.BufferGeometry();for(const n of A)o.setAttribute(n,new T.Float32BufferAttribute(d[n].o,d[n].k));o.setIndex(I);o.computeBoundingSphere();o.computeBoundingBox();return o}
// 1 no tronco, 0 no toco de galho: o sulco so entra onde ha madeira para isso
export function grossura(g){const p=g.attributes.position,N=g.attributes.normal,I=g.index.array,n=p.count,A=new Float32Array(n),f=new Map(),o=new Float32Array(n),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let t=0;t<I.length;t+=3){a.fromBufferAttribute(p,I[t]);b.fromBufferAttribute(p,I[t+1]).sub(a);c.fromBufferAttribute(p,I[t+2]).sub(a);const s=b.cross(c).length();A[I[t]]+=s;A[I[t+1]]+=s;A[I[t+2]]+=s}   // pesa pela area: toco cheio de pontos nao engana o meio
  const med=(v,q)=>{const l=v.map(i=>[q(i),A[i]]).sort((x,y)=>x[0]-y[0]);let s=l.reduce((k,e)=>k+e[1],0)/2;for(const[x,w]of l)if((s-=w)<=0)return x;return 0};
  for(let i=0;i<n;i++){const k=Math.floor(p.getY(i)/.5);(f.get(k)||f.set(k,[]).get(k)).push(i)}
  for(const v of f.values()){const x=med(v,i=>p.getX(i)),z=med(v,i=>p.getZ(i)),d=i=>Math.hypot(p.getX(i)-x,p.getZ(i)-z),m=med(v,d);for(const i of v){const q=d(i),al=(N.getX(i)*(p.getX(i)-x)+N.getZ(i)*(p.getZ(i)-z))/(q+1e-5),c=t=>Math.min(1,Math.max(0,t));o[i]=p.getY(i)<.7?1:c((1.6-q/m)/.35)*c((al-.35)/.35)}}
  g.setAttribute('grosso',new T.BufferAttribute(o,1));return g}
