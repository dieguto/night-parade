// PROTOTYPE - NOT FOR PRODUCTION
// As cinco máscaras do cortejo: raposa de porcelana, viúva da neve, dragão laqueado, oni de ferro em brasa e a que
// guarda a noite. Rosto virado para +z, largura perto de 1,3. uEye (0 a 1) abre os olhos e acende o que há por trás.
(function (NP) {
  'use strict';
  const { HEAD, TAIL } = NP.figures;

  const TOOLS = `
vec2 pick(vec2 a,float d,float id){ return d<a.x?vec2(d,id):a; }
float almond(vec2 e,float w,float h){ float r=(w*w+h*h)/(2.*h); return length(vec2(e.x,abs(e.y)+r-h))-r; }
vec3 bend(vec3 a,vec3 b,vec3 c,float t){ return mix(mix(a,b,t),mix(b,c,t),t); }
float horn(vec3 p,vec3 a,vec3 b,vec3 c,float r0,float r1){ float d=1e3; vec3 u=a; for(int i=1;i<=6;i++){ float t=float(i)/6.; vec3 v=bend(a,b,c,t); d=min(d,capsule(p,u,v,mix(r0,r1,t-1./6.),mix(r0,r1,t))); u=v; } return d; }
float crackle(vec2 p){ float d=1.; vec2 i=floor(p),f=fract(p); float a=8.,b=8.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),q=g+h22(i+g)-f; float l=dot(q,q); if(l<a){ b=a; a=l; } else b=min(b,l); } return sqrt(b)-sqrt(a); }
`;

  const FOX = `
vec2 eyeAt(vec3 p){ vec2 e=vec2(abs(p.x)-.285,p.y-.115); return rot(-.46)*e; }
vec2 map(vec3 p){
  vec3 q=vec3(abs(p.x),p.yz); if(length(p-vec3(0,.1,.1))>1.55) return vec2(length(p-vec3(0,.1,.1))-1.45,0.);
  float d=ellipsoid(p-vec3(0,.07,0),vec3(.68,.66,.42)); d=smin(d,ellipsoid(p-vec3(0,-.30,.06),vec3(.42,.46,.36)),.20);
  d=smin(d,capsule(p,vec3(0,-.16,.26),vec3(0,-.40,.76),.24,.105),.24); d=smin(d,capsule(q,vec3(.10,.17,.42),vec3(.46,.40,.20),.055,.03),.13);
  d=smin(d,ellipsoid(q-vec3(.50,-.16,.10),vec3(.20,.26,.20)),.16);
  vec3 e=q-vec3(.43,.78,-.02); e.xy*=rot(-.24); float ear=max(ellipsoid(e+vec3(0,.18,0),vec3(.235,.64,.13)),-(ellipsoid(e-vec3(0,-.10,.13),vec3(.135,.46,.12)))); d=smin(d,ear,.07);
  float al=almond(eyeAt(p),.185,.068); d=smax(d,-al,.035);
  float mouth=abs(p.y+.475+.10*q.x-.9*q.x*q.x)-.010; if(p.z>.2&&q.x<.30) d=smax(d,-max(mouth,q.x-.30),.025);
  vec2 r=vec2(d*.86,1.); r=pick(r,ellipsoid(p-vec3(0,.06,-.03),vec3(.60,.52,.37)),2.); r=pick(r,ellipsoid(p-vec3(0,-.345,.855),vec3(.078,.055,.05)),3.);
  return r;
}
Mat paint(vec3 p,vec3 n,float id){
  if(id>2.5) return mk(vec3(.012),.18,0.,1.);
  vec2 e=eyeAt(p); float al=almond(e,.185,.068);
  if(id>1.5){ Mat m=mk(vec3(.01),.5,0.,0.); float iris=smoothstep(.075,.0,length(e*vec2(1.,.8)-vec2(.0,.0))),pup=smoothstep(.022,.010,abs(e.x)); m.emit=vec3(3.4,1.25,.16)*(.25+iris)*(1.-pup*.9)*(.25+uEye*1.5); return m; }
  vec2 a=vec2(abs(p.x),p.y); float red=smoothstep(.052,.040,al)*step(0.,p.z); float tail=smoothstep(.030,.018,abs(e.y-.30*(e.x-.14)-.01)-.018*sat((.40-e.x)*4.))*step(.12,e.x)*step(e.x,.36); red=max(red,tail);
  for(int i=0;i<3;i++){ float fi=float(i); vec2 c=a-vec2(.30+.02*fi,-.17-.075*fi); red=max(red,smoothstep(.013,.006,abs(c.y+.10*c.x-.22*c.x*c.x)-.010*sat(1.-c.x/.27))*step(0.,c.x)*step(c.x,.26)); }
  vec2 f=vec2(a.x,p.y-.42); float flame=min(length(f*vec2(1.9,.72)-vec2(0,.02))-.105,length((f-vec2(.135,-.02))*vec2(2.2,.8))-.072); red=max(red,smoothstep(.012,.0,flame)); float gold=ring01(flame-.028,.008)+ring01(al-.066,.007);
  vec3 q=vec3(a.x,p.yz)-vec3(.43,.78,-.02); q.xy*=rot(-.24); if(q.y>-.30&&q.z>.0) red=max(red,smoothstep(.02,-.02,ellipsoid(q-vec3(0,-.10,.10),vec3(.135,.44,.14))));
  red=max(red,smoothstep(.030,.012,abs(p.y+.475+.10*a.x-.9*a.x*a.x))*step(.2,p.z)*step(a.x,.29));
  float cr=smoothstep(.035,.0,crackle(p.xy*9.+p.z*2.)); vec3 b=vec3(.86,.80,.71); b*=1.-.16*cr; b*=.90+.14*fbm2(p.xy*5.);
  Mat m=mk(mix(b,vec3(.60,.016,.012),red),.20,0.,.9); m.soft=1.; if(gold>.5&&red<.5){ m.base=vec3(1.,.70,.28); m.metal=1.; m.rough=.22; } return m;
}`;

  const WIDOW = `
vec2 map(vec3 p){
  float bb=length(p-vec3(0,.2,.05)); if(bb>1.6) return vec2(bb-1.5,0.);
  vec3 q=vec3(abs(p.x),p.yz); float d=ellipsoid(p-vec3(0,.04,0),vec3(.61,.84,.44)); d=smin(d,length(q-vec3(.27,-.20,.21))-.20,.22); d=smin(d,length(p-vec3(0,-.60,.20))-.17,.16);
  float nose=capsule(p,vec3(0,.16,.40),vec3(0,-.13,.525),.036,.062); nose=smin(nose,length(q-vec3(.052,-.155,.475))-.044,.04); d=smin(d,nose,.085);
  d=smin(d,ellipsoid(q-vec3(.255,.105,.325),vec3(.165,.085,.08)),.07); vec2 e=rot(-.12)*(q.xy-vec2(.255,.085)); float al=almond(e,.135,.027+.020*uEye); d=smax(d,-al,.020);
  float up=ellipsoid(q-vec3(.055,-.352,.435),vec3(.105,.034,.055)),lo=ellipsoid(p-vec3(0,-.445,.415),vec3(.125,.044,.065)); d=smin(d,min(up,lo),.022); d=smax(d,-max(box(p-vec3(0,-.396,.5),vec3(.115,.011+.012*uEye,.3),.01),-1.),.015);
  vec2 r=vec2(d*.9,1.); r=pick(r,ellipsoid(p-vec3(0,.05,-.03),vec3(.54,.66,.385)),2.);
  // coroa de gelo: prismas hexagonais em leque
  vec3 c=p-vec3(0,.12,-.06); float an=atan(c.x,c.y),st=.30; float k=clamp(floor(an/st+.5),-4.,4.); vec2 h=h22(vec2(k+9.,3.)); c.xy*=rot(-k*st-(h.x-.5)*.10); c.yz*=rot(-.16+.3*(h.y-.5)); float len=1.02+.34*h.x+.16*cos(k*3.14159); vec3 z=abs(c.xzy); float w=.082+.03*h.y; float hx=max(z.x*.866+z.y*.5,z.y)-w*sat((len-c.y)*3.2); r=pick(r,max(max(hx,c.y-len),.62-c.y)*.72,4.);
  return r;
}
Mat paint(vec3 p,vec3 n,float id){
  if(id>3.5){ float f=pow(1.-abs(n.z),2.),v=fbm3(p*vec3(9.,3.5,9.)); Mat m=mk(vec3(.32,.58,.82)*(.35+.6*v),.07,.10,1.); m.emit=vec3(.08,.32,.75)*(.30+.9*f+.8*pow(v,3.))*(.35+.75*uEye)+vec3(.5,.8,1.2)*smoothstep(.62,.72,v)*.22; return m; }
  vec2 a=vec2(abs(p.x),p.y); vec2 e=rot(-.12)*(a-vec2(.255,.085)); float al=almond(e,.135,.027+.02*uEye);
  if(id>1.5){ Mat m=mk(vec3(.01),.4,0.,0.); m.emit=vec3(.35,1.35,3.2)*smoothstep(.12,.0,abs(e.x))*uEye*1.5*step(-.2,p.y); return m; }
  float hairline=.62-.30*a.x*a.x-.9*pow(a.x,4.); float hair=smoothstep(-.012,.012,p.y-hairline); hair=max(hair,smoothstep(.0,.02,a.x-.555+.05*p.y)*step(-.45,p.y)); for(int i=0;i<3;i++) hair=max(hair,smoothstep(.007,.003,abs(a.x-.50-.022*float(i)+.12*pow(max(p.y+.1,0.),2.)))*step(-.38,p.y));
  float brow=smoothstep(1.,.15,length((a-vec2(.235,.44))/vec2(.125,.058)))*.86; float lid=smoothstep(.016,.004,al)*step(0.,e.y+.012)+smoothstep(.007,.0,abs(al-.012)); float lip=smoothstep(.014,.0,min(length((a-vec2(.055,-.352))/vec2(1.,.34))-.098,length((p.xy-vec2(0,-.445))/vec2(1.,.36))-.118)); float gap=smoothstep(.018,.009,abs(p.y+.396))*step(a.x,.12);
  float cr=smoothstep(.03,.0,crackle(p.xy*7.+3.)); vec3 b=vec3(.88,.87,.88)*(.93+.09*fbm2(p.xy*6.)); b=mix(b,vec3(.80,.52,.52),.35*exp(-9.*dot(a-vec2(.33,-.17),a-vec2(.33,-.17)))); b*=1.-.10*cr; b=mix(b,vec3(.50,.022,.035),sat(lip)*.94); b=mix(b,vec3(.014,.012,.018),sat(max(max(hair,brow),max(lid*.9,gap))));
  float frost=smoothstep(.45,.72,fbm2(p.xy*8.+9.)+.42*(p.y-.35)); frost*=1.-sat(hair); b=mix(b,vec3(.80,.90,1.),frost*.55); Mat m=mk(b,mix(.26,.5,frost),0.,.7*(1.-frost*.6)); m.soft=1.3; return m;
}`;

  const DRAGON = `
vec2 map(vec3 p){
  float bb=length(p-vec3(0,.25,.1)); if(bb>1.75) return vec2(bb-1.65,0.);
  vec3 q=vec3(abs(p.x),p.yz); float d=ellipsoid(p-vec3(0,.10,0),vec3(.60,.60,.46)); d=smin(d,box(p-vec3(0,-.17,.46),vec3(.25+.05*sat(p.z),.155,.36),.13),.20); d=smin(d,ellipsoid(q-vec3(.165,-.06,.80),vec3(.105,.085,.10)),.09); d=smax(d,-(length(q-vec3(.18,-.07,.905))-.040),.03);
  d=smin(d,capsule(p,vec3(0,.36,.40),vec3(0,.0,.74),.075,.055),.10); float br=horn(q,vec3(.10,.16,.50),vec3(.40,.24,.46),vec3(.74,.62,.08),.105,.02); d=smin(d,br,.075); d=smin(d,length(q-vec3(.43,-.14,.22))-.19,.15);
  d=smin(d,box(p-vec3(0,-.545,.36),vec3(.19,.065,.32),.06),.09);
  vec2 e=rot(-.38)*(q.xy-vec2(.315,.085)); float al=almond(e,.135,.075); d=smax(d,-max(al,.15-p.z),.03);
  vec2 r=vec2(d*.8,1.); r=pick(r,length(q-vec3(.31,.085,.27))-.135,2.);
  float ant=horn(q,vec3(.24,.50,.05),vec3(.66,.86,-.10),vec3(.50,1.52,.02),.080,.022); ant=min(ant,horn(q,vec3(.47,.92,-.03),vec3(.80,.98,.0),vec3(.98,1.30,.05),.050,.012)); ant=min(ant,capsule(q,vec3(.545,1.16,-.03),vec3(.33,1.38,.10),.038,.012)); r=pick(r,ant*.85+.008*sin(p.y*46.),3.);
  vec3 t=q; float tz=clamp(floor((t.z-.30)/.105+.5),0.,4.); vec3 tq=vec3(t.x-.235-.015*tz+.02,t.y+.345,t.z-.30-tz*.105); float th=.10+.09*step(3.5,tz); r=pick(r,max(length(tq.xz)-.040*sat((tq.y+th)/th*1.),max(tq.y,-th-tq.y))*.6,4.); r=pick(r,horn(q,vec3(.20,-.50,.60),vec3(.25,-.36,.68),vec3(.23,-.18,.70),.038,.006),4.);
  // leques das bochechas
  vec3 f=q-vec3(.50,-.02,-.04); f.xz*=rot(.55); float fa=atan(f.y,f.x),fr=length(f.xy),kk=clamp(floor(fa/.30+.5),-3.,3.); float spine=fr*sin(abs(fa-kk*.30)); float edge=.56+.10*cos((fa-kk*.30)*10.)-.05*abs(kk); float fin=max(max(abs(f.z)-.008-.012*smoothstep(.05,.0,spine),fr-edge),abs(fa)-1.08); r=pick(r,fin*.55,5.);
  return r;
}
Mat paint(vec3 p,vec3 n,float id){
  vec3 gold=vec3(1.,.69,.29); vec3 q=vec3(abs(p.x),p.yz);
  if(id>4.5){ float fa=atan(q.y+.02,q.x-.50),k=ring01(fract(fa/.30+.5)-.5,.09); Mat m=mk(mix(vec3(.010,.13,.15),gold,k),.28,k,.8); m.emit=vec3(.0,.34,.36)*(1.-k)*.35*(.4+uEye); return m; }
  if(id>3.5) return mk(vec3(.80,.72,.56),.25,0.,.7);
  if(id>2.5) return mk(gold*(.65+.5*n2(p.xy*9.)),.27,1.,.2);
  if(id>1.5){ vec2 e=rot(-.38)*(q.xy-vec2(.315,.085)); Mat m=mk(vec3(.02),.05,0.,1.); float l=length(e); m.emit=vec3(.25,2.9,2.2)*smoothstep(.12,.02,l)*(1.-.94*smoothstep(.020,.012,abs(e.x)))*(.25+1.2*uEye); return m; }
  vec2 s=vec2(p.x,p.y+p.z*.7)*13.; s.x+=.5*mod(floor(s.y),2.); vec2 c=fract(s)-vec2(.5,.95); float sc=smoothstep(.42,.60,length(c)); float brow=smoothstep(.02,.0,horn(q,vec3(.10,.16,.50),vec3(.40,.24,.46),vec3(.74,.62,.08),.105,.02)); float nos=smoothstep(.025,.0,ellipsoid(q-vec3(.165,-.06,.80),vec3(.105,.085,.10))); float g=max(brow,nos*.8); g=max(g,ring01(p.y+.325,.016)*step(.15,p.z)); vec3 lac=mix(vec3(.006,.085,.095),vec3(.012,.19,.17),.5+.5*sin(p.y*5.+p.x*3.)); lac*=1.-.62*sc; lac+=vec3(.55,.36,.12)*sc*.22;
  float mou=step(.2,p.z)*step(p.y,-.36)*step(-.50,p.y); lac=mix(lac,vec3(.22,.010,.014),mou); return mk(mix(lac,gold,smoothstep(.4,.6,g)),.17,smoothstep(.4,.6,g),1.);
}`;

  const ONI = `
float smile(vec2 a){ return p2(a); }
vec2 map(vec3 p){
  float bb=length(p-vec3(0,.2,.1)); if(bb>1.75) return vec2(bb-1.65,0.);
  vec3 q=vec3(abs(p.x),p.yz); float d=ellipsoid(p-vec3(0,.03,0),vec3(.68,.74,.47)); d=smin(d,box(p-vec3(0,-.46,.16),vec3(.44,.24,.24),.16),.18); float br=capsule(q,vec3(.10,.135,.50),vec3(.52,.40,.27),.105,.075); d=smin(d,br,.085); d=smin(d,capsule(q,vec3(.055,.18,.50),vec3(.07,.52,.42),.045,.02),.07);
  d=smin(d,ellipsoid(p-vec3(0,-.09,.52),vec3(.125,.13,.15)),.09); d=smin(d,length(q-vec3(.135,-.135,.49))-.072,.06); d=smax(d,-(length(q-vec3(.115,-.175,.575))-.034),.02); d=smin(d,length(q-vec3(.44,-.10,.30))-.165,.12);
  vec2 m=vec2(q.x,p.y+.405-.42*q.x*q.x); float mw=box(vec3(m,p.z-.5),vec3(.375,.105+.02*uEye,.42),.09); d=smax(d,-mw,.045);
  vec2 e=rot(-.42)*(q.xy-vec2(.275,.075)); d=smax(d,-max(almond(e,.150,.078),.1-p.z),.03);
  vec2 r=vec2(d*.82,1.); r=pick(r,length(q-vec3(.27,.07,.265))-.140,2.); r=pick(r,ellipsoid(p-vec3(0,-.42,.10),vec3(.40,.20,.27)),6.);
  float ti=clamp(floor(q.x/.092),0.,3.); vec3 tq=vec3(q.x-(ti+.5)*.092,m.y,p.z-.42+.38*q.x*q.x); r=pick(r,box(vec3(tq.x,abs(tq.y)-.070,tq.z),vec3(.040,.048,.055),.022),4.);
  r=pick(r,horn(q,vec3(.275,-.52,.45),vec3(.40,-.36,.60),vec3(.325,-.06,.58),.062,.010),4.); r=pick(r,horn(q,vec3(.165,-.30,.50),vec3(.18,-.40,.58),vec3(.165,-.50,.56),.045,.008),4.);
  r=pick(r,horn(q,vec3(.33,.50,.20),vec3(.86,.72,.10),vec3(.70,1.42,.26),.135,.012)*.85+.010*sin(p.y*34.+q.x*20.),3.);
  return r;
}
Mat paint(vec3 p,vec3 n,float id){
  vec3 q=vec3(abs(p.x),p.yz); if(id>5.5){ Mat m=mk(vec3(.02,.004,.004),.6,0.,0.); m.emit=vec3(3.,.55,.05)*(.10+.7*uEye)*fbm2(p.xy*6.+vec2(0,-uTime*1.5)); return m; }
  if(id>3.5) return mk(vec3(.86,.74,.52)*(.8+.25*n2(p.xy*14.)),.24,0.,.8);
  if(id>2.5){ float t=sat((p.y-.5)/.85); float cr=smoothstep(.07,.0,crackle(p.xy*8.)); Mat m=mk(mix(vec3(.030,.024,.024),vec3(.50,.37,.20),t*t),.32,0.,.6); m.emit=vec3(2.6,.42,.04)*cr*(1.-t)*(1.-t)*(.35+uEye); return m; }
  if(id>1.5){ vec2 e=rot(-.42)*(q.xy-vec2(.27,.06)); float l=length(e); Mat m=mk(mix(vec3(1.,.70,.26),vec3(.01),smoothstep(.040,.032,l)),.12,smoothstep(.032,.04,l),1.); m.emit=vec3(3.2,.9,.10)*ring01(l-.050,.02)*(.2+1.2*uEye); return m; }
  float br=smoothstep(.02,.0,capsule(q,vec3(.10,.135,.50),vec3(.52,.40,.27),.105,.075)+.02); float cr=crackle(p.xy*3.4+vec2(n2(p.xy*5.),n2(p.yx*5.))*.5),hot=smoothstep(.055,.0,cr)*smoothstep(.35,.7,fbm2(p.xy*2.6+4.)+.12*uEye);
  vec3 b=vec3(.40,.012,.008)*(.8+.35*fbm2(p.xy*7.)); vec2 m2=vec2(q.x,p.y+.405-.42*q.x*q.x); float lip=smoothstep(.05,.02,box(vec3(m2,0.),vec3(.375,.105,.42),.09)); b=mix(b,vec3(.020,.014,.014),max(br*.95,0.)); Mat m=mk(b,.21,0.,1.); float gl=lip*(1.-br); if(gl>.5){ m.base=vec3(1.,.66,.25); m.metal=1.; m.rough=.28; } m.emit=vec3(3.,.50,.05)*hot*(.25+.95*uEye)*(1.-gl); return m;
}`.replace('float smile(vec2 a){ return p2(a); }\n', '');

  const KEEPER = `
float seam(float y){ return .055*(abs(fract(y*2.3+.2)-.5)*4.-1.)+.022*(abs(fract(y*7.1)-.5)*4.-1.)+.04*y; }
vec2 map(vec3 p){
  float bb=length(p-vec3(0,.08,0)); if(bb>1.9) return vec2(bb-1.8,0.);
  vec3 q=vec3(abs(p.x),p.yz); float d=ellipsoid(p-vec3(0,.03,0),vec3(.58,.80,.43)); d=smin(d,ellipsoid(q-vec3(.24,-.18,.21),vec3(.19,.20,.18)),.20); d=smin(d,length(p-vec3(0,-.58,.19))-.155,.16);
  float nose=capsule(p,vec3(0,.22,.385),vec3(0,-.115,.535),.030,.052); nose=smin(nose,length(q-vec3(.050,-.140,.475))-.040,.035); d=smin(d,nose,.075); d=smin(d,capsule(q,vec3(.045,.215,.40),vec3(.40,.245,.245),.020,.010),.07);
  d=smin(d,ellipsoid(q-vec3(.245,.075,.315),vec3(.150,.080,.085)),.05); vec2 e=q.xy-vec2(.245,.055); float ln=abs(e.y+.030-.95*e.x*e.x)-(.006+.026*uEye*sat(1.-e.x*e.x*52.)); d=smax(d,-max(ln,abs(e.x)-.142),.014);
  d=smin(d,min(ellipsoid(q-vec3(.045,-.345,.430),vec3(.090,.030,.050)),ellipsoid(p-vec3(0,-.405,.420),vec3(.100,.036,.055))),.022);
  float cw=abs(p.x-seam(p.y))-.010-.022*uEye; d=smax(d,-max(cw,.0-p.z),.012);
  vec2 r=vec2(d*.86,p.x<seam(p.y)?1.:2.); r=pick(r,ellipsoid(p-vec3(0,.03,-.04),vec3(.52,.72,.39)),3.);
  // resplendor: lâminas alternadas e dois aros
  vec3 h=p-vec3(0,.10,-.24); h.xy*=rot(uTime*.10); float R=length(h.xy); float an=atan(h.y,h.x),st=PI/12.; float k=floor(an/st+.5),da=an-k*st; float lg=mod(k,2.)<.5?1.62:1.30; vec2 b=R*vec2(cos(da),sin(da)); float w=.052*sat((lg-b.x)*2.1); float ray=max(max(abs(b.y)-w,abs(h.z)-.020*sat((lg-b.x)*2.)-.004),.96-b.x); r=pick(r,ray*.7,4.); r=pick(r,torus(h,.96,.030),4.); r=pick(r,torus(h,.86,.013),4.);
  return r;
}
Mat paint(vec3 p,vec3 n,float id){
  vec3 gold=vec3(1.,.64,.21); vec3 q=vec3(abs(p.x),p.yz); vec3 dawn=mix(vec3(1.4,1.2,3.4),vec3(4.2,2.1,.75),uEye);
  if(id>3.5) return mk(gold*(.7+.4*n2(p.xy*8.)),.22,1.,.2);
  if(id>2.5){ Mat m=mk(vec3(.02),.5,0.,0.); m.emit=dawn*(.30+1.25*uEye)*(.8+.2*sin(uTime*3.+p.y*9.)); return m; }
  float lip=smoothstep(.012,.0,min(length((q.xy-vec2(.045,-.345))/vec2(1.,.36))-.083,length((p.xy-vec2(0,-.405))/vec2(1.,.40))-.094)); float bw=smoothstep(.013,.005,abs(q.y-.265+.55*pow(q.x-.24,2.))-.004)*step(.07,q.x)*step(q.x,.42); vec2 dt=q.xy-vec2(0,.44); float third=ring01(length(dt*vec2(1.5,1.))-.075,.012)+smoothstep(.03,.02,length(dt));
  if(id<1.5){ vec3 g=p*26.; vec3 ig=floor(g); float s=step(.975,h11(dot(ig,vec3(1.,57.,113.))))*smoothstep(.40,.05,length(fract(g)-.5)); float neb=fbm2(p.xy*4.+3.); Mat m=mk(vec3(.012,.011,.026),.10,0.,1.); m.emit=vec3(.9,1.1,2.)*s*1.4+vec3(.09,.05,.26)*pow(neb,2.)*1.4+vec3(.75,.80,1.5)*(bw+third*.8+lip*.35)*.55; return m; }
  float leaf=fbm2(p.xy*11.),wear=smoothstep(.62,.70,leaf); Mat m=mk(mix(gold,vec3(.30,.035,.02),wear*.7),.20+.22*leaf,1.-wear*.8,.15); m.base=mix(m.base,vec3(.42,.02,.02),max(lip,sat(bw+third))); m.metal*=1.-max(lip,sat(bw+third))*.8; return m;
}`;

  NP.masks = [
    { name: 'fox', fs: HEAD + TOOLS + FOX + TAIL(80), silk: [0.55, 0.03, 0.025], trim: [1, 0.55, 0.15], circle: [1, 0.12, 0.06] },
    { name: 'widow', fs: HEAD + TOOLS + WIDOW + TAIL(84), silk: [0.62, 0.72, 0.88], trim: [0.25, 0.6, 1], circle: [0.12, 0.45, 1] },
    { name: 'dragon', fs: HEAD + TOOLS + DRAGON + TAIL(90), silk: [0.01, 0.17, 0.2], trim: [0.2, 1, 0.8], circle: [0.05, 0.8, 0.7] },
    { name: 'oni', fs: HEAD + TOOLS + ONI + TAIL(90), silk: [0.05, 0.03, 0.03], trim: [1, 0.3, 0.05], circle: [1, 0.2, 0.03] },
    { name: 'keeper', fs: HEAD + TOOLS + KEEPER + TAIL(90), silk: [0.1, 0.05, 0.27], trim: [1, 0.72, 0.3], circle: [0.6, 0.28, 1] },
  ];
})(globalThis.NP);
