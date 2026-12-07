const vertex = `
attribute vec2 point;
varying vec2 uv;
void main() {
  uv = point * .5 + .5;
  gl_Position = vec4(point, 0., 1.);
}
`;

// Screen-space sections through two curved glass sheets. The displaced samples
// provide transmission, while the changing surface normal drives rim lighting.
const fragment = `
precision mediump float;
varying vec2 uv;
uniform float aspect, clock, approach, finale, matched;
uniform vec2 pointer;
uniform sampler2D environment;

float shape(float s, float side, float settle) {
  float bend = mix(.21, .14, settle);
  return side * (sin(3.4*s + side*.28)*bend + .09*s*(1.-settle));
}

vec4 ribbon(vec2 p, float side) {
  float t = approach*approach*(3.-2.*approach);
  float x = p.x + side*(.26*(1.-t));
  float y = p.y - side*mix(.52,.015,t);
  float bend = shape(x,side,t);
  float breathing = .022*sin(clock*.21 + side*1.1)*cos(x*2.1);
  float depth = y - bend - breathing - pointer.y*.023;
  float breadth = .115 + .073*cos(x*3.0+side*.35) + .04*t;
  float v = depth / breadth;
  float edge = abs(v);
  float mask = 1.-smoothstep(.91,1.01,edge);
  float end = 1.-smoothstep(.60,1.25,abs(x+side*.12));
  float derivative = (shape(x+.01,side,t)-bend)*100.;
  vec3 normal = normalize(vec3(-derivative, v*.83, .8));
  float spec = pow(max(0.,dot(normal,normalize(vec3(side*.41 + pointer.x*.12,-.53,.82)))), 17.);
  float rim = exp(-pow((edge-.925)/.07,2.));
  float internal = exp(-pow((v+side*.52+.10*sin(x*6.))/.16,2.));
  float sweep = .48+.52*exp(-pow((x-.47*sin(clock*.27 + side*1.4))/.42,2.));
  vec2 lens = vec2(normal.x,normal.y)*(.033+.018*t)*mask;
  vec2 ray = clamp(uv+lens, .02, .98);
  vec3 transmitted = vec3(
    texture2D(environment,ray + lens*.16).r,
    texture2D(environment,ray).g,
    texture2D(environment,ray - lens*.15).b);
  vec3 amber = vec3(.96,.67,.34);
  vec3 whiteGold = vec3(1.,.87,.67);
  vec3 reflected = transmitted * .66 + amber*(spec*.37+internal*.14)*sweep;
  reflected = mix(reflected,whiteGold,clamp(rim*(.54+.40*sweep)+spec*.22,0.,1.));
  float alpha = mask * end * (.085 + .64*rim + .22*spec*sweep + .20*internal);
  return vec4(reflected*alpha,alpha);
}

vec4 renderArtwork(float side) {
  float open = 1.-approach;
  float offset = sign(side)*open;
  vec2 p = uv-.5;
  float angle = -offset*.22;
  p = mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
  p.x += offset*.145 - pointer.x*.012;
  float shape = sin(p.x*5.8 + side*.55)*open*.11;
  float drift = .006*sin(clock*.19 + side*2.1 + p.x*3.);
  p.y += offset*.12 + shape + drift - pointer.y*.009;
  p += .5;
  float edge = smoothstep(0.,.025,p.x)*(1.-smoothstep(.975,1.,p.x))
    * smoothstep(0.,.025,p.y)*(1.-smoothstep(.975,1.,p.y));
  vec4 a = texture2D(environment,vec2(clamp(p.x,.002,.998)*.5+step(side,0.)*.5,clamp(p.y,0.,1.)));
  a.a *= edge;
  a.rgb *= a.a*(.94+.10*sin(clock*.22 + p.x*7.0 + side));
  return a;
}
void main() {
  vec2 p = (uv-.5) * vec2(2., 2./min(aspect,3.));
  float stretch = mix(1.14,1.,finale);
  p.y *= stretch;
  vec4 a = matched>.5 ? renderArtwork(1.) : ribbon(p,1.);
  vec4 b = matched>.5 ? renderArtwork(-1.) : ribbon(p,-1.);
  float weave = smoothstep(-.075,.075,sin(p.x * 8.));
  vec4 glass = mix(a+b*(1.-a.a),b+a*(1.-b.a),weave);
  float crossing = exp(-dot(p*vec2(3.8,12.),p*vec2(3.8,12.)));
  float gold = crossing * smoothstep(.48,.86,approach)*.16*finale;
  glass.rgb += vec3(1.,.69,.29)*gold;
  glass.a = clamp(glass.a+gold,0.,1.);
  gl_FragColor = glass;
}
`;

export function makeNoorGlass(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (!gl) return;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
  };
  const vs = compile(gl.VERTEX_SHADER, vertex);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  const quad = gl.createBuffer();
  const texture = gl.createTexture();
  function dispose() {
    gl?.deleteShader(vs ?? null);
    gl?.deleteShader(fs ?? null);
    gl?.deleteProgram(program);
    gl?.deleteBuffer(quad);
    gl?.deleteTexture(texture);
  }
  if (!vs || !fs || !program || !quad || !texture) {
    dispose();
    return;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose();
    return;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const point = gl.getAttribLocation(program, "point");
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([141, 80, 39, 255]),
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const uniforms = [
    "aspect",
    "clock",
    "approach",
    "finale",
    "pointer",
    "matched",
  ].map((name) => gl.getUniformLocation(program, name));
  return {
    dispose,
    photograph(image: TexImageSource, matched = false) {
      if (!gl.isContextLost()) {
        gl.uniform1f(uniforms[5], Number(matched));
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          image,
        );
      }
    },
    draw(
      clock: number,
      approach: number,
      finale: boolean,
      x: number,
      y: number,
      width: number,
      height: number,
    ) {
      if (!width || !height || gl.isContextLost()) return;
      const resolution = Math.min(1.1, 720 / width, 420 / height);
      const w = Math.max(1, Math.round(width * resolution));
      const h = Math.max(1, Math.round(height * resolution));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform1f(uniforms[0], width / height);
      gl.uniform1f(uniforms[1], clock);
      gl.uniform1f(uniforms[2], approach);
      gl.uniform1f(uniforms[3], Number(finale));
      gl.uniform2f(uniforms[4], x, y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
