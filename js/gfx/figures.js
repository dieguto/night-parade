// PROTOTYPE - NOT FOR PRODUCTION
// Corpos esculpidos por funções de distância: a moldura comum (câmera, luz, borda suave), a andarilha e o cortejo.
// Cada figura escreve `vec2 map(vec3 p)` (distância, material) e `Mat paint(vec3 p, vec3 n, float id)`.
(function (NP) {
  'use strict';
  const { noise, shapes, light } = NP.glsl;

  const HEAD = noise + shapes + light + `
in vec2 uv; out vec4 o;
uniform vec3 uKey,uKeyDir,uFill,uSky,uGlow; uniform vec4 uPose; uniform float uTime,uSpan,uPix,uEye,uFlash,uKind;
struct Mat{ vec3 base; float rough,metal,coat; vec3 emit; float soft; };
Mat mk(vec3 b,float r,float m,float c){ return Mat(b,r,m,c,vec3(0),0.); }
float ring01(float x,float w){ return smoothstep(w,0.,abs(x)); }
vec3 env(vec3 r){ // estúdio improvisado: céu do lugar, chão escuro e duas janelas de luz
  vec3 c=mix(uFill*.35,uSky*.75+uFill,smoothstep(-.4,.9,r.y)); c+=uKey*.55*smoothstep(.80,.97,dot(r,uKeyDir));
  c+=uKey*.16*smoothstep(-.1,.7,r.y)+(uKey*.5+.10)*smoothstep(.5,.95,-r.x*.8+r.y*.4); c+=(uSky*1.6+.12)*smoothstep(.06,.0,abs(r.x+.62)-.10)*smoothstep(.75,.3,abs(r.y-.1)); return c+uGlow*.25; }
`;

  /** `steps` marcha; vista de frente, com guinada e inclinação em uPose.xy e tombo em uPose.z. */
  const TAIL = (steps, tile = '') => `
vec3 grad(vec3 p,float h){ vec3 n=vec3(0); for(int i=0;i<4;i++){ vec3 e=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.); n+=e*map(p+e*h).x; } return normalize(n); }
void main(){
  vec2 q=uv*2.-1.; vec4 pose=uPose; ${tile}
  vec3 ro=vec3(q*uSpan*.62,5.),rd=normalize(vec3(q*uSpan,0.)-ro); mat2 a=rot(-pose.x),b=rot(pose.y),c=rot(pose.z);
  ro.xy*=c; rd.xy*=c; ro.yz*=b; rd.yz*=b; ro.xz*=a; rd.xz*=a;
  float t=5.-uSpan*1.25,tb=t,best=1e3,id=0.; vec2 h; float px=uSpan*uPix;
  for(int i=0;i<${steps};i++){ h=map(ro+rd*t); if(h.x<best){ best=h.x; tb=t; id=h.y; } if(h.x<px*.25||t>5.+uSpan*1.4) break; t+=h.x*.82; }
  float cover=1.-smoothstep(px*.3,px*1.5,best); if(cover<=0.){ o=vec4(0); return; }
  vec3 p=ro+rd*tb,n=grad(p,.004),v=-rd,L=uKeyDir; L.xy*=c; L.yz*=b; L.xz*=a; vec3 R=vec3(-.75,.25,-.6); R.xy*=c; R.yz*=b; R.xz*=a;
  float ao=0.,w=1.; for(int i=1;i<5;i++){ float s=.05*float(i); ao+=max(s-map(p+n*s).x,0.)*w; w*=.7; } ao=sat(1.-ao*3.2);
  float sh=1.,s=.05; for(int i=0;i<14;i++){ float d=map(p+n*.02+L*s).x; sh=min(sh,9.*d/s); s+=clamp(d,.03,.2); if(sh<.02||s>1.8) break; } sh=sat(sh);
  Mat m=paint(p,n,id);
  vec3 col=brdf(n,v,L,m.base,m.rough,m.metal,m.coat)*uKey*2.5*sh;
  col+=brdf(n,v,R,m.base,m.rough,m.metal,m.coat)*(uSky*2.4+.25);
  vec3 r=reflect(rd,n); float f=pow(1.-sat(dot(n,v)),5.); vec3 rw=r; rw.xz*=rot(pose.x); rw.yz*=rot(-pose.y);
  col+=m.base*(1.-m.metal)*(uFill*(.65+.35*n.y)+uGlow*.5+.02)*ao*1.25;
  vec3 f0=mix(vec3(.04),m.base,m.metal); col+=env(rw)*(f0+(max(vec3(1.-m.rough),f0)-f0)*f)*mix(1.,.35,m.rough)*mix(ao,1.,.3);
  col+=env(rw)*m.coat*(.03+.6*f)*ao; col+=m.soft*m.base*uKey*.22*sat(.5+.5*dot(n,L))*ao;
  col+=m.emit+uFlash*vec3(.55,.6,.75); o=vec4(col,1.)*cover;
}`;

  // ------------------------------------------------------------------ andarilha
  const HERO = HEAD + `
vec2 pick(vec2 a,float d,float id){ return d<a.x?vec2(d,id):a; }
vec2 map(vec3 p){
  float L=uPose.w,wv=sin(uTime*7.); vec3 q=p; vec2 r=vec2(1e3,0.);
  // chapéu de palha: cone raso
  vec3 h=q-vec3(0,.50,.0); h.yz*=rot(-.32); float hr=length(h.xz); float hat=max(dot(vec2(hr,h.y-.36),normalize(vec2(.36,.60))),-h.y-.0); hat=max(hat,-(dot(vec2(hr,h.y-.30),normalize(vec2(.36,.60))))); r=pick(r,hat*.9-.012,1.);
  r=pick(r,length(q-vec3(0,.50,.02))-.19,2.);
  float hy=sat((.45-q.y)/.95); vec3 hq=q-vec3(-L*.26*hy*hy+.045*sin(uTime*4.+hy*5.)*hy,0,.20+.10*hy); float hair=length(vec2(max(abs(hq.x)-.05*(1.-hy*.5),0.),hq.z))-(.085*(1.-hy*.72)); hair=max(hair,max(q.y-.5,-.52-q.y)); r=pick(r,hair*.75,2.);
  // casaco: cone com pregas e barra que bate no vento
  float cy=sat((.36-q.y)/.92),a=atan(q.x,q.z); vec3 cq=q; cq.x+=L*.16*cy*cy; float cr=mix(.15,.43,pow(cy,1.25))+.024*cy*sin(a*9.+uTime*5.)+.016*cy*sin(a*17.-uTime*7.);
  float coat=(length(cq.xz*vec2(1.,1.25))-cr)*.62; coat=max(coat,max(q.y-.36,-.56-.05*sin(a*4.+uTime*6.)-q.y)); r=pick(r,coat,3.);
  // mangas largas
  vec3 s=q; s.x=abs(s.x); float sd=sign(q.x); vec3 A=vec3(.13,.27,.02),B=vec3(.56,.01+.045*sin(uTime*5.+sd)+L*sd*.10,.12); vec3 ba=B-A; float k=sat(dot(s-A,ba)/dot(ba,ba)); vec3 sq=s-A-ba*k; float slv=length(sq*vec3(1.,.62,1.45))-mix(.075,.165,k*k)-.010*sin(k*26.+uTime*4.); r=pick(r,slv*.62,3.);
  r=pick(r,capsule(s,B-vec3(.02,0,0),B+vec3(.09,.02,0),.042,.036),5.);
  // laço dourado
  vec3 bq=s-vec3(.11,.055,.33); bq.xy*=rot(.35); r=pick(r,ellipsoid(bq,vec3(.13,.07,.045))*.8,4.); r=pick(r,length(q-vec3(0,.05,.35))-.045,4.);
  // hakama e pés
  float py=sat((-.35-q.y)/.42); float pr=.27+.05*py+.014*sin(a*22.); r=pick(r,max((length(q.xz*vec2(1.,1.3))-pr)*.7,max(q.y+.35,-.76-q.y)),5.);
  vec3 f=s-vec3(.10,0,0); r=pick(r,capsule(f,vec3(0,-.7,.0),vec3(.01,-.97,.10+.03*sin(uTime*3.+sd)),.05,.035),6.);
  return r;
}
Mat paint(vec3 p,vec3 n,float id){
  if(id<1.5){ vec3 h=p-vec3(0,.50,0); h.yz*=rot(-.32); float a=atan(h.x,h.z),r=length(h.xz); float w=.5+.5*sin(r*150.+sin(a*60.)*1.2),k=n2(vec2(a*16.,r*26.)); vec3 b=mix(vec3(.36,.22,.085),vec3(.72,.50,.23),k*.6+w*.4); b*=1.-.55*ring01(fract(r*5.2)-.5,.06); b=mix(b,vec3(.16,.012,.012),smoothstep(.545,.56,r)); return mk(b,.62,0.,0.); }
  if(id<2.5) return mk(vec3(.012,.010,.014),.32,0.,.25);
  if(id<3.5){ float cy=sat((.36-p.y)/.92); vec3 b=vec3(.46,.013,.020); b*=.82+.3*n2(p.xy*46.); float hem=ring01(p.y+.47,.018)+ring01(p.y+.42,.006); vec2 c=p.xy-vec2(0,-.15); float cr=length(c); float crest=(ring01(cr-.105,.011)+smoothstep(.062,.054,cr)*(1.-smoothstep(.035,.03,length(c-vec2(.026,.016)))))*step(.0,p.z)*step(abs(p.x),.2); if(abs(p.x)>.42) hem=ring01(length(p.xy-vec2(sign(p.x)*.13,.27))-.505,.014); b=mix(b,vec3(.92,.86,.74),sat(crest)); Mat m=mk(b,.68,0.,0.); if(hem>.4){ m.base=vec3(.95,.62,.22); m.rough=.3; m.metal=1.; } m.soft=.8; return m; }
  if(id<4.5) return mk(vec3(.95,.63,.24),.34,.85,.2);
  Mat m=mk(vec3(.80,.78,.75),.75,0.,0.); m.soft=.8; return m;
}` + TAIL(72);

  // ------------------------------------------------------------------ cortejo (assado num atlas: 4 linhas x 12 poses)
  const TROUPE = HEAD + `
vec2 pick(vec2 a,float d,float id){ return d<a.x?vec2(d,id):a; }
float hex(vec2 p,float r){ p=abs(p); return max(p.x*.866+p.y*.5,p.y)-r; }
float gKind,gT;
// três vírgulas girando: o selo do cortejo
float commas(vec2 p){ float s=0.; for(int i=0;i<3;i++){ p*=rot(2.0944); vec2 q=p-vec2(0,.125); float d=length(q)-.062; d=min(d,max(abs(length(q-vec2(.075,-.01))-.105)-.028*sat(1.-(-q.y)*4.5),max(q.x-.02,q.y))); s=max(s,smoothstep(.012,-.008,d)); } return s; }
vec2 map(vec3 p){
  vec2 r=vec2(1e3,0.);
  if(gKind<.5){ float y=p.y/.66; float rr=.62*sqrt(max(1.-y*y*.62,0.))+.018*cos(p.y*44.); r=pick(r,max((length(p.xz)-rr)*.7,abs(p.y)-.62),1.); r=pick(r,cyl(p-vec3(0,.67,0),.36,.075)-.015,2.); r=pick(r,cyl(p+vec3(0,.67,0),.33,.065)-.015,2.); r=pick(r,torus(p-vec3(0,.86,0),.11,.022),3.); vec3 t=p-vec3(.05*sin(gT+p.y*3.),-.93,0); r=pick(r,(length(t.xz)-.055-.02*sin(atan(t.x,t.z)*8.)-.05*sat(-t.y))*.7+max(abs(t.y)-.22,0.),4.); }
  else if(gKind<1.5){ vec3 q=p; q.z+=.10*sin(q.y*2.6+gT)+abs(q.x)*.42; float body=max(abs(q.x)-(.23-.16*(q.y-.1)),abs(q.y+.32)-.60); float slit=max(abs(q.x)-.012,q.y+.45); body=max(body,-slit); float arm=max(abs(q.x)-.80,abs(q.y-.10-abs(q.x)*.10)-.17); arm=max(arm,-(max(.0,1.)*(length(vec2(abs(q.x)-.42,q.y+.12))-.10))); float hd=length(q.xy-vec2(0,.58))-.235; float d=min(min(body,arm),hd); r=vec2(max(d,abs(q.z)-.016)*.6,5.); }
  else if(gKind<2.5){ float s=length(p)-.66; float slit=max(box(p+vec3(0,.42,0),vec3(.42,.035,2.),.03),-1.); float eye=length(vec2(abs(p.x)-.42,p.y+.42))-.085; s=max(abs(s+.03)-.03,-min(slit,eye)); r=pick(r,s,3.); r=pick(r,torus(p.xzy-vec3(0,0,.03),.68,.055),3.); r=pick(r,length(p)-.2,2.); r=pick(r,torus(p-vec3(0,.80,0),.13,.045),3.); for(int i=0;i<2;i++){ float sd=float(i)*2.-1.; vec3 q=p-vec3(sd*(.20+.10*sin(gT+sd)),1.0,0); float y=sat((-q.y)/1.7); q.x-=sd*(.55*y)+.12*sin(y*6.+gT*1.+sd)*y; q.z+=.62*(1.-y)-.75; r=pick(r,max(max(abs(q.x)-.075,abs(q.z)-.012),abs(q.y+.75)-.75)*.6,4.); } }
  else { vec3 q=p; float R=hex(q.xz,0.); float roof=max((R-(.92-(q.y-.42)*1.35)+.35*pow(sat((q.y-.42)/.6),.5)*.6)*.6,abs(q.y-.66)-.26); r=pick(r,roof,2.); r=pick(r,length(q-vec3(0,1.02,0))-.12,3.); r=pick(r,max(hex(q.xz,.56),abs(q.y)-.42),1.); float fr=max(hex(q.xz,.60),abs(abs(q.y)-.40)-.055); r=pick(r,fr,2.); float an=atan(q.x,q.z),sg=PI/3.; float c=mod(an+sg*.5,sg)-sg*.5; vec2 e=length(q.xz)*vec2(cos(c),sin(c)); r=pick(r,max(length(e-vec2(.665,0.))-.045,abs(q.y)-.44),3.); r=pick(r,max(hex(q.xz,.40-(q.y+.55)*.8),abs(q.y+.58)-.13),2.); vec3 t=vec3(e.x-.86,q.y-.18,e.y); r=pick(r,capsule(t,vec3(0,.2,0),vec3(.03*sin(gT),-.32,0),.022,.05),4.); r=pick(r,capsule(q,vec3(0,-.7,0),vec3(.05*sin(gT),-1.12,0),.05,.09),4.); }
  return r;
}
Mat paint(vec3 p,vec3 n,float id){
  if(id<1.5){ float g; Mat m; if(gKind<.5){ float rib=.5+.5*cos(p.y*44.); vec2 c=p.xy; float mark=step(0.,p.z)*max(ring01(length(c)-.27,.035),commas(c*1.05)); m=mk(vec3(.62,.12,.05),.7,0.,0.); g=.45+.75*exp(-dot(p.xy,p.xy)*2.2); m.emit=mix(vec3(2.3,.52,.10),vec3(.10,.01,.0),mark*.92)*g*(.72+.28*rib); }
    else { float an=atan(p.x,p.z),sg=PI/3.; float c=abs(mod(an+sg*.5,sg)-sg*.5)/sg; float bars=max(ring01(c-.17,.012),ring01(fract(p.y*3.6)-.5,.05)); m=mk(vec3(.7,.5,.3),.8,0.,0.); m.emit=mix(vec3(2.9,1.15,.28)*(.55+.6*exp(-p.y*p.y*9.)),vec3(.06,.02,.01),bars*.9); } return m; }
  if(id<2.5) return mk(vec3(.022,.016,.018)+.02*n2(p.xy*9.),.28,0.,.8);
  if(id<3.5) return mk(vec3(.98,.68,.28)*(.75+.3*n2(p.xy*7.+p.z)),.24,1.,0.);
  if(id<4.5){ Mat m=mk(vec3(.55,.018,.022),.6,0.,0.); m.soft=1.; return m; }
  float ink=max(ring01(length(p.xy-vec2(0,.0))-.10,.022),max(commas(p.xy*2.4)*step(length(p.xy),.09),max(step(abs(p.x),.014)*step(abs(p.y+.34),.16),step(abs(abs(p.x)-.065),.010)*step(abs(p.y+.30),.09)))); ink=max(ink,max(smoothstep(.032,.02,length(vec2(abs(p.x)-.08,p.y-.60))),0.)); Mat m=mk(mix(vec3(.93,.90,.84),vec3(.70,.02,.02),ink),.85,0.,0.); m.emit=vec3(.30,.32,.42)*(1.-ink); m.soft=2.; return m;
}` + TAIL(80, `vec2 cell=vec2(12.,4.),at=floor(uv*cell); q=fract(uv*cell)*2.-1.; gKind=at.y; gT=at.x/12.*6.2832; pose=vec4(sin(gT)*(gKind>2.5?.5:.42),.10+(gKind>2.5?.12:0.),sin(gT+1.)*.09,0.);`);

  NP.figures = { HEAD, TAIL, HERO, TROUPE, troupe: { cols: 12, rows: 4, cell: 192 } };
})(globalThis.NP);
