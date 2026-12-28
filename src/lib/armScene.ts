/** Kol modelini WebGL ile çizer (ortografik kamera, düz gölgeleme). */
import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { ARM_MESHES, MODEL_SCALE } from '@/constants/armModel';
import { apply, armPose, type ArmColor, type ArmGroup, type Mat, type Vec3 } from '@/lib/armPose';

const COLORS: Record<ArmColor, Vec3> = {
  orange: [1.0, 0.48, 0.0],
  body: [0.25, 0.31, 0.45],
  servo: [0.16, 0.19, 0.27],
  metal: [0.62, 0.66, 0.74],
  white: [0.86, 0.88, 0.93],
};
const GRID_COLOR: Vec3 = [0.42, 0.56, 0.82];

const FLOOR = -29;
const CENTER_X = -1.77;
const CENTER_Z = 125;
const AZIMUTH = (30 * Math.PI) / 180;
const ELEVATION = (22 * Math.PI) / 180;

// Kameranın sağ, yukarı ve izleyiciye doğru eksenleri
const RIGHT: Vec3 = [Math.cos(AZIMUTH), 0, -Math.sin(AZIMUTH)];
const BACK: Vec3 = [
  Math.sin(AZIMUTH) * Math.cos(ELEVATION),
  Math.sin(ELEVATION),
  Math.cos(AZIMUTH) * Math.cos(ELEVATION),
];
const UP: Vec3 = [
  -Math.sin(AZIMUTH) * Math.sin(ELEVATION),
  Math.cos(ELEVATION),
  -Math.cos(AZIMUTH) * Math.sin(ELEVATION),
];

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const VERTEX = `#version 300 es
in vec3 position;
uniform mat4 model;
uniform mat4 camera;
out vec3 world;
void main() {
  vec4 p = model * vec4(position, 1.0);
  world = p.xyz;
  gl_Position = camera * p;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 world;
uniform vec3 color;
uniform vec3 light;
uniform float alpha;
uniform bool flatColor;
out vec4 result;
void main() {
  float shade = 1.0;
  if (!flatColor) {
    vec3 n = normalize(cross(dFdx(world), dFdy(world)));
    shade = 0.42 + 0.62 * abs(dot(n, light));
  }
  result = vec4(color * shade * alpha, alpha);
}`;

function decode(base64: string): ArrayBuffer {
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes.buffer;
}

interface Part {
  group: ArmGroup;
  color: Vec3;
  vertices: WebGLBuffer;
  indices: WebGLBuffer;
  count: number;
  /** Sınır kutusunun 8 köşesi (kamerayı sığdırmak için). */
  corners: Vec3[];
}

export interface ArmScene {
  draw(angles: readonly number[]): void;
}

export function createArmScene(gl: ExpoWebGLRenderingContext): ArmScene {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'position');
  gl.linkProgram(program);
  gl.useProgram(program);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uModel = uniform('model');
  const uCamera = uniform('camera');
  const uColor = uniform('color');
  const uAlpha = uniform('alpha');
  const uFlat = uniform('flatColor');
  // Işık: kameraya göre hafif sol üstten
  const light = [0, 1, 2].map((i) => BACK[i] + 0.55 * UP[i] - 0.35 * RIGHT[i]);
  const len = Math.hypot(...light);
  gl.uniform3f(uniform('light'), light[0] / len, light[1] / len, light[2] / len);

  const buffer = (target: number, data: ArrayBufferView) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return b;
  };

  const parts: Part[] = ARM_MESHES.map((mesh) => {
    const raw = new Int16Array(decode(mesh.positions));
    const positions = Float32Array.from(raw, (v) => v * MODEL_SCALE);
    const index = new Uint16Array(decode(mesh.indices));
    const min: Vec3 = [Infinity, Infinity, Infinity];
    const max: Vec3 = [-Infinity, -Infinity, -Infinity];
    positions.forEach((v, i) => {
      min[i % 3] = Math.min(min[i % 3], v);
      max[i % 3] = Math.max(max[i % 3], v);
    });
    const corners = Array.from({ length: 8 }, (_, i): Vec3 => [
      i & 1 ? max[0] : min[0],
      i & 2 ? max[1] : min[1],
      i & 4 ? max[2] : min[2],
    ]);
    return {
      group: mesh.group,
      color: COLORS[mesh.color],
      vertices: buffer(gl.ARRAY_BUFFER, positions),
      indices: buffer(gl.ELEMENT_ARRAY_BUFFER, index),
      count: index.length,
      corners,
    };
  });

  const gridPoints: number[] = [];
  for (let i = -5; i <= 5; i++) {
    const t = i * 50;
    gridPoints.push(CENTER_X + t, FLOOR, CENTER_Z - 250, CENTER_X + t, FLOOR, CENTER_Z + 250);
    gridPoints.push(CENTER_X - 250, FLOOR, CENTER_Z + t, CENTER_X + 250, FLOOR, CENTER_Z + t);
  }
  const grid = buffer(gl.ARRAY_BUFFER, new Float32Array(gridPoints));

  gl.enableVertexAttribArray(0);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const setModel = (m: Mat) =>
    gl.uniformMatrix4fv(uModel, false, [
      m[0], m[4], m[8], 0,
      m[1], m[5], m[9], 0,
      m[2], m[6], m[10], 0,
      m[3], m[7], m[11], 1,
    ]);

  return {
    draw(angles) {
      const pose = armPose(angles);

      // Kol her duruşta kareyi dolduracak şekilde kamera ayarlanır
      let left = Infinity;
      let right = -Infinity;
      let bottom = Infinity;
      let top = -Infinity;
      for (const part of parts) {
        for (const corner of part.corners) {
          const p = apply(pose[part.group], corner);
          const x = dot(p, RIGHT);
          const y = dot(p, UP);
          left = Math.min(left, x);
          right = Math.max(right, x);
          bottom = Math.min(bottom, y);
          top = Math.max(top, y);
        }
      }
      const width = gl.drawingBufferWidth;
      const height = gl.drawingBufferHeight;
      const aspect = width / height;
      // Küçük hareketlerde ölçek oynamasın diye en az bu kadar alan gösterilir
      const halfH = Math.max(170, (top - bottom) / 2, (right - left) / 2 / aspect) * 1.06;
      const halfW = halfH * aspect;
      const cx = (left + right) / 2;
      const cy = (bottom + top) / 2;
      const middle = dot([CENTER_X, 150, CENTER_Z], BACK);
      const depth = 1000;

      gl.viewport(0, 0, width, height);
      gl.uniformMatrix4fv(uCamera, false, [
        RIGHT[0] / halfW, UP[0] / halfH, -BACK[0] / depth, 0,
        RIGHT[1] / halfW, UP[1] / halfH, -BACK[1] / depth, 0,
        RIGHT[2] / halfW, UP[2] / halfH, -BACK[2] / depth, 0,
        -cx / halfW, -cy / halfH, middle / depth, 1,
      ]);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // Zemin ızgarası (derinliğe yazmadan, arkada kalır)
      gl.disable(gl.DEPTH_TEST);
      setModel(pose.base);
      gl.uniform3fv(uColor, GRID_COLOR);
      gl.uniform1f(uAlpha, 0.18);
      gl.uniform1i(uFlat, 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, grid);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, gridPoints.length / 3);

      gl.enable(gl.DEPTH_TEST);
      gl.uniform1f(uAlpha, 1);
      gl.uniform1i(uFlat, 0);
      for (const part of parts) {
        setModel(pose[part.group]);
        gl.uniform3fv(uColor, part.color);
        gl.bindBuffer(gl.ARRAY_BUFFER, part.vertices);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.indices);
        gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, 0);
      }
      gl.flush();
      gl.endFrameEXP();
    },
  };
}
