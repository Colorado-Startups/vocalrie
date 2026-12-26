// SPDX-License-Identifier: Apache-2.0
// Pure Web Standards lazy GLB 2.0 scene-graph parser and WebGL renderer (zero bare imports).

const IDENTITY_MAT4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

function mulMat4(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col += 1) {
    for (let row = 0; row < 4; row += 1) {
      out[col * 4 + row] =
        a[row] * b[col * 4]
        + a[4 + row] * b[col * 4 + 1]
        + a[8 + row] * b[col * 4 + 2]
        + a[12 + row] * b[col * 4 + 3];
    }
  }
  return out;
}

function nodeMatrix(node) {
  if (Array.isArray(node?.matrix) && node.matrix.length === 16) {
    return new Float32Array(node.matrix);
  }
  const t = Array.isArray(node?.translation) && node.translation.length === 3 ? node.translation : [0, 0, 0];
  const rq = Array.isArray(node?.rotation) && node.rotation.length === 4 ? node.rotation : [0, 0, 0, 1];
  const s = Array.isArray(node?.scale) && node.scale.length === 3 ? node.scale : [1, 1, 1];
  const qLen = Math.hypot(rq[0], rq[1], rq[2], rq[3]) || 1;
  const [x, y, z, w] = [rq[0] / qLen, rq[1] / qLen, rq[2] / qLen, rq[3] / qLen];
  const [x2, y2, z2] = [x + x, y + y, z + z];
  const [xx, xy, xz] = [x * x2, x * y2, x * z2];
  const [yy, yz, zz] = [y * y2, y * z2, z * z2];
  const [wx, wy, wz] = [w * x2, w * y2, w * z2];
  return new Float32Array([
    (1 - yy - zz) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0,
    (xy - wz) * s[1], (1 - xx - zz) * s[1], (yz + wx) * s[1], 0,
    (xz + wy) * s[2], (yz - wx) * s[2], (1 - xx - yy) * s[2], 0,
    t[0], t[1], t[2], 1,
  ]);
}

export function parseGlb(raw) {
  const bytes = raw instanceof Uint8Array ? raw : raw instanceof ArrayBuffer ? new Uint8Array(raw) : null;
  if (!bytes || bytes.byteLength < 20 || bytes.byteLength > 8 * 1024 * 1024) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67 || dv.getUint32(4, true) !== 2 || dv.getUint32(8, true) !== bytes.byteLength) {
    return null;
  }
  let offset = 12;
  let doc = null;
  let bin = null;
  while (offset + 8 <= bytes.byteLength) {
    const len = dv.getUint32(offset, true);
    const typ = dv.getUint32(offset + 4, true);
    const end = offset + 8 + len;
    if (len % 4 !== 0 || end > bytes.byteLength) return null;
    if (typ === 0x4e4f534a && !doc) {
      try {
        doc = JSON.parse(new TextDecoder().decode(bytes.subarray(offset + 8, end)));
      } catch {
        return null;
      }
    } else if (typ === 0x004e4942 && !bin) {
      bin = bytes.subarray(offset + 8, end);
    }
    offset = end;
  }
  if (!doc || String(doc.asset?.version) !== '2.0') return null;

  const sliceAccessor = (acc, bv, elemBytes) => {
    if (!bin || !acc || !bv || acc.count <= 0) return null;
    const start = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const total = acc.count * elemBytes;
    if (start < 0 || start + total > bin.byteLength) return null;
    return bin.slice(start, start + total);
  };

  const prims = [];
  let has32Bit = false;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const pushMesh = (meshIdx, worldMat) => {
    const mesh = doc.meshes?.[meshIdx];
    for (const pm of mesh?.primitives || []) {
      const pAcc = doc.accessors?.[pm?.attributes?.POSITION];
      const pBv = pAcc && doc.bufferViews?.[pAcc.bufferView];
      const pBytes = sliceAccessor(pAcc, pBv, 12);
      if (!pBytes) continue;
      const pos = new Float32Array(pBytes.buffer, pBytes.byteOffset, pAcc.count * 3);
      const iAcc = doc.accessors?.[pm?.indices];
      const iBv = iAcc && doc.bufferViews?.[iAcc.bufferView];
      const idxSize = iAcc?.componentType === 5125 ? 4 : iAcc?.componentType === 5123 ? 2 : 0;
      const iBytes = idxSize ? sliceAccessor(iAcc, iBv, idxSize) : null;
      const idx = iBytes
        ? (idxSize === 4
          ? new Uint32Array(iBytes.buffer, iBytes.byteOffset, iAcc.count)
          : new Uint16Array(iBytes.buffer, iBytes.byteOffset, iAcc.count))
        : null;
      if (idx instanceof Uint32Array) has32Bit = true;
      const accumVertex = (vIdx) => {
        const off = vIdx * 3;
        if (off < 0 || off + 2 >= pos.length) return;
        const x = pos[off], y = pos[off + 1], z = pos[off + 2];
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
        const wx = worldMat[0] * x + worldMat[4] * y + worldMat[8] * z + worldMat[12];
        const wy = worldMat[1] * x + worldMat[5] * y + worldMat[9] * z + worldMat[13];
        const wz = worldMat[2] * x + worldMat[6] * y + worldMat[10] * z + worldMat[14];
        if (wx < min[0]) min[0] = wx;
        if (wy < min[1]) min[1] = wy;
        if (wz < min[2]) min[2] = wz;
        if (wx > max[0]) max[0] = wx;
        if (wy > max[1]) max[1] = wy;
        if (wz > max[2]) max[2] = wz;
      };
      if (idx) {
        for (let i = 0; i < idx.length; i += 1) accumVertex(idx[i]);
      } else {
        const vCount = Math.floor(pos.length / 3);
        for (let v = 0; v < vCount; v += 1) accumVertex(v);
      }
      prims.push({ pos, idx, mat: worldMat });
    }
  };

  const activeScene = doc.scenes?.[doc.scene ?? 0];
  if (Array.isArray(activeScene?.nodes) && Array.isArray(doc.nodes)) {
    const walk = (nodeIdx, parentMat, depth = 0) => {
      if (depth > 64) return;
      const node = doc.nodes[nodeIdx];
      if (!node) return;
      const worldMat = mulMat4(parentMat, nodeMatrix(node));
      if (node.mesh !== undefined) pushMesh(node.mesh, worldMat);
      for (const childIdx of node.children || []) {
        walk(childIdx, worldMat, depth + 1);
      }
    };
    for (const rootIdx of activeScene.nodes) {
      walk(rootIdx, IDENTITY_MAT4);
    }
  } else {
    for (let i = 0; i < (doc.meshes?.length || 0); i += 1) {
      pushMesh(i, IDENTITY_MAT4);
    }
  }

  const hasBounds = Number.isFinite(min[0]) && Number.isFinite(max[0]);
  const center = hasBounds
    ? [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
    : [0, 0, 0];
  const extent = hasBounds
    ? Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2], 1e-4)
    : 1;
  return {
    bytes: bytes.byteLength,
    prims,
    has32Bit,
    bounds: { center, extent, fitScale: 1.35 / extent },
  };
}

export function clearStageGl(gl, theme = 'light') {
  if (!gl) return;
  const dark = theme === 'dark';
  gl.clearColor?.(0.04, dark ? 0.09 : 0.1, dark ? 0.23 : 0.44, 1);
  if (typeof gl.clear === 'function' && Number.isFinite(gl.COLOR_BUFFER_BIT)) {
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
}

export function setupStageGl(gl, mesh) {
  if (!gl?.createShader || !mesh.prims.length) return { gl, prims: [] };
  const compile = (type, src) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    return shader;
  };
  const vsSrc = 'attribute vec3 p;uniform mat4 m;uniform vec3 c;uniform float s,y,x,z;void main(){vec3 w=(m*vec4(p,1.)).xyz-c;float cy=cos(y),sy=sin(y),cx=cos(x),sx=sin(x);vec3 r=vec3(w.x*cy-w.z*sy,w.y,w.x*sy+w.z*cy)*s;gl_Position=vec4(r.x*z,(r.y*cx-r.z*sx)*z,0.,1.);}';
  const fsSrc = 'precision mediump float;void main(){gl_FragColor=vec4(.98,.75,.14,1.);}';
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(program);
  gl.useProgram(program);
  const loc = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(loc);

  const prims = mesh.prims.map((pm) => {
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, pm.pos, gl.STATIC_DRAW);
    let ib = null;
    if (pm.idx) {
      ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, pm.idx, gl.STATIC_DRAW);
    }
    return { vb, ib, pm };
  });

  return {
    gl,
    program,
    loc,
    prims,
    bounds: mesh.bounds || { center: [0, 0, 0], extent: 1, fitScale: 1 },
    uM: gl.getUniformLocation(program, 'm'),
    uC: gl.getUniformLocation(program, 'c'),
    uS: gl.getUniformLocation(program, 's'),
    uY: gl.getUniformLocation(program, 'y'),
    uX: gl.getUniformLocation(program, 'x'),
    uZ: gl.getUniformLocation(program, 'z'),
  };
}

export function drawStageGl(sg, state) {
  const gl = sg?.gl;
  if (!gl) return;
  clearStageGl(gl, state.theme);
  if (!sg.program || !sg.prims?.length) return;
  gl.useProgram(sg.program);
  const c = sg.bounds?.center || [0, 0, 0];
  gl.uniform3f?.(sg.uC, c[0], c[1], c[2]);
  gl.uniform1f?.(sg.uS, sg.bounds?.fitScale ?? 1);
  gl.uniform1f(sg.uY, (state.cameraAngleDeg * Math.PI) / 180);
  gl.uniform1f(sg.uX, (state.cameraPitchDeg * Math.PI) / 180);
  gl.uniform1f(sg.uZ, state.cameraZoom);
  for (const { vb, ib, pm } of sg.prims) {
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.vertexAttribPointer(sg.loc, 3, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(sg.uM, false, pm.mat);
    if (ib) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.drawElements(
        gl.TRIANGLES,
        pm.idx.length,
        pm.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,
        0,
      );
    } else {
      gl.drawArrays(gl.TRIANGLES, 0, pm.pos.length / 3);
    }
  }
}
