// A floresta: chao, troncos, plantas e o tapete de folhas soltas que acompanha quem anda.
import * as T from 'three';
import * as B from './base.js';import {material,solo,LAMA_} from './render.js';import {faz,afina,grossura} from './galhos.js';import {glb,imagem,json} from './carrega.js';
const U=v=>({value:v}),LEVE=matchMedia('(pointer:coarse)').matches;
export class Mata{
  constructor(cena){this.cena=cena;this.grupos=[];this.f=new T.Frustum();this.v=new T.Matrix4();this.s=new T.Sphere()}
  async monta(){
    const tx=async(n,r=true)=>({mapa:await imagem(`a/tex/${n}_cor.webp`),norm:await imagem(`a/tex/${n}_nor.webp`,false),rugo:r?await imagem(`a/tex/${n}_rug.webp`,false):null});
    const nomes=['bark_willow_02','bark_brown_02','jolcham_oak_bark_01','dry_decay_leaves','leaves_forest_ground'];
    const[t,troncos,mato,fc,fj]=await Promise.all([Promise.all(nomes.map(n=>tx(n))),glb('troncos.glb'),glb('mato.glb'),imagem('a/tex/folhas_cor.webp'),json('a/tex/folhas.json')]);
    const cas=this.cas=Object.fromEntries(nomes.map((n,i)=>[n,t[i]]));
    for(const n of nomes.slice(0,3))for(const q of Object.values(cas[n]))q.anisotropy=3;
    // ---- troncos: raio medido a 1,2 m do chao
    const K=[1,2,3,4,5,6,7,8].map(i=>troncos['tronco_'+i][0]),raios=K.map(k=>{const p=k.geo.attributes.position;let s=0,n=0,cx=0,cz=0;const q=[];for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>.8&&y<1.6){const x=p.getX(i),z=p.getZ(i);if(Math.hypot(x,z)<1){q.push([x,z]);cx+=x;cz+=z}}}cx/=q.length;cz/=q.length;for(const[x,z]of q){s+=Math.hypot(x-cx,z-cz);n++}return s/n});
    B.semeia(raios);this.raios=raios;this.K=K;
    const mc=Object.fromEntries(nomes.slice(0,3).map(n=>[n,material({...cas[n],tinta:{bark_willow_02:[.385,.305,.232],bark_brown_02:[.55,.445,.355],jolcham_oak_bark_01:[.47,.355,.262]}[n],fnor:1.35,rug:.95,cores:1,risca:1,fundura:{bark_willow_02:.75,bark_brown_02:1.15,jolcham_oak_bark_01:1}[n],corpo:`float D=distance(vW,olho),pe=smoothstep(6.,1.2,D),me=smoothstep(26.,12.,D),va=fract(vK*7.3),vb=fract(vK*3.7+.2);
 {float mi=smoothstep(.42,.58,texture(ruido3,vW*vec3(.37,.21,.37)+vK).r);vec2 v=vU*vec2(-.71,.67)+.37;k=mix(k,texture(mapa,v).rgb*tinta*vC,mi);R=mix(R,texture(rugo,v),mi);}   // duas escalas alternadas: nao se ve a mesma mancha repetir
 k*=mix(1.,R.r*1.25,.92);k*=.62+.62*texture(ruido3,vW*vec3(.55,.20,.55)).r;k*=mix(.62,1.18,va);k=mix(k,vec3(dot(k,vec3(.3,.6,.1)))*mix(vec3(1.28,.95,.64),vec3(1.14,.98,.78),vb),.30);
 {float h0=casca(vW);k*=mix(1.,.16+.98*smoothstep(.02,.62,h0),mix(.45,1.,me)*min(fundura,1.));if(D<16.){const float e=.013;vec3 g=(vec3(casca(vW+vec3(e,0.,0.)),casca(vW+vec3(0.,e*3.,0.)),casca(vW+vec3(0.,0.,e)))-h0)/vec3(e,e*3.,e)*FUNDO*1.15*smoothstep(16.,10.,D);N=normalize(N-(g-dot(g,N)*N));}}
 if(pe>0.){vec2 v=vU*3.7+.31;vec3 t2=texture(norm,v).xyz*2.-1.;t2.xy*=.95*pe;N=relevo(N,vW,vU,t2);vec4 R2=texture(rugo,v);k*=mix(1.,.55+.60*R2.b+.18*R2.r,pe*.85);float mi=texture(ruido3,vW*vec3(47.,31.,47.)).r;k*=1.+(mi-.5)*.4*pe;}
 if(vH<5.5&&D<26.){float a=texture(ruido3,vW*vec3(.9,.42,.9)+2.).r,b=texture(ruido3,vW*vec3(5.3,4.1,5.3)).r,c=texture(ruido3,vW*vec3(2.2,1.6,2.2)+.6).r,fn=texture(ruido3,vW*37.).r;
  // musgo: de um lado do tronco e no pe; liquen: manchas claras
  float mu=smoothstep(.50,.66,a*.62+b*.30+.16*dot(normalize(vN).xz,vec2(.55,-.83))+.20*smoothstep(1.1,.0,vH)-.10+.10*(vb-.5))*smoothstep(3.6,1.6,vH);k=mix(k,mix(vec3(.018,.024,.007),vec3(.060,.068,.022),fn*b*1.7),mu*.88);r=mix(r,1.,mu);
  float li=smoothstep(.60,.66,c*.6+b*.4+.05*(fn-.5))*(1.-mu)*step(.55,va);k=mix(k,vec3(.15,.152,.125)*(.5+.7*fn),li*.55);
  // terra e folha molhada subindo no pe: some a linha reta com o chao
  float te=smoothstep(.30,-.02,vH-.40*(b-.5)-.26*(a-.5));k=mix(k,k*vec3(.50,.40,.30)+vec3(.012,.008,.005)*fn,te*.92);}
 if(D<18.){float um=smoothstep(.50,.70,texture(ruido3,vW*vec3(.8,.11,.8)+3.).r)*smoothstep(18.,12.,D);k*=1.-.42*um;r=mix(r,.30+.4*R.b,um*.85);}
 if(vR>-90.){float hh=vW.y-vR,a=texture(ruido3,vW*vec3(3.1,.55,3.1)).r,b=texture(ruido3,vW*vec3(9.,2.6,9.)).r,g=texture(ruido3,vW*21.).r;float m=smoothstep(1.62,1.56,hh+.16*(b-.5))*smoothstep(1.30-.42*smoothstep(.52,.74,a),1.36,hh+.10*(b-.5));m*=smoothstep(.20,.46,b*.6+g*.4);k=mix(k,vec3(.33,.315,.265)*(.7+.6*b),m*.90);}`})]));
    mc.chinese_hackberry_bark=mc.bark_brown_02;
    K.forEach((k,i)=>{const G=LEVE?k.geo:afina(k.geo,.050,2.9),L=troncos[`tronco_${i+1}_L`][0],it=B.arvores.filter(a=>a.k===i).map(a=>({x:a.x,y:a.y,z:a.z,g:a.g,e:a.e}));this.grupo(grossura(G),mc[k.nome],it,{r:9,cy:8,ate:LEVE?15:5.6,h:0,ord:-3});if(!LEVE)this.grupo(grossura(k.geo),mc[k.nome],it,{r:9,cy:8,de:5.6,ate:15,ord:-2});this.grupo(grossura(L.geo),mc[L.nome],it,{r:9,cy:8,de:15,ate:70,ord:1})});
    // ---- plantas
    const R=B.sorte(97),lista={},bota=(k,x,z,e,af=.02,g=R()*6.283,inc=0)=>{if(!B.noLago(x,z)&&!B.terreno(x,z))(lista[k]||(lista[k]=[])).push({x,y:B.altura(x,z)-af,z,g,e,inc})};
    const espalha=(n,ks,peso,e0,e1,af,larg=34)=>{for(let i=0;i<n;i++){const z=B.mix(-26,136,R()),x=(z>4?B.trilha(z):0)+(R()*2-1)*larg*(.25+.75*R());if(Math.abs(x)>50||B.LIVRES.some(l=>Math.hypot(x-l.x,z-l.z)<l.r))continue;const r=Math.hypot(x,z),d=B.longe(x,z);if(R()>peso(x,z,r,d))continue;let ok=true;B.perto(x,z,.75,a=>{if(Math.hypot(a.x-x,a.z-z)<a.r+.12)ok=false});if(ok&&!B.terreno(x,z))bota(ks[R()*ks.length|0],x,z,B.mix(e0,e1,R()),af)}};
    const fora=(r0,d0)=>(x,z,r,d)=>r>r0&&d>d0?1:0,manchas=(r0,d0,f,s)=>(x,z,r,d)=>r>r0&&d>d0?B.clamp(1.6*B.fbm(x/f,z/f,s,2)+.2,0,.9):0;
    espalha(5200,['samambaia_1','samambaia_2','samambaia_3','samambaia_4','samambaia_5'],manchas(9,1.1,4,91),.8,1.6,.03);
    espalha(3000,['muda_1','muda_2','muda_3','muda_4','muda_5','muda_6'],(x,z,r,d)=>r>10&&d>2.7?.7:0,.7,1.25,.04);
    espalha(1700,['urtiga_1','urtiga_2','urtiga_3'],manchas(9,1,3,95),1.,1.9,.02);
    espalha(1500,['mato_1','mato_2','mato_3'],fora(8,.7),1.2,2.6,.01);espalha(1300,['arbusto_1','arbusto_2','arbusto_3','arbusto_4'],manchas(9.5,1.3,5,99),.9,1.9,.03);
    espalha(2200,['galho_1','galho_2','galho_3'],fora(7,.55),.7,1.7,.03);espalha(1600,['casca_1','casca_2','casca_3','casca_4'],fora(7,.3),.7,1.5,.015);
    espalha(420,['pedra_1','pedra_2','pedra_3','pedra_4','pedra_5','pedra_6'],fora(9,.9),.5,1.5,.12);espalha(26000,['folhas_1','folhas_2','folhas_3'],(x,z,r,d)=>r>6?(d<.6?.12:.5):.03,.7,1.4,.0,22);
    espalha(46,['toco'],fora(10,1.7),.7,1.1,.08);espalha(52,['tora'],fora(11,2.6),.8,1.25,.1);
    // galhos secos no caminho: pisar em cima faz barulho
    this.estalos=[];for(let z=112;z>14;z-=6.5+R()*5){const x=B.trilha(z)+(R()-.5)*1.5;if(B.noLago(x,z,.3)||B.terreno(x,z))continue;bota('galho_'+(1+(R()*3|0)),x,z,1.15,.02);bota('galho_2',x+.2,z+.15,.9,.02);this.estalos.push({x,z,ok:true})}
    const mm={};this.mudas=Object.entries(lista).filter(([k])=>/^muda/.test(k)).flatMap(q=>q[1]);for(const[k,it]of Object.entries(lista)){if(/^muda/.test(k))continue;   // as mudas sao feitas em galhos.js, nos mesmos lugares
      const m=mato[k][0],fol=/samam|muda|folhas|urtiga|mato|arbusto/.test(k),alto=/muda|samam|urtiga|arbusto/.test(k),id=m.nome+alto;
      mm[id]||=material({mapa:m.mapa,norm:m.norm,rugo:m.rugo,corta:m.corta,cores:1,transl:fol?.45:0,vento:alto?.012:0,rug:fol?.72:.95,fnor:1.2,tinta:/samam/.test(k)?[.50,.52,.44]:/muda/.test(k)?[.34,.262,.165]:/folhas/.test(k)?[.58,.52,.46]:/urtiga|mato_|arb/.test(k)?[.40,.44,.34]:[.55,.52,.48]});
      const b=m.geo.boundingSphere,gr=/muda|toco|tora|pedra/.test(k);this.grupo(m.geo,mm[id],it,{r:b.radius*1.6+.2,cy:b.center.y,ate:gr?34:/samam|arbusto|urtiga/.test(k)?22:/folhas_/.test(k)?15:13,some:1})}
    this.pedras=[1,2,3,4,5,6].map(i=>({geo:mato['pedra_'+i][0].geo,mat:mm[mato['pedra_'+i][0].nome+'false']}));this.toras=[1,2,3].map(i=>({geo:mato['galho_'+i][0].geo,mat:mm[mato['galho_'+i][0].nome+'false']}));
    this.moitas=[...['samambaia_1','samambaia_2','samambaia_3','samambaia_4','samambaia_5','arbusto_1','arbusto_2','arbusto_3','arbusto_4','muda_1','muda_3','muda_4','muda_6'].flatMap(k=>lista[k]||[])];
    // ---- chao
    const g=new T.BufferGeometry(),n=B.NX*B.NZ,p=new Float32Array(n*3),N=new Int8Array(n*4),C=new Uint8Array(n*4),I=new Uint32Array((B.NX-1)*(B.NZ-1)*6);
    for(let j=0,i=0;j<B.NZ;j++)for(let a=0;a<B.NX;a++,i++){const x=B.X0+a*B.PASSO,z=B.Z0+j*B.PASSO,q=B.normal(x,z,.36);p.set([x,B.ALT[i],z],i*3);N.set([q[0]*127,q[1]*127,q[2]*127,0],i*4);const r=Math.hypot(x,z);C.set([255*B.suave(1.75,.30,B.longe(x,z)+.42*B.ruido(x*.9,z*.9,5)+.22*B.ruido(x*2.3,z*2.3,6))*B.suave(6,9,z),255*B.suave(8.6,5.2,r+.9*B.fbm(x/1.4,z/1.4,71,2)),255*B.suave(2.4,1.2,r+.4*B.ruido(x*2,z*2,8)),255],i*4)}
    for(let j=0,q=0;j<B.NZ-1;j++)for(let a=0;a<B.NX-1;a++){const i=j*B.NX+a;I.set([i,i+B.NX,i+1,i+1,i+B.NX,i+B.NX+1],q);q+=6}
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('uv',new T.BufferAttribute(new Uint8Array(n*2),2));g.setAttribute('color',new T.BufferAttribute(C,4,true));g.setIndex(new T.BufferAttribute(I,1));
    const D=cas.dry_decay_leaves,F=cas.leaves_forest_ground,mch=def=>material({fnor:1,mapa:D.mapa,cores:def.AFUNDA?1:0,rug:.92,def:{...def,RASO:'.27'},uni:{_glsl:'uniform sampler2D nA,rA,mB,nB,rB;'+LAMA_(),nA:U(D.norm),rA:U(D.rugo),mB:U(F.mapa),nB:U(F.norm),rB:U(F.rugo)},corpo:`
 vec2 q=vW.xz;float D=distance(vW,olho),pe=smoothstep(3.4,1.6,D);
#ifdef SOLO
 pe*=.4;
#endif
 if(pe>0.){vec3 V=normalize(olho-vW);vec2 v=V.xz/max(V.y,.28)*.055*pe,q0=q;for(int i=0;i<2;i++){float h=mix(texture(rA,q/1.35).b,texture(rB,mat2(.764,-.644,.644,.764)*q/1.7).b,.5);q=mix(q,q0+v*(h-.55),.6);}}
 vec2 a=q/1.35,b=mat2(.764,-.644,.644,.764)*q/1.7,e=mat2(.36,.93,-.93,.36)*q/2.9;float n1=texture(ruido3,vec3(q*.075,.2)).r,n2=texture(ruido3,vec3(q*.31,.6)).r,n3=texture(ruido3,vec3(q*1.7,.1)).r;
 float f=smoothstep(.40,.60,n1+.25*(n2-.5)),tri=vC.x,cla=smoothstep(.30,.62,vC.y+(n3-.5)*.5),cin=smoothstep(.3,.6,vC.z+(n3-.5)*.4);f=mix(f,1.,max(tri*.75,cla));
 vec3 A=mix(texture(mapa,a).rgb,texture(mapa,e).rgb,smoothstep(.45,.6,n2)),Bb=texture(mB,b).rgb;k=mix(A*vec3(.40,.365,.35),Bb*vec3(.33,.29,.255),f);k*=.62+.76*n1;
 k=mix(k,vec3(dot(k,vec3(.36)))*vec3(1.,.80,.62)*(.62+.6*n3),tri*.86);k=mix(k,vec3(dot(k,vec3(.4)))*vec3(1.05,.86,.68)*(.75+.5*n3),cla*.8);k=mix(k,vec3(.035,.032,.03)*(.5+n3),cin);
 vec3 t=mix(texture(nA,a).xyz,texture(nB,b).xyz,f)*2.-1.;t.xy*=mix(1.9,1.3,max(tri*.6,cla));N=relevo(N,vW,q,t);vec3 Ra=mix(texture(rA,a).rgb,texture(rB,b).rgb,f);k*=mix(1.,Ra.r*Ra.r*1.5+.06,.9-.35*cin);k*=.80+.42*Ra.b;r=Ra.g*mix(1.,.78,tri);
 float um=smoothstep(.47,.66,texture(ruido3,vec3(q*.42,.45)).r+.18*(n3-.5))*(1.-cla*.7);k*=1.-.34*um;r=mix(r,.36+.40*(1.-Ra.b),um*.9);
 {float la=lama(q)*tri*(1.-cla),po=smoothstep(.50,.62,n3+.3*(Ra.b-.5));k=mix(k,vec3(.034,.026,.020)*(.55+.8*n3+.5*Ra.b),la*.86);N=normalize(mix(N,normalize(vN)+vec3(n3-.5,0.,n2-.5)*.5,la*.40));r=mix(r,mix(.34,.72,po),la);}`});
    // chao fino em volta de quem anda: duas grades que deslizam, a de dentro com 2,4 cm
    solo.altG.value=new T.DataTexture(B.ALT,B.NX,B.NZ,T.RedFormat,T.FloatType);solo.altG.value.needsUpdate=true;{const c=new T.DataTexture(C,B.NX,B.NZ);c.magFilter=c.minFilter=T.LinearFilter;c.needsUpdate=true;solo.corG.value=c}solo.sA.value=D.rugo;solo.sB.value=F.rugo;solo.relevoG.value=LEVE?0:1;
    const ch=new T.Mesh(g,mch({AFUNDA:1}));ch.frustumCulled=false;ch.renderOrder=3;this.cena.add(ch);this.solo=[];this.ch=ch;
    if(!LEVE)for(const[larg,p,df]of[[2.4,.024,{SOLO:1,ESP:'.024'}],[7.2,.072,{SOLO:1,ESP:'.072',LARGA:1}]]){const n=Math.round(larg*2/p),P=new Float32Array((n+1)**2*3),I=new Uint32Array(n*n*6);for(let j=0,o=0;j<=n;j++)for(let i=0;i<=n;i++,o+=3){P[o]=i*p-larg;P[o+2]=j*p-larg}for(let j=0,q=0;j<n;j++)for(let i=0;i<n;i++,q+=6){const k=j*(n+1)+i;I.set((i+j)&1?[k,k+n+1,k+1,k+1,k+n+1,k+n+2]:[k,k+n+1,k+n+2,k,k+n+2,k+1],q)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(P.length),3));g.setAttribute('uv',new T.BufferAttribute(new Uint8Array(P.length/3*2),2));g.setIndex(new T.BufferAttribute(I,1));const m=new T.Mesh(g,mch(df));m.frustumCulled=false;m.renderOrder=2;this.cena.add(m);this.solo.push(m)}
    // ---- folhas soltas em volta de quem anda
    const G=new T.BufferGeometry(),P=[],UV=[],X=[],Nn=[];for(let j=0;j<=3;j++)for(let i=0;i<=2;i++){const x=i/2-.5,y=j/3;P.push(x,.55*x*x*4*.25+.20*Math.sin(y*3.1)*(.4+y),y-.5);UV.push(i/2,1-y);Nn.push(-x*.9,1,-.25*Math.cos(y*3.1))}for(let j=0;j<3;j++)for(let i=0;i<2;i++){const a=j*3+i;X.push(a,a+3,a+1,a+1,a+3,a+4)}
    G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));G.setAttribute('uv',new T.Float32BufferAttribute(UV,2));G.setIndex(X);
    this.ALC=9;const max=LEVE?12000:22000;this.fuv=new T.InstancedBufferAttribute(new Float32Array(max*4),4);this.fcor=new T.InstancedBufferAttribute(new Float32Array(max*3),3);G.setAttribute('uvr',this.fuv);G.setAttribute('cor',this.fcor);
    this.fo=new T.InstancedMesh(G,material({mapa:fc,corta:1,def:LEVE?{}:{SOLO:1},folha:this.ALC,transl:.4,rug:.66,tinta:[.50,.395,.285]}),max);this.fo.frustumCulled=false;this.fo.count=0;this.cena.add(this.fo);this.atlas=fj.folhas;this.cel=[1e9,1e9];this.cache=new Map();this.meio(cas,fc,troncos)}
  // camada do meio: o que fica entre o chao e as copas e pega a luz. nada disso para ninguem: so a imagem
  meio(cas,fc){const R=B.sorte(733),b=cas.jolcham_oak_bark_01,lista={},bota=(k,x,z,y,e,g=R()*6.283)=>{if(!B.noLago(x,z)&&!B.terreno(x,z))(lista[k]||(lista[k]=[])).push({x,y,z,g,e})},q=LEVE?.45:1;
    const mat=material({...b,def:{FINO:1},vento:.004,rug:.92,fnor:1,tinta:[.40,.322,.238],corpo:`k*=(.45+.85*vK)*mix(.38,1.10,R.r);{float a=texture(ruido3,vec3(vU*vec2(9.,5.),.3)).r,b=texture(ruido3,vec3(vU*vec2(31.,3.5),.7)).r,d=texture(ruido3,vec3(vU*vec2(4.,43.),.1)).r;k*=.62+.62*b*(.4+1.1*a);k*=mix(1.,.45,smoothstep(.62,.72,d));}float g=texture(ruido3,vW*vec3(3.)).r;k=mix(k,k*.6+vec3(.026,.028,.018),smoothstep(.52,.74,g)*.7);`}),mf=material({mapa:fc,corta:1,transl:.45,rug:.7,vento:.004,tinta:[.25,.175,.095],corpo:'k*=.45+.75*vK;'});
    const livre=(x,z,m)=>Math.hypot(x,z)>10.5&&B.longe(x,z)>m&&!B.terreno(x,z)&&!B.LIVRES.some(l=>Math.hypot(x-l.x,z-l.z)<l.r+.4)&&!(Math.abs(z-B.CENA.fila.z)<2&&Math.abs(x-B.trilha(z))<26)&&!(z>0&&z<24&&Math.abs(x-B.trilha(z))<2.8);
    const joga=(n,ks,m,e0,e1,af,larg=30)=>{for(let i=0;i<n*q;i++){const z=B.mix(-26,136,R()),x=(z>4?B.trilha(z):0)+(R()*2-1)*larg*(.12+.88*R());if(Math.abs(x)>50||!livre(x,z,m))continue;if(B.fbm(x/6,z/6,143,2)<-.25)continue;let ok=true;B.perto(x,z,.8,a=>{if(Math.hypot(a.x-x,a.z-z)<a.r+.1)ok=false});if(ok)bota(ks+(1+(R()*3|0)),x,z,B.altura(x,z)-af,B.mix(e0,e1,R()))}};
    this.mudas.forEach((a,i)=>(lista['muda'+(1+i%4)]||=[]).push({...a,y:B.altura(a.x,a.z),e:a.e*(LEVE?.95:1)}));
    joga(2600,'seco',1.55,.7,1.35,.02);joga(1500,'vara',1.75,.7,1.25,.05);joga(230,'caido',3.1,.7,1.15,.02);
    for(let i=0;i<15000*q;i++){const z=B.mix(-20,134,R()),x=(z>4?B.trilha(z):0)+(R()*2-1)*20*R();if(Math.hypot(x,z)<7||B.noLago(x,z)||B.terreno(x,z))continue;bota('graveto'+(1+(R()*3|0)),x,z,B.altura(x,z)+.012,.7+R()*.8)}
    // galho morto e cipo, presos no tronco de verdade
    const cen=this.K.map(k=>{const p=k.geo.attributes.position,f=[];for(let y=0;y<12;y++){let n=0,a=0,b=0,q=0;for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-y*.5-.25)<.3){const x=p.getX(i),z=p.getZ(i);if(Math.hypot(x,z)<1.1){n++;a+=x;b+=z;q+=x*x+z*z}}a/=n;b/=n;f.push(n>5?[a,b,Math.sqrt(Math.max(0,q/n-a*a-b*b))]:null)}return f});
    const no_=(a,y,g,ex)=>{const c=cen[a.k][y/a.e/.5|0];if(!c)return null;const C=Math.cos(a.g),S=Math.sin(a.g),cx=(c[0]*C+c[1]*S)*a.e,cz=(-c[0]*S+c[1]*C)*a.e,r=c[2]*a.e*ex;return[a.x+cx+Math.cos(g)*r,a.z+cz-Math.sin(g)*r]};
    const pap=[[B.trilha(117.2)+2.2,117.2],[B.CENA.vulto.x-1.2,B.CENA.vulto.z+1.6]];
    for(const a of B.arvores){if(pap.some(p=>Math.hypot(a.x-p[0],a.z-p[1])<1.6))continue;const no=(y,g,ex)=>{const c=cen[a.k][y/a.e/.5|0];return!c||c[2]>.6?null:no_(a,y,g,ex)};
      const n=R()<.62?1+(R()*3|0):0;for(let i=0;i<n;i++){const y=1.1+R()*R()*4.2,g=R()*6.283,p=no(y,g,.7);if(!p)continue;const e=.7+R()*.6,tx=p[0]+Math.cos(g)*1.5*e,tz=p[1]-Math.sin(g)*1.5*e;if(y<2.5&&(B.longe(tx,tz)<1.25||B.longe(p[0]*.5+tx*.5,p[1]*.5+tz*.5)<1.25)||Math.hypot(tx,tz)<9)continue;bota('morto'+(1+(R()*3|0)),p[0],p[1],a.y+y,e,g)}
      if(R()<.20){const g=R()*6.283,es=.85+R()*.3,yc=Math.min(4.95*es,5.6*a.e),c=no_(a,yc,0,0),p=c&&no(2.2,g,1)&&[c[0]+Math.cos(g)*.42*es,c[1]-Math.sin(g)*.42*es];if(p&&B.longe(p[0],p[1])>1.5&&B.longe(p[0]+Math.cos(g)*1.7,p[1]-Math.sin(g)*1.7)>1.5&&Math.hypot(...p)>11)bota('cipo'+(1+(R()*3|0)),p[0],p[1],a.y+.05,es,g)}}
    for(let[k,it]of Object.entries(lista)){const tipo=k.slice(0,-1),t=faz(tipo,+k.slice(-1)),g=t.geo(),s=g.boundingSphere,ponta=(a,[x,y,z])=>[a.x+(x*Math.cos(a.g)+z*Math.sin(a.g))*a.e,a.y+y*a.e,a.z+(z*Math.cos(a.g)-x*Math.sin(a.g))*a.e],ate=(tipo==='graveto'?8.5:tipo==='seco'?24:28)*(LEVE?.6:1),o={tipo,ini:t.ini,fim:t.fim,r:s.radius*1.5+.3,cy:s.center.y,ate,some:tipo==='graveto'};if(tipo==='cipo')it=it.filter(a=>{const p=ponta(a,t.ini),q=ponta(a,t.fim);let m=null,d=1e9;B.perto(p[0],p[2],3,k=>{const e=Math.hypot(k.x-a.x,k.z-a.z);if(e<d){d=e;m=k}});const y=Math.min(p[1]-m.y,5.7*m.e),c=no_(m,y,0,0);return c&&Math.hypot(c[0]-p[0],c[1]-p[2])<(cen[m.k][y/m.e/.5|0][2])*m.e*.95&&q[1]<B.altura(q[0],q[2])-.03});   // so fica cipo com as duas pontas presas
      if(tipo==='graveto')this.grupo(g,mat,it,o);else{const m=ate*.42;if(tipo==='caido')o.deita=1.5;this.grupo(g,mat,it,{...o,ate:m});this.grupo(t.longe(g,tipo==='seco'?.5:.42),mat,it,{...o,de:m})}
      if(tipo==='vara'||tipo==='muda'){const m=ate*.42,ch={vara:.07,muda:.22}[tipo],f=t.folhas(this.atlas,ch,.0021),l=t.folhas(this.atlas,ch,t.corte);if(f)this.grupo(f,mf,it,{...o,ate:m});if(l)this.grupo(l,mf,it,{...o,ate,de:m})}}   // folha so onde o galho dela esta desenhado
    this.galho=mat;this.no=no_;this.raioEm=(a,y)=>(cen[a.k][y/a.e/.5|0]?.[2]||.1)*a.e}
  async afina(){for(const[n,t]of Object.entries(this.cas))for(const[q,x]of[['cor','mapa'],['nor','norm']]){try{const r=await fetch(`a/tex/grande/${n}_${q}.webp`);if(!r.ok)continue;const im=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});t[x].dispose();t[x].image=im;t[x].needsUpdate=true}catch{}await new Promise(f=>setTimeout(f,120))}}
  grupo(geo,mat,itens,o){if(!itens.length)return;const m=new T.InstancedMesh(geo,mat,itens.length);m.frustumCulled=false;m.count=0;m.renderOrder=o.ord||0;this.cena.add(m);const M=new Float32Array(itens.length*16),q=new T.Object3D();itens.forEach((a,i)=>{q.position.set(a.x,a.y,a.z);if(o.some&&geo.boundingBox.max.y<.8){const n=B.normal(a.x,a.z);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...n));q.rotateY(a.g)}else if(o.deita){const d=o.deita*a.e,C=Math.cos(a.g),S=Math.sin(a.g);q.position.y=(B.altura(a.x+C*d,a.z-S*d)+B.altura(a.x-C*d,a.z+S*d))/2;q.rotation.set(0,a.g,Math.atan2(B.altura(a.x+C*d,a.z-S*d)-B.altura(a.x-C*d,a.z+S*d),2*d),'YXZ')}else q.rotation.set(0,a.g,0,'XYZ');q.scale.setScalar(a.e);q.updateMatrix();q.matrix.toArray(M,i*16)});this.grupos.push({m,M,n:itens.length,de:0,...o})}
  // so vai para a placa o que esta perto e na frente da camera
  atualiza(cam){this.v.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.f.setFromProjectionMatrix(this.v);const x=cam.position.x,z=cam.position.z,s=this.s;
    for(const g of this.grupos){const a2=g.ate*g.ate,d2=g.de*g.de,o=g.m.instanceMatrix.array,M=g.M;let c=0;const od=g.ord&&(g.od||=[]);if(od)od.length=0;for(let i=0,k=0;i<g.n;i++,k+=16){const dx=M[k+12]-x,dz=M[k+14]-z,d=dx*dx+dz*dz;if(d>=a2||d<d2)continue;s.center.set(M[k+12],M[k+13]+g.cy,M[k+14]);s.radius=g.r;if(!this.f.intersectsSphere(s))continue;if(od){od.push([d,k]);continue}for(let q=0;q<16;q++)o[c+q]=M[k+q];c+=16}
      if(od){od.sort((a,b)=>a[0]-b[0]);for(const[,k]of od){for(let q=0;q<16;q++)o[c+q]=M[k+q];c+=16}}   // tronco de perto primeiro: o que ele tapa nem chega a ser pintado
      g.m.count=c/16;g.m.visible=c>0;if(c){g.m.instanceMatrix.clearUpdateRanges();g.m.instanceMatrix.addUpdateRange(0,c);g.m.instanceMatrix.needsUpdate=true}}
    {const a=B.clamp(Math.floor((z-66-B.Z0)/B.PASSO),0,B.NZ-1),b=B.clamp(Math.ceil((z+66-B.Z0)/B.PASSO),a+1,B.NZ-1);this.ch.geometry.setDrawRange(a*(B.NX-1)*6,(b-a)*(B.NX-1)*6)}
    solo.centro.value.set(Math.round(x/.072)*.072,Math.round(z/.072)*.072);for(const m of this.solo){m.position.set(solo.centro.value.x,0,solo.centro.value.y)}
    const i=Math.floor(x),j=Math.floor(z);if(i!==this.cel[0]||j!==this.cel[1]){this.cel=[i,j];this.folhas(i,j)}}
  folhas(i,j){const R=Math.ceil(this.ALC),o=this.fo.instanceMatrix.array,uv=this.fuv.array,co=this.fcor.array;let n=0;const max=o.length/16;
    for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){if(a*a+b*b>R*R+R)continue;const k=(i+a)*4096+j+b;let c=this.cache.get(k);if(!c){c=this.celula(i+a,j+b);this.cache.set(k,c);if(this.cache.size>1500)this.cache.delete(this.cache.keys().next().value)}const q=Math.min(c.n,max-n);o.set(c.m.subarray(0,q*16),n*16);uv.set(c.u.subarray(0,q*4),n*4);co.set(c.c.subarray(0,q*3),n*3);n+=q}
    this.fo.count=n;this.fo.instanceMatrix.needsUpdate=this.fuv.needsUpdate=this.fcor.needsUpdate=true}
  celula(i,j){const R=B.sorte(i*7919+j*104729),r=Math.hypot(i+.5,j+.5),d=B.longe(i+.5,j+.5),n=Math.round((LEVE?46:74)*(d<.55?.16:d<1.0?.42:d<1.5?.75:1)*(.6+.8*B.clamp(.5+B.fbm(i/4,j/4,61,2)))*(r<7.5?.10+.2*B.suave(3,7,r):1)),m=new Float32Array(n*16),u=new Float32Array(n*4),c=new Float32Array(n*3),q=new T.Object3D();q.rotation.order='YXZ';
    for(let k=0;k<n;k++){const x=i+R(),z=j+R(),f=this.atlas[Math.min(this.atlas.length-1,R()*this.atlas.length|0)],e=1.05+R()*.75,up=R()<.24;let mo=0;if(B.noLago(x,z)||B.terreno(x,z)){q.scale.setScalar(0);q.updateMatrix();q.matrix.toArray(m,k*16);continue}B.perto(x,z,1.2,a=>{const w=Math.hypot(a.x-x,a.z-z)-a.r;if(w>-.05)mo=Math.max(mo,B.suave(.42,.0,w))});q.position.set(x,B.altura(x,z)+.004+R()*R()*.032+mo*(.02+.10*R()),z);q.rotation.set((R()-.5)*(up?2.3:.7),R()*6.283,(R()-.5)*(up?2.1:.7));const s=f.m[1]*e;q.scale.set(f.m[0]*e*(R()<.5?-1:1),s*(R()<.35?-.9:.9)*(.5+R()),s);q.updateMatrix();q.matrix.toArray(m,k*16);u.set(f.uv,k*4);const v=.26+.95*R()*R()+.12*R(),w=R();c.set([v,v*(.84+.15*w),v*(.70+.27*w)],k*3)}
    return{n,m,u,c}}
}
