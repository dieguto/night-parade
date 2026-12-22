// PROTOTYPE - NOT FOR PRODUCTION
// As cinco paisagens, da tarde ao amanhecer. Nenhuma imagem: cada pixel lança um raio no mundo descrito aqui.
// Contrato: `vec3 scene(vec3 ro, vec3 rd)` devolve luz linear; uMove é o caminho andado, uMood vai de 0 a 1 na fase.
(function (NP) {
  'use strict';
  const { noise, shapes } = NP.glsl;

  const HEAD = noise + shapes + `
in vec2 uv; out vec4 o;
uniform vec2 uRes; uniform float uTime,uMove,uMood,uFlash,uSway;
`;
  /** Câmera: altura, inclinação e lente de cada lugar. */
  const main = (cam) => `
void main(){
  vec2 p=(uv*2.-1.)*vec2(uRes.x/uRes.y,1.);
  ${cam}
  rd.yz*=rot(pitch); rd.xy*=rot(-uSway*.05); rd.xz*=rot(uSway*.04);
  vec3 c=scene(ro,rd); o=vec4(max(c,0.),1.);
}`;

  // ---------------------------------------------------------------- 1. portais na água
  const GATES = HEAD + `
const vec3 SUN=normalize(vec3(-.12,.075,1.));
vec3 sky(vec3 d){
  float y=max(d.y,0.),s=max(dot(d,SUN),0.);
  vec3 c=mix(vec3(1.05,.36,.10),vec3(.50,.17,.20),smoothstep(0.,.16,y));
  c=mix(c,vec3(.085,.075,.19),smoothstep(.08,.55,y));
  c+=vec3(1.5,.55,.14)*pow(s,14.)*.55+vec3(7.,3.,.9)*smoothstep(.9988,.9994,s)+vec3(2.2,.9,.25)*pow(s,220.);
  vec2 q=d.xz/(y+.09); float f=fbm2(q*.75+vec2(uTime*.012,0.)),f2=fbm2(q*vec2(.35,1.9)+9.);
  float cl=smoothstep(.46,.78,f*.62+f2*.45)*smoothstep(.0,.12,y);
  vec3 lit=mix(vec3(.20,.085,.13),vec3(1.9,.62,.22),pow(s,3.)*.8+.12+.35*smoothstep(.62,.45,f));
  c=mix(c,lit,cl*.85);
  // Serras ao longe, em camadas.
  for(int i=0;i<3;i++){ float fi=float(i),a=atan(d.x,d.z); float m=.075-.02*fi+.055*n2(vec2(a*(7.+fi*5.)+fi*31.,fi))+.012*n2(vec2(a*48.,fi+7.)); c=mix(c,mix(vec3(.46,.17,.13),vec3(.10,.045,.075),fi/2.),smoothstep(.004,-.004,d.y-m)*.92); }
  return c;
}
const float GAP=17.;
vec2 gate(vec3 p){ // distância, material (1 laca, 2 preto, 3 corda)
  float id=floor(p.z/GAP); p.z=mod(p.z,GAP)-GAP*.5; p.x+=sin(id*1.7)*.5; vec3 a=p; a.x=abs(a.x);
  float b=length(max(abs(p-vec3(0,3.2,0))-vec3(5.4,3.9,.6),0.)); if(b>1.5) return vec2(b,1.);
  vec3 q=a-vec3(3.35-.045*(a.y),0.,0.);
  float pil=cyl(q-vec3(0,2.4,0),.30-.012*q.y,3.2);
  float foot=cyl(q-vec3(0,.05,0),.40,.62)-.03;
  float bend=a.x*a.x*.016;
  float nuki=box(p-vec3(0,4.35,0),vec3(4.2,.21,.15),.03);
  float wedge=box(a-vec3(3.72,4.35,0),vec3(.16,.11,.24),.02);
  float strut=box(p-vec3(0,4.98,0),vec3(.2,.45,.12),.02);
  float shim=box(p-vec3(0,5.55+bend,0),vec3(4.55,.2,.24),.03);
  float top=box(p-vec3(0,5.92+bend,0),vec3(5.05+(p.y-5.9)*.5,.17,.36),.04);
  float d=min(min(pil,nuki),min(strut,min(shim,wedge))),dk=min(foot,top);
  float sag=4.02-.55*(1.-pow(a.x/3.2,2.)); float rp=max(length(vec2(p.y-sag,p.z-.02))-.13+.02*sin(p.x*22.+p.y*9.),a.x-3.2);
  vec2 r=vec2(d,1.); if(dk<r.x) r=vec2(dk,2.); if(rp*.8<r.x) r=vec2(rp*.8,3.); return r;
}
// Lanternas flutuantes: uma por célula, longe do meio.
vec3 lampAt(vec2 c){ vec2 h=h22(c+3.); return vec3((c.x+.2+h.x*.6)*5.,.16+.03*sin(uTime*1.3+h.y*30.),(c.y+.2+h.y*.6)*5.); }
bool lit(vec2 c){ return abs(c.x+.5)>=1.&&h21(c)>=.32; }
vec2 map(vec3 p){ vec2 g=gate(p),c=floor(p.xz/5.); float l=1.6; if(lit(c)) l=min(l,box(p-lampAt(c),vec3(.19,.24,.19),.03)); return l<g.x?vec2(l,4.):g; }
vec3 haze(vec3 rd){ float s=max(rd.z,0.); return mix(vec3(.50,.20,.17),vec3(1.05,.42,.16),pow(s,5.)); }
float wave(vec2 p){ float t=uTime; p=mat2(.8,.6,-.6,.8)*p; float w=.5*n2(p*.5+vec2(t*.22,-t*.12)); p=mat2(.6,.8,-.8,.6)*p; w+=.24*n2(p*1.35-vec2(t*.35,t*.2)); p=mat2(.8,.6,-.6,.8)*p; return w+.085*n2(p*3.7+vec2(-t*.6,t*.5)); }
vec3 shade(vec3 p,vec3 rd,float m,float t){
  if(m>3.5) return vec3(3.4,1.35,.34)*(.55+.45*n2f(p.xz*9.+uTime))*(.6+.4*smoothstep(.45,.0,p.y));
  vec3 n=vec3(0); for(int i=0;i<4;i++){ vec3 e=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.); n+=e*map(p+e*(.003+.0006*t)).x; } n=normalize(n);
  float w=fbm2(p.xy*vec2(1.6,.5)+p.z*2.),g=n2f(vec2(p.x*11.+p.z*11.,p.y*.9)),strand=sin(p.x*22.+p.y*9.+p.z*14.);
  vec3 base=m<1.5?mix(vec3(.50,.045,.018),vec3(.22,.028,.02),smoothstep(.35,.75,w))*(.72+.4*g):m<2.5?vec3(.022,.02,.022):vec3(.42,.33,.19)*(.7+.3*strand);
  base=mix(base,vec3(.05,.035,.03),smoothstep(.9,.1,p.y+w*.6)*.7);
  float dif=max(dot(n,SUN),0.),amb=.5+.5*n.y; vec3 r=reflect(rd,n);
  vec3 c=base*(vec3(3.4,1.35,.45)*dif+vec3(.24,.17,.33)*amb+vec3(.5,.2,.08)*max(-n.y,0.)*.8);
  float f=pow(1.-max(dot(n,-rd),0.),4.); return c+mix(vec3(.16,.11,.24),vec3(1.2,.5,.2),pow(max(dot(r,SUN),0.),3.))*(.02+.25*f)*(m<2.5?1.:.1);
}
vec3 scene(vec3 ro,vec3 rd){
  vec3 c=vec3(0),k=vec3(1); float far=0.;
  for(int pass=0;pass<2;pass++){
    float t=.2,m=0.,tm=pass==0?120.:55.,w=rd.y<0.?-ro.y/rd.y:1e4; tm=min(tm,w); bool hit=false; vec3 gl=vec3(0);
    for(int i=0;i<84;i++){ vec3 p=ro+rd*t; if(p.y>6.6&&rd.y>0.) break; vec2 h=map(p),q=floor(p.xz/5.);
      if(lit(q)){ vec3 d=p-lampAt(q); gl+=vec3(1.,.36,.08)*.018/(dot(d,d)+.08)*min(h.x,1.); }
      if(h.x<.0016*(t+far)+.0008){ m=h.y; hit=true; break; } t+=min(h.x*.92,3.); if(t>tm) break; }
    vec3 hz=haze(rd); c+=k*gl*.8;
    if(hit){ float T=t+far; c+=k*mix(shade(ro+rd*t,rd,m,T),hz*.85,1.-exp(-T*T*.00016)); break; }
    if(pass==1||w>900.){ c+=k*mix(sky(vec3(rd.x,abs(rd.y),rd.z)),hz*.85,1.-exp(-far*far*.00006)); break; }
    vec3 p=ro+rd*w; vec2 e=vec2(.05+w*.003,0); float s=.075/(1.+w*.03);
    vec3 n=normalize(vec3((wave(p.xz-e.xy)-wave(p.xz+e.xy))*s/e.x,1.,(wave(p.xz-e.yx)-wave(p.xz+e.yx))*s/e.x));
    float F=.03+.97*pow(1.-max(dot(n,-rd),0.),5.); F=mix(F,1.,.26); float f=1.-exp(-w*w*.00005);
    c+=k*mix(vec3(.012,.018,.026)*(1.-F),hz*.85,f); k*=F*(1.-f); rd=reflect(rd,n); rd.y=abs(rd.y)+.004; ro=p+rd*.03; far=w;
  }
  return c;
}` + main(`vec3 ro=vec3(sin(uMove*.05)*.5+uSway*.5,2.75,uMove); vec3 rd=normalize(vec3(p.x,p.y,1.55)); float pitch=-.13;`);

  // ---------------------------------------------------------------- 2. pinheiros na neve
  const PINES = HEAD + `
const vec3 MOON=normalize(vec3(.30,.42,1.));
vec3 sky(vec3 d){
  float y=max(d.y,0.),s=max(dot(d,MOON),0.);
  vec3 c=mix(vec3(.10,.16,.30),vec3(.012,.022,.065),smoothstep(0.,.6,y));
  c+=vec3(.35,.5,.8)*(pow(s,40.)*.32+pow(s,400.)*.5);
  float disc=smoothstep(.9982,.99845,s); if(disc>0.){ vec3 u=normalize(cross(MOON,vec3(0,1,0))),v=cross(u,MOON); vec2 q=vec2(dot(d,u),dot(d,v))*17.; c=mix(c,vec3(2.1,2.4,2.9)*(.55+.6*fbm2(q*2.3+4.)),disc); }
  vec2 g=d.xy/max(d.z,.2)*95.; vec2 id=floor(g); float st=step(.985,h21(id)); c+=st*smoothstep(.45,0.,length(fract(g)-.5))*vec3(.7,.85,1.2)*(.6+.4*sin(uTime*3.+id.x))*smoothstep(.05,.4,y);
  // Aurora: cortinas finas dobradas pelo ruído.
  float x=d.x/(d.z+.4); for(int i=0;i<3;i++){ float fi=float(i),b=.33+fi*.09+.10*sin(x*3.1+uTime*.09+fi*2.)+.05*n2(vec2(x*6.+uTime*.12,fi)); float r=exp(-pow(max(y-b,0.)*7.,1.))*smoothstep(b-.035,b+.01,y); r*=.45+.55*n2(vec2(x*34.+fi*9.,uTime*.4)); c+=mix(vec3(.03,.52,.30),vec3(.20,.10,.55),sat((y-b)*4.))*r*.30; }
  return c;
}
float path(float z){ return sin(z*.045)*3.+sin(z*.021)*4.; }
float ground(vec2 p){ float x=abs(p.x-path(p.y)); return smoothstep(2.,26.,x)*9.+(n2(p*.16)-.5)*1.7*smoothstep(1.5,7.,x)+.22*n2(p*.75)*smoothstep(1.,4.,x); }
vec3 tree(vec2 c){ vec2 h=h22(c); vec2 q=(c+.18+h*.64)*3.4; float x=abs(q.x-path(q.y)); return vec3(q,x<4.2||h21(c+9.)<.22?0.:3.4+3.6*h.x*h.y+smoothstep(6.,20.,x)*1.8); }
float pine(vec3 p,float H,out float up){ // copa em saias: cone com degraus e galhos
  float y=p.y/H,a=atan(p.x,p.z); up=0.; float k=fract(y*6.5+.02*sin(a*5.)); float r=(1.-y)*H*.25*(.45+.62*(1.-k)); r*=1.+.12*sin(a*9.+y*31.)+.07*sin(a*17.+y*13.);
  up=smoothstep(.62,.98,1.-k*.9); float d=(length(p.xz)-r)*.55; d=max(d,p.y-H); return max(d,.35-p.y);
}
float map(vec3 p,out float m,out float up){
  float g=ground(p.xz),d=(p.y-g)*.72; m=0.; up=1.; vec2 c0=floor(p.xz/3.4); vec2 s=sign(fract(p.xz/3.4)-.5);
  if(d<7.) for(int i=0;i<4;i++){ vec2 c=c0+vec2(i&1,i>>1)*s; vec3 t=tree(c); if(t.z<=0.) continue; vec2 v=p.xz-t.xy; float u,e=length(v)-t.z*.32; if(e<min(d,.6)) e=pine(vec3(v.x,p.y-smoothstep(2.,26.,abs(t.x-path(t.y)))*9.+.9,v.y),t.z,u); if(e<d){ d=e; m=1.; up=u; } }
  return d;
}
vec3 scene(vec3 ro,vec3 rd){
  ro.x+=path(ro.z); ro.y+=0.; float t=.4,m=0.,up=1.,d=0.; bool hit=false;
  for(int i=0;i<88;i++){ vec3 p=ro+rd*t; if(p.y>19.&&rd.y>0.) break; d=map(p,m,up); if(d<.0028*t){ hit=true; break; } t+=min(d,1.8+t*.03); if(t>110.) break; }
  vec3 c=sky(rd),fog=mix(vec3(.10,.155,.28),vec3(.24,.34,.55),pow(max(dot(rd,MOON),0.),5.));
  if(hit){
    vec3 p=ro+rd*t; float a,b; float M=m,U=up; vec3 n=vec3(0); for(int i=0;i<4;i++){ vec3 e=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.); n+=e*map(p+e*(.03+.003*t),a,b); } n=normalize(n);
    float snow=M<.5?1.:smoothstep(.25,.75,U*.8+n.y*.5+.25*n2(p.xz*7.)-.1);
    vec3 base=mix(vec3(.016,.030,.024),vec3(.80,.86,.95),snow);
    float sh=1.,q=.15; for(int i=0;i<12;i++){ float h=map(p+n*.08+MOON*q,a,b); sh=min(sh,6.*h/q); q+=clamp(h,.22,1.6); if(sh<.01||q>16.) break; } sh=sat(sh);
    float nl=max(dot(n,MOON),0.),ao=sat(map(p+n*.5,a,b)/.4)*.6+.4;
    c=base*(vec3(.62,.80,1.25)*1.15*nl*sh+vec3(.070,.115,.24)*(.55+.45*n.y)*ao*1.3);
    float river=smoothstep(1.9,1.2,abs(p.x-path(p.z))+.6*n2(p.xz*.8)); if(M<.5&&river>0.){ vec3 r=reflect(rd,normalize(vec3(n2(p.xz*3.)-.5,14.,n2(p.zx*3.)-.5))); c=mix(c,sky(vec3(r.x,abs(r.y),r.z))*.75+vec3(.01,.03,.05)+.05*smoothstep(.05,.0,abs(fbm2(p.xz*.9)-.47))*exp(-t*.05),river); }
    if(M<.5){ vec2 g=floor(p.xz*26.); c+=step(.992,h21(g))*sh*vec3(.6,.8,1.1)*max(0.,1.-t*.05)*(.5+.5*sin(uTime*2.+h21(g+1.)*50.)); }
    c=mix(c,fog,1.-exp(-t*.013-t*t*.00016));
  } else c=mix(c,fog,smoothstep(.16,-.05,rd.y)*.9);
  return c;
}` + main(`vec3 ro=vec3(uSway*.6,6.1,uMove); vec3 rd=normalize(vec3(p.x,p.y,1.5)); float pitch=-.24;`);

  // ---------------------------------------------------------------- 3. mar de tempestade
  const STORM = HEAD + `
const vec3 GLOW=normalize(vec3(.25,.16,1.));
vec3 sky(vec3 d){
  float y=max(d.y,.0); vec2 q=d.xz/(y+.16); q.y+=uMove*.02; float f=fbm2(q*.55+uTime*.02),g=fbm2(q*1.35-uTime*.035+f*2.2);
  float dens=smoothstep(.22,.8,f*.55+g*.55); vec3 c=mix(vec3(.105,.145,.17),vec3(.013,.019,.027),dens);
  c+=vec3(.13,.22,.24)*pow(max(dot(d,GLOW),0.),7.)*(1.-dens*.6);
  float fl=uFlash*(.25+1.5*smoothstep(.75,.25,g))*exp(-2.2*length(d.xy-vec2(.32*sin(floor(uTime*.7)*7.),.33))); c+=vec3(.62,.72,1.15)*fl*2.;
  return mix(c,vec3(.085,.122,.138)+vec3(.05,.08,.085)*pow(max(dot(d,GLOW),0.),7.),smoothstep(.10,0.,y));
}
float oct(vec2 p,float ch){ p+=n2(p)*1.7-.85; vec2 w=1.-abs(sin(p)),s=abs(cos(p)); w=mix(w,s,w); return pow(1.-pow(w.x*w.y,.65),ch); }
float sea(vec2 p,int n){ float f=.155,a=.78,ch=3.6,h=0.; vec2 q=p; q.x*=.78; float t=uTime*1.05; h+=1.05*sin(p.y*.115-t*.55+.7*sin(p.x*.06)); 
  for(int i=0;i<n;i++){ h+=(oct((q+t)*f,ch)+oct((q-t)*f,ch))*a*.52; q=mat2(1.6,1.2,-1.2,1.6)*q; f*=1.18; a*=.24+.03*float(i); ch=mix(ch,1.,.2); } return h; }
vec3 scene(vec3 ro,vec3 rd){
  vec3 c=sky(rd); if(rd.y>.10) return c;
  float t0=max((3.6-ro.y)/min(rd.y,-1e-3),0.),t1=min((-2.2-ro.y)/min(rd.y,-1e-3),260.),t=t0; float hp=0.,tp=t0; bool hit=false; if(rd.y>=-.001) return c;
  for(int i=0;i<44;i++){ vec3 p=ro+rd*t; float h=p.y-sea(p.xz,3); if(h<0.){ t=mix(tp,t,hp/(hp-h)); hit=true; break; } hp=h; tp=t; t+=max(h*.62,.04+t*.008); if(t>t1) break; }
  if(!hit) t=min(t,t1);
  vec3 p=ro+rd*t; float e=.05+t*.004; float h=sea(p.xz,6); vec3 n=normalize(vec3(h-sea(p.xz+vec2(e,0),6),e,h-sea(p.xz+vec2(0,e),6)));
  float F=.02+.98*pow(1.-max(dot(n,-rd),0.),5.); F=min(F,.72); vec3 r=reflect(rd,n); r.y=abs(r.y);
  vec3 deep=vec3(.004,.020,.027),sss=vec3(.018,.155,.145); float crest=smoothstep(.2,2.9,h);
  vec3 w=deep+sss*crest*(.30+.8*pow(max(dot(rd,GLOW),0.),3.))*1.1; c=mix(w,sky(r)*1.25,F);
  vec3 L=normalize(vec3(.3*sin(floor(uTime*.7)*7.),.55,1.)); c+=vec3(.7,.85,1.3)*uFlash*(pow(max(dot(r,L),0.),24.)*1.3+.10*max(dot(n,L),0.));
  c+=vec3(.42,.60,.62)*pow(max(dot(r,GLOW),0.),70.)*.55;
  // Espuma: nas cristas e em renda que escorre.
  float lace=fbm2(p.xz*1.7+n.xz*1.5-uTime*.2),fo=smoothstep(1.5,3.1,h+lace*1.5-.45)*smoothstep(.36,.66,lace+crest*.28)+.22*smoothstep(.09,.0,abs(lace-.47))*smoothstep(.6,2.4,h);
  c=mix(c,vec3(.40,.50,.53)*(.55+.5*n.y)+uFlash*.5,sat(fo)*.8*exp(-t*.012));
  return mix(c,vec3(.085,.122,.138)+vec3(.05,.08,.085)*pow(max(dot(rd,GLOW),0.),7.),1.-exp(-t*.0085-t*t*.00004));
}` + main(`vec3 ro=vec3(uSway*1.2+uMove*.05,8.2+.7*sin(uTime*.4),uMove); vec3 rd=normalize(vec3(p.x,p.y,1.45)); float pitch=-.21; rd.xy*=rot(.03*sin(uTime*.33));`);

  // ---------------------------------------------------------------- 4. garganta de lava
  const FORGE = HEAD + `
vec3 plates(vec2 p){ // distância às fendas, altura da placa, semente
  vec2 i=floor(p),f=fract(p),mg,mr; float md=8.; vec2 best;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),q=g+.15+.7*h22(i+g)-f; float d=dot(q,q); if(d<md){ md=d; mr=q; mg=g; } }
  md=8.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=mg+vec2(x,y),q=g+.15+.7*h22(i+g)-f; if(dot(mr-q,mr-q)>1e-4) md=min(md,dot(.5*(mr+q),normalize(q-mr))); }
  return vec3(md,h21(i+mg+5.),h21(i+mg+11.));
}
float path(float z){ return sin(z*.05)*2.2; }
float rock(vec2 p,out float crack){
  vec2 w=p*.42+.35*vec2(n2(p*.7),n2(p*.7+9.)); vec3 v=plates(w); float x=abs(p.x-path(p.y));
  float flow=smoothstep(2.3,.9,x+1.1*n2(p*.35)); crack=mix(v.x,-.04,flow);
  float h=smoothstep(0.,.16,v.x)*(.35+.35*v.y)*(1.-flow); h+=.30*fbm2h(p*1.6)*smoothstep(0.,.2,crack);
  h+=smoothstep(5.,17.,x)*(5.5+3.*n2(p*.13))+smoothstep(4.,12.,x)*1.6*abs(n2(p*.38)-.5); return h;
}
vec3 fire(float x){ return vec3(2.6,.50,.045)*x+vec3(3.2,2.1,.55)*x*x*x; }
vec3 sky(vec3 d){
  float y=max(d.y,0.); vec2 q=d.xz/(y+.2); float f=fbm2(q*.6+vec2(0,uTime*.035)),g=fbm2(q*1.5+f*2.-uTime*.03);
  vec3 c=mix(vec3(.30,.062,.018),vec3(.016,.010,.012),smoothstep(0.,.42,y)); c+=vec3(.42,.095,.02)*smoothstep(.62,.25,g)*exp(-y*3.4)*.9;
  float a=d.x/max(d.z,.1); float cone=.34-abs(a-.06)*.78+.02*n2(vec2(a*36.,2.)); cone=min(cone,.262+.012*n2(vec2(a*70.,5.)));
  float col=exp(-pow((a-.06-.07*sin(y*7.+uTime*.2)*y)*(9.-y*9.),2.))*smoothstep(.2,.32,y); float puff=fbm3(vec3(a*7.,y*7.-uTime*.35,uTime*.06));
  c=mix(c,mix(vec3(.05,.025,.022),vec3(1.5,.30,.05),exp(-(y-.25)*8.)*puff*1.3),col*smoothstep(.25,.6,puff));
  if(y<cone){ float v=smoothstep(.016,.0,abs(a-.06+.05*(n2(vec2(y*24.,1.))-.5)*(1.3-y*4.))-.004)*smoothstep(-.02,.2,y); c=mix(vec3(.030,.013,.012)+vec3(.13,.028,.01)*exp(-y*13.),fire(.75),v*.85); }
  c+=vec3(1.6,.36,.06)*exp(-22.*length(vec2(a-.06,(y-.275)*1.3)))*(.8+.2*sin(uTime*5.)); return c;
}
vec3 scene(vec3 ro,vec3 rd){
  ro.x+=path(ro.z); float t=.5,cr=0.,h=0.,tp=t,hp=1.; bool hit=false; vec3 glow=vec3(0);
  for(int i=0;i<76;i++){ vec3 p=ro+rd*t; if(p.y>9.5&&rd.y>0.) break; h=p.y-rock(p.xz,cr); if(h<.002*t){ hit=true; break; } glow+=vec3(1.,.19,.025)*exp(-max(h,0.)*1.1)*smoothstep(.12,-.05,cr)*.0055*min(h,2.); t+=h*.5; if(t>85.) break; }
  vec3 c=sky(rd),fog=vec3(.24,.055,.022)+vec3(.45,.10,.02)*pow(max(rd.z,0.),12.)*.4;
  if(hit){
    vec3 p=ro+rd*t; float e=.025+.0025*t,a; float r0=rock(p.xz,cr); vec3 n=normalize(vec3(r0-rock(p.xz+vec2(e,0),a),e,r0-rock(p.xz+vec2(0,e),a)));
    float g=fbm2(p.xz*5.); vec3 base=mix(vec3(.030,.026,.027),vec3(.075,.062,.058),g);
    vec2 fl=p.xz*vec2(1.1,.8)-vec2(0,uTime*.45); float crust=fbm2(fl+fbm2(fl*1.7+uTime*.08)*1.3);
    float hot=smoothstep(.06,-.03,cr)*(.42+.85*smoothstep(.35,.62,crust)); hot*=.85+.15*sin(uTime*1.7+p.z*.4);
    float near=exp(-max(cr,0.)*9.); vec3 hv=normalize(vec3(.05,.7,1.)-rd);
    c=base*(vec3(1.25,.24,.045)*near*2.1*(.4+.6*(1.-n.y))+vec3(.13,.055,.045)*(.4+.6*n.y)+vec3(1.1,.28,.07)*max(dot(n,normalize(vec3(.05,.35,1.))),0.)*.9);
    c+=vec3(1.,.33,.10)*pow(max(dot(n,hv),0.),38.)*.16*(1.-hot); c+=fire(sat(hot))*.72; c=mix(c,fog,1.-exp(-t*.013-t*t*.00022));
  } else c=mix(c,fog,smoothstep(.12,-.05,rd.y)*.8);
  return c+glow;
}` + main(`vec3 ro=vec3(uSway*.5,5.2,uMove); vec3 rd=normalize(vec3(p.x,p.y,1.5)); float pitch=-.22; rd.xy+=.0016*vec2(sin(p.y*42.+uTime*7.),cos(p.x*37.+uTime*6.))*smoothstep(.5,-.4,p.y);`);

  // ---------------------------------------------------------------- 5. mar de nuvens
  const CLOUDS = HEAD + `
vec3 sunDir(){ return normalize(vec3(-.10,-.10+.235*uMood,1.)); }
const vec3 MOON=normalize(vec3(.22,.36,1.));
vec3 sky(vec3 d){
  vec3 S=sunDir(); float y=max(d.y,0.),s=max(dot(d,S),0.),k=smoothstep(.25,1.,uMood);
  vec3 night=mix(vec3(.085,.085,.21),vec3(.008,.011,.040),smoothstep(0.,.55,y)); vec3 dawn=mix(vec3(1.25,.52,.24),mix(vec3(.42,.27,.44),vec3(.075,.12,.34),smoothstep(.18,.65,y)),smoothstep(0.,.24,y));
  vec3 c=mix(night,dawn,k); c+=vec3(1.5,.60,.20)*pow(s,9.)*(.10+.62*k)+vec3(9.,5.,2.2)*smoothstep(.9986,.9993,s)*step(0.,S.y+.03);
  vec2 g=d.xy/max(d.z,.2)*120.; for(int i=0;i<2;i++){ vec2 id=floor(g); float r=h21(id+float(i)*7.); c+=(1.-k)*smoothstep(0.,.05,d.y)*step(.975,r)*smoothstep(.42,0.,length(fract(g)-.5))*mix(vec3(.6,.75,1.3),vec3(1.2,.85,.6),h11(r*99.))*(.5+.5*sin(uTime*2.+r*400.)); g=g*.53+13.; }
  vec2 mw=vec2(d.x*.75+d.y*.66,d.y*.75-d.x*.66); float band=exp(-pow((mw.x-.12)*4.5,2.))*fbm2(mw*vec2(9.,5.)+3.); c+=(1.-k)*vec3(.20,.17,.36)*band*smoothstep(.25,.7,fbm2(mw*14.))*1.3;
  float m=dot(d,MOON),disc=smoothstep(.9895,.98985,m); vec3 u=normalize(cross(MOON,vec3(0,1,0))),v=cross(u,MOON); vec2 q=vec2(dot(d,u),dot(d,v))*7.;
  float mare=fbm2(q*2.4+7.)*.7+fbm2(q*9.)*.3; vec3 face=vec3(1.75,1.62,1.38)*(.42+.85*smoothstep(.3,.62,mare))*sqrt(sat((m-.9895)/.0105)*.8+.2);
  c+=vec3(.30,.32,.52)*pow(max(m,0.),70.)*(1.-k*.8); c=mix(c,face,disc*(1.-.72*k)); return c;
}
#define DENS(NAME,OC) float NAME(vec3 p){ vec3 q=p*.17+vec3(0,0,uTime*.010); float base=n2f(p.xz*.035+4.)*3.6-1.2,s=0.,a=.5,w=0.; for(int i=0;i<OC;i++){ s+=a*n3(q); w+=a; q=q*2.07+vec3(1.7,9.2,3.1); a*=.48; } return sat((s/w*1.9-.62)-max(p.y-base-.6,0.)*.30-max(-3.5-p.y,0.)*.2)*1.25; }
DENS(dens4,4)
DENS(dens2,2)
vec3 scene(vec3 ro,vec3 rd){
  vec3 S=sunDir(); float k=smoothstep(.2,1.,uMood); vec3 L=normalize(mix(MOON,S+vec3(0,.10,0),k)),lc=mix(vec3(.50,.60,1.02),vec3(3.1,1.38,.62),k),amb=mix(vec3(.040,.050,.125),vec3(.34,.25,.40),k);
  vec3 bg=sky(rd),haze=mix(mix(vec3(.095,.10,.22),vec3(1.0,.44,.24),k),vec3(1.9,.85,.36),k*pow(max(dot(rd,S),0.),9.)); float top=6.5; if(rd.y>.12) return bg; float t=rd.y<0.?max((top-ro.y)/rd.y,0.):0.; t+=h21(gl_FragCoord.xy+fract(uTime)*61.)*.55; float T=1.; vec3 c=vec3(0);
  for(int i=0;i<58;i++){ vec3 p=ro+rd*t; if(T<.02||t>150.||(rd.y<0.&&p.y<-7.)) break; float d=dens4(p); float st=max(.42,t*.026);
    if(d>.01){ float s1=dens2(p+L*.9),s2=dens2(p+L*2.3); float sh=exp(-(s1*1.5+s2*1.7)*1.5),pw=1.-exp(-d*3.4); float cs=dot(rd,L),ph=.55+1.5*pow(sat(cs),7.);
      vec3 col=lc*sh*ph*(.35+.65*pw)+amb*(.55+.09*p.y+.4); col=mix(col,haze,1.-exp(-t*.014)); float a=1.-exp(-d*st*1.35); c+=T*a*col; T*=1.-a; }
    t+=st*(d>.01?1.:1.7); }
  return c+bg*T;
}` + main(`vec3 ro=vec3(uSway*1.2,9.4,uMove); vec3 rd=normalize(vec3(p.x,p.y,1.35)); float pitch=-.19;`);

  /** speed: unidades por segundo; key/fill: luz que o lugar joga na heroína, nas máscaras e no vidro dos projéteis. */
  NP.scenes = [
    { name: 'gates', fs: GATES, speed: 4.2, key: [2.6, 1.15, 0.5], fill: [0.20, 0.15, 0.30], sky: [0.9, 0.36, 0.2], dust: 'mote' },
    { name: 'pines', fs: PINES, speed: 4.6, key: [1.3, 1.6, 2.3], fill: [0.10, 0.16, 0.32], sky: [0.25, 0.42, 0.8], dust: 'snow' },
    { name: 'storm', fs: STORM, speed: 6.5, key: [1.1, 1.45, 1.7], fill: [0.09, 0.15, 0.19], sky: [0.2, 0.36, 0.42], dust: 'rain' },
    { name: 'forge', fs: FORGE, speed: 4.4, key: [2.7, 0.95, 0.35], fill: [0.24, 0.075, 0.05], sky: [0.8, 0.22, 0.07], dust: 'ember' },
    { name: 'clouds', fs: CLOUDS, speed: 5.5, key: [1.7, 1.5, 1.9], fill: [0.16, 0.15, 0.34], sky: [0.5, 0.42, 0.75], dust: 'mote' },
  ];
})(globalThis.NP);
