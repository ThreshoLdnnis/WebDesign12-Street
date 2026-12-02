const cuts = [0, .2045, .325, .35, .372, .628, .76, .805, 1];
const drawOrder = [4, 3, 2, 5, 1, 6, 0, 7];
const mirrorWidth = .09;
const subdivisions = 48;
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));

export function streetGeometry(width, height) {
  const plateHeight = Math.max(width / 1.506, 1.26 * height);
  const plateWidth = 1.506 * plateHeight;
  const left = (width - plateWidth) / 2;
  const pieces = cuts.slice(0, -1).map((from, index) => {
    const to = cuts[index + 1];
    const leftEdge = clamp(left + from * plateWidth, 0, width);
    const rightEdge = clamp(left + to * plateWidth, 0, width);
    const distance = (leftEdge + rightEdge) / 2 - width / 2;
    return {
      from: index === 0 ? from - mirrorWidth : from,
      to: index === 7 ? to + mirrorWidth : to,
      travel: index === 4 ? 0 : -.93 * distance,
      rise: Math.min(.32, .022 + 1.02 * Math.pow(Math.abs(distance / width), 1.5)),
    };
  });
  return {
    width, height, plateWidth, plateHeight, left, pieces,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
  };
}

const vertexSource = `#version 300 es
in vec2 a_uv;
uniform vec2 u_viewport;
uniform vec3 u_plate;
uniform float u_offset;
uniform float u_pan;
out vec2 v_uv;

void main() {
  float finalX = u_plate.x + a_uv.x * u_plate.y;
  float d = abs(finalX - u_viewport.x * 0.5) / u_viewport.x;
  float rise = min(0.32, 0.022 + 1.02 * pow(d, 1.5));
  vec2 point = vec2(finalX + u_offset, a_uv.y * u_plate.z - u_pan * rise * u_viewport.y);
  gl_Position = vec4(point / u_viewport * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  v_uv = a_uv;
}`;

const fragmentSource = `#version 300 es
precision highp float;
uniform sampler2D u_day;
uniform sampler2D u_night;
uniform float u_nightAmount;
in vec2 v_uv;
out vec4 outColor;

void main() {
  float u = 1.0 - abs(mod(v_uv.x, 2.0) - 1.0);
  float correction = 0.0016 * clamp((0.87 - u) / 0.37, 0.0, 1.0);
  vec4 day = texture(u_day, vec2(u, v_uv.y));
  vec4 night = texture(u_night, vec2(u + correction, v_uv.y));
  outColor = mix(day, night, u_nightAmount);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader));
  }
  return shader;
}

export function createWebGL(day, night, onContextLost) {
  const canvas = document.createElement('canvas');
  canvas.className = 'street-canvas';
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true });
  if (!gl) return null;

  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }

  gl.useProgram(program);
  const uniform = name => gl.getUniformLocation(program, `u_${name}`);
  const viewport = uniform('viewport');
  const plate = uniform('plate');
  const offset = uniform('offset');
  const panLocation = uniform('pan');
  const nightLocation = uniform('nightAmount');
  const textures = [gl.createTexture(), gl.createTexture()];
  gl.uniform1i(uniform('day'), 0);
  gl.uniform1i(uniform('night'), 1);

  function setImages(dayImage, nightImage) {
    [dayImage, nightImage].forEach((image, index) => {
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, textures[index]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
    });
    if (gl.getError() !== gl.NO_ERROR) throw new Error('Street textures could not be uploaded.');
  }

  setImages(day, night);
  const vertices = [];
  for (let index = 0; index < cuts.length - 1; index++) {
    const from = index === 0 ? -mirrorWidth : cuts[index];
    const to = index === 7 ? 1 + mirrorWidth : cuts[index + 1];
    for (let col = 0; col < subdivisions; col++) {
      const u = from + (to - from) * col / (subdivisions - 1);
      vertices.push(u, 0, u, 1);
    }
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  const coord = gl.getAttribLocation(program, 'a_uv');
  gl.enableVertexAttribArray(coord);
  gl.vertexAttribPointer(coord, 2, gl.FLOAT, false, 0, 0);
  canvas.addEventListener('webglcontextlost', onContextLost);

  return {
    element: canvas,
    setImages,
    resize({ width, height, left, plateWidth, plateHeight, dpr }) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(viewport, width, height);
      gl.uniform3f(plate, left, plateWidth, plateHeight);
    },
    draw({ offsets, pan, nightAmount }) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(panLocation, pan);
      gl.uniform1f(nightLocation, nightAmount);
      const pieceSize = subdivisions * 2;
      for (const index of drawOrder) {
        gl.uniform1f(offset, offsets[index]);
        gl.drawArrays(gl.TRIANGLE_STRIP, index * pieceSize, pieceSize);
      }
    },
  };
}

function paintPiece(canvas, image, from, to) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable.');
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const scale = canvas.width / (to - from);
  const start = Math.max(0, from);
  const end = Math.min(1, to);
  ctx.drawImage(image, start * width, 0, (end - start) * width, height,
    (start - from) * scale, 0, (end - start) * scale, canvas.height);

  if (from < 0) {
    ctx.setTransform(-1, 0, 0, 1, -from * scale, 0);
    ctx.drawImage(image, 0, 0, -from * width, height, 0, 0, -from * scale, canvas.height);
  }
  if (to > 1) {
    ctx.setTransform(-1, 0, 0, 1, (to - from) * scale, 0);
    ctx.drawImage(image, (2 - to) * width, 0, (to - 1) * width, height,
      0, 0, (to - 1) * scale, canvas.height);
  }
}

export function createCanvasPieces(day, night) {
  const element = document.createElement('div');
  const pieces = drawOrder.map(index => {
    const wrapper = document.createElement('div');
    wrapper.className = 'piece';
    const dayCanvas = document.createElement('canvas');
    const nightCanvas = document.createElement('canvas');
    wrapper.append(dayCanvas, nightCanvas);
    element.append(wrapper);
    return { index, wrapper, dayCanvas, nightCanvas };
  });
  return {
    element,
    setImages(dayImage, nightImage) {
      day = dayImage;
      night = nightImage;
    },
    resize(geometry) {
      const { left, plateWidth, plateHeight, dpr } = geometry;
      for (const { index, wrapper, dayCanvas, nightCanvas } of pieces) {
        const { from, to } = geometry.pieces[index];
        const width = (to - from) * plateWidth;
        wrapper.style.left = `${left + from * plateWidth}px`;
        wrapper.style.width = `${width}px`;
        wrapper.style.height = `${plateHeight}px`;
        for (const canvas of [dayCanvas, nightCanvas]) {
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(plateHeight * dpr);
        }
        paintPiece(dayCanvas, day, from, to);
        paintPiece(nightCanvas, night, from, to);
      }
    },
    draw({ offsets, pan, nightAmount, geometry }) {
      for (const { index, wrapper, nightCanvas } of pieces) {
        const y = -pan * geometry.pieces[index].rise * geometry.height;
        wrapper.style.transform = `translate(${offsets[index]}px, ${y}px)`;
        nightCanvas.style.opacity = nightAmount;
      }
    },
  };
}
