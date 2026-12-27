// A imagem: primeiro guarda cor, relevo e distancia de tudo; depois acende (lanterna, fogo, tochas, lua), poe neblina,
// junta varios quadros para tirar serrilhado, borra pelo movimento e passa por um celular barato a noite.
import * as T from 'three';
import {ALT,NX,NZ,X0,Z0,PASSO,perto,sorte,CENA,ANEL} from './base.js';
export const LUZES=8,POL=1024;
const U=v=>({value:v});

// ---------- materiais: tudo escreve cor e relevo, ninguem calcula luz aqui
export const comum={raso:U(0),T:U(0),fonte:U(new T.Vector3()),olho:U(new T.Vector3()),ruido3:U(null)};
export const LAMA_=()=>LAMA;const VS=`
precision highp sampler3D;uniform sampler3D ruido3;uniform float T,vento;uniform vec3 olho;out vec3 vN,vW,vC;out vec2 vU;flat out float vK;
#ifdef RISCA
flat out float vR;out float vH;in float grosso;
#endif
CASCA
SOLO_
#ifdef FINO
in float raio;
#endif
#ifdef FOLHA
in vec4 uvr;in vec3 cor;
#endif
#ifdef MORFO
in vec3 m1,m2,m3;uniform vec3 peso;uniform vec3 passo;uniform vec2 olhar,inclina;uniform float pesc;   // passo: fase, forca, manca. olhar: cabeca. inclina: corpo curvado
mat2 gg(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// esqueleto simples dentro do manto: quadril em .95, ombro em 1.42, pescoco em 1.52
vec3 corpo(vec3 p){float A=passo.y,y=p.y,f=passo.x,lado=smoothstep(-.15,.15,p.x)*2.-1.;
 {float b=max(0.,.98-y),at=b*.75,s=sin(f-at)*lado,co=cos(f-at)*lado,m=mix(1.,1.-passo.z*.55,step(0.,p.x));   // perna: a frente do pano acompanha o joelho, o resto atrasa
  float th=(s>0.?.52:.44)*A*s*m,seg=s>0.?mix(.42,1.,smoothstep(-.12,.12,p.z)):mix(1.,.42,smoothstep(-.12,.12,p.z));p.z+=b*th*seg;p.y+=max(0.,co)*A*m*.075*smoothstep(.0,.8,b)*seg;p.x+=lado*b*.03*A*abs(s)+.03*A*sin(f*2.-at*2.6)*b*b;}
 float t=smoothstep(.70,1.05,y),h=max(0.,y-.95);
 p.x+=.040*A*sin(f+.35)*smoothstep(.2,.95,y);p.y+=(.020*cos(2.*f+.5)-.012*passo.z*max(0.,sin(f)))*A*smoothstep(.15,.9,y);
 {float br=smoothstep(.17,.32,abs(p.x))*smoothstep(1.46,1.20,y)*smoothstep(.45,.70,y);p.z-=(1.42-y)*.36*A*sin(f-.25)*sign(p.x)*br;}   // manga
 p.xz=gg((olhar.x*.38*smoothstep(.95,1.38,y)+.16*A*sin(f)*smoothstep(.95,1.4,y)-.10*A*sin(f)*(1.-t)))*p.xz;                       // ombro vira contra o quadril
 // cabeca: gira no pescoco, ainda em pe, e compensa metade da curva da coluna para o rosto olhar para a frente
 float c=smoothstep(pesc-.07,pesc+.05,y-.85*max(0.,abs(p.x)-.12));if(c>0.){vec3 o=vec3(0.,pesc,.02),q=p-o;q.xz=gg((olhar.x*.62-.13*A*sin(f))*c)*q.xz;q.yz=gg(-(olhar.y-inclina.y*.55+.03*A*cos(2.*f))*c)*q.yz;p=q+o;}
 // coluna: dobra em arco de verdade (nao estica nem descola a cabeca)
 {float H=max(0.,p.y-.95);if(H>0.){float x=inclina.x*.55-.09*A*sin(f+.2),th=inclina.y*1.35*H/(H*.35+.75),q=sin(th*.5)*H;float zc=q,yc=cos(th*.5)*H,Z=p.z;p.z=zc+Z*cos(th);p.y=.95+yc-Z*sin(th);float tx=x*H/(H*.35+.75);float X=p.x;p.x=X*cos(tx)+tx*.5*H;p.y-=X*sin(tx);}}
 return p;}
#endif
#ifdef CORES
in vec3 color;
#endif
void main(){vec3 p=position,n=normal;vU=uv;vC=vec3(1.);vK=0.;
#ifdef MORFO
 p+=m1*peso.x+m2*peso.y+m3*peso.z;
 {vec3 a=corpo(p);n=normalize(corpo(p+n*.012)-a);p=a;}
#endif
#ifdef CORES
 vC=color;
#endif
#ifdef USE_INSTANCING
 mat4 M=modelMatrix*instanceMatrix;vK=fract(dot(instanceMatrix[3].xz,vec2(.37,.71)));
#ifdef RISCA
 {float rr=distance(instanceMatrix[3].xz,vec2(CASAX,CASAZ));vR=abs(rr-ANEL)<1.9?instanceMatrix[3].y:-99.;}
#endif
#else
 mat4 M=modelMatrix;
#ifdef RISCA
 vR=-99.;
#endif
#endif
#ifdef FOLHA
 vU=mix(uvr.xy,uvr.zw,uv);vC=cor;float dd=distance(M[3].xyz,olho);p*=smoothstep(ALCANCE,ALCANCE*.72,dd);
#endif
 vec4 W=M*vec4(p,1.);
#ifdef RISCA
 vH=9.;
#ifdef USE_INSTANCING
 {vec3 q=normalize(mat3(M)*n);float h=W.y-instanceMatrix[3].y-.06,e=length(instanceMatrix[0].xyz),dd=distance(W.xz,olho.xz);vH=h;vU+=vec2(vK*7.,fract(vK*13.)*3.);
  float raiz=smoothstep(.30,.68,texture(ruido3,vec3(q.xz*.13+vK*3.,.3)).r),b=smoothstep(.62,-.05,h);W.xz+=q.xz*b*b*(.03+.17*raiz)*e*grosso;
  float k=smoothstep(3.3,2.4,h)*smoothstep(14.,9.,dd)*grosso;if(k>0.)W.xyz-=q*k*e*(FUNDO*(1.-casca(W.xyz))+.030*texture(ruido3,W.xyz*vec3(.55,.17,.55)).r);}
#endif
#endif
#ifdef FINO
 {vec3 q=normalize(mat3(M)*n);float e=raio*length(M[0].xyz),f=max(0.,distance(W.xyz,olho)*.00062-e);W.xyz+=q*f;vC*=mix(.55,1.,e/(e+f));}
#endif
#ifdef SOLO
 {
#ifdef FOLHA
 W.y+=alto(M[3].xz);
#else
 float r0=alto(W.xz);
 float e=ESP,a=solo0(W.xz),x=.36;W.y=a+r0;n=vec3(-(alto(W.xz+vec2(e,0.))-r0)/e,1.,-(alto(W.xz+vec2(0.,e))-r0)/e);n.xz+=vec2(solo0(W.xz-vec2(x,0.))-solo0(W.xz+vec2(x,0.)),solo0(W.xz-vec2(0.,x))-solo0(W.xz+vec2(0.,x)))/(2.*x);n=normalize(n);vC=textureLod(corG,((W.xz-S0)/PASSO+.5)/vec2(textureSize(corG,0)),0.).rgb;
#ifdef LARGA
 {vec2 c=abs(W.xz-centro);W.y-=.05*smoothstep(PERTO-.10,PERTO-.45,max(c.x,c.y));}
#endif
#endif
 }
#endif
#ifdef AFUNDA
 {vec2 c=abs(W.xz-centro);W.y-=.16*relevoG*smoothstep(7.15,6.6,max(c.x,c.y));}
#endif
#ifdef VENTO
 float k=vento*max(p.y,0.);float f=W.x*.6+W.z*.8;W.xz+=k*(vec2(sin(T*1.1+f),cos(T*.9+f*1.3))*.6+vec2(sin(T*3.7+f*4.+p.y*3.),sin(T*4.3+f*5.))*.22);
 vec2 e=W.xz-olho.xz;float de=length(e)+1e-3;W.xz+=e/de*smoothstep(1.25,.10,de)*.34*smoothstep(0.,.5,p.y);
#endif
 vN=mat3(M)*n;vW=W.xyz;gl_Position=projectionMatrix*viewMatrix*W;}`;
const FS=`precision highp float;precision highp sampler2D;precision highp sampler3D;
layout(location=0) out vec4 g0;layout(location=1) out vec4 g1;layout(location=2) out vec4 g2;uniform vec3 fonte;
uniform sampler2D mapa,norm,rugo;uniform sampler3D ruido3;uniform vec3 tinta,olho;uniform float T,raso;uniform float transl,rug,fnor,nesc;in vec3 vN,vW,vC;in vec2 vU;flat in float vK;
#ifdef RISCA
flat in float vR;in float vH;
#endif
CASCA
vec3 relevo(vec3 N,vec3 p,vec2 uv,vec3 t){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 e=cross(b,N),f=cross(N,a);vec3 X=e*c.x+f*d.x,Y=e*c.y+f*d.y;float m=max(dot(X,X),dot(Y,Y));if(m<1e-20)return N;m=inversesqrt(m);return normalize(mat3(X*m,-Y*m,N)*t);}
void sai(vec3 c,vec3 N,float r,float t){g0=vec4(sqrt(clamp(c,0.,1.)),t);g1=vec4(N*.5+.5,r);g2=vec4(distance(vW,fonte),0.,0.,1.);}
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec4 c=vec4(1.);float r=rug;
#ifdef MAPA
 c=texture(mapa,vU);
#ifdef VENTO
 if(raso<.5&&distance(vW,olho)<.55)discard;   // folha colada na lente nao vira mancha esticada
#endif
#ifdef CORTA
 float l=max(0.,log2(max(length(dFdx(vU)),length(dFdy(vU)))*float(textureSize(mapa,0).x)));if(c.a*(1.+l*.22)<.5)discard;
#endif
#endif
#ifdef NORM
 vec3 t=texture(norm,vU).xyz*2.-1.;t.xy*=fnor;N=relevo(N,vW,vU,t);
#endif
#ifdef RUGO
 vec4 R=texture(rugo,vU);r*=R.g;
#endif
 vec3 k=c.rgb*tinta*vC;float tr=transl;
 if(raso>.5){sai(k*RASO,N,r,tr);return;}   // visto pela lanterna: so forma e cor media, para sombra e luz rebatida
 CORPO
 sai(k,N,clamp(r,.12,1.),tr);}`;
// casca: sulcos fundos no sentido do tronco, os mesmos na forma e na sombra. 0 = fundo do sulco
const CASCA=`#ifdef RISCA
uniform float fundura;
#define FUNDO .024*fundura
float casca(vec3 w){float a=texture(ruido3,w*vec3(1.05,.16,1.05)).r,b=texture(ruido3,w*vec3(2.7,.60,2.7)+.4).r;return smoothstep(.0,.15,abs(a-.5+.16*(b-.5)))*.72+.28*b;}
#endif`;
export const solo={centro:U(new T.Vector2(1e4,1e4)),relevoG:U(1),altG:U(null),corG:U(null),sA:U(null),sB:U(null),plano:U(new T.Vector4(1e4,1e4,1e4,1e4))};
// altura fina do chao perto de quem anda: folha amontoada, sulco, lama lisa
const LAMA='float lama(vec2 q){return smoothstep(.54,.66,texture(ruido3,vec3(q*.19,.83)).r);}';
const SOLO=`#ifdef SOLO
uniform highp sampler2D altG;uniform sampler2D corG,sA,sB;uniform vec4 plano;uniform vec2 centro;uniform float relevoG;
#define S0 vec2(${X0.toFixed(3)},${Z0.toFixed(3)})
#define PASSO ${PASSO.toFixed(4)}
#define PERTO 2.4
${LAMA}
float solo0(vec2 q){vec2 a=(q-S0)/PASSO;ivec2 i=clamp(ivec2(floor(a)),ivec2(0),textureSize(altG,0)-2);vec2 f=clamp(a-vec2(i),0.,1.);return mix(mix(texelFetch(altG,i,0).r,texelFetch(altG,i+ivec2(1,0),0).r,f.x),mix(texelFetch(altG,i+ivec2(0,1),0).r,texelFetch(altG,i+1,0).r,f.x),f.y);}
float alto(vec2 q){vec2 c=abs(q-centro);float m=max(c.x,c.y),so=smoothstep(7.1,5.4,m)*relevoG;if(so<=0.)return .0;vec3 C=textureLod(corG,((q-S0)/PASSO+.5)/vec2(textureSize(corG,0)),0.).rgb;float lod=mix(3.7,5.6,smoothstep(PERTO-.8,PERTO-.1,m));
 float n1=texture(ruido3,vec3(q*.075,.2)).r,n2=texture(ruido3,vec3(q*.31,.6)).r,n3=texture(ruido3,vec3(q*1.1,.15)).r,f=smoothstep(.40,.60,n1+.25*(n2-.5));f=mix(f,1.,max(C.x*.75,C.y));
 float h=mix(textureLod(sA,q/1.35,lod).b,textureLod(sB,mat2(.764,-.644,.644,.764)*q/1.7,lod).b,f),r=(h-.42)*mix(.085,.035,C.x)*(1.-.5*C.y)+(n3-.5)*mix(.090,.034,C.x)*(1.-.6*C.y);
 r=mix(r,-.018+.010*(n3-.5),lama(q)*C.x*.85);r*=smoothstep(.26,.60,distance(q,plano.xy))*smoothstep(.26,.60,distance(q,plano.zw));return (r+.012)*so;}
#endif
#ifdef AFUNDA
uniform vec2 centro;uniform float relevoG;
#endif`;
export function material({mapa,norm,rugo,tinta=[1,1,1],transl=0,rug=.9,fnor=1,corta,vento=0,folha=0,morfo,risca,cores,corpo='',lados,uni={},def={},fundura=1}){
  const d={};if(mapa)d.MAPA=1;if(norm)d.NORM=1;if(rugo)d.RUGO=1;if(corta)d.CORTA=1;if(vento)d.VENTO=1;if(folha){d.FOLHA=1;d.ALCANCE=folha.toFixed(1)}if(morfo)d.MORFO=1;if(risca){d.RISCA=1;d.CASAX=CENA.casa.x.toFixed(3);d.CASAZ=CENA.casa.z.toFixed(3);d.ANEL=ANEL.toFixed(1)}if(cores)d.CORES=1;d.RASO='.6';Object.assign(d,def);
  return new T.ShaderMaterial({glslVersion:T.GLSL3,defines:d,vertexShader:VS.replace('CASCA',CASCA).replace('SOLO_',SOLO),fragmentShader:FS.replace('CASCA',CASCA).replace('CORPO',corpo).replace('void main(){',(uni._glsl||'')+'\nvoid main(){'),side:corta||lados?T.DoubleSide:T.FrontSide,
    uniforms:{...comum,...solo,fundura:U(fundura),mapa:U(mapa||null),norm:U(norm||null),rugo:U(rugo||null),tinta:U(new T.Vector3(...tinta)),transl:U(transl),rug:U(rug),fnor:U(fnor),nesc:U(1),vento:U(vento),peso:U(new T.Vector3()),passo:U(new T.Vector3()),pesc:U(1.44),olhar:U(new T.Vector2()),inclina:U(new T.Vector2()),...Object.fromEntries(Object.entries(uni).filter(([k])=>k!=='_glsl'))}})}

// ---------- passes de tela cheia
const TELA=`out vec2 u;void main(){u=vec2(position.x,position.y)*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const CAB=`precision highp float;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DShadow;in vec2 u;layout(location=0) out vec4 o;
uniform float quadro,T;uniform vec2 tam;
float ign(vec2 p){return fract(52.9829189*fract(dot(p+5.588238*mod(quadro,64.),vec2(.06711056,.00583715))));}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}`;
const MUNDO=`uniform sampler2D G0,G1;uniform highp sampler2D Z;uniform mat4 iVP,VP;uniform vec3 olho;
vec3 lugar(vec2 q,float z){vec4 p=iVP*vec4(vec3(q,z)*2.-1.,1.);return p.xyz/p.w;}`;
const ACESO=`uniform sampler2DShadow S;uniform sampler2D P;uniform mat4 LVP;uniform vec3 lp,ld;uniform float lant;uniform int nL;uniform vec4 L[8];uniform vec3 C[8];uniform sampler3D ruido3;
float facho(float c){float s=smoothstep(.50,.985,c),m=smoothstep(.955,.998,c),a=(c-.905)*62.;return m*.40+s*s*.44+.10*smoothstep(.22,.75,c)+.035*exp(-a*a);}
// sombra dos troncos (e de quem esta em volta) vista de cima: em cada direcao da luz, a que distancia esta o primeiro obstaculo
float vara(int i,vec3 W,float j,float esp){vec2 d=W.xz-L[i].xz;float r=length(d),a=atan(d.y,d.x)*.15915494,s=0.;for(int k=0;k<N_VARA;k++){vec4 q=texture(P,vec2(a+(float(k)+j-.5*float(N_VARA))*esp/float(N_VARA),(float(i)+.5)/8.));float t=step(r,q.x+.05);if(r>q.y+.38){float w=.10+.14*(r-q.y);float y=mix(L[i].y,W.y,q.y/r);t*=max(smoothstep(q.z-w,q.z+w*.4,y),smoothstep(q.w+w,q.w-w*.4,y));}s+=t;}return s/float(N_VARA);}`;
const luzFS=CAB+MUNDO+`
#define N_VARA 4
`+ACESO+`uniform sampler2D AO,NEB,RB,RD;uniform float vista;uniform vec2 tr;uniform vec3 ceu,lua;uniform vec3 luaD;uniform vec2 tm;
vec3 brilha(vec3 N,vec3 V,vec3 l,vec3 a,float r,float t){float n=dot(N,l),d=max(n,0.)*(1.-.4*t)+t*max(-n*.75+.1,0.);vec3 H=normalize(l+V);float nh=max(dot(N,H),0.),nv=max(dot(N,V),.05),r2=r*r;r2*=r2;float q=nh*nh*(r2-1.)+1.,D=r2/(3.1416*q*q+1e-5),F=.04*clamp(dot(a,vec3(.33))*26.,.10,1.)+.96*clamp(dot(a,vec3(.33))*40.,.06,1.)*pow(1.-max(dot(H,V),0.),5.);return a*d*.3183+max(n,0.)*D*F*.25/max(mix(nv,1.,r)*mix(max(n,.05),1.,r),.08);}
float encosta(vec3 W,vec3 l,float j,float alc){float D0=distance(W,olho);for(int i=0;i<9;i++){float k=(float(i)+j)/9.;vec3 p=W+l*alc*k*k;vec4 q=VP*vec4(p,1.);vec2 s=q.xy/q.w*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)break;float z=texture(Z,s).r;vec3 w=lugar(s,z);float a=distance(p,olho)-distance(w,olho);if(a>.004+.0022*D0&&a<.3)return 0.;}return 1.;}
void main(){float z=texture(Z,u).r;vec4 a=texture(G0,u),b=texture(G1,u);a.rgb*=a.rgb;vec3 N=normalize(b.xyz*2.-1.),W=lugar(u,z),V=olho-W;float D=length(V);V/=D;float j=ign(gl_FragCoord.xy);vec3 c=vec3(0.);
 if(z<1.){float ao=texture(AO,u).r,gen=step(abs(a.a-.30),.012),eAgua=step(abs(a.a - 0.72), 0.02),trAgua=a.a*(1.-eAgua);   // gen: pano de gente
  c+=a.rgb*ceu*(.55+.45*N.y)*ao;
  {vec2 h=u*tr-.5,f=fract(h);h=(floor(h)+.5)/tr;vec3 s=vec3(0.),d=vec3(0.);float p=1e-5;for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1),q=h+k/tr;float e=distance(lugar(q,texture(Z,q).r),olho);vec2 w=mix(1.-f,f,k);float m=(w.x*w.y+.003)*exp(-min(abs(e-D)/D*18.,12.));s+=texture(RB,q).rgb*m;d+=texture(RD,q).rgb*m;p+=m;}s/=p;d/=p;
   float R=min(length(d),1.);c+=a.rgb*s*(.42*(1.-R)+max(dot(N,d),0.)+trAgua*.35*max(-dot(N,d),0.))*ao*(1.+gen*1.9);}
  c+=a.rgb*vec3(.80,.95,1.15)*vista*(.25+.75*max(dot(N,V),0.))*ao*smoothstep(6.5,.8,D);
  float man=texture(ruido3,vec3((W.xz-luaD.xz/luaD.y*W.y)*.045,.3)).r;man=smoothstep(.52,.72,man+.12*(texture(ruido3,vec3((W.xz-luaD.xz/luaD.y*W.y)*.21,.7)).r-.5));c+=brilha(N,V,luaD,a.rgb,b.a,trAgua)*lua*man*ao;
  if(eAgua>.5){vec3 R=reflect(-V,N);float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);
   float copa=texture(ruido3,vec3(R.xz*2.3+W.xz*.025,.42)).r;
   float frestas=smoothstep(.42,.67,copa+.22*R.y);
   vec3 reflexo=mix(ceu*vec3(.10,.15,.14),ceu*vec3(.75,.90,1.15),frestas);
   c+=reflexo*(.16+.84*F)*ao;
   vec3 H=normalize(luaD+V);float brilhoLua=pow(max(dot(N,H),0.),320.);
   c+=lua*vec3(.85,.92,1.0)*brilhoLua*man*(.35+2.5*F)*ao;
  }
  if(lant>0.){vec3 l=lp-W;float d=length(l);l/=d;float f=facho(dot(-l,ld));if(f>0.){vec4 q=LVP*vec4(W+N*(.012+.006*d),1.);q.xyz=q.xyz/q.w*.5+.5;float s=0.;float g=j*6.283;for(int i=0;i<5;i++){float t=g+float(i)*2.4;s+=texture(S,vec3(q.xy+vec2(cos(t),sin(t))*sqrt(float(i)+.5)*.00075,q.z-.00002));}if(s>0.&&D<7.)s*=encosta(W+N*.004,l,j,.05+.035*D);
   c+=brilha(N,V,l,a.rgb,b.a,trAgua)*vec3(1.,.965,.90)*lant*f*s*.2*mix(.55,1.,ao)*1.30/(d*d+2.1);if(eAgua>.5){float esp=pow(max(dot(N,normalize(l+V)),0.),260.);c+=vec3(1.,.965,.90)*esp*lant*f*s*8./(d*d+2.1);}}}
  for(int i=0;i<nL;i++){vec3 l=L[i].xyz-W;float d=length(l);if(d>L[i].w)continue;l/=d;float k=C[i].r/(d*d+.35)*smoothstep(L[i].w,L[i].w*.6,d);if(k<.0004)continue;float s=vara(i,W,j,.012);if(s<=0.)continue;vec3 fo=C[i]/(d*d+.95)*smoothstep(L[i].w,L[i].w*.6,d);
   // a borda do pano acende: o fio solto pega o fogo que vem de tras
   if(gen>0.){float nv=1.-max(dot(N,V),0.);nv*=nv;c+=a.rgb*fo*s*gen*nv*mix(nv*.5,.42+1.0*nv,smoothstep(1.2,5.,D))*smoothstep(-.95,.25,dot(N,l));}
   if(i<2&&D<26.)s*=encosta(W+N*.015,l,j,.55);c+=brilha(N,V,l,a.rgb,b.a,trAgua)*fo*s*mix(.6,1.,ao);if(eAgua>.5)c+=fo*s*pow(max(dot(N,normalize(l+V)),0.),220.)*5.;}
 }else c=ceu*.55*(.4+.6*smoothstep(-.1,.5,normalize(W-olho).y));
 // neblina feita em metade do tamanho: pega so de onde a distancia e parecida
 vec2 h=u*tm-.5,f=fract(h);h=(floor(h)+.5)/tm;float zz=D;vec4 n=vec4(0.);float p=1e-5;for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1),q=h+k/tm;float e=z<1.?distance(lugar(q,texture(Z,q).r),olho):zz;vec2 w=mix(1.-f,f,k);float m=(w.x*w.y+.002)*exp(-min(abs(e-zz)/zz*14.,12.));n+=texture(NEB,q)*m;p+=m;}n/=p;
 o=vec4(c*n.a+n.rgb,1.);}`;
// ---------- luz que rebate: o que a lanterna acende vira 64 luzinhas (posicao, para onde apontam, quanto devolvem), sempre as mesmas, por isso nao pisca
const CELAS=48;
const cataFS=`precision highp float;precision highp sampler2D;in vec2 u;layout(location=0) out vec4 o;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;uniform vec2 tam;uniform float quadro,T;
uniform sampler2D R0,R1,R2;uniform mat4 iLVP;uniform vec3 lp,ld;uniform float lant;FACHO
void main(){vec3 f=vec3(0.),p=vec3(0.),n=vec3(0.);float w=0.;for(int i=0;i<16;i++){vec2 q=u+(vec2(i&3,i>>2)-1.5)*.25/tam;vec4 a=texture(R0,q);float d=texture(R2,q).r;if(d<=0.||d>30.)continue;vec4 v=iLVP*vec4(q*2.-1.,1.,1.);vec3 r=normalize(v.xyz/v.w-lp);float c=dot(r,ld);vec3 N=texture(R1,q).xyz*2.-1.;
 vec3 k=a.rgb*a.rgb*facho(c)*c*c*c*smoothstep(-.1,.35,dot(N,-r))*(1./(1.+d*d*.004));float l=dot(k,vec3(.3,.6,.1))+1e-7;f+=k;p+=r*d*l;n+=N*l;w+=l;}
 o=vec4(f/16.,1.);o1=vec4(p/max(w,1e-7),w);o2=vec4(n/max(w,1e-7),1.);}`;
const juntaFS=`precision highp float;precision highp sampler2D;layout(location=0) out vec4 o;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;in vec2 u;uniform vec2 tam;uniform sampler2D R0,R1,R2;
void main(){ivec2 b=ivec2(gl_FragCoord.xy)*6;vec3 f=vec3(0.),p=vec3(0.),n=vec3(0.);float w=0.;for(int y=0;y<6;y++)for(int x=0;x<6;x++){ivec2 q=b+ivec2(x,y);vec3 a=texelFetch(R0,q,0).rgb;float l=dot(a,vec3(.3,.6,.1))+1e-8;f+=a;p+=texelFetch(R1,q,0).xyz*l;n+=texelFetch(R2,q,0).xyz*l;w+=l;}o=vec4(f,1.);o1=vec4(p/w,1.);o2=vec4(n/w,1.);}`;
// em cada ponto: quanta luz chega (cor) e de que lado ela vem em media; o relevo fino entra depois, no tamanho cheio
const rebFS=CAB+MUNDO+`layout(location=1) out vec4 o1;uniform sampler2D V0,V1,V2;uniform vec3 lp;uniform float lant;uniform int nL;uniform vec4 L[8];uniform vec3 C[8];uniform sampler2D CHAO;
void main(){float z=texture(Z,u).r;if(z>=1.){o=o1=vec4(0.);return;}vec3 P=lugar(u,z)-lp,s=vec3(0.),dir=vec3(0.);
 if(lant>.01)for(int i=0;i<64;i++){ivec2 q=ivec2(i&7,i>>3);vec3 f=texelFetch(V0,q,0).rgb;float l=dot(f,vec3(.3,.6,.1));if(l<1e-6)continue;vec3 w=texelFetch(V1,q,0).xyz,n=texelFetch(V2,q,0).xyz;float a=.10+.018*dot(w,w);w-=P;float d2=dot(w,w);w/=sqrt(d2+1e-4);float g=(max(dot(n,-w),0.)*.85+.15*length(n))/(d2+a)*lant*.00381*1.6;s+=f*g;dir+=w*l*g;}
 vec3 W=P+lp;for(int i=0;i<nL;i++){vec3 b=vec3(L[i].x,texture(CHAO,(L[i].xz-CH0)/CHT).r,L[i].z)-W;float d2=dot(b,b),d=sqrt(d2);b/=max(d,.01);float g=(max(-b.y,0.)*1.1+.10)*.16/(d2+3.2)*smoothstep(L[i].w,L[i].w*.5,d);vec3 f=C[i]*vec3(1.,.86,.72)*g;s+=f;dir+=b*dot(f,vec3(.3,.6,.1));
  }
 o=vec4(s,1.);o1=vec4(dir/max(dot(s,vec3(.3,.6,.1)),1e-7),1.);}`;
const nebFS=CAB+MUNDO+`
#define N_VARA 1
`+ACESO+`uniform sampler2D CHAO;uniform float dens;uniform vec3 ceu;
float hg(float c,float g){return (1.-g*g)/(12.566*pow(1.+g*g-2.*g*c,1.5));}
void main(){float z=texture(Z,u).r;vec3 W=lugar(u,z),R=W-olho;float D=length(R);R/=D;D=min(D,62.);float j=ign(gl_FragCoord.xy);vec3 c=vec3(0.);float t=1.,ant=0.;
 int np=nL>4?11:PASSOS;for(int i=0;i<np;i++){float k=(float(i)+j)/float(np),d=D*k*k*(1.6-.6*k),e=d-ant;ant=d;vec3 p=olho+R*d;
  float y=p.y-texture(CHAO,(p.xz-CH0)/CHT).r,n=texture(ruido3,p*vec3(.033,.075,.033)+vec3(T*.006,-T*.004,T*.004)).r*.7+texture(ruido3,p*vec3(.11,.2,.11)-vec3(T*.012,0.,0.)).r*.3;
  float s=dens*mix(.16,1.,smoothstep(4.5,.1,y))*mix(.2,2.3,smoothstep(.38,.66,n));vec3 q=ceu*.35;
  if(lant>0.){vec3 l=p-lp;float m=length(l);l/=m;float f=facho(dot(l,ld));if(f>0.){vec4 v=LVP*vec4(p,1.);v.xyz=v.xyz/v.w*.5+.5;q+=vec3(1.,.965,.9)*.055*lant*f*texture(S,vec3(v.xy,v.z-.0001))/(m*m+.25)*(.6*hg(dot(R,-l),.35)+.4*hg(dot(R,l),.5));}}
  for(int i=0;i<nL;i++){vec3 l=L[i].xyz-p;float m=length(l);if(m>L[i].w)continue;l/=m;q+=C[i]/(m*m+.5)*smoothstep(L[i].w,L[i].w*.6,m)*vara(i,p,j,.006)*(.65*hg(dot(R,l),.68)+.35*hg(dot(R,l),0.));}
  float a=exp(-s*e);c+=t*q*(1.-a);t*=a;}
 o=vec4(c,t);}`;
const aoFS=CAB+MUNDO+`void main(){float z=texture(Z,u).r;if(z>=1.){o=vec4(1.);return;}vec3 W=lugar(u,z),N=normalize(texture(G1,u).xyz*2.-1.);float D=distance(W,olho),j=ign(gl_FragCoord.xy)*6.283,s=0.,R=min(.55,D*.18),px=R/D*.8;W+=N*.01;
 for(int i=0;i<10;i++){float r=(float(i)+.5)/10.,a=j+float(i)*2.4;vec2 q=u+vec2(cos(a),sin(a)*tam.x/tam.y)*r*px;vec3 v=lugar(q,texture(Z,q).r)-W;float d=length(v);s+=max(dot(v/d,N)-.12,0.)*smoothstep(R,R*.35,d);}
 o=vec4(pow(clamp(1.-s*.24,0.,1.),1.5));}`;
const taaFS=CAB+`uniform sampler2D A,H;uniform highp sampler2D Z;uniform mat4 iVP,VPs,VPa;uniform float novo;
vec3 y(vec3 c){c=c/(1.+lum(c));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 r(vec3 c){c=vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);return c/max(1.-lum(c),.004);}
void main(){vec2 p=1./tam;vec3 c=y(texture(A,u).rgb),m=c,v=c*c;float z=texture(Z,u).r;for(int i=0;i<8;i++){vec2 d=vec2(ivec2[8](ivec2(-1,-1),ivec2(0,-1),ivec2(1,-1),ivec2(-1,0),ivec2(1,0),ivec2(-1,1),ivec2(0,1),ivec2(1,1))[i])*p;vec3 k=y(texture(A,u+d).rgb);m+=k;v+=k*k;z=min(z,texture(Z,u+d).r);}m/=9.;v=sqrt(max(v/9.-m*m,0.));
 vec4 W=iVP*vec4(vec3(u,z)*2.-1.,1.);W/=W.w;vec4 a=VPs*W,b=VPa*W;vec2 vel=(a.xy/a.w-b.xy/b.w)*.5,q=u-vel;float k=novo;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)k=1.;
 vec2 s=q*tam,c0=floor(s-.5)+.5,f=s-c0,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,t0=(c0-1.)/tam,t3=(c0+2.)/tam,t12=(c0+w2/w12)/tam;
 vec3 h=(texture(H,vec2(t12.x,t0.y)).rgb*w12.x*w0.y+texture(H,vec2(t0.x,t12.y)).rgb*w0.x*w12.y+texture(H,t12).rgb*w12.x*w12.y+texture(H,vec2(t3.x,t12.y)).rgb*w3.x*w12.y+texture(H,vec2(t12.x,t3.y)).rgb*w12.x*w3.y)/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y);
 h=y(max(h,0.));vec3 lo=m-v*1.35,hi=m+v*1.35;h=clamp(h,lo,hi);o=vec4(max(r(mix(h,c,clamp(k+length(vel*tam)*.004,0.,1.))),0.),1.);}`;
const movFS=CAB+`uniform sampler2D A;uniform highp sampler2D Z;uniform mat4 iVP,VPs,VPa;uniform float abre;void main(){float z=texture(Z,u).r;vec4 W=iVP*vec4(vec3(u,z)*2.-1.,1.);W/=W.w;vec4 a=VPs*W,b=VPa*W;vec2 v=(a.xy/a.w-b.xy/b.w)*.5*abre;float l=length(v*tam);v*=min(1.,tam.x*.022/max(l,.001));if(l<.6){o=texture(A,u);return;}float j=ign(gl_FragCoord.xy);vec3 c=vec3(0.);for(int i=0;i<11;i++)c+=min(texture(A,u+v*((float(i)+j)/11.-.5)).rgb,40.);o=vec4(c/11.,1.);}`;
const desceFS=CAB+`uniform sampler2D A;uniform float lim;void main(){vec2 p=.5/tam;vec3 c=texture(A,u).rgb*4.;for(int i=0;i<4;i++)c+=texture(A,u+vec2(i&1,i>>1)*4.*p-2.*p).rgb;o=vec4(min(c/8.,vec3(lim)),1.);}`;
const sobeFS=CAB+`uniform sampler2D A,B;uniform float k;void main(){vec2 p=1./tam;vec3 c=vec3(0.);for(int i=0;i<4;i++){float a=float(i)*1.5708;c+=texture(A,u+vec2(cos(a),sin(a))*p*1.4).rgb*.166;c+=texture(A,u+vec2(cos(a+.785),sin(a+.785))*p*1.1).rgb*.084;}o=vec4(texture(B,u).rgb+c*k,1.);}`;
// mede a luz como celular: atrasa, fecha rapido, abre devagar e tem limite de sensibilidade
const medeFS=CAB+`uniform sampler2D A,H;uniform float dt,ini,teto;void main(){float s=0.,p=0.,alto=0.,m=0.;vec3 co=vec3(1e-5);for(int y=0;y<7;y++)for(int x=0;x<9;x++){vec2 q=(vec2(x,y)+.5)/vec2(9.,7.);vec3 k=texture(A,q).rgb;float l=lum(k),w=.35+.65*exp(-dot((q-.5)*vec2(2.6,2.9),(q-.5)*vec2(2.6,2.9)));s+=log(l+2e-4)*w;p+=w;m+=l>1.6?0.:min(l,.6)*w;alto=max(alto,min(l,1.5)*(.45+.55*w));co+=k/(l+.02)*min(l,.5);}
 float e=clamp(min(log2(.060/exp(s/p)),min(log2(3.4/(alto+1e-5)),log2(.072/(m/p+1e-5))))*.82,-6.,teto);vec4 a=texture(H,vec2(.5));vec2 b=clamp(mix(vec2(1.),co.gg/co.rb,.10),vec2(.74,.85),vec2(1.12,1.42));if(ini>0.){o=vec4(e,b,0.);return;}
 // so comeca a corrigir quando o erro passa de um tanto; depois vai com velocidade, e um resto dela faz passar do ponto
 float d=e-a.r,v=a.a+dt*(d*(d<0.?11.:5.)*smoothstep(.10,.55,abs(d)+abs(a.a)*.6)-a.a*(d<0.?5.2:4.2));o=vec4(a.r+v*dt,a.gb+(b-a.gb)*(1.-exp(-dt*.55)),v);}`;
const celFS=CAB+`uniform sampler2D A,B,EXP;uniform vec2 rola;uniform vec3 susto;uniform float fecha,falha,semente,zoom,bar,foco,sobra,efeitos;uniform vec2 wb;uniform sampler2D B1;uniform sampler3D ruido3;
uvec3 mexe(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(vec2 p){return vec3(mexe(uvec3(ivec3(floor(p),int(semente)+int(fract(p.x)*97.))))&0xffffu)/65535.;}float h1(vec2 p){return h3(p).x;}
vec3 g3(vec2 p){return h3(p)+h3(p+771.)-1.;}
vec3 curva(vec3 x){x=max(x,0.);x=x*(x*2.35+.045)/(x*(x*2.18+.62)+.16);return clamp(x,0.,1.);}
// susto: x tranco de quando te veem, y perseguicao, z batida do coracao
void main(){vec2 as=vec2(1.,tam.y/tam.x),c0=u-.5;float r0=dot(c0*as,c0*as)/(.25*dot(as,as));vec2 q=.5+c0*(bar+(1.-bar)*r0)*(1.-.10*susto.x-.014*susto.y*(1.+susto.z));q+=rola*(q.y-.5);float fx=0.;if(falha>0.){float y=floor(u.y*38.),n=h1(vec2(y,floor(T*17.)));fx=step(1.-falha*.55,n)*(h1(vec2(y,floor(T*31.)))-.5)*.22*falha;q.x+=fx;}
 vec2 c=q-.5;float r=length(c0*as)*2.;vec4 ex=texture(EXP,vec2(.5));float ev=ex.r,E=exp2(ev);
 // lente barata: a borda perde nitidez e separa as cores; o foco as vezes caca
 vec3 k;float ds=smoothstep(.62,1.15,r)*.80,mo=clamp(ds*.75+foco,0.,2.);vec2 ca=c*r*r*(.0045+.045*susto.x+.010*susto.y*(1.+susto.z))*efeitos;k.r=texture(A,q-ca).r;k.g=texture(A,q).g;k.b=texture(A,q+ca).b;
 if(mo>.01){vec3 b1;b1.r=texture(B1,q-ca*1.5).r;b1.g=texture(B1,q).g;b1.b=texture(B1,q+ca*1.5).b;k=mix(k,b1,min(mo,1.));if(mo>1.)k=mix(k,textureLod(B1,q,0.).rgb*.4+.15*(texture(B1,q+vec2(3.,1.)/tam).rgb+texture(B1,q-vec2(3.,1.)/tam).rgb+texture(B1,q+vec2(-1.,3.)/tam).rgb+texture(B1,q-vec2(-1.,3.)/tam).rgb),mo-1.);}
 if(susto.x+susto.y>.004){vec3 s=k;vec2 d=c*r*(.030*susto.y+.05*susto.x);for(int i=1;i<6;i++)s+=texture(A,q-d*float(i)*.5).rgb;k=mix(k,s/6.,smoothstep(.22,.85,r)*min(1.,susto.y+susto.x));}
 // vidro com marca de dedo: a luz forte espalha em mancha, nunca lisa
 float ma=texture(ruido3,vec3(u*as*vec2(1.3,2.1),.37)).r,mb=texture(ruido3,vec3(u*as*vec2(5.1,3.3)+2.,.81)).r;vec3 b=texture(B,q).rgb,f=texture(B,1.-q).rgb;k=k*.94+b*(.014+.060*smoothstep(.42,.80,ma*.7+mb*.3))+pow(f,vec3(1.2))*vec3(.00009,.00012,.00012);
 k*=E*(1.-.42*pow(min(r,1.3),2.4)*efeitos)*fecha;k*=vec3(ex.g*wb.x,1.,ex.b*wb.y);
 float iso=clamp(exp2(ev*.5),.5,7.)*(1.+.35*(zoom-1.))*efeitos;vec2 g=gl_FragCoord.xy;vec3 n=g3(g)*.55+g3(g/2.3+4000.)*.45;float L=lum(k);
 k+=(n.g*.75+vec3(n.r,0.,n.b)*.8)*(sqrt(max(L,0.))*.022+.0062)*iso*vec3(1.,.85,1.25);
 k+=(g3(g/9.+9000.)*vec3(1.2,.5,1.5))*.0020*iso;
 k+=(h1(vec2(7.,g.y))-.5)*.0012*iso-.0016*iso;   // o aparelho corta um pouco abaixo do preto: o fundo fica preto de verdade
 k*=vec3(1.03,1.,.96);k/=1.+.22*lum(max(k,0.));{float l0=lum(max(k,0.));vec3 a=curva(k),b=max(k,0.)*(curva(vec3(l0)).g/max(l0,1e-4));float e=max(max(b.r,b.g),b.b);if(e>1.)b=mix(vec3(lum(b)),b,clamp((1.-lum(b))/max(e-lum(b),1e-4),0.,1.));k=mix(a,b,.75);}k*=mix(min(lum(k)*2.6,1.),1.,smoothstep(0.,.15,lum(k))*.55+.45);k=mix(vec3(lum(k)),k,.96);
 if(falha>0.)k=mix(k,k*1.25+.035*h1(vec2(floor(u.y*190.),T)),step(.001,abs(fx))*.8);
 // a borda escurece em sangue e acende um pouco a cada batida; o preto continua preto
 if(susto.x+susto.y>.004){float bo=clamp(smoothstep(.30,1.10,r)*(susto.y*(.78+.22*susto.z)+susto.x),0.,1.);k=mix(k,vec3(lum(k))*vec3(1.08,.97,.92),.35*susto.y);k=mix(k,k*vec3(.70,.13,.10)*(1.-.5*bo)+vec3(.011+.030*susto.z*susto.y+.055*susto.x,.0005,.0009),bo);k*=1.-.35*susto.x*(1.-bo);}
 o=vec4(pow(k,vec3(1./2.2)),1.);}`;
// gravacao de aparelho barato. bloco: media, contraste e quanto mudou desde o ultimo quadro gravado
const blocoFS=CAB+`uniform sampler2D A,H;uniform vec2 ti;void main(){vec2 b=floor(gl_FragCoord.xy)*8./ti;float m=0.,v=0.,d=0.;vec2 co=vec2(0.);for(int i=0;i<16;i++){vec2 q=b+(vec2(i&3,i>>2)*2.+1.)/ti;vec3 k=texture(A,q).rgb;float a=lum(k);m+=a;v+=a*a;co+=k.rb-a;d+=0.;}
 for(int i=0;i<4;i++){vec2 q=b+(vec2(i&1,i>>1)*4.+2.)/ti,p=1./ti;float x=0.;for(int j=0;j<4;j++){vec2 e=q+(vec2(j&1,j>>1)*2.-1.)*p;x+=lum(texture(A,e).rgb)-lum(texture(H,e).rgb);}d=max(d,abs(x)*.25);}
 m/=16.;o=vec4(m,sqrt(max(v/16.-m*m,0.)),d,1.);}`;
const codFS=CAB+`uniform sampler2D A,H,M;uniform vec2 ti;uniform float ini;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec2 tb=ceil(ti/8.),bl=floor(gl_FragCoord.xy/8.);vec4 m=texelFetch(M,ivec2(bl),0);vec3 c=texture(A,u).rgb;float L=lum(c),esc=smoothstep(.34,.05,m.x);
 // parado e escuro: o aparelho repete o que ja tinha gravado
 float fase=fract(T*1.6+h(bl)*.35);if(ini<.5&&m.z<.004+.013*esc&&fase>.05){o=vec4(texture(H,u).rgb,1.);return;}
 float q=mix(.010,.034,esc),fica=smoothstep(q*.45,q*1.7,m.y);vec2 mu=gl_FragCoord.xy/8./tb;float dc=mix(m.x,texture(M,mu).x,.62);
 vec3 s=vec3(0.);float w=0.;for(int i=0;i<10;i++){float a=float(i)*2.4,r=sqrt(float(i)+.6)*.62;vec3 k=texture(A,u+vec2(cos(a),sin(a))*r/ti).rgb;float d=lum(k)-L,g=exp(-d*d*mix(1100.,150.,smoothstep(.40,.03,L)));s+=k*g;w+=g;}s=(s+c)/(w+1.);
 float me=smoothstep(.95,.30,length((u-.5)*vec2(1.,.62))*2.);   // o meio guarda o detalhe
 float y=mix(L,lum(s),mix(.12,mix(.80,.34,me),smoothstep(.30,.03,L)));y=mix(dc+(y-dc)*mix(.30,.72,me),y,fica);
 // cor: um quarto do tamanho, em blocos de 2 em 2
 vec2 cq=(floor(gl_FragCoord.xy/2.)*2.+1.)/ti;vec3 cr=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;cr+=texture(A,cq+vec2(cos(a),sin(a))*(float(i&1)*2.2+2.)/ti).rgb;}cr/=8.;cr-=lum(cr);o=vec4(max(y+cr,0.),1.);}`;
const fimFS=CAB+`uniform sampler2D A;uniform vec2 ti;void main(){vec2 p=1./ti;vec3 c=texture(A,u).rgb;float L=lum(c),m=0.;for(int i=0;i<8;i++){float a=float(i)*.785;m+=lum(texture(A,u+vec2(cos(a),sin(a))*1.25*p).rgb);}m/=8.;
 float me=smoothstep(.95,.25,length((u-.5)*vec2(1.,.62))*2.);c+=clamp((L-m)*mix(.95,1.85,me)*smoothstep(.02,.16,L),-.16,.13);float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;o=vec4(c+d/255.,1.);}`;

export class Imagem{
  constructor(tela){const r=this.r=new T.WebGLRenderer({canvas:tela,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});r.autoClear=false;r.outputColorSpace=T.LinearSRGBColorSpace;r.info.autoReset=false;
    this.gl=r.getContext();this.quadro=0;this.alt=900;this.jit=[];const hal=(i,b)=>{let f=1,x=0;while(i>0){f/=b;x+=f*(i%b);i=i/b|0}return x};for(let i=1;i<=16;i++)this.jit.push([hal(i,2)-.5,hal(i,3)-.5]);
    this.mesh=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)));this.mesh.frustumCulled=false;this.cq=new T.Camera();
    // ruido em volume, uma vez so
    const n=32,b=new Uint8Array(n**3),R=sorte(7),v=new Float32Array(n**3);for(const[f,a]of[[4,1],[8,.55],[16,.3]]){const g=new Float32Array(f**3).map(()=>R());const G=(x,y,z)=>g[((z%f)*f+y%f)*f+x%f],s=t=>t*t*(3-2*t);for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=x*f/n,Y=y*f/n,Z=z*f/n,i=X|0,j=Y|0,k=Z|0,p=s(X-i),q=s(Y-j),w=s(Z-k);let c=0;for(let e=0;e<8;e++)c+=G(i+(e&1),j+(e>>1&1),k+(e>>2))*((e&1)?p:1-p)*((e>>1&1)?q:1-q)*((e>>2)?w:1-w);v[(z*n+y)*n+x]+=c*a}}
    let lo=9,hi=-9;for(const x of v){lo=Math.min(lo,x);hi=Math.max(hi,x)}for(let i=0;i<v.length;i++)b[i]=(v[i]-lo)/(hi-lo)*255;const r3=new T.Data3DTexture(b,n,n,n);r3.format=T.RedFormat;r3.minFilter=r3.magFilter=T.LinearFilter;r3.wrapS=r3.wrapT=r3.wrapR=T.RepeatWrapping;r3.unpackAlignment=1;r3.needsUpdate=true;comum.ruido3.value=r3;
    const ch=new T.DataTexture(ALT,NX,NZ,T.RedFormat,T.FloatType);ch.needsUpdate=true;
    this.pol=new Float32Array(POL*LUZES*4);this.P=new T.DataTexture(this.pol,POL,LUZES,T.RGBAFormat,T.FloatType);this.P.wrapS=T.RepeatWrapping;
    this.SZ=matchMedia('(pointer:coarse)').matches?1024:1536;const sd=new T.DepthTexture(this.SZ,this.SZ,T.UnsignedIntType);sd.compareFunction=T.LessEqualCompare;sd.minFilter=sd.magFilter=T.LinearFilter;this.S=new T.WebGLRenderTarget(this.SZ,this.SZ,{depthTexture:sd,format:T.RGBAFormat,count:3,minFilter:T.NearestFilter,magFilter:T.NearestFilter});this.S.textures[2].type=T.HalfFloatType;this.lc=new T.PerspectiveCamera(112,1,.08,34);
    this.u={T:comum.T,quadro:U(0),iVP:U(new T.Matrix4()),VP:U(new T.Matrix4()),VPs:U(new T.Matrix4()),VPa:U(new T.Matrix4()),olho:comum.olho,LVP:U(new T.Matrix4()),lp:U(new T.Vector3()),ld:U(new T.Vector3()),lant:U(0),nL:U(0),L:U([...Array(LUZES)].map(()=>new T.Vector4())),C:U([...Array(LUZES)].map(()=>new T.Vector3())),S:U(sd),P:U(this.P),ruido3:comum.ruido3,CHAO:U(ch),dens:U(.0085),vista:U(.008),
      ceu:U(new T.Vector3(.0009,.0012,.0018)),lua:U(new T.Vector3(.009,.012,.018)),luaD:U(new T.Vector3(.42,.78,.46).normalize()),G0:U(null),G1:U(null),Z:U(null),AO:U(null),NEB:U(null),tm:U(new T.Vector2()),tr:U(new T.Vector2()),RB:U(null),RD:U(null)};
    const M=(fs,ex={},d={})=>new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:TELA,fragmentShader:fs,defines:d,depthTest:false,depthWrite:false,uniforms:{...this.u,tam:U(new T.Vector2()),...ex}});
    const X=v=>v.toFixed(3),ch_=s=>s.replace('CH0',`vec2(${X(X0-PASSO/2)},${X(Z0-PASSO/2)})`).replace('CHT',`vec2(${X(NX*PASSO)},${X(NZ*PASSO)})`),F3={type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false,count:3,minFilter:T.NearestFilter,magFilter:T.NearestFilter};this.V1=new T.WebGLRenderTarget(CELAS,CELAS,F3);this.V2=new T.WebGLRenderTarget(8,8,F3);
    const RR=(a,b)=>Object.fromEntries(a.textures.map((x,i)=>[b+i,U(x)]));this.m={cata:M(cataFS.replace('FACHO',ACESO.match(/float facho[^\n]*/)[0]),{...RR(this.S,'R'),iLVP:U(new T.Matrix4())}),junta:M(juntaFS,RR(this.V1,'R')),reb:M(ch_(rebFS),RR(this.V2,'V')),bloco:M(blocoFS,{A:U(null),H:U(null),ti:U(new T.Vector2())}),cod:M(codFS,{A:U(null),H:U(null),M:U(null),ti:U(new T.Vector2()),ini:U(1)}),luz:M(luzFS),neb:M(ch_(nebFS),{},{PASSOS:16}),ao:M(aoFS),taa:M(taaFS,{A:U(null),H:U(null),novo:U(.09)}),mov:M(movFS,{A:U(null),abre:U(.6)}),desce:M(desceFS,{A:U(null),lim:U(60)}),sobe:M(sobeFS,{A:U(null),B:U(null),k:U(1)}),mede:M(medeFS,{A:U(null),H:U(null),dt:U(.016),ini:U(1),teto:U(5.2)}),
      cel:M(celFS,{A:U(null),B:U(null),B1:U(null),EXP:U(null),bar:U(1),foco:U(0),sobra:U(0),wb:U(new T.Vector2(1,1)),rola:U(new T.Vector2()),susto:U(new T.Vector3()),fecha:U(1),falha:U(0),semente:U(0),zoom:U(1),efeitos:U(1)}),fim:M(fimFS,{A:U(null),ti:U(new T.Vector2())})};
    this.exp=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false}));this.fixas=new Map()}
  tamanho(w,h){const a=Math.min(this.alt*Math.sqrt(1.7778*h/w),h*Math.min(devicePixelRatio,2)),W=Math.round(a*w/h/2)*2,H=Math.round(a/2)*2,pr=Math.min(devicePixelRatio,Math.max(1,Math.min(2,1500/h)),Math.sqrt(4.2e6/(w*h)));this.r.setPixelRatio(pr);this.r.setSize(w,h,false);if(this.W===W&&this.H===H)return;this.W=W;this.H=H;this.alvos?.forEach(t=>t.dispose());this.alvos=[];
    const A=(w,h,o={})=>{const t=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o});this.alvos.push(t);return t};
    const z=new T.DepthTexture(W,H,T.FloatType);z.minFilter=z.magFilter=T.NearestFilter;this.G=A(W,H,{count:2,type:T.UnsignedByteType,depthBuffer:true,depthTexture:z,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
    this.AO=A(W/2,H/2,{type:T.UnsignedByteType});this.N=A(W/2,H/2);this.Lz=A(W,H);this.H2=[A(W,H),A(W,H)];this.Mv=A(W,H);this.Ce=A(W,H,{type:T.UnsignedByteType});this.Gv=[0,1].map(()=>A(W,H,{type:T.UnsignedByteType}));this.Bl=A(Math.ceil(W/8),Math.ceil(H/8));this.Rb=A(Math.round(W/4),Math.round(H/4),{count:2});this.u.RB.value=this.Rb.textures[0];this.u.RD.value=this.Rb.textures[1];this.u.tr.value.set(this.Rb.width,this.Rb.height);this.b=[];for(let i=0,x=W,y=H;i<6;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);this.b.push(A(x,y,{type:T.HalfFloatType}))}this.bs=this.b.slice(0,5).map(t=>A(t.width,t.height));
    Object.assign(this.u.G0,{value:this.G.textures[0]});this.u.G1.value=this.G.textures[1];this.u.Z.value=z;this.u.AO.value=this.AO.texture;this.u.NEB.value=this.N.texture;this.u.tm.value.set(W/2,H/2);this.zera=true}
  passa(m,alvo,w,h){m.uniforms.tam.value.set(w??alvo.width,h??alvo.height);this.mesh.material=m;this.r.setRenderTarget(alvo);this.r.render(this.mesh,this.cq)}
  // luzes: [{x,y,z,alc,cor:[r,g,b],fixa}] ja na ordem de importancia; gente: [{x,z,r,topo}]
  sombras(luzes,gente){const n=Math.min(LUZES,luzes.length),P=this.pol;for(let i=0;i<n;i++){const l=luzes[i],o=i*POL*4,risca=(x,z,r,f)=>{const dx=x-l.x,dz=z-l.z,d=Math.hypot(dx,dz);if(d<r+.05||d>l.alc)return;const a=Math.atan2(dz,dx)/6.2831853*POL,k=Math.asin(Math.min(.999,r/d))/6.2831853*POL;for(let q=Math.round(a-k);q<=Math.round(a+k);q++)f((q%POL+POL)%POL,d)};
      let base=l.fixa&&this.fixas.get(l.fixa);if(!base){base=new Float32Array(POL).fill(1e3);perto(l.x,l.z,Math.min(l.alc,46),a=>risca(a.x,a.z,a.r,(q,d)=>{if(d<base[q])base[q]=d}));if(l.fixa)this.fixas.set(l.fixa,base)}
      for(let q=0;q<POL;q++){const k=o+q*4;P[k]=base[q];P[k+1]=1e3;P[k+2]=0;P[k+3]=-1e3}for(const g of gente)if(!l.dono||g.p!==l.dono)risca(g.x,g.z,g.r,(q,d)=>{const k=o+q*4;if(d<P[k+1]&&(g.base==null||P[k+1]===1e3)){P[k+1]=d;P[k+2]=g.topo;P[k+3]=g.base??-1e3}});
      this.u.L.value[i].set(l.x,l.y,l.z,l.alc);this.u.C.value[i].set(...l.cor)}this.u.nL.value=n;this.P.needsUpdate=true}
  // e: {dt, lant, lp, ld, rola, fecha, falha, zoom}
  desenha(cena,brilho,cam,e){const r=this.r,u=this.u,m=this.m,W=this.W,H=this.H,k=this.quadro++;r.info.reset();u.quadro.value=k;
    cam.aspect=W/H;cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();const vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);u.VPa.value.copy(this.zera?vp:u.VPs.value);u.VPs.value.copy(vp);
    const[jx,jy]=this.jit[k%16];cam.setViewOffset(W,H,jx,jy,W,H);cam.updateProjectionMatrix();u.VP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);u.iVP.value.copy(u.VP.value).invert();u.olho.value.setFromMatrixPosition(cam.matrixWorld);
    u.lant.value=e.lant;u.lp.value.copy(e.lp);u.ld.value.copy(e.ld);
    if(e.lant>0){const l=this.lc;l.position.copy(e.lp);l.up.set(0,1,0);l.lookAt(e.lp.x+e.ld.x,e.lp.y+e.ld.y,e.lp.z+e.ld.z);l.updateMatrixWorld();u.LVP.value.multiplyMatrices(l.projectionMatrix,l.matrixWorldInverse);comum.fonte.value.copy(e.lp);r.setRenderTarget(this.S);r.clear(true,true);comum.raso.value=1;r.render(cena,l);comum.raso.value=0;m.cata.uniforms.iLVP.value.copy(u.LVP.value).invert();this.passa(m.cata,this.V1);this.passa(m.junta,this.V2)}
    r.setRenderTarget(this.G);r.clear(true,true);r.render(cena,cam);
    this.passa(m.ao,this.AO,W,H);this.passa(m.reb,this.Rb);this.passa(m.neb,this.N);this.passa(m.luz,this.Lz);
    r.setRenderTarget(this.Lz);r.render(brilho,cam);
    const a=this.H2[k&1],b=this.H2[k+1&1];m.taa.uniforms.A.value=this.Lz.texture;m.taa.uniforms.H.value=b.texture;m.taa.uniforms.novo.value=this.zera?1:.09;this.passa(m.taa,a);
    m.mov.uniforms.A.value=a.texture;m.mov.uniforms.abre.value=clampa(e.dt>0?.0115/e.dt:.4,.2,1.2);this.passa(m.mov,this.Mv);
    let s=this.Mv;for(const t of this.b){m.desce.uniforms.A.value=s.texture;this.passa(m.desce,t);s=t}for(let i=4;i>=0;i--){m.sobe.uniforms.A.value=i===4?this.b[5].texture:this.bs[i+1].texture;m.sobe.uniforms.B.value=this.b[i].texture;m.sobe.uniforms.k.value=.95;this.passa(m.sobe,this.bs[i])}
    const x=this.exp[k&1],y=this.exp[k+1&1];m.mede.uniforms.A.value=this.b[4].texture;m.mede.uniforms.H.value=y.texture;m.mede.uniforms.dt.value=e.dt;m.mede.uniforms.ini.value=k<3?1:0;this.passa(m.mede,x);
    const c=m.cel.uniforms;c.A.value=this.Mv.texture;c.B.value=this.bs[0].texture;c.B1.value=this.b[0].texture;c.bar.value=e.bar??1;c.foco.value=e.foco||0;c.wb.value.set(...(e.wb||[1,1]));c.EXP.value=x.texture;c.rola.value.copy(e.rola);c.susto.value.fromArray(e.susto);c.fecha.value=e.fecha;c.falha.value=e.falha;c.zoom.value=e.zoom;c.efeitos.value=e.fx===false?0:1;c.semente.value=Math.floor(comum.T.value*30)%997;this.passa(m.cel,this.Ce);
    {const a=this.Gv[k&1],b=this.Gv[k+1&1],q=m.bloco.uniforms,w=m.cod.uniforms;q.A.value=w.A.value=this.Ce.texture;q.H.value=w.H.value=b.texture;q.ti.value.set(W,H);w.ti.value.set(W,H);w.M.value=this.Bl.texture;w.ini.value=this.zera?1:0;this.passa(m.bloco,this.Bl);this.passa(m.cod,a);m.fim.uniforms.A.value=a.texture}m.fim.uniforms.ti.value.set(W,H);const t=r.getDrawingBufferSize(new T.Vector2());this.passa(m.fim,null,t.x,t.y);this.zera=false}
}
const clampa=(x,a,b)=>Math.min(b,Math.max(a,x));
