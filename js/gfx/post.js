// PROTOTYPE - NOT FOR PRODUCTION
// Programas de tela cheia: assentar a paisagem atrás do campo, brilho em pirâmide e a revelação final.
(function (NP) {
  'use strict';
  const { shapes, noise } = NP.glsl;

  /** Paisagem -> cena: escurece e esfria no campo durante cartões, desfoca fora dele e recebe a luz dos projéteis. */
  const SETTLE = noise + shapes + `
in vec2 uv; out vec4 o; uniform sampler2D uScene,uLight; uniform vec4 uField; uniform vec2 uRes; uniform vec3 uSpellTint; uniform float uSpell,uTime,uDim,uBlack; uniform vec2 uBoss;
void main(){
  vec2 px=uv*uRes,c=(uField.xy+uField.zw)*.5,h=(uField.zw-uField.xy)*.5; vec2 q=abs(px-c)-h; float out_=max(q.x,q.y); float inside=smoothstep(1.,-1.,out_); float far=1.-inside;
  vec3 s=textureLod(uScene,uv,far*3.2).rgb; if(far>.5){ s=vec3(0); for(int i=0;i<20;i++){ float a=float(i)*2.39996,r=sqrt((float(i)+.5)/20.)*.017; s+=textureLod(uScene,uv+vec2(cos(a)*uRes.y/uRes.x,sin(a))*r,2.6).rgb; } s/=20.; } // disco de lente fora de foco
  float lum=dot(s,vec3(.2126,.7152,.0722)); s=s/(1.+max(lum-.35,0.)*.9*uDim); // segura os claros para o projétil sempre ganhar
  vec2 f=(px-uField.xy)/(uField.zw-uField.xy); float dim=mix(1.,.56,uDim); vec3 col=s*dim;
  if(uSpell>.001){ // dentro do cartão o mundo vira noite: fumaça dobrada e um disco gravado girando devagar
    vec2 p=(f-uBoss)*vec2(uField.z-uField.x,uField.w-uField.y)/(uField.w-uField.y); float r=length(p),a=atan(p.y,p.x); vec2 w=p*2.6+vec2(uTime*.05,-uTime*.08); float n=fbm2(w+2.*fbm2(w*1.3+uTime*.06)); float k=abs(fract((a+uTime*.05)*8./6.2832)-.5); float pet=smoothstep(.02,.0,abs(r-(.30+.13*cos(k*6.2832))))+smoothstep(.012,.0,abs(r-(.52+.10*cos(k*12.566))))*.7+smoothstep(.008,.0,abs(r-.72))*.6;
    vec3 night=uSpellTint*(.012+.15*pow(n,3.))+uSpellTint*pet*.035; col=mix(col,mix(vec3(lum),s,.45)*mix(vec3(.30),uSpellTint,.45)*.30+night,uSpell*inside*.86); }
  vec3 L=texture(uLight,uv).rgb; L=L/(1.+dot(L,vec3(.33))*.8); col+=L*(col*1.6+.012)*inside;
  float vg=1.-.42*inside*pow(length((f-.5)*vec2(1.1,1.05)),2.4); col*=vg*mix(1.,.30,far*uDim);
  col*=1.-far*uDim*.55*exp(-max(out_,0.)*.06); // sombra da moldura
  o=vec4(col*(1.-uBlack),1.);
}`;

  const DOWN = `in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uFirst;
void main(){ vec3 s=vec3(0); float W=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ float w=(x==0?2.:1.)*(y==0?2.:1.); vec3 c=textureLod(uTex,uv+vec2(x,y)*uTexel,0.).rgb; if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,2.4,l); w/=1.+l*.25; } s+=c*w; W+=w; } o=vec4(min(s/W,vec3(24.)),1.); }`;
  const UP = `in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uGain;
void main(){ vec3 s=vec3(0); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) s+=textureLod(uTex,uv+vec2(x,y)*uTexel,0.).rgb*((x==0?2.:1.)*(y==0?2.:1.)); o=vec4(s/16.*uGain,1.); }`;

  /** Lente, brilho, curva de filme e grão. As ondas de choque entortam só o campo. */
  const REVEAL = `in vec2 uv; out vec4 o; uniform sampler2D uTex,uBloom; uniform vec2 uRes; uniform vec4 uField; uniform vec4 uWave0,uWave1,uWave2; uniform float uTime,uGrain,uWhite,uFringe,uSat;
vec2 push(vec2 p,vec4 w){ if(w.w<=0.) return vec2(0); vec2 d=p-w.xy; float r=length(d)+1e-3,k=(r-w.z)/(28.+w.z*.12); return -d/r*exp(-k*k)*w.w; }
vec3 film(vec3 x){ // curva neutra: preserva a cor até perto do branco
  x=max(x,0.); float m=max(x.r,max(x.g,x.b)); float t=m<.6?m:.6+.4*(1.-exp(-(m-.6)/.62)); vec3 c=x*(t/max(m,1e-4)); return mix(c,vec3(t),smoothstep(1.2,7.,m)*.8); }
void main(){
  vec2 p=uv*uRes; vec2 d=push(p,uWave0)+push(p,uWave1)+push(p,uWave2); vec2 a=clamp(p+d,uField.xy+1.,uField.zw-1.); bool in_=p.x>uField.x&&p.x<uField.z&&p.y>uField.y&&p.y<uField.w; vec2 q=in_?a/uRes:uv; vec2 f=(d*.10+(uv-.5)*uFringe*uRes*.004)/uRes;
  vec3 c=vec3(texture(uTex,q+f).r,texture(uTex,q).g,texture(uTex,q-f).b); c+=texture(uBloom,q).rgb*(in_?.115:.07);
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uSat); c=film(c*1.05)+uWhite; c=pow(clamp(c,0.,1.),vec3(1./2.2));
  float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.7,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*(uGrain*.012+.004); o=vec4(c,1.);
}`;

  NP.postShaders = { SETTLE, DOWN, UP, REVEAL };
})(globalThis.NP);
