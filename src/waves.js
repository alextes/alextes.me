// Plane waves from N evenly spaced directions, added together.
// From github.com/alextes/interference.
{
  const canvas = document.querySelector("canvas");
  const button = document.querySelector(".hero button");
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (gl) {
    const vs = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
    const fs = `#version 300 es
precision highp float;
out vec4 o; uniform vec2 res; uniform float t; uniform int n;
void main(){
  vec2 r = (gl_FragCoord.xy - res*vec2(.5,.56)) / min(res.y, res.x*1.1) * 62.;
  vec2 s = vec2(0.);
  for(int i=0;i<24;i++){
    if(i>=n) break;
    float a = float(i)*6.2831853/float(n);
    float ph = dot(vec2(cos(a),sin(a)), r) + t*sin(a*2.+1.);
    s += vec2(cos(ph), sin(ph));
  }
  float v = pow(dot(s,s)/float(n*n), .62);
  vec3 deep = vec3(.024,.204,.231), coral = vec3(1.,.47,.37), foam = vec3(1.,.89,.85);
  vec3 c = mix(deep, coral, smoothstep(.06,.5,v));
  o = vec4(mix(c, foam, smoothstep(.5,.95,v)), 1.);
}`;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(["res", "t", "n"].map((k) => [k, gl.getUniformLocation(prog, k)]));

    const counts = [12, 7, 5, 16, 9];
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let which = 0, time = 0, last = 0, frame = 0, visible = true;

    const draw = () => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.t, time);
      gl.uniform1i(u.n, counts[which]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const tick = (now) => {
      frame = 0;
      time += Math.min(now - last, 50) * 0.00012;
      last = now;
      draw();
      run();
    };
    const run = () => {
      if (!frame && visible && !still.matches) frame = requestAnimationFrame(tick);
    };
    const label = () => (button.textContent = `${counts[which]} waves`);

    new ResizeObserver(() => {
      const d = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(canvas.clientWidth * d);
      canvas.height = Math.round(canvas.clientHeight * d);
      draw();
    }).observe(canvas);
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      run();
    }).observe(canvas);
    still.addEventListener("change", run);
    button.addEventListener("click", () => {
      which = (which + 1) % counts.length;
      label();
      draw();
    });
    label();
    button.hidden = false;
  }
}
