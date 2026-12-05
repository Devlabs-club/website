type MeshColors = { base: string; a: string; b: string; c: string };

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const n = Number.parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform vec3 u_base;
uniform vec3 u_a;
uniform vec3 u_b;
uniform vec3 u_c;
float blob(vec2 uv, vec2 c, float r) {
  vec2 d = uv - c;
  return exp(-dot(d, d) / r);
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float t = u_time;
  vec2 c1 = vec2(0.28 + 0.16 * sin(t * 0.62), 0.32 + 0.14 * cos(t * 0.48));
  vec2 c2 = vec2(0.74 + 0.14 * cos(t * 0.51), 0.58 + 0.16 * sin(t * 0.44));
  vec2 c3 = vec2(0.48 + 0.18 * sin(t * 0.37), 0.78 + 0.1 * cos(t * 0.66));
  vec3 col = u_base;
  col = mix(col, u_a, clamp(blob(uv, c1, 0.055), 0.0, 0.38));
  col = mix(col, u_b, clamp(blob(uv, c2, 0.045), 0.0, 0.32));
  col = mix(col, u_c, clamp(blob(uv, c3, 0.04), 0.0, 0.26));
  float n = fract(sin(dot(gl_FragCoord.xy + t * 8.0, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) * 0.045;
  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/** Fullscreen saturated blobs. Caller must lazy-import this module. */
export function mountMesh(canvas: HTMLCanvasElement, colors: MeshColors, paused: () => boolean) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return () => {};
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return () => {};
  const program = gl.createProgram();
  if (!program) return () => {};
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, 'u_res');
  const uTime = gl.getUniformLocation(program, 'u_time');
  const uBase = gl.getUniformLocation(program, 'u_base');
  const uA = gl.getUniformLocation(program, 'u_a');
  const uB = gl.getUniformLocation(program, 'u_b');
  const uC = gl.getUniformLocation(program, 'u_c');
  gl.uniform3fv(uBase, hexToRgb(colors.base));
  gl.uniform3fv(uA, hexToRgb(colors.a));
  gl.uniform3fv(uB, hexToRgb(colors.b));
  gl.uniform3fv(uC, hexToRgb(colors.c));

  const resize = () => {
    const dpr = Math.min(1.25, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  let frame = 0;
  const started = performance.now();
  let time = 0;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (document.hidden) return;
    if (!paused()) time = (now - started) / 1000;
    gl.uniform1f(uTime, time);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };
  frame = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
