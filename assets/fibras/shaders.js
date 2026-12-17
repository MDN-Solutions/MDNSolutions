/*
 * Shaders (GLSL ES 3.0) das fibras luminosas da MDN.
 * Base: protótipo Energy Fibres. Cada fibra é uma fita instanciada (TRIANGLE_STRIP); a linha
 * central é calculada no vertex shader, que também olha um passo antes e um depois para achar a
 * normal na tela e dar largura à fita. Modos de forma (uMode):
 *   0 LEQUE       leque, pincel e as paredes de partículas (pontas das fibras)
 *   1 FEIXE       feixe, ampulheta, tubo trançado (fases seguintes)
 *   2 ÍRIS        fibras radiais num cone raso (fases seguintes)
 *   3 MONOGRAMA   fibras correndo pelos traços das letras M, D e N (monograma.js)
 * As cores entram em espaço linear (canal ao quadrado), as fibras somam luz (ONE, ONE) e uma curva
 * de tom 1 - exp(-c) leva os excessos ao lilás quase branco, sem estourar em violeta chapado.
 */

import { CAMERA_Z } from "./trilhas.js";
import { NUM_TRACOS } from "./monograma.js";

const CZ = CAMERA_Z.toFixed(1);

/* caminho de cada fibra: uma função para todas as formas */
const FIBRA = `
uniform mat4 uVP, uM; uniform int uMode; uniform vec4 uP0,uP1,uP2; uniform float uRev, uTime, uDiss;
uniform vec4 uGS[${NUM_TRACOS * 2}];
#define PI 3.14159265
const vec3 KQ[16]=vec3[16](vec3(-3.802,-1.325,0.000),vec3(-1.807,-0.553,0.212),vec3(-1.193,-0.287,0.113),vec3(-0.836,-0.349,-0.151),vec3(-0.457,-0.690,-0.194),vec3(-0.100,-0.182,0.047),vec3(0.425,0.433,0.220),vec3(0.879,0.944,0.070),vec3(1.303,0.811,-0.182),vec3(1.404,0.223,-0.168),vec3(1.129,-0.416,0.092),vec3(0.542,-0.785,0.217),vec3(-0.033,-0.823,0.024),vec3(0.255,-0.618,-0.204),vec3(1.272,-0.402,-0.133),vec3(4.098,0.167,0.133));
vec3 laco(float u){
  float t=clamp(u,0.,1.)*15.; int i=int(min(floor(t),14.)); float f=t-float(i);
  vec3 p0=KQ[max(i-1,0)], p1=KQ[i], p2=KQ[i+1], p3=KQ[min(i+2,15)];
  return 0.5*((2.*p1)+(-p0+p2)*f+(2.*p0-5.*p1+4.*p2-p3)*f*f+(-p0+3.*p1-3.*p2+p3)*f*f*f);
}
vec3 SP(float u, vec4 s1, vec4 s2){
  float phi=s2.z*2.*PI;
  if(uMode==0){
    // LEQUE: a fibra sai ao longo do eixo, curva cedo para o seu ângulo e segue numa curva longa com
    // uma onda que corre por ela. Crescer = revelar comprimento (nunca aumentar a escala).
    float L=uP0.x, spr=uP0.y, droop=uP0.z, zs=uP0.w;
    float stem0=uP1.z, kb=uP2.x>0.?uP2.x:1.;
    float lf=stem0+(1.-stem0)*mix(0.5,1.0,s2.x);
    float S=min(u*lf, uRev);
    float stem=uP1.z;
    float th0=s1.x*spr;
    float s0=uP1.x*kb*mix(0.7,1.35,fract(s2.y*3.1));
    float wav=uP1.y*(0.4+abs(s1.x));
    vec2 p=vec2(0.); float ds=S/20.;
    for(int i=0;i<20;i++){
      float s=(float(i)+0.5)*ds; float sb=max(s-stem,0.);
      float sn=sb/kb; float fr=mix(1.6,3.6,fract(s2.w*1.71))*(1.+uP2.y); float sp=0.35+0.55*fract(s2.x*9.13);
      float th=th0*mix(1.-exp(-sb/s0),1.-exp(-pow(sb/s0,2.)),uP1.w)
        + uP1.w*(1.-uP2.z)*th0*0.55*fract(s1.w*5.3+0.2)*sn
        + (wav+uP1.w*mix(0.06,0.2,fract(s2.y*7.1)))*sin(sn*fr+s2.w-uTime*sp*1.4)*smoothstep(0.,0.35,sn)
        - droop/kb*sb*(0.6+0.8*s2.y)*smoothstep(0.,0.1*kb,sb);
      if(droop>0.) th=max(th,-1.62);
      p+=vec2(cos(th),sin(th))*ds;
    }
    p*=L;
    float az=(s2.z-0.5)*1.4;
    vec3 q=vec3(p.x, p.y*cos(az), p.y*sin(az)*zs);
    q.z+=step(0.965,s1.y)*1.7*smoothstep(0.,0.3,S);   // algumas fibras passam perto da lente (fora de foco)
    return q;
  } else if(uMode==1){
    // FEIXE: retas entre dois anéis (feixe, ampulheta torcida) e o laço do tubo trançado
    float X=uP0.x, R=uP0.y*(1.+uP0.w*(s2.x-0.5)), D=uP0.z;
    float ph=mix((floor(s2.z*72.)+0.5)/72.*2.*PI, phi, uP2.x);
    vec3 A=vec3(-X, R*cos(ph), R*sin(ph));
    vec3 B=vec3( X, R*cos(ph+D), R*sin(ph+D));
    vec3 p=mix(A,B,u);
    float w=1.-u, st=uP2.y;
    float t=clamp((w-st)/(1.-st),0.,1.);
    float rr=uP2.z*pow(t,1.15)*sqrt(s1.x)*(0.7+0.5*s2.x);
    float ah=phi+0.5*t;
    vec3 h=vec3(mix(X,-X,w), rr*cos(ah)+uP2.w*t*t*(s2.x-0.3), rr*sin(ah)*0.45);
    p=mix(p,h,uP2.x);
    vec3 q=laco(u)*vec3(-1.,-1.,1.)*uP1.w + vec3(0., uP1.y*cos(phi), uP1.y*sin(phi));
    return mix(p,q,uP1.x);
  } else if(uMode==2){
    // ÍRIS: fibras radiais num cone raso, de frente para a câmera
    float r0=uP0.x, r1=uP0.y*(0.86+0.24*s2.x);
    float r=mix(r0,r1,u);
    float a=phi+uP0.w*u*s1.x;
    return vec3(cos(a)*r, sin(a)*r, -uP0.z*(r-r0));
  }
  // MONOGRAMA: a fibra corre por um traço da letra, deslocada para o lado dentro da espessura dele
  int k=int(s1.x+0.5);
  vec4 A=uGS[k*2], B=uGS[k*2+1];
  float t0=-0.035+0.07*fract(s2.y*5.7), t1=0.965+0.07*fract(s2.y*11.3);
  float t=mix(t0,t1,u);
  vec2 P, T;
  if(A.x<0.5){ P=mix(A.yz,B.xy,t); T=normalize(B.xy-A.yz); }
  else { float a=mix(B.x,B.y,t); P=A.yz+A.w*vec2(cos(a),sin(a)); T=vec2(-sin(a),cos(a))*sign(B.y-B.x); }
  vec2 N=vec2(-T.y,T.x);
  float lado=(s2.x*2.-1.)*B.w*0.94;
  float onda=(0.008+0.07*uDiss)*sin(t*B.z*5.+s2.w-uTime*(0.9+0.9*s1.y));
  float abre=uDiss*(0.5+1.1*s1.z);
  vec2 q=P+N*(lado*(1.+abre*2.4)+onda);
  // s1.w = profundidade dentro da letra (0 frente, 1 fundo): o traço vira um volume de luz, como uma letra extrudada
  float z=(0.5-s1.w)*0.44*(1.+3.*uDiss) + uDiss*uDiss*(s1.z-0.3)*1.6;
  return vec3(q,z);
}
// distância (no plano do monograma) até o corpo da letra mais próxima: negativa dentro dela
float distMono(vec2 p){
  float d=1e3;
  for(int k=0;k<${NUM_TRACOS};k++){
    vec4 A=uGS[k*2], B=uGS[k*2+1];
    float dk;
    if(A.x<0.5){
      vec2 pa=p-A.yz, ba=B.xy-A.yz;
      float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
      dk=length(pa-ba*h)-B.w;
    } else {
      vec2 v=p-A.yz; float ang=atan(v.y,v.x);
      float lo=min(B.x,B.y), hi=max(B.x,B.y);
      if(ang>=lo && ang<=hi) dk=abs(length(v)-A.w)-B.w;
      else dk=min(length(v-A.w*vec2(cos(B.x),sin(B.x))), length(v-A.w*vec2(cos(B.y),sin(B.y))))-B.w;
    }
    d=min(d,dk);
  }
  return d;
}`;

export const VS_FIBRA = `#version 300 es
precision highp float;
in vec2 aB; in vec4 aS1; in vec4 aS2;
${FIBRA}
uniform vec2 uRes; uniform float uDpr, uFill, uAlpha, uWidth, uFocus, uDof, uRevFrom;
uniform vec4 uCut;   // x: borda (fração da tela), y: 1 = mantém o lado direito, z: alfa além da borda, w: brilho da borda
uniform mat3 uOclH; uniform float uOclK; // oclusão: tela -> plano do monograma; força (0 = desligada)
uniform vec3 uHi,uLil,uMid,uDeep;
out vec3 vCol; out float vA; out float vX; out float vCore;
vec2 scr(vec4 c){ return c.xy/c.w*0.5*uRes; }
void main(){
  float u=aB.x; float e=0.006;
  vec4 c0=uVP*uM*vec4(SP(u,aS1,aS2),1.);
  vec4 ca=uVP*uM*vec4(SP(max(u-e,0.),aS1,aS2),1.);
  vec4 cb=uVP*uM*vec4(SP(min(u+e,1.),aS1,aS2),1.);
  if(c0.w<0.08){ gl_Position=vec4(2.,2.,2.,1.); vA=0.; return; }
  vec2 s0=scr(c0), sa=scr(ca), sb=scr(cb);
  vec2 dir=sb-sa; dir=length(dir)>1e-4?normalize(dir):vec2(1.,0.);
  vec2 n=vec2(-dir.y,dir.x);
  float persp=${CZ}/c0.w;
  float base=uWidth*uDpr*persp*(0.55+0.9*aS1.y);
  float coc=abs(c0.w-uFocus)*uDof*uDpr;
  float wpx=base+coc;
  vec2 sp=s0+n*aB.y*(wpx*0.5+uDpr*0.9);
  gl_Position=vec4(sp/(0.5*uRes)*c0.w, c0.z, c0.w);
  float vis=uAlpha*step(aS1.w,uFill);
  if(uMode==0){
    float kb=uP2.x>0.?uP2.x:1.;
    float lfv=uP1.z+(1.-uP1.z)*mix(0.5,1.0,aS2.x), S=u*lfv;
    vis*=1.-smoothstep(uRev-0.06*kb,uRev+0.0001,S);
    float ub=clamp((S-uP1.z)/(1.-uP1.z),0.,1.);
    vis*=1.-smoothstep(0.55,1.0,ub)*0.9;
    vis*= uP1.z>0. ? mix(0.012,1.,smoothstep(uP1.z,uP1.z+0.3*kb,S)) : mix(0.1,1.,smoothstep(0.,0.35,S));
  } else if(uMode==3){
    float r=clamp((uRev-aS2.z*0.55)/0.45,0.,1.);
    vis*=1.-smoothstep(r-0.07,r+0.0001,u);
    vis*=smoothstep(0.,0.05,u)*(1.-smoothstep(0.95,1.,u));
    float nucleo=1.-abs(aS2.x*2.-1.);
    float frente=1.-aS1.w;
    // frente mais clara, com o contorno da face um pouco mais forte (silhueta nítida); fundo mais fraco
    vis*=(0.62+0.5*nucleo)*mix(0.42,1.18,frente)*(1.+0.45*smoothstep(0.78,1.,1.-nucleo)*frente*frente)*(1.-uDiss*0.55);
  } else {
    float along = uRevFrom>0.5 ? 1.-u : u;
    vis*=1.-smoothstep(uRev-0.04,uRev,along);
    if(uMode==1){ float w=1.-u; vis*=mix(1.,mix(0.02,1.,smoothstep(uP2.y,uP2.y+0.05,w)),uP2.x); }
  }
  // brilho de cada fibra: variado no leque; quase uniforme no monograma (a letra fica cheia, sem listras)
  vis*=clamp(base/wpx,0.,1.)*(uMode==3 ? 0.82+0.3*aS1.z : 0.3+0.9*aS1.z*aS1.z);
  // o monograma fica à frente: as fibras do leque que passam atrás das letras escurecem (como um objeto sólido)
  if(uMode==0 && uOclK>0.001){
    vec3 g=uOclH*vec3(c0.xy/c0.w,1.);
    if(abs(g.z)>1e-5){ float dm=distMono(g.xy/g.z); vis*=1.-uOclK*(1.-smoothstep(0.02,0.2,dm)); }
  }
  float xs=s0.x/uRes.x+0.5;
  float side = uCut.y>0.5 ? xs-uCut.x : uCut.x-xs;
  float roff=uMode==0?(fract(aS2.w*3.71+aS1.w*1.3)-0.3)*0.035:0.;
  float beyond=1.-smoothstep(-0.022,0.006,side+roff);
  vis*=mix(1.,uCut.z,beyond);
  float edge=exp(-pow(side*uRes.x/(10.*uDpr),2.))*uCut.w;
  vec3 col;
  if(uMode==0){
    float m=abs(aS1.x)*0.9+u*0.45;
    col=mix(uHi,uLil,smoothstep(0.04,0.3,m)); col=mix(col,uMid,smoothstep(0.3,0.7,m)); col=mix(col,uDeep,smoothstep(0.7,1.25,m));
  } else if(uMode==1){
    float m=abs(u-0.5)*2.; col=mix(uHi,uLil,smoothstep(0.,0.35,m)); col=mix(col,uMid,smoothstep(0.35,0.7,m)); col=mix(col, mix(uDeep,uMid*1.1,aS2.w/6.283), smoothstep(0.6,1.,m));
    col=mix(col, mix(uDeep*1.3,uHi,step(0.7,fract(aS1.w*7.7))), 0.35*fract(aS1.w*3.3)*(1.-uP1.x));
    float ph=aS2.z*6.2832; float rim=pow(abs(cos(ph)),2.);
    vec3 tc=mix(mix(uHi,uLil,0.5+0.25*sin(u*5.)), mix(uMid,uDeep*1.3,0.5+0.5*sin(u*7.+1.)), rim);
    col=mix(col,tc,uP1.x); vis*=mix(1.,mix(1.5,0.12,rim),uP1.x);
  } else if(uMode==2){
    col=mix(uHi,uLil,smoothstep(0.,0.25,u)); col=mix(col,uMid,smoothstep(0.25,0.6,u)); col=mix(col,uDeep,smoothstep(0.55,1.,u));
    vis*=mix(1.1,0.7,u)*smoothstep(0.,0.08,u);
  } else {
    float borda=abs(aS2.x*2.-1.);
    col=mix(uHi,uLil,smoothstep(0.,0.45,borda)); col=mix(col,uMid,smoothstep(0.45,0.95,borda));
    col=mix(col,mix(uMid,uDeep,0.35),smoothstep(0.35,1.,aS1.w)*0.75); // laterais e fundo da letra em violeta
    col=mix(col,uMid,uDiss*0.6);
  }
  col+=uHi*edge*0.35;
  vCol=col; vA=vis; vX=aB.y; vCore=clamp(base/3.,0.,1.);
}`;

export const FS_FIBRA = `#version 300 es
precision highp float;
in vec3 vCol; in float vA; in float vX; in float vCore; out vec4 o;
void main(){ float prof=exp(-vX*vX*2.4); float hl=exp(-vX*vX*14.)*vCore*0.6; float a=(prof+hl)*vA; o=vec4(vCol*a,a); }`;

/* contas: os pontos da parede de partículas (onde as fibras terminam) e o brilho ao longo delas */
export const VS_CONTA = `#version 300 es
precision highp float;
in vec4 aS1; in vec4 aS2; in vec2 aBd;
${FIBRA}
uniform vec2 uRes; uniform float uDpr, uAlpha; uniform vec4 uCut;
out float vA;
void main(){
  float u=aBd.x;
  if(uMode==0 && uCut.w>0.001 && aBd.y<0.45){
    float wx0=uCut.x-(fract(aS2.w*3.71+aS1.w*1.3)-0.3)*0.035-0.008;
    float up=0., xp=2., uc=-1.;
    for(int i=1;i<=28;i++){ float uu=float(i)/28.; vec4 cc=uVP*uM*vec4(SP(uu,aS1,aS2),1.);
      if(cc.w<0.08){ up=uu; continue; }
      float xx=cc.x/cc.w*0.5+0.5;
      if(xx<wx0 && xp<1.9){ uc=mix(up,uu,clamp((xp-wx0)/max(xp-xx,1e-4),0.,1.)); break; }
      up=uu; xp=xx; }
    if(uc<0.){ gl_Position=vec4(2.,2.,2.,1.); vA=0.; return; }
    vec4 cw=uVP*uM*vec4(SP(uc,aS1,aS2),1.);
    float r1=fract(aS2.w*7.31+aBd.y*3.7), r2=fract(aS2.w*13.7+aBd.x*5.3);
    cw.x+=(r1-0.5)*0.006*2.*cw.w;
    vA=uAlpha*uCut.w*mix(0.7,1.9,r2)*(0.55+0.45*aS1.z);
    float wsz=min(uRes.x,uRes.y*1.6)/(1440.*uDpr);
    gl_PointSize=min((3.0+r2*r2*10.)*(${CZ}/cw.w)*mix(0.6,1.,clamp(wsz,0.,1.)),13.)*uDpr;
    vA*=mix(0.55,1.,clamp(wsz*1.6,0.,1.));
    if(r1>0.93){ gl_PointSize=min(gl_PointSize*7.,110.*uDpr); vA*=0.16; }
    gl_Position=cw; return;
  }
  vec4 c=uVP*uM*vec4(SP(u,aS1,aS2),1.);
  if(c.w<0.08){gl_Position=vec4(2.,2.,2.,1.);vA=0.;return;}
  float xs=c.x/c.w*0.5+0.5;
  float side = uCut.y>0.5 ? xs-uCut.x : uCut.x-xs;
  float vis=uAlpha*smoothstep(-0.002,0.01,side);
  float edge=exp(-pow(side*uRes.x/(16.*uDpr),2.));
  vis*=mix(0.35,1.6,edge)*(1.-smoothstep(uRev-0.04,uRev,u))*smoothstep(0.2,0.45,u);
  vA=vis; gl_PointSize=(1.4+aBd.y*2.4)*uDpr*(${CZ}/c.w);
  gl_Position=c;
}`;

export const FS_CONTA = `#version 300 es
precision highp float; in float vA; out vec4 o; uniform vec3 uHi;
void main(){ vec2 d=gl_PointCoord-0.5; float a=smoothstep(0.5,0.0,length(d))*vA; o=vec4(uHi*a*1.8,a); }`;

/* bokeh: discos grandes e desfocados que flutuam devagar */
export const VS_BOKEH = `#version 300 es
precision highp float;
in vec4 aP; uniform vec2 uRes; uniform float uTime, uAlpha, uDpr, uShift, uOffY;
out float vA;
void main(){
  float sp=0.35+aP.w;
  vec2 p=vec2(fract(aP.x - uTime*0.012*sp - uShift*0.05*sp), fract(aP.y + sin(uTime*0.3+aP.w*9.)*0.01 - uShift*0.03*sp + uOffY));
  vA=uAlpha*(0.3+0.7*aP.w);
  gl_PointSize=(10.+aP.z*aP.z*150.)*uDpr*uRes.y/(900.*uDpr);
  gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
}`;

export const FS_BOKEH = `#version 300 es
precision highp float; in float vA; out vec4 o; uniform vec3 uMid;
void main(){ float d=length(gl_PointCoord-0.5)*2.; float a=(smoothstep(1.,0.55,d)*0.5+smoothstep(1.,0.85,d)*0.2)*vA*0.42; o=vec4(uMid*a,a);}`;

/* tela cheia: desfoque (bloom) e composição final */
export const VS_QUADRO = `#version 300 es
in vec2 aQ; out vec2 vUv; void main(){vUv=aQ*0.5+0.5; gl_Position=vec4(aQ,0.,1.);}`;

export const FS_DESFOQUE = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uD;
void main(){ vec4 c=texture(uT,vUv)*0.227027;
  c+=(texture(uT,vUv+uD*1.3846)+texture(uT,vUv-uD*1.3846))*0.316216;
  c+=(texture(uT,vUv+uD*3.2308)+texture(uT,vUv-uD*3.2308))*0.070270; o=c; }`;

export const MAX_PROTECOES = 8;

export const FS_COMPOR = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uS,uB1,uB2; uniform vec3 uBg,uHi,uGc; uniform vec4 uGlow, uGlow2; uniform vec2 uRes;
uniform vec4 uReg; uniform float uRegF; uniform vec4 uProt[${MAX_PROTECOES}]; uniform int uProtN; uniform float uProtK, uFeather, uW1, uW2, uExp;
float caixa(vec2 p, vec4 r, float f){
  return smoothstep(r.x-f,r.x,p.x)*(1.-smoothstep(r.z,r.z+f,p.x))*smoothstep(r.y-f,r.y,p.y)*(1.-smoothstep(r.w,r.w+f,p.y));
}
void main(){
  vec3 s=texture(uS,vUv).rgb, b1=texture(uB1,vUv).rgb, b2=texture(uB2,vUv).rgb;
  vec3 c=s+b1*uW1+b2*uW2;
  vec2 px=vec2(vUv.x,1.-vUv.y)*uRes;
  float d=length(px-uGlow.xy)/(uGlow.w*uRes.y+1.);
  c+=uGc*(exp(-d*d)*0.9+exp(-d*d*0.08)*0.08)*uGlow.z;
  float d2=length(px-uGlow2.xy)/(uGlow2.w*uRes.y+1.);
  c+=uHi*(exp(-d2*d2)*0.9+exp(-d2*d2*0.08)*0.08)*uGlow2.z;
  // só dentro da região da cena; atrás de textos e botões a luz fica bem mais fraca
  // a borda de baixo do palco, quando aparece na tela (celular), esmaece em vez de cortar as fibras
  float m=caixa(px,uReg,1.)*(1.-smoothstep(uReg.w-uRegF,uReg.w+.5,px.y)*step(.5,uRegF));
  float p=0.;
  for(int i=0;i<${MAX_PROTECOES};i++){ if(i>=uProtN) break; p=max(p,caixa(px,uProt[i],uFeather)); }
  m*=1.-uProtK*p;
  c=vec3(1.)-exp(-c*uExp*m);
  o=vec4(uBg+c*(1.-uBg),1.);
}`;
