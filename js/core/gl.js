// PROTOTYPE - NOT FOR PRODUCTION
// Camada fina sobre o WebGL2: programas, texturas de cor alta, alvos de desenho e lote de geometria.
(function (NP) {
  'use strict';

  NP.GL = class GL {
    constructor(canvas) {
      const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('webgl2');
      if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('webgl2 float');
      this.parallel = gl.getExtension('KHR_parallel_shader_compile');
      this.empty = gl.createVertexArray();
    }

    /** Manda compilar sem esperar; `ready` pergunta e `use` cobra. Vários programas compilam ao mesmo tempo. */
    program(name, vs, fs) {
      const { gl } = this, p = gl.createProgram(), parts = [];
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n' + src);
        gl.compileShader(s);
        gl.attachShader(p, s);
        parts.push(s);
      }
      gl.linkProgram(p);
      return { name, p, parts, at: null };
    }

    ready(prog) { return !this.parallel || this.gl.getProgramParameter(prog.p, this.parallel.COMPLETION_STATUS_KHR); }

    /** Liga o programa e envia os uniformes: número, vetor ou {tex}. */
    use(prog, uniforms = {}) {
      const { gl } = this;
      if (!prog.at) this.finish(prog);
      gl.useProgram(prog.p);
      let unit = 0;
      for (const k in uniforms) {
        const u = prog.at[k], v = uniforms[k];
        if (!u) continue;
        if (typeof v === 'number') gl.uniform1f(u, v);
        else if (v.tex) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, v.tex);
          gl.uniform1i(u, unit++);
        } else if (v.length === 2) gl.uniform2fv(u, v);
        else if (v.length === 3) gl.uniform3fv(u, v);
        else gl.uniform4fv(u, v);
      }
    }

    finish(prog) {
      const { gl } = this;
      if (!gl.getProgramParameter(prog.p, gl.LINK_STATUS)) {
        const why = prog.parts.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(prog.p);
        throw new Error(`shader ${prog.name}: ${why}`);
      }
      prog.at = {};
      const n = gl.getProgramParameter(prog.p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(prog.p, i).name;
        prog.at[name.replace('[0]', '')] = gl.getUniformLocation(prog.p, name);
      }
    }

    /** Alvo de desenho em meia precisão, com filtro linear. */
    target(w, h, { mips = false, format = 'RGBA16F' } = {}) {
      const { gl } = this, t = { w, h, tex: gl.createTexture(), fbo: gl.createFramebuffer(), mips };
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl[format], w, h);
      this.filter(mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
      return t;
    }

    free(t) { if (t) { this.gl.deleteTexture(t.tex); this.gl.deleteFramebuffer(t.fbo); } }

    filter(min, wrap) {
      const { gl } = this;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    }

    /** Desenha em `t` (null = tela). Com `clear`, apaga antes. */
    into(t, clear = false, w = 0, h = 0) {
      const { gl } = this;
      gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
      gl.viewport(0, 0, t ? t.w : w, t ? t.h : h);
      if (clear) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    }

    /** Triângulo que cobre o alvo inteiro. */
    fill() {
      this.gl.bindVertexArray(this.empty);
      this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
    }

    /** Mistura: 'over' (alfa já multiplicado), 'add' ou null. */
    blend(mode) {
      const { gl } = this;
      if (!mode) { gl.disable(gl.BLEND); return; }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, mode === 'add' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    }
  };

  /** Lote de quadros por instância. `layout`: quantos números tem cada atributo, na ordem. */
  NP.Batch = class Batch {
    constructor(G, layout, max) {
      const { gl } = G;
      this.gl = gl; this.max = max; this.stride = layout.reduce((a, b) => a + b, 0);
      this.data = new Float32Array(max * this.stride);
      this.n = 0;
      this.vao = gl.createVertexArray();
      this.vbo = gl.createBuffer();
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
      let off = 0;
      layout.forEach((size, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, size, gl.FLOAT, false, this.stride * 4, off * 4);
        gl.vertexAttribDivisor(i, 1);
        off += size;
      });
      gl.bindVertexArray(null);
    }

    clear() { this.n = 0; }

    push(...v) {
      if (this.n >= this.max) return;
      this.data.set(v, this.n++ * this.stride);
    }

    /** Envia uma vez; depois pode desenhar várias. */
    upload() {
      const { gl } = this;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      if (this.n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * this.stride);
    }

    draw() {
      if (!this.n) return;
      this.gl.bindVertexArray(this.vao);
      this.gl.drawArraysInstanced(this.gl.TRIANGLE_STRIP, 0, 4, this.n);
    }
  };
})(globalThis.NP);
