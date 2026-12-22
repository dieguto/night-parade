// PROTOTYPE - NOT FOR PRODUCTION
// Projéteis e itens. Um atlas guarda o relevo de cada forma (normal, miolo, cobertura) e a luz é feita na hora,
// então o vidro gira e o brilho fica parado do lado da luz, como num objeto de verdade.
(function (NP) {
  'use strict';
  const { shapes } = NP.glsl;

  /** Atlas 4x4: xy = normal, z = miolo aceso, w = cobertura. */
  const RELIEF = shapes + `
in vec2 uv; out vec4 o;
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*sat(dot(q,d)/dot(d,d))); }
float star(vec2 p,float r){ float a=atan(p.x,p.y),s=6.2832/5.; a=mod(a+s*.5,s)-s*.5; p=length(p)*vec2(cos(a),abs(sin(a))); vec2 A=vec2(r,0),B=.46*r*vec2(cos(s*.5),sin(s*.5)); vec2 e=B-A,w=p-A; return (e.x*w.y-e.y*w.x)/length(e)*-1.; }
float rect(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
// distância com sinal da silhueta (negativa dentro)
float form(int k,vec2 p){
  if(k==0) return length(p)-.70; if(k==1) return length(p)-.84; if(k==2) return length(p)-.90; if(k==3) return abs(length(p)-.66)-.19;
  if(k==4){ float r=.42; float c=(.86*.86-r*r)/(2.*r); return length(vec2(p.x,abs(p.y)+c))-(c+r); }
  if(k==5){ vec2 a=abs(p); return max(dot(a,normalize(vec2(.36,.86)))-.318,a.y-.27); }
  if(k==6){ float w=.50*sqrt(sat((p.x+.86)/1.7))*(1.-.30*sat(p.x)); float d=(abs(p.y)-w)*.8; d=max(d,abs(p.x)-.84); return max(d,-(seg(p,vec2(1.05,0),vec2(.66,0))-.10*sat((p.x-.55)*3.))); }
  if(k==7) return rect(p,vec2(.84,.46),.05);
  if(k==8) return star(p.yx*vec2(1.,1.),.92);
  if(k==9){ float x=p.x; float w=.46*sqrt(sat((.62-x)/.45))*pow(sat((x+.94)/1.2),.8); return (abs(p.y+.07*sin(x*7.)*sat(-x))-w)*.75; }
  if(k==10){ vec2 a=vec2(p.x,abs(p.y)); float b=max(dot(a-vec2(.92,0),normalize(vec2(.40,.86))),-dot(a-vec2(-.18,0),normalize(vec2(1.,-.62)))); return min(b,max(a.y-.075,abs(p.x+.46)-.42)); }
  if(k==11){ vec2 a=vec2(p.x,abs(p.y)); vec2 u=rot(-.95)*(a-vec2(.24,.42)),l=rot(.75)*(a-vec2(-.34,.34)); float d=min(length(u*vec2(.80,1.35))-.42,length(l*vec2(.92,1.4))-.34); return min(d,seg(a,vec2(-.42,0),vec2(.50,0))-.06); }
  if(k==12){ float x=p.x; float w=.50*sqrt(sat(1.-pow((x-.30)/.52,2.))); if(x<.30) w=.50*pow(sat((x+.92)/1.22),1.5); return (abs(p.y)-w)*.72; }
  if(k==13){ float d=length(p-vec2(.12,.24))-.52; float t=max(length(p-vec2(-.0,-.05))-.82,-(length(p-vec2(-.40,-.02))-.62)); t=max(t,p.y-.35); d=min(d,t); return max(d,-(length(p-vec2(.14,.28))-.15)); }
  if(k==14) return max(length(p)-.84,-rect(p,vec2(.22),.03));
  float w=.15*sat((1.-abs(p.x))*2.5); return abs(p.y)-w;
}
float height(int k,vec2 p){
  float d=-form(k,p); if(d<=0.) return 0.;
  if(k==0) return sqrt(max(.70*.70-dot(p,p),0.)); if(k==1) return sqrt(max(.84*.84-dot(p,p),0.)); if(k==2) return sqrt(max(.9*.9-dot(p,p),0.));
  if(k==5||k==10) return d*1.25; if(k==8) return d*1.5; if(k==7) return min(d,.05)*1.4; if(k==11) return min(d,.10)*1.2+.03*sin(length(p)*40.);
  if(k==14) return min(d,.09)*1.3-.05*smoothstep(.03,.0,abs(abs(length(p)-.50)-.13)-.02);
  float w=k==3?.19:k==15?.15:.38; float t=sat(d/w); return w*sqrt(1.-(1.-t)*(1.-t));
}
float core(int k,vec2 p){
  float d=-form(k,p),r=length(p); if(k==0) return smoothstep(.20,.50,d); if(k==1) return smoothstep(.26,.56,d); if(k==2) return .85*smoothstep(.18,.62,d); if(k==3) return smoothstep(.05,.16,d);
  if(k==5||k==10) return smoothstep(.10,.24,d); if(k==7) return .92*step(.07,d)*(1.-smoothstep(.035,.02,min(min(abs(p.y),abs(abs(p.x-.1)-.22)+step(.28,abs(p.y))),abs(length(p-vec2(-.5,0))-.14)))); if(k==8) return smoothstep(.10,.30,d);
  if(k==9) return smoothstep(.05,.30,d)*smoothstep(-.75,.35,p.x); if(k==11) return smoothstep(.05,.20,d)*(.55+.45*sin(r*17.)); if(k==13) return .55*smoothstep(.12,.42,d); if(k==14) return .25*step(.1,d); if(k==15) return smoothstep(.02,.09,d);
  return smoothstep(.13,.36,d);
}
void main(){
  vec2 g=uv*4.,c=floor(g),p=(fract(g)*2.-1.)*1.06; int k=int(c.x+c.y*4.); float e=.012,h=height(k,p);
  vec2 n=vec2(height(k,p-vec2(e,0))-height(k,p+vec2(e,0)),height(k,p-vec2(0,e))-height(k,p+vec2(0,e)))/(2.*e); vec3 N=normalize(vec3(n,1.));
  float a=smoothstep(.014,-.014,form(k,p)); if(max(abs(p.x),abs(p.y))>1.02) a=0.;
  o=vec4(N.xy*.5+.5,core(k,p),a);
}`;

  /** Campo -> tela. uView = escala e deslocamento em coordenadas de recorte. */
  const PLACE = `uniform vec4 uView; vec4 place(vec2 p){ return vec4(p*uView.xy+uView.zw,0.,1.); }\n`;

  const BULLET_VS = PLACE + `
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aTint; layout(location=2) in vec2 aMore;
out vec2 vq; out vec3 vTint; out vec2 vDir; flat out float vCell,vGlow; out float vAlpha;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float c=cos(aPos.w),s=sin(aPos.w); vq=q; vDir=vec2(c,s); vTint=aTint.rgb; vAlpha=aTint.a; vCell=aMore.x; vGlow=aMore.y;
  gl_Position=place(aPos.xy+aPos.z*vec2(c*q.x-s*q.y,s*q.x+c*q.y)); }`;

  const BULLET_FS = shapes + `
in vec2 vq; in vec3 vTint; in vec2 vDir; flat in float vCell,vGlow; in float vAlpha; out vec4 o;
uniform sampler2D uRelief; uniform vec3 uKey,uSky; uniform float uSoft;
void main(){
  vec2 c=vec2(mod(vCell,4.),floor(vCell/4.)); vec2 q=(vq/1.06*.5+.5); vec2 du=dFdx(q)*.25,dv=dFdy(q)*.25; vec4 t=textureGrad(uRelief,(c+clamp(q,.004,.996))*.25,du,dv);
  if(uSoft>0.){ float d=length(vq); o=vec4(vTint*exp(-d*d*4.)*(1.-smoothstep(.8,1.,d))*vAlpha,0.)*uSoft; return; }
  if(t.a<.01) discard; vec2 m=t.xy*2.-1.; vec3 n=vec3(m.x*vDir.x-m.y*vDir.y,m.x*vDir.y+m.y*vDir.x,0.); n.z=sqrt(max(1.-dot(n.xy,n.xy),.02));
  float dif=sat(dot(n,normalize(vec3(-.45,-.65,.62)))),rim=pow(1.-n.z,1.6),k=t.z; vec3 r=reflect(vec3(0,0,-1),n);
  // vidro aceso por dentro: casca saturada, miolo branco, reflexo do céu e da luz principal
  vec3 deep=vTint*vTint*.50+vTint*.06; vec3 col=mix(deep,vTint*1.35,dif*.70+.22); col+=vTint*rim*1.1;
  vec3 hot=mix(vTint,vec3(1.),.88)*(1.55*vGlow); col=mix(col,hot,k);
  col+=uSky*.45*smoothstep(.1,.9,-r.y)*(1.-k*.6); col+=(uKey*.35+.9)*pow(sat(dot(r,normalize(vec3(-.45,-.65,.62)))),26.)*1.5;
  if(vCell>13.5&&vCell<14.5){ col=vTint*(.10+1.35*dif)+(uKey*.4+.7)*pow(sat(dot(r,normalize(vec3(-.45,-.65,.62)))),9.)*vTint*2.2+uSky*vTint*.4; }
  o=vec4(col,1.)*t.a*vAlpha;
}`;

  // Cortejo: recorta a pose no atlas assado.
  const TROUPE_FS = `
in vec2 vq; in vec3 vTint; in vec2 vDir; flat in float vCell,vGlow; in float vAlpha; out vec4 o; uniform sampler2D uAtlas;
void main(){ float f=fract(vGlow)*12.; vec2 q=vec2(vq.x,-vq.y)*.497+.5; float a=floor(f),b=mod(a+1.,12.); vec2 s=vec2(12.,4.);
  vec4 c=mix(texture(uAtlas,(vec2(a,vCell)+q)/s),texture(uAtlas,(vec2(b,vCell)+q)/s),fract(f)); o=vec4(c.rgb+vTint*c.a,c.a)*vAlpha; }`;

  /** Luzes e efeitos sem textura. O tipo decide a forma; tudo sai com alfa pré-multiplicado (alfa 0 = soma). */
  const GLOW_FS = shapes + NP.glsl.noise + `
in vec2 vq; in vec3 vTint; in vec2 vDir; flat in float vCell,vGlow; in float vAlpha; out vec4 o; uniform float uTime;
float ln(float d,float w){ float a=fwidth(d); return smoothstep(w+a,w-a,abs(d)); }
float tri(vec2 p,float r){ const float k=1.7320508; p.x=abs(p.x)-r; p.y=p.y+r/k; if(p.x+k*p.y>0.) p=vec2(p.x-k*p.y,-k*p.x-p.y)/2.; p.x-=clamp(p.x,-2.*r,0.); return -length(p)*sign(p.y); }
void main(){
  float r=length(vq),a=atan(vq.y,vq.x); int k=int(vCell+.5); vec3 c=vTint; float g=vGlow; vec4 res=vec4(0);
  if(k==0){ float f=exp(-r*r*5.)*(1.-smoothstep(.75,1.,r)); res=vec4(c*f,0.); }
  else if(k==1){ float w=.10*(1.-g)+.012; float f=exp(-pow((r-.86)/w,2.)); res=vec4(c*f,0.); }
  else if(k==2){ // círculo mágico: aros, hexagrama e marcas que lembram escrita
    float s=0.; s+=ln(r-.93,.006)+ln(r-.80,.004)+ln(r-.955,.0025)+ln(r-.42,.003); vec2 p=rot(uTime*.5)*vq,p2=rot(-uTime*.33)*vq; s+=.85*ln(tri(p,.69),.0045)+.85*ln(tri(-p,.69),.0045); s+=.5*ln(tri(p2,.36),.0035)+.5*ln(tri(-p2,.36),.0035);
    float an=(a+uTime*.22)*38./6.2832; vec2 cl=vec2(fract(an)-.5,(r-.865)/.10); float id=floor(an); float h1=h11(id*3.1),h2=h11(id*7.7),h3=h11(id*1.9); float w=.055; float gl=step(abs(cl.x),.32)*max(max(step(abs(cl.y-(h1-.5)*.7),w),step(abs(cl.x-(h2-.5)*.5),.07)*step(abs(cl.y),.40)),step(abs(cl.y+(h3-.5)*.8),w)); s+=gl*step(abs(cl.y),.44)*.8;
    float sp=pow(.5+.5*cos(a*24.-uTime*1.1),14.)*smoothstep(.955,.99,r)*smoothstep(1.,.965,r); float haze=.05*smoothstep(1.,.5,r)+.10*exp(-pow((r-.865)*14.,2.)); float fl=.72+.28*sin(uTime*2.+r*9.); res=vec4(c*(s*fl*1.25+sp+haze),haze*.6); }
  else if(k==3){ float f=smoothstep(.34,.28,r); float e=ln(r-.33,.05); res=vec4(mix(vec3(2.4),vec3(2.2,.10,.12),e),1.)*max(f,e); res.rgb+=c*.5*ln(r-.62-.03*sin(a*4.+uTime*4.),.018)*vec3(1.); }
  else if(k==4){ float f=exp(-vq.y*vq.y*(g>1.5?700.:14.))*exp(-vq.x*vq.x*3.)*(1.-smoothstep(.8,1.,r)); res=vec4(c*f*1.6,0.); }
  else if(k==5){ float n=fbm2(vq*2.1+g*31.); float f=smoothstep(1.,.15,r+(n-.5)*1.1); res=vec4(c*(.5+.8*n),1.)*f; }
  else if(k==6){ float f=ln(r-.94,.010),t=step(fract(a/6.2832+.25),g); res=vec4(c*f*(.18+1.1*t),0.); }
  else if(k==7){ vec2 p=vq; float n=n2(vec2(p.x*3.,p.y*3.+uTime*5.)+g*9.); p.x+=.20*(n-.5)*sat(-p.y+.4); float b=length(p*vec2(1.5,p.y<0.?.85:1.7)-vec2(0,.10)); float f=smoothstep(.72,.05,b); res=vec4(mix(c,vec3(1.9),smoothstep(.45,.95,f))*f*1.7,f*.55); }
  else { vec2 p=vq*6.; float n=fbm2(p*.4+uTime); float ray=pow(.5+.5*cos(a*8.+g*6.),6.); float f=exp(-r*r*3.)*(1.-smoothstep(.8,1.,r)); res=vec4(c*f*(.8+ray*1.4*n+1.6*exp(-r*r*22.)),0.); }
  o=res*vAlpha;
}`;

  NP.spriteShaders = { RELIEF, PLACE, BULLET_VS, BULLET_FS, TROUPE_FS, GLOW_FS };
})(globalThis.NP);
