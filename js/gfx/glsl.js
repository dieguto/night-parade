// PROTOTYPE - NOT FOR PRODUCTION
// Trechos de GLSL usados por vários programas: ruído, formas por distância e luz física.
(function (NP) {
  'use strict';
  const G = NP.glsl = {};

  G.screen = `out vec2 uv; void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(uv*2.-1.,0,1); }`;

  /** Ruído de valor 3D lido de uma textura 2D (camadas deslocadas), barato o bastante para nuvens. */
  G.noise = `
uniform sampler2D uNoise;
float h11(float n){ return fract(sin(n*127.1)*43758.5453); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
// n2 lê os quatro vizinhos e interpola à mão: o filtro da placa só tem 8 bits de peso e deixa degraus no relevo.
float n2(vec2 x){ vec2 i=floor(x),f=x-i; f=f*f*(3.-2.*f); ivec2 a=ivec2(i)&255,b=(a+1)&255;
  return mix(mix(texelFetch(uNoise,a,0).r,texelFetch(uNoise,ivec2(b.x,a.y),0).r,f.x),mix(texelFetch(uNoise,ivec2(a.x,b.y),0).r,texelFetch(uNoise,b,0).r,f.x),f.y); }
// n2f é a versão barata, para nuvens e manchas.
float n2f(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/256.,0.).r; }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec2 t=textureLod(uNoise,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.,0.).rg; return mix(t.x,t.y,f.z); }
float fbm2(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n2f(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float fbm2h(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float fbm3(vec3 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+vec3(7.1,3.7,1.3); a*=.5; } return s; }
`;

  G.shapes = `
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float ellipsoid(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float capsule(vec3 p,vec3 a,vec3 b,float ra,float rb){ vec3 pa=p-a,ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h)-mix(ra,rb,h); }
float cyl(vec3 p,float r,float h){ vec2 d=vec2(length(p.xz)-r,abs(p.y)-h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float torus(vec3 p,float R,float r){ return length(vec2(length(p.xy)-R,p.z))-r; }
`;

  /** GGX com Fresnel de Schlick e uma camada de verniz por cima. */
  G.light = `
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
vec3 brdf(vec3 n,vec3 v,vec3 l,vec3 base,float rough,float metal,float coat){
  float nl=sat(dot(n,l)); if(nl<=0.) return vec3(0);
  vec3 h=normalize(v+l); float nh=sat(dot(n,h)),nv=sat(dot(n,v))+1e-3,vh=sat(dot(v,h));
  vec3 f0=mix(vec3(.04),base,metal),F=f0+(1.-f0)*pow(1.-vh,5.);
  float a=rough*rough,k=a*.5; float vis=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
  vec3 c=base*(1.-metal)*(1.-F)/PI+F*ggx(nh,max(a,.004))*vis;
  c+=coat*(.04+.96*pow(1.-vh,5.))*ggx(nh,.012)*vis;
  return c*nl;
}
`;
})(globalThis.NP);
