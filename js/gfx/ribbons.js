// PROTOTYPE - NOT FOR PRODUCTION
// Fitas: a seda que pende das máscaras (corda de Verlet com vento) e os feixes, retos e em serpente.
(function (NP) {
  'use strict';
  const { damp } = NP.math;

  const VS = NP.spriteShaders.PLACE + `
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aTint; layout(location=2) in vec2 aMore; out vec2 vUv; out vec4 vTint; flat out float vKind; out float vTurn;
void main(){ vUv=aPos.zw; vTint=aTint; vKind=aMore.x; vTurn=aMore.y; gl_Position=place(aPos.xy); }`;
  const FS = NP.glsl.shapes + NP.glsl.noise + `
in vec2 vUv; in vec4 vTint; flat in float vKind; in float vTurn; out vec4 o; uniform float uTime; uniform vec3 uKey,uFill,uSky,uTrim;
void main(){
  float e=abs(vUv.y*2.-1.),fw=fwidth(e);
  if(vKind<.5){ // seda: brilho anisotrópico que corre com a dobra, barra de metal, ponta puída
    float a=smoothstep(1.,1.-2.*fw,e)*vTint.a; float fold=vTurn*1.6+.35*sin(vUv.y*9.+vUv.x*7.); float nl=.5+.5*cos(fold),sp=pow(max(cos(fold*1.3+.4),0.),18.); vec3 c=vTint.rgb*(uKey*(.22+.85*nl*nl)+uFill*1.2+uSky*.25)+ (uKey*.5+uSky)*sp*(vTint.rgb*.8+.05); float b=max(smoothstep(.84,.88,e)*smoothstep(.98,.95,e),smoothstep(.93,.94,vUv.x)*smoothstep(.98,.97,vUv.x));
    c=mix(c,uTrim*(uKey*.5+.12)*(.35+1.3*sp+.5*nl),b*.9); a*=smoothstep(1.,.985,vUv.x); o=vec4(c,1.)*a; return; }
  float n=n2(vec2(vUv.x*46.-uTime*16.,3.)); float x=e*(1.+.10*(n-.5)); float core=smoothstep(.50,.26,x),body=smoothstep(.86,.42,x),halo=pow(sat(1.-e),2.)*.55; vec3 c=vTint.rgb; vec3 col=mix(c*1.7,vec3(2.6),core)*body+c*halo; float a=max(body,core)*.92; float end=smoothstep(0.,.02,vUv.x)*smoothstep(1.,.975,vUv.x); if(vKind<1.5) end=1.;
  o=vec4(col,a)*vTint.a*end;
}`;

  const LINKS = 15, SEG = 9;

  NP.Ribbons = class Ribbons {
    constructor(G) {
      this.G = G;
      const { gl } = G;
      this.prog = G.program('ribbons', VS, FS);
      this.max = 24000; this.data = new Float32Array(this.max * 10); this.n = 0;
      this.vao = gl.createVertexArray(); this.vbo = gl.createBuffer();
      gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
      [[4, 0], [4, 16], [2, 32]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, off); });
      gl.bindVertexArray(null);
      this.strands = [];
    }

    /** Prende as fitas de um chefe novo em volta do rosto. */
    dress(x, y) {
      this.strands = [];
      for (let i = 0; i < 9; i++) {
        const side = (i - 4) / 4, p = [];
        for (let k = 0; k < LINKS; k++) p.push({ x: x + side * 20, y: y + k * SEG, px: x + side * 20, py: y + k * SEG });
        this.strands.push({ side, p, wide: 8.5 - Math.abs(side) * 2.5, seed: i * 1.7 });
      }
    }

    /** Um passo da seda, presa ao chefe em (x, y). */
    sway(x, y, time) {
      for (const s of this.strands) {
        const { p } = s;
        p[0].x = x + s.side * 21; p[0].y = y + 10 - Math.abs(s.side) * 12;
        for (let k = 1; k < LINKS; k++) {
          const q = p[k], vx = (q.x - q.px) * 0.955, vy = (q.y - q.py) * 0.955;
          q.px = q.x; q.py = q.y;
          const wind = Math.sin(time * 1.3 + s.seed + k * 0.42) * 0.055 + Math.sin(time * 2.9 + s.seed * 2 + k * 0.9) * 0.03;
          q.x += vx + wind + s.side * 0.05; q.y += vy + 0.065;
        }
        for (let it = 0; it < 4; it++) {
          for (let k = 1; k < LINKS; k++) {
            const a = p[k - 1], b = p[k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - SEG) / d;
            const w = k === 1 ? 0 : 0.5;
            a.x += dx * f * w; a.y += dy * f * w; b.x -= dx * f * (1 - w); b.y -= dy * f * (1 - w);
          }
        }
      }
    }

    clear() { this.n = 0; }

    vertex(x, y, u, v, c, a, kind, turn) {
      if (this.n >= this.max) return;
      this.data.set([x, y, u, v, c[0], c[1], c[2], a, kind, turn], this.n++ * 10);
    }

    /** Faixa ao longo de uma linha de pontos. `at(i)` devolve [x, y]; `width(t)` a meia largura. */
    strip(count, at, width, color, alpha, kind) {
      let last = null, bend = 0, angle = 0;
      for (let i = 0; i < count; i++) {
        const p = at(i), a = at(Math.max(0, i - 1)), b = at(Math.min(count - 1, i + 1));
        let dx = b[0] - a[0], dy = b[1] - a[1];
        const l = Math.hypot(dx, dy) || 1;
        dx /= l; dy /= l;
        const now = Math.atan2(dy, dx);
        if (i) bend = damp(bend, NP.math.turn(angle, now) * 5 + now * 0.9, 0.6, 1);
        angle = now;
        const t = i / (count - 1), w = width(t);
        const e = [p[0] - dy * w, p[1] + dx * w, p[0] + dy * w, p[1] - dx * w, t, bend];
        if (last) {
          const q = (k, side) => this.vertex(k[side * 2], k[side * 2 + 1], k[4], side, color, alpha, kind, k[5]);
          q(last, 0); q(last, 1); q(e, 0); q(e, 0); q(last, 1); q(e, 1);
        }
        last = e;
      }
    }

    silk(color, alpha) {
      for (const s of this.strands) {
        this.strip(LINKS, i => [s.p[i].x, s.p[i].y], t => s.wide * (0.55 + 0.6 * t), color, alpha, 0);
      }
    }

    laser(l) {
      if (l.type === 'beam') {
        const c = Math.cos(l.a), s = Math.sin(l.a), warn = l.age < l.warn;
        const w = warn ? 1.1 : l.width * (0.25 + 0.75 * l.open);
        this.strip(2, i => [l.x + c * l.len * i, l.y + s * l.len * i], () => w, l.color, warn ? 0.25 + 0.45 * (l.age / l.warn) : 1, 1);
        return;
      }
      const n = l.path.length / 2;
      if (n < 3) return;
      this.strip(n, i => [l.path[i * 2], l.path[i * 2 + 1]], t => l.width * l.open * Math.min(1, t * 7, (1 - t) * 9 + 0.12), l.color, 1, 2);
    }

    draw(uniforms) {
      if (!this.n) return;
      const { gl } = this.G;
      this.G.use(this.prog, uniforms);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * 10);
      gl.bindVertexArray(this.vao);
      gl.drawArrays(gl.TRIANGLES, 0, this.n);
    }
  };
})(globalThis.NP);
