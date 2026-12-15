(() => {
  const IS_UNIFIED_BACKEND = window.location.port === "8000";
  const WS_URL = IS_UNIFIED_BACKEND
    ? `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws/game`
    : "ws://127.0.0.1:8000/ws/game";
  const HEALTH_URL = IS_UNIFIED_BACKEND ? "/health" : "http://127.0.0.1:8000/health";

  const {
    WORLD_W,
    WORLD_H,
    ROADS_X,
    ROADS_Y,
    CHAPTER_LIGHTING,
    LANDMARKS,
    CHAPTER_DATA,
    buildWorld,
  } = window.XenonWorld;

  // =========================================================================
  // DOM References
  // =========================================================================
  const canvas = document.getElementById("game-canvas");
  const miniCanvas = document.getElementById("minimap-canvas");
  const miniCtx = miniCanvas.getContext("2d");

  const connDot = document.getElementById("conn-dot");
  const connStatus = document.getElementById("conn-status");
  const btnMute = document.getElementById("btn-mute");
  const hudFps = document.getElementById("hud-fps");
  const hudLatency = document.getElementById("hud-latency");
  const hudInference = document.getElementById("hud-inference");
  const hudDevice = document.getElementById("hud-device");
  const statScore = document.getElementById("stat-score");
  const statHappiness = document.getElementById("stat-happiness");
  const statProgress = document.getElementById("stat-progress");
  const statRank = document.getElementById("stat-rank");
  const statStars = document.getElementById("stat-stars");
  const missionTitle = document.getElementById("mission-title");
  const missionRole = document.getElementById("mission-role");
  const missionDesc = document.getElementById("mission-desc");
  const aiRec = document.getElementById("ai-recommendation");
  const navArrow = document.getElementById("nav-arrow");
  const navInstruction = document.getElementById("nav-instruction");
  const navSub = document.getElementById("nav-sub");
  const zoneLabel = document.getElementById("zone-label");
  const interactBanner = document.getElementById("interact-banner");
  const interactText = document.getElementById("interact-text");
  const workOverlay = document.getElementById("work-overlay");
  const workLabel = document.getElementById("work-label");
  const workFill = document.getElementById("work-fill");
  const lastEventEl = document.getElementById("last-event");
  const floatingPopups = document.getElementById("floating-popups");

  const dispatchBox = document.getElementById("dispatch-box");
  const dispatchAvatar = document.getElementById("dispatch-avatar");
  const dispatchSpeaker = document.getElementById("dispatch-speaker");
  const dispatchText = document.getElementById("dispatch-text");
  const edgeAlert = document.getElementById("edge-alert");

  const introOverlay = document.getElementById("intro-overlay");
  const introTime = document.getElementById("intro-time");
  const introTitle = document.getElementById("intro-title");
  const introRole = document.getElementById("intro-role");
  const introHook = document.getElementById("intro-hook");
  const transitionCurtain = document.getElementById("transition-curtain");

  const mpModal = document.getElementById("mission-passed-modal");
  const mpTitle = document.getElementById("mp-title");
  const mpStars = document.getElementById("mp-stars");
  const mpBase = document.getElementById("mp-base");
  const mpSpeed = document.getElementById("mp-speed");
  const mpSynergy = document.getElementById("mp-synergy");
  const mpImpact = document.getElementById("mp-impact");
  const mpBadge = document.getElementById("mp-badge");
  const mpRank = document.getElementById("mp-rank");

  const gfModal = document.getElementById("grand-finale-modal");
  const gfStars = document.getElementById("gf-stars");
  const gfScore = document.getElementById("gf-score");
  const gfRank = document.getElementById("gf-rank");
  const gfInfer = document.getElementById("gf-infer");
  const gfBadges = document.getElementById("gf-badges");

  // =========================================================================
  // 100% Offline Procedural Web Audio SFX Engine
  // =========================================================================
  const XenonAudio = (() => {
    let ctx = null;
    let muted = false;

    function ensureCtx() {
      if (muted) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, dur, type = "sine", vol = 0.08, delay = 0) {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur);
    }

    return {
      isMuted: () => muted,
      toggleMute() {
        muted = !muted;
        btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
      },
      objectiveClear(hasSynergy) {
        tone(523.25, 0.14, "triangle", 0.09, 0.0);
        tone(659.25, 0.16, "triangle", 0.09, 0.09);
        tone(783.99, 0.24, "triangle", 0.10, 0.18);
        if (hasSynergy) {
          tone(1046.5, 0.30, "sine", 0.08, 0.27);
        }
      },
      chapterFanfare() {
        tone(523.25, 0.18, "triangle", 0.10, 0.0);
        tone(659.25, 0.18, "triangle", 0.10, 0.12);
        tone(783.99, 0.18, "triangle", 0.10, 0.24);
        tone(1046.5, 0.45, "triangle", 0.12, 0.36);
      },
      horn() {
        tone(340, 0.18, "sawtooth", 0.05, 0);
        tone(425, 0.18, "sawtooth", 0.05, 0);
      },
      bump() {
        tone(95, 0.12, "square", 0.06, 0);
      },
    };
  })();

  // =========================================================================
  // Dual-VBO Instanced WebGL2 Engine
  // =========================================================================
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "default" });
  if (!gl) {
    lastEventEl.textContent = "WebGL2 not supported in this browser.";
    return;
  }

  const VS_SRC = `#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec2 aUv;

    layout(location = 3) in vec3 iPos;
    layout(location = 4) in vec3 iScale;
    layout(location = 5) in vec3 iRot;   // x=pitch, y=yaw, z=roll
    layout(location = 6) in vec3 iColor;
    layout(location = 7) in float iTexId;

    uniform mat4 uViewProj;

    out vec3 vNormal;
    out vec3 vColor;
    out vec3 vWorldPos;
    out vec2 vUv;
    flat out float vTexId;

    vec3 rot3(vec3 v, vec3 r) {
      float cx = cos(r.z), sx = sin(r.z);
      v = vec3(v.x, v.y * cx - v.z * sx, v.y * sx + v.z * cx);
      float cz = cos(r.x), sz = sin(r.x);
      v = vec3(v.x * cz - v.y * sz, v.x * sz + v.y * cz, v.z);
      float cy = cos(r.y), sy = sin(r.y);
      return vec3(v.x * cy - v.z * sy, v.y, v.x * sy + v.z * cy);
    }

    void main() {
      vec3 scaled = aPos * iScale;
      vec3 worldPos = rot3(scaled, iRot) + iPos;
      vWorldPos = worldPos;
      vNormal = normalize(rot3(aNorm, iRot));
      vColor = iColor;
      vUv = aUv;
      vTexId = iTexId;
      gl_Position = uViewProj * vec4(worldPos, 1.0);
    }
  `;

  const FS_SRC = `#version 300 es
    precision highp float;
    in vec3 vNormal;
    in vec3 vColor;
    in vec3 vWorldPos;
    in vec2 vUv;
    flat in float vTexId;

    uniform sampler2D uAtlas;
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uAmbientSky;
    uniform vec3 uAmbientGround;
    uniform vec3 uFogColor;
    uniform float uRain;
    uniform float uNightFactor;
    uniform float uLightning;

    out vec4 outColor;

    void main() {
      float tid = floor(vTexId + 0.5);
      float col = mod(tid, 8.0);
      float row = floor(tid / 8.0);
      vec2 atlasUv = vec2((col + vUv.x) / 8.0, (row + vUv.y) / 4.0);
      vec3 texCol = texture(uAtlas, atlasUv).rgb * vColor;

      vec3 sunDir = normalize(uSunDir);
      vec3 viewDir = normalize(uCamPos - vWorldPos);
      vec3 halfVec = normalize(sunDir + viewDir);

      float diff = max(dot(vNormal, sunDir), 0.0);
      float hemi = 0.5 + 0.5 * vNormal.y;
      float specPow = mix(24.0, 72.0, clamp(uRain, 0.0, 1.0));
      float spec = pow(max(dot(vNormal, halfVec), 0.0), specPow) * (0.16 + 0.34 * uRain);

      vec3 ambient = mix(uAmbientGround, uAmbientSky, hemi);
      vec3 sunTerm = uSunColor * (diff + uLightning * 1.4);
      vec3 lit = texCol * (ambient + sunTerm * 0.72) + uSunColor * spec;

      // Emissive window glow at night (Ch 5) on building facades
      if (uNightFactor > 0.2) {
        bool isBuilding = (tid == 2.0 || tid == 4.0 || tid == 17.0 || tid == 18.0 || tid == 21.0);
        if (isBuilding && abs(vNormal.y) < 0.3) {
          float lum = dot(texCol, vec3(0.299, 0.587, 0.114));
          if (lum > 0.42) {
            lit += texCol * uNightFactor * 0.85;
          }
        }
      }

      float dist = length(vWorldPos - uCamPos);
      float fog = clamp((dist - 360.0) / 1120.0, 0.0, 0.90);
      outColor = vec4(mix(lit, uFogColor + vec3(uLightning * 0.35), fog), 1.0);
    }
  `;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, VS_SRC));
  gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, FS_SRC));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const uViewProjLoc = gl.getUniformLocation(prog, "uViewProj");
  const uCamPosLoc = gl.getUniformLocation(prog, "uCamPos");
  const uSunDirLoc = gl.getUniformLocation(prog, "uSunDir");
  const uSunColorLoc = gl.getUniformLocation(prog, "uSunColor");
  const uAmbientSkyLoc = gl.getUniformLocation(prog, "uAmbientSky");
  const uAmbientGroundLoc = gl.getUniformLocation(prog, "uAmbientGround");
  const uFogColorLoc = gl.getUniformLocation(prog, "uFogColor");
  const uRainLoc = gl.getUniformLocation(prog, "uRain");
  const uNightFactorLoc = gl.getUniformLocation(prog, "uNightFactor");
  const uLightningLoc = gl.getUniformLocation(prog, "uLightning");
  const uAtlasLoc = gl.getUniformLocation(prog, "uAtlas");

  const atlasTex = window.XenonTextures.createGLTexture(gl);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, atlasTex);
  gl.uniform1i(uAtlasLoc, 0);

  const CUBE_VERTS = new Float32Array([
    -0.5,-0.5, 0.5, 0,0,1, 0,1,  0.5,-0.5, 0.5, 0,0,1, 1,1,  0.5, 0.5, 0.5, 0,0,1, 1,0,
    -0.5,-0.5, 0.5, 0,0,1, 0,1,  0.5, 0.5, 0.5, 0,0,1, 1,0, -0.5, 0.5, 0.5, 0,0,1, 0,0,
     0.5,-0.5,-0.5, 0,0,-1, 0,1, -0.5,-0.5,-0.5, 0,0,-1, 1,1, -0.5, 0.5,-0.5, 0,0,-1, 1,0,
     0.5,-0.5,-0.5, 0,0,-1, 0,1, -0.5, 0.5,-0.5, 0,0,-1, 1,0,  0.5, 0.5,-0.5, 0,0,-1, 0,0,
     0.5,-0.5, 0.5, 1,0,0, 0,1,  0.5,-0.5,-0.5, 1,0,0, 1,1,  0.5, 0.5,-0.5, 1,0,0, 1,0,
     0.5,-0.5, 0.5, 1,0,0, 0,1,  0.5, 0.5,-0.5, 1,0,0, 1,0,  0.5, 0.5, 0.5, 1,0,0, 0,0,
    -0.5,-0.5,-0.5,-1,0,0, 0,1, -0.5,-0.5, 0.5,-1,0,0, 1,1, -0.5, 0.5, 0.5,-1,0,0, 1,0,
    -0.5,-0.5,-0.5,-1,0,0, 0,1, -0.5, 0.5, 0.5,-1,0,0, 1,0, -0.5, 0.5,-0.5,-1,0,0, 0,0,
    -0.5, 0.5, 0.5, 0,1,0, 0,1,  0.5, 0.5, 0.5, 0,1,0, 1,1,  0.5, 0.5,-0.5, 0,1,0, 1,0,
    -0.5, 0.5, 0.5, 0,1,0, 0,1,  0.5, 0.5,-0.5, 0,1,0, 1,0, -0.5, 0.5,-0.5, 0,1,0, 0,0,
    -0.5,-0.5,-0.5, 0,-1,0, 0,1,  0.5,-0.5,-0.5, 0,-1,0, 1,1,  0.5,-0.5, 0.5, 0,-1,0, 1,0,
    -0.5,-0.5,-0.5, 0,-1,0, 0,1,  0.5,-0.5, 0.5, 0,-1,0, 1,0, -0.5,-0.5, 0.5, 0,-1,0, 0,0,
  ]);

  const cubeVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cubeVbo);
  gl.bufferData(gl.ARRAY_BUFFER, CUBE_VERTS, gl.STATIC_DRAW);

  const FLOATS_PER_INST = 13; // pos(3)+scale(3)+rot(3)+color(3)+texId(1)
  const STRIDE = FLOATS_PER_INST * 4;

  function setupInstancedVao(instBuffer) {
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, cubeVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);

    gl.bindBuffer(gl.ARRAY_BUFFER, instBuffer);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, STRIDE, 0);
    gl.vertexAttribDivisor(3, 1);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 3, gl.FLOAT, false, STRIDE, 12);
    gl.vertexAttribDivisor(4, 1);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 3, gl.FLOAT, false, STRIDE, 24);
    gl.vertexAttribDivisor(5, 1);
    gl.enableVertexAttribArray(6);
    gl.vertexAttribPointer(6, 3, gl.FLOAT, false, STRIDE, 36);
    gl.vertexAttribDivisor(6, 1);
    gl.enableVertexAttribArray(7);
    gl.vertexAttribPointer(7, 1, gl.FLOAT, false, STRIDE, 48);
    gl.vertexAttribDivisor(7, 1);
    return v;
  }

  // Build world & upload Static World VBO ONCE!
  const { staticBlocks, colliders, intersections, streetlamps } = buildWorld();
  const staticFloatArray = new Float32Array(staticBlocks.length * FLOATS_PER_INST);
  for (let i = 0; i < staticBlocks.length; i++) {
    const b = staticBlocks[i];
    const off = i * FLOATS_PER_INST;
    staticFloatArray[off] = b[0];
    staticFloatArray[off + 1] = b[1];
    staticFloatArray[off + 2] = b[2];
    staticFloatArray[off + 3] = b[3];
    staticFloatArray[off + 4] = b[4];
    staticFloatArray[off + 5] = b[5];
    staticFloatArray[off + 6] = 0;
    staticFloatArray[off + 7] = b[6];
    staticFloatArray[off + 8] = 0;
    staticFloatArray[off + 9] = b[7];
    staticFloatArray[off + 10] = b[8];
    staticFloatArray[off + 11] = b[9];
    staticFloatArray[off + 12] = b[10];
  }
  const staticCount = staticBlocks.length;
  const staticVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, staticVbo);
  gl.bufferData(gl.ARRAY_BUFFER, staticFloatArray, gl.STATIC_DRAW);
  const staticVao = setupInstancedVao(staticVbo);

  // Dynamic Entity VBO (per-frame entities only)
  const MAX_DYN_INSTANCES = 2048;
  const dynData = new Float32Array(MAX_DYN_INSTANCES * FLOATS_PER_INST);
  let dynCount = 0;
  const dynVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
  gl.bufferData(gl.ARRAY_BUFFER, dynData.byteLength, gl.DYNAMIC_DRAW);
  const dynVao = setupInstancedVao(dynVbo);

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);

  function pushDynBox(x, y, z, sx, sy, sz, yaw, r, g, b, texId = 14, pitch = 0, roll = 0) {
    if (dynCount >= MAX_DYN_INSTANCES) return;
    const off = dynCount * FLOATS_PER_INST;
    dynData[off] = x;
    dynData[off + 1] = y;
    dynData[off + 2] = z;
    dynData[off + 3] = sx;
    dynData[off + 4] = sy;
    dynData[off + 5] = sz;
    dynData[off + 6] = pitch;
    dynData[off + 7] = yaw;
    dynData[off + 8] = roll;
    dynData[off + 9] = r;
    dynData[off + 10] = g;
    dynData[off + 11] = b;
    dynData[off + 12] = texId;
    dynCount += 1;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  }

  function mat4LookAt(eye, target) {
    let zx = eye[0] - target[0];
    let zy = eye[1] - target[1];
    let zz = eye[2] - target[2];
    const zLen = Math.hypot(zx, zy, zz) || 1;
    zx /= zLen; zy /= zLen; zz /= zLen;
    let xx = zz, xy = 0, xz = -zx;
    const xLen = Math.hypot(xx, xy, xz) || 1;
    xx /= xLen; xz /= xLen;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1,
    ]);
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  // =========================================================================
  // Turn-by-Turn Road Graph Pathfinder
  // =========================================================================
  function snapToNearestRoad(px, pz) {
    let bestX = ROADS_X[0], minDx = Infinity;
    for (const rx of ROADS_X) {
      if (Math.abs(px - rx) < minDx) { minDx = Math.abs(px - rx); bestX = rx; }
    }
    let bestZ = ROADS_Y[0], minDz = Infinity;
    for (const rz of ROADS_Y) {
      if (Math.abs(pz - rz) < minDz) { minDz = Math.abs(pz - rz); bestZ = rz; }
    }
    return { x: bestX, y: bestZ };
  }

  function findShortestRoadPath(startX, startZ, targetX, targetZ) {
    const sNode = snapToNearestRoad(startX, startZ);
    const tNode = snapToNearestRoad(targetX, targetZ);
    const key = (x, y) => `${x},${y}`;
    const startKey = key(sNode.x, sNode.y);
    const targetKey = key(tNode.x, tNode.y);

    const dist = new Map([[startKey, 0]]);
    const prev = new Map();
    const queue = [{ x: sNode.x, y: sNode.y, d: 0 }];

    while (queue.length > 0) {
      queue.sort((a, b) => a.d - b.d);
      const cur = queue.shift();
      const cKey = key(cur.x, cur.y);
      if (cKey === targetKey) break;

      const xi = ROADS_X.indexOf(cur.x);
      const yi = ROADS_Y.indexOf(cur.y);
      const neighbors = [];
      if (xi > 0) neighbors.push({ x: ROADS_X[xi - 1], y: cur.y });
      if (xi < ROADS_X.length - 1) neighbors.push({ x: ROADS_X[xi + 1], y: cur.y });
      if (yi > 0) neighbors.push({ x: cur.x, y: ROADS_Y[yi - 1] });
      if (yi < ROADS_Y.length - 1) neighbors.push({ x: cur.x, y: ROADS_Y[yi + 1] });

      for (const nb of neighbors) {
        const nd = cur.d + Math.hypot(nb.x - cur.x, nb.y - cur.y);
        const nKey = key(nb.x, nb.y);
        if (nd < (dist.get(nKey) ?? Infinity)) {
          dist.set(nKey, nd);
          prev.set(nKey, cur);
          queue.push({ x: nb.x, y: nb.y, d: nd });
        }
      }
    }

    const path = [];
    let walkKey = targetKey;
    while (walkKey && prev.has(walkKey)) {
      const [px, py] = walkKey.split(",").map(Number);
      path.unshift({ x: px, y: py });
      const p = prev.get(walkKey);
      walkKey = key(p.x, p.y);
    }
    path.unshift({ x: sNode.x, y: sNode.y });
    if (path.length >= 2) {
      const d1 = Math.hypot(startX - path[0].x, startZ - path[0].y);
      const d2 = Math.hypot(startX - path[1].x, startZ - path[1].y);
      const seg = Math.hypot(path[1].x - path[0].x, path[1].y - path[0].y);
      if (d2 < seg && d1 < 180) path.shift();
    }
    return path;
  }

  // =========================================================================
  // Game State, Cinematics, Dispatch & Physics
  // =========================================================================
  const keys = new Set();
  const player = {
    x: 1920,
    y: 2220,
    angle: -Math.PI / 2,
    inVehicle: true,
    speed: 132,
    walkPhase: 0,
    walkBlend: 0,
    doorAnim: 0,
  };
  const vehicle = {
    x: 1920,
    y: 2220,
    vx: 0,
    vz: 0,
    angle: -Math.PI / 2,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    doorOpen: 0,
    compactorLift: 0,
    valveExtend: 0,
  };
  const cam = { x: 1920, y: 120, z: 2380 };

  let activeChapter = 1;
  let clearedIndices = new Set();
  let nearObjectiveIdx = -1;
  let activeRoute = [];
  let activeTargetObj = null;
  let crashShake = 0;
  let celebrateCamBoost = 0;
  let lightningFlash = 0;
  let lastImpactMsgAt = 0;
  let metroTrainX = 400;

  let activeWork = null;
  let introTimer = 0;
  const INTRO_DURATION = 2.5;
  let lastRewardSeq = 0;
  let lastDispatchKey = "";
  let dispatchHideTimer = null;
  let typewriterTimer = null;
  let shownModalForChapter = null;

  const impactSparks = [];
  const skidMarks = [];
  const workParticles = [];

  const npcCars = Array.from({ length: 40 }, (_, i) => {
    const horizontal = i % 2 === 0;
    const roadCoord = horizontal
      ? ROADS_Y[i % ROADS_Y.length] + (i % 4 === 0 ? 20 : -20)
      : ROADS_X[i % ROADS_X.length] + (i % 4 === 1 ? 20 : -20);
    const kind = i % 3 === 0 ? "auto" : i % 5 === 0 ? "scooter" : "car";
    const colors = [
      [0.88, 0.14, 0.24],
      [0.95, 0.45, 0.10],
      [0.94, 0.96, 0.98],
      [0.32, 0.44, 0.72],
      [0.52, 0.58, 0.66],
    ];
    return {
      kind,
      horizontal,
      x: horizontal ? (i * 230) % WORLD_W : roadCoord,
      z: horizontal ? roadCoord : (i * 205) % WORLD_H,
      dir: i % 4 < 2 ? 1 : -1,
      baseSpeed: kind === "auto" ? 72 : kind === "scooter" ? 110 : 95 + (i % 4) * 15,
      curSpeed: 70,
      wheelSpin: 0,
      knockVx: 0,
      knockVz: 0,
      spinVel: 0,
      extraYaw: 0,
      stallTimer: 0,
      braking: false,
      color: kind === "auto" ? [0.10, 0.56, 0.24] : colors[i % colors.length],
    };
  });

  const rainStreaks = Array.from({ length: 90 }, () => ({
    ox: (Math.random() - 0.5) * 300,
    oy: Math.random() * 110,
    oz: (Math.random() - 0.5) * 300,
  }));

  // =========================================================================
  // Dispatch Comms & Floating Popups
  // =========================================================================
  function showDispatch(speaker, avatar, text, isEdgeAlert = false) {
    dispatchSpeaker.textContent = speaker;
    dispatchAvatar.textContent = avatar;
    edgeAlert.classList.toggle("hidden", !isEdgeAlert);
    dispatchBox.classList.remove("hidden");

    if (typewriterTimer) clearInterval(typewriterTimer);
    if (dispatchHideTimer) clearTimeout(dispatchHideTimer);

    let i = 0;
    dispatchText.textContent = "";
    typewriterTimer = setInterval(() => {
      i += 2;
      dispatchText.textContent = text.slice(0, i);
      if (i >= text.length) clearInterval(typewriterTimer);
    }, 18);

    dispatchHideTimer = setTimeout(() => {
      dispatchBox.classList.add("hidden");
    }, 8500);
  }

  function spawnFloatingPopup(text, isAi = false) {
    const el = document.createElement("div");
    el.className = `float-pop ${isAi ? "ai" : ""}`;
    el.textContent = text;
    floatingPopups.appendChild(el);
    setTimeout(() => el.remove(), 1550);
  }

  function startChapterIntro(ch) {
    const localMeta = CHAPTER_DATA[ch] || {};
    const srvInfo = serverState.chapter === ch && serverState.chapter_info ? serverState.chapter_info : {};
    introTime.textContent = srvInfo.time_of_day || localMeta.timeOfDay || `Chapter ${ch}`;
    introTitle.textContent = srvInfo.title || localMeta.title || `Chapter ${ch}`;
    introRole.textContent = srvInfo.role || localMeta.role || "";
    introHook.textContent = srvInfo.story_hook || localMeta.storyHook || "";
    introTimer = INTRO_DURATION;
    introOverlay.classList.remove("hidden");
  }

  function skipIntro() {
    if (introTimer > 0) {
      introTimer = 0;
      introOverlay.classList.add("hidden");
      lastDispatchKey = "";
      updateHUD();
    }
  }

  function triggerCurtainTransition(fn) {
    transitionCurtain.classList.add("active");
    setTimeout(() => {
      fn();
      setTimeout(() => transitionCurtain.classList.remove("active"), 260);
    }, 300);
  }

  // =========================================================================
  // WebSocket & Telemetry
  // =========================================================================
  let ws = null;
  let reconnectTimer = null;
  let pendingActionSentAt = null;
  let lastLatencyMs = null;
  let serverState = {
    chapter: 1,
    chapter_progress: 0,
    chapter_target: 4,
    score: 0,
    happiness: 0.78,
    traffic: 0.75,
    rainfall: 0.15,
    civic_rank: "Rookie Volunteer",
    chapter_stars: {},
    badges: [],
    last_event: "Connecting...",
    ai_prediction: {},
  };

  function connectWebSocket() {
    if (reconnectTimer) clearTimeout(reconnectTimer);
    try {
      ws = new WebSocket(WS_URL);
    } catch {
      connDot.className = "brand-dot";
      connStatus.textContent = "HOSTED PREVIEW (LOCAL AI OFF)";
      return;
    }
    ws.onopen = () => {
      connDot.className = "brand-dot online";
      connStatus.textContent = "OFFLINE LOCAL";
      measureHealthLatency();
    };
    ws.onmessage = (event) => {
      if (pendingActionSentAt !== null) {
        lastLatencyMs = performance.now() - pendingActionSentAt;
        pendingActionSentAt = null;
        hudLatency.textContent = `${lastLatencyMs.toFixed(1)} ms`;
      }
      serverState = JSON.parse(event.data);
      if (serverState.chapter !== activeChapter) {
        syncChapterClient(serverState.chapter);
      }
      updateHUD();
    };
    ws.onclose = () => {
      connDot.className = "brand-dot offline";
      connStatus.textContent = window.location.hostname.includes("github.io")
        ? "HOSTED PREVIEW (RUN LOCAL AI)"
        : "RECONNECTING...";
      reconnectTimer = setTimeout(connectWebSocket, 2000);
    };
    ws.onerror = () => {
      if (ws) ws.close();
    };
  }

  async function measureHealthLatency() {
    const t0 = performance.now();
    try {
      const res = await fetch(HEALTH_URL);
      if (res.ok && lastLatencyMs === null) {
        hudLatency.textContent = `${(performance.now() - t0).toFixed(1)} ms`;
      }
    } catch {
      // ignore
    }
  }

  function sendAction(action, extra = {}) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    pendingActionSentAt = performance.now();
    ws.send(JSON.stringify({ action, ...extra }));
  }

  function syncChapterClient(ch) {
    activeChapter = ch;
    clearedIndices = new Set();
    activeWork = null;
    shownModalForChapter = null;
    workOverlay.classList.add("hidden");
    mpModal.classList.add("hidden");
    gfModal.classList.add("hidden");

    const data = CHAPTER_DATA[ch];
    vehicle.x = data.spawn.x;
    vehicle.y = data.spawn.y;
    vehicle.vx = 0;
    vehicle.vz = 0;
    vehicle.speed = 0;
    vehicle.pitch = 0;
    vehicle.roll = 0;
    vehicle.steerAngle = 0;
    vehicle.doorOpen = 0;
    vehicle.compactorLift = 0;
    vehicle.valveExtend = 0;
    vehicle.angle = -Math.PI / 2;

    player.x = vehicle.x;
    player.y = vehicle.y;
    player.angle = vehicle.angle;
    player.inVehicle = true;
    player.walkBlend = 0;

    document.querySelectorAll(".ch-btn[data-chapter]").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.chapter) === ch);
    });

    lastDispatchKey = "";
    startChapterIntro(ch);
  }

  function updateHUD() {
    statScore.textContent = `PTS ${serverState.score || 0}`;
    statHappiness.textContent = `CITY ${Math.round((serverState.happiness || 0) * 100)}%`;
    statProgress.textContent = `OBJ ${serverState.chapter_progress || 0}/${serverState.chapter_target || 4}`;
    statRank.textContent = serverState.civic_rank || "Rookie Volunteer";

    const starsObj = serverState.chapter_stars || {};
    const totalStars = Object.values(starsObj).reduce((a, b) => a + b, 0);
    statStars.textContent = `★ ${totalStars}/15`;

    const info = serverState.chapter_info || {};
    missionTitle.textContent = info.title || `Chapter ${activeChapter}`;
    missionRole.textContent = `Role: ${info.role || ""} (${CHAPTER_DATA[activeChapter].vehicleName})`;
    missionDesc.textContent = info.objective || "";
    lastEventEl.textContent = serverState.last_event || "";

    const pred = serverState.ai_prediction || {};
    if (typeof pred.inference_ms === "number") {
      hudInference.textContent = `${pred.inference_ms.toFixed(3)} ms`;
    }
    if (pred.device) {
      hudDevice.textContent = `${pred.device} (OFFLINE)`;
    }
    if (pred.recommended_action) {
      aiRec.textContent = `Priority: ${pred.recommended_action.replace("_", " ")} (${Math.round((pred.confidence || 0) * 100)}%)`;
    }

    // Floating reward popups & SFX
    const rew = serverState.last_reward_event || {};
    if (rew.seq && rew.seq !== lastRewardSeq) {
      lastRewardSeq = rew.seq;
      spawnFloatingPopup(`+${rew.base} PTS`, false);
      if (rew.synergy > 0) {
        setTimeout(() => spawnFloatingPopup(`+${rew.synergy} OPENVINO AI BONUS`, true), 180);
      }
      celebrateCamBoost = 1.0;
      XenonAudio.objectiveClear(rew.synergy > 0);
    }

    // Story Dispatches after intro ends (at start, 50% progress, and completion)
    const progCount = serverState.chapter_progress || 0;
    const dKey = `${activeChapter}:${progCount >= 4 ? "done" : progCount === 2 ? "mid" : progCount === 0 ? "start" : "other"}`;
    const localMeta = CHAPTER_DATA[activeChapter] || {};
    const speaker = info.speaker || localMeta.speaker;
    const avatar = info.avatar || localMeta.avatar || "XEN";
    if (introTimer <= 0 && speaker && dKey !== lastDispatchKey && !dKey.endsWith(":other")) {
      lastDispatchKey = dKey;
      const msg =
        dKey.endsWith(":done")
          ? info.dispatch_complete
          : dKey.endsWith(":mid")
          ? info.dispatch_mid
          : info.dispatch_start || localMeta.dispatchStart;
      if (msg) {
        const isEdge = (pred.confidence || 0) >= 0.72;
        showDispatch(speaker, avatar, msg, isEdge);
      }
    }

    // Mission Passed / Grand Finale Modal
    const summary = serverState.chapter_summary;
    if (summary && !serverState.free_roam && shownModalForChapter !== summary.chapter) {
      shownModalForChapter = summary.chapter;
      XenonAudio.chapterFanfare();

      if (summary.all_complete && summary.chapter === 5) {
        gfStars.textContent = `${summary.total_stars} / 15 ★`;
        gfScore.textContent = `${serverState.score} PTS`;
        gfRank.textContent = summary.civic_rank;
        gfInfer.textContent = `${serverState.avg_inference_ms || pred.inference_ms || 0.35} ms (CPU)`;
        gfBadges.innerHTML = (serverState.badges || [])
          .map((b) => `<span class="badge-chip">${b}</span>`)
          .join("");
        gfModal.classList.remove("hidden");
      } else {
        mpTitle.textContent = `${summary.title} Complete!`;
        mpStars.textContent = "★".repeat(summary.stars) + "☆".repeat(3 - summary.stars);
        mpBase.textContent = `+${summary.base_pts} PTS`;
        mpSpeed.textContent = `+${summary.speed_bonus} PTS (${summary.elapsed_sec}s)`;
        mpSynergy.textContent = `+${summary.synergy_bonus} PTS`;
        const deltaStr = `${summary.impact_label} ${summary.impact_delta_pct >= 0 ? "+" : ""}${summary.impact_delta_pct}% · Happiness ${summary.happiness_delta_pct >= 0 ? "+" : ""}${summary.happiness_delta_pct}%`;
        mpImpact.textContent = deltaStr;
        mpBadge.textContent =
          summary.new_badges && summary.new_badges.length > 0
            ? `Unlocked Badge: ${summary.new_badges.join(", ")}`
            : `Civic Rank Progress: ${summary.total_stars}/15 ★`;
        mpRank.textContent = summary.civic_rank;
        mpModal.classList.remove("hidden");
      }
    }
  }

  function triggerInteract() {
    if (nearObjectiveIdx === -1 || activeWork !== null) return;
    const chData = CHAPTER_DATA[activeChapter];
    const obj = chData.objectives[nearObjectiveIdx];
    const wasInVehicle = player.inVehicle;

    if (activeChapter !== 2 && player.inVehicle) {
      player.inVehicle = false;
      player.doorAnim = 1.0;
      player.x = vehicle.x + Math.cos(vehicle.angle + Math.PI / 2) * 18;
      player.y = vehicle.y + Math.sin(vehicle.angle + Math.PI / 2) * 18;
      player.angle = Math.atan2(obj.y - player.y, obj.x - player.x);
      vehicle.vx = 0;
      vehicle.vz = 0;
      vehicle.speed = 0;
    } else if (activeChapter === 2) {
      vehicle.vx = 0;
      vehicle.vz = 0;
      vehicle.speed = 0;
    }

    activeWork = {
      idx: nearObjectiveIdx,
      obj,
      timer: 0,
      duration: 1.9,
      wasInVehicle,
    };
    workLabel.textContent = `${chData.workLabel} (${obj.label})`;
    workFill.style.width = "0%";
    workOverlay.classList.remove("hidden");
    interactBanner.classList.add("hidden");
  }

  function toggleVehicle() {
    if (activeWork !== null) return;
    if (player.inVehicle) {
      player.inVehicle = false;
      player.doorAnim = 1.0;
      player.x = vehicle.x + Math.cos(vehicle.angle + Math.PI / 2) * 24;
      player.y = vehicle.y + Math.sin(vehicle.angle + Math.PI / 2) * 24;
      vehicle.vx = 0;
      vehicle.vz = 0;
      vehicle.speed = 0;
      vehicle.steerAngle = 0;
      lastEventEl.textContent = "On foot: WASD/Arrows to walk, F to re-enter vehicle.";
    } else if (Math.hypot(player.x - vehicle.x, player.y - vehicle.y) < 70) {
      player.inVehicle = true;
      lastEventEl.textContent = `Driving ${CHAPTER_DATA[activeChapter].vehicleName}.`;
    } else {
      lastEventEl.textContent = "Walk closer to your vehicle to enter [F].";
    }
  }

  function spawnImpactSparks(x, z) {
    for (let i = 0; i < 8; i++) {
      impactSparks.push({
        x, y: 6, z,
        vx: (Math.random() - 0.5) * 85,
        vy: 24 + Math.random() * 40,
        vz: (Math.random() - 0.5) * 85,
        life: 0.4,
      });
    }
  }

  function triggerCollisionEffect(label, x, z, impactSpeed) {
    const now = performance.now();
    if (impactSpeed > 42) {
      crashShake = Math.min(3.2, impactSpeed / 80);
      spawnImpactSparks(x, z);
      XenonAudio.bump();
      if (now - lastImpactMsgAt > 1200) {
        lastImpactMsgAt = now;
        lastEventEl.textContent = `Impact with ${label}!`;
      }
    }
  }

  function resolveWorldCollisions(entity, radius, isVehicle) {
    for (const c of colliders) {
      if (
        entity.x + radius < c.minX ||
        entity.x - radius > c.maxX ||
        entity.y + radius < c.minZ ||
        entity.y - radius > c.maxZ
      ) continue;

      const nearestX = Math.max(c.minX, Math.min(entity.x, c.maxX));
      const nearestZ = Math.max(c.minZ, Math.min(entity.y, c.maxZ));
      const dx = entity.x - nearestX;
      const dz = entity.y - nearestZ;
      const dist = Math.hypot(dx, dz);

      if (dist < radius) {
        let nx = 0, nz = 0;
        if (dist > 0.0001) {
          nx = dx / dist;
          nz = dz / dist;
          const push = radius - dist;
          entity.x += nx * push;
          entity.y += nz * push;
        } else {
          const dLeft = Math.abs(entity.x - c.minX);
          const dRight = Math.abs(c.maxX - entity.x);
          const dTop = Math.abs(entity.y - c.minZ);
          const dBot = Math.abs(c.maxZ - entity.y);
          const minD = Math.min(dLeft, dRight, dTop, dBot);
          if (minD === dLeft) { entity.x = c.minX - radius; nx = -1; }
          else if (minD === dRight) { entity.x = c.maxX + radius; nx = 1; }
          else if (minD === dTop) { entity.y = c.minZ - radius; nz = -1; }
          else { entity.y = c.maxZ + radius; nz = 1; }
        }

        if (isVehicle) {
          const vn = entity.vx * nx + entity.vz * nz;
          if (vn < 0) {
            triggerCollisionEffect(c.label, entity.x, entity.y, -vn);
            entity.vx -= 1.35 * vn * nx;
            entity.vz -= 1.35 * vn * nz;
            entity.vx *= 0.85;
            entity.vz *= 0.85;
            entity.pitch = -0.10;
          }
        }
      }
    }

    const chMass = CHAPTER_DATA[activeChapter].mass;
    for (const npc of npcCars) {
      const npcRad = npc.kind === "scooter" ? 6.5 : npc.kind === "auto" ? 8.5 : 11;
      const dx = entity.x - npc.x;
      const dz = entity.y - npc.z;
      const minDist = radius + npcRad;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist && dist > 0.001) {
        const overlap = minDist - dist;
        const nx = dx / dist;
        const nz = dz / dist;
        entity.x += nx * overlap * 0.5;
        entity.y += nz * overlap * 0.5;
        npc.x -= nx * overlap * 0.5;
        npc.z -= nz * overlap * 0.5;

        if (isVehicle) {
          const relSpeed = Math.hypot(entity.vx, entity.vz);
          triggerCollisionEffect(
            npc.kind === "auto" ? "Auto-Rickshaw" : npc.kind === "scooter" ? "Scooter" : "Traffic Car",
            (entity.x + npc.x) / 2,
            (entity.y + npc.z) / 2,
            relSpeed
          );
          const impulse = Math.max(60, relSpeed * 0.7) * chMass;
          npc.knockVx -= nx * impulse;
          npc.knockVz -= nz * impulse;
          npc.spinVel = (Math.random() - 0.5) * 8;
          npc.stallTimer = 1.6;
          entity.vx *= 0.65;
          entity.vz *= 0.65;
        }
      }
    }
  }

  function updateTurnByTurnNav() {
    const objs = CHAPTER_DATA[activeChapter].objectives;
    let bestObj = null;
    let bestDist = Infinity;
    objs.forEach((o, idx) => {
      if (clearedIndices.has(idx)) return;
      const d = Math.hypot(player.x - o.x, player.y - o.y);
      if (d < bestDist) { bestDist = d; bestObj = o; }
    });

    activeTargetObj = bestObj;
    if (!bestObj) {
      activeRoute = [];
      navArrow.textContent = "✓";
      navInstruction.textContent = "All Objectives Complete";
      navSub.textContent = serverState.free_roam ? "Free Roam Bengaluru" : "Chapter Complete";
      return;
    }

    activeRoute = findShortestRoadPath(player.x, player.y, bestObj.x, bestObj.y);

    if (bestDist < 88) {
      navArrow.textContent = "⚑";
      navInstruction.textContent = `Arrived at ${bestObj.label}`;
      navSub.textContent = "Press [E] to start duty";
      return;
    }

    const wp = activeRoute[0] || bestObj;
    const dx = wp.x - player.x;
    const dz = wp.y - player.y;
    const wpDist = Math.round(Math.hypot(dx, dz));
    const targetAngle = Math.atan2(dz, dx);
    let diff = targetAngle - player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    if (Math.abs(diff) < 0.45) {
      navArrow.textContent = "↑";
      navInstruction.textContent = `Continue Straight ${wpDist}m`;
    } else if (diff > 0 && diff < 2.2) {
      navArrow.textContent = "↱";
      navInstruction.textContent = `Turn Right in ${wpDist}m`;
    } else if (diff < 0 && diff > -2.2) {
      navArrow.textContent = "↰";
      navInstruction.textContent = `Turn Left in ${wpDist}m`;
    } else {
      navArrow.textContent = "↺";
      navInstruction.textContent = `Make U-Turn (${wpDist}m)`;
    }
    navSub.textContent = `Target: ${bestObj.label} · ${Math.round(bestDist)}m`;
  }

  function updatePhysics(dt, now) {
    const chData = CHAPTER_DATA[activeChapter];

    metroTrainX += 220 * dt;
    if (metroTrainX > 4700) metroTrainX = 200;

    // Monsoon lightning in Chapter 3
    lightningFlash = Math.max(0, lightningFlash - dt * 3.5);
    if (activeChapter === 3 && Math.random() < 0.004) {
      lightningFlash = 0.85;
    }

    celebrateCamBoost = Math.max(0, celebrateCamBoost - dt * 1.4);
    player.doorAnim = Math.max(0, player.doorAnim - dt * 2.5);

    if (introTimer > 0) {
      introTimer = Math.max(0, introTimer - dt);
      if (introTimer === 0) {
        introOverlay.classList.add("hidden");
        lastDispatchKey = "";
        updateHUD();
      }
    }

    // Animated protagonist & vehicle duty work sequence
    if (activeWork !== null) {
      activeWork.timer += dt;
      const tNorm = Math.min(1, activeWork.timer / activeWork.duration);
      workFill.style.width = `${Math.round(tNorm * 100)}%`;

      // Smoothly animate articulated parts per chapter
      if (activeChapter === 2) {
        vehicle.doorOpen = Math.sin(Math.min(1, tNorm * 1.2) * Math.PI);
      } else if (activeChapter === 4) {
        vehicle.valveExtend = Math.sin(tNorm * Math.PI);
      } else if (activeChapter === 5) {
        vehicle.compactorLift = Math.sin(tNorm * Math.PI);
      }

      // Walk protagonist smoothly toward the work spot if slightly offset
      if (!player.inVehicle) {
        const dx = activeWork.obj.x - player.x;
        const dz = activeWork.obj.y - player.y;
        const dist = Math.hypot(dx, dz);
        if (dist > 22) {
          player.x += (dx / dist) * 75 * dt;
          player.y += (dz / dist) * 75 * dt;
          player.angle = Math.atan2(dz, dx);
          player.walkPhase += dt * 11;
          player.walkBlend = Math.min(1, player.walkBlend + dt * 6);
        } else {
          player.walkBlend = Math.max(0, player.walkBlend - dt * 6);
        }
      }

      // Contextual particles (pressurized drain water arc / clean sparkles / traffic pulse)
      if (Math.random() < 0.55) {
        const isWater = activeChapter === 3 || activeChapter === 4;
        workParticles.push({
          x: activeWork.obj.x + (Math.random() - 0.5) * 14,
          y: isWater ? 5 : 4,
          z: activeWork.obj.y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * (isWater ? 44 : 26),
          vy: (isWater ? 38 : 26) + Math.random() * 24,
          vz: (Math.random() - 0.5) * (isWater ? 44 : 26),
          life: 0.48,
          col: isWater
            ? [0.28, 0.78, 1.0]
            : activeChapter === 5
            ? [0.22, 0.88, 0.44]
            : [0.98, 0.82, 0.18],
        });
      }

      if (activeWork.timer >= activeWork.duration) {
        clearedIndices.add(activeWork.idx);
        for (const inter of intersections) {
          if (Math.hypot(inter.x - activeWork.obj.x, inter.z - activeWork.obj.y) < 130) {
            inter.green = true;
          }
        }
        // Speed up nearby NPC cars when Ch 1 traffic is cleared
        if (activeChapter === 1) {
          for (const npc of npcCars) {
            if (Math.hypot(npc.x - activeWork.obj.x, npc.z - activeWork.obj.y) < 280) {
              npc.stallTimer = 0;
              npc.curSpeed = npc.baseSpeed * 1.6;
            }
          }
        }
        if (activeWork.wasInVehicle && activeChapter !== 2) {
          player.inVehicle = true;
          player.x = vehicle.x;
          player.y = vehicle.y;
          player.angle = vehicle.angle;
        }
        vehicle.doorOpen = 0;
        vehicle.valveExtend = 0;
        vehicle.compactorLift = 0;
        activeWork = null;
        workOverlay.classList.add("hidden");
        sendAction("complete_objective");
      }
    } else if (player.inVehicle) {
      let throttle = 0;
      if (keys.has("KeyW") || keys.has("ArrowUp")) throttle += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) throttle -= 0.85;

      let steerInput = 0;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) steerInput -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) steerInput += 1;
      vehicle.steerAngle += (steerInput * 0.44 - vehicle.steerAngle) * Math.min(1, dt * 12);

      const fwdX = Math.cos(vehicle.angle);
      const fwdZ = Math.sin(vehicle.angle);
      const rightX = -fwdZ;
      const rightZ = fwdX;

      const accelForce = throttle * 400;
      vehicle.vx += fwdX * accelForce * dt;
      vehicle.vz += fwdZ * accelForce * dt;

      let fwdVel = vehicle.vx * fwdX + vehicle.vz * fwdZ;
      let latVel = vehicle.vx * rightX + vehicle.vz * rightZ;

      const rainGrip = 1.0 - (serverState.rainfall || 0) * 0.35;
      latVel *= Math.pow(0.015 / rainGrip, dt);
      fwdVel *= Math.pow(0.32, dt);
      fwdVel = Math.max(-150, Math.min(chData.maxSpeed, fwdVel));

      vehicle.vx = fwdX * fwdVel + rightX * latVel;
      vehicle.vz = fwdZ * fwdVel + rightZ * latVel;
      vehicle.speed = fwdVel;
      vehicle.wheelSpin += (fwdVel * dt) / 2.4;

      if (Math.abs(fwdVel) > 10) {
        const turnRate = 2.65 * (fwdVel >= 0 ? 1 : -1) * Math.min(1, Math.abs(fwdVel) / 80);
        vehicle.angle += steerInput * turnRate * dt;
      }

      // Suspension squat/dive + cornering body roll
      const targetPitch = -throttle * 0.048;
      const bikeLean = activeChapter === 1 ? steerInput * 0.22 * (fwdVel / chData.maxSpeed) : 0;
      const targetRoll = (latVel / 180) * 0.16 + steerInput * (fwdVel / chData.maxSpeed) * 0.07 + bikeLean;
      vehicle.pitch += (targetPitch - vehicle.pitch) * Math.min(1, dt * 10);
      vehicle.roll += (targetRoll - vehicle.roll) * Math.min(1, dt * 10);

      if (Math.abs(latVel) > 45 || (throttle < -0.5 && fwdVel > 100)) {
        if (skidMarks.length > 140) skidMarks.shift();
        skidMarks.push({ x: vehicle.x, z: vehicle.y, yaw: vehicle.angle });
      }

      // Ch 3 water-splash spray when driving in monsoon
      if (activeChapter === 3 && Math.abs(fwdVel) > 95 && Math.random() < 0.4) {
        workParticles.push({
          x: vehicle.x - fwdX * 10 + (Math.random() - 0.5) * 8,
          y: 1.5,
          z: vehicle.y - fwdZ * 10 + (Math.random() - 0.5) * 8,
          vx: -fwdX * 22 + (Math.random() - 0.5) * 18,
          vy: 14 + Math.random() * 14,
          vz: -fwdZ * 22 + (Math.random() - 0.5) * 18,
          life: 0.35,
          col: [0.45, 0.84, 1.0],
        });
      }

      vehicle.x = Math.max(40, Math.min(WORLD_W - 40, vehicle.x + vehicle.vx * dt));
      vehicle.y = Math.max(40, Math.min(WORLD_H - 40, vehicle.y + vehicle.vz * dt));
      resolveWorldCollisions(vehicle, Math.max(chData.vw, chData.vl * 0.42), true);

      player.x = vehicle.x;
      player.y = vehicle.y;
      player.angle = vehicle.angle;
    } else {
      let fwd = 0;
      if (keys.has("KeyW") || keys.has("ArrowUp")) fwd += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) fwd -= 1;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) player.angle -= 3.2 * dt;
      if (keys.has("KeyD") || keys.has("ArrowRight")) player.angle += 3.2 * dt;

      if (fwd !== 0) {
        player.x = Math.max(24, Math.min(WORLD_W - 24, player.x + Math.cos(player.angle) * player.speed * fwd * dt));
        player.y = Math.max(24, Math.min(WORLD_H - 24, player.y + Math.sin(player.angle) * player.speed * fwd * dt));
        player.walkPhase += dt * 12 * fwd;
        player.walkBlend = Math.min(1, player.walkBlend + dt * 8);
      } else {
        player.walkBlend = Math.max(0, player.walkBlend - dt * 8);
      }
      resolveWorldCollisions(player, 6, false);
    }

    // Update particles & camera shake
    crashShake = Math.max(0, crashShake - dt * 7);
    for (const list of [impactSparks, workParticles]) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 95 * dt;
        p.life -= dt;
        if (p.life <= 0) list.splice(i, 1);
      }
    }

    // Camera (Cinematics Intro Flyover -> Chase Camera)
    let desiredCamX, desiredCamY, desiredCamZ;
    if (introTimer > 0) {
      const t = 1 - introTimer / INTRO_DURATION;
      const orbitAngle = player.angle + (1 - t) * 1.4;
      const dist = 165 * (1 - t) + 74 * t;
      desiredCamX = player.x - Math.cos(orbitAngle) * dist;
      desiredCamZ = player.y - Math.sin(orbitAngle) * dist;
      desiredCamY = 125 * (1 - t) + 36 * t;
    } else {
      const camDist = (activeWork ? 46 : player.inVehicle ? 76 : 48) - celebrateCamBoost * 10;
      const camHeight = (activeWork ? 26 : player.inVehicle ? 36 : 26) + celebrateCamBoost * 8;
      desiredCamX = player.x - Math.cos(player.angle) * camDist;
      desiredCamZ = player.y - Math.sin(player.angle) * camDist;
      desiredCamY = camHeight;
    }
    const lerp = 1 - Math.pow(0.002, dt);
    cam.x += (desiredCamX - cam.x) * lerp;
    cam.y += (desiredCamY - cam.y) * lerp;
    cam.z += (desiredCamZ - cam.z) * lerp;

    // NPC Traffic with smooth lane braking & spinning wheels
    const flowFactor = Math.max(0.25, 1.18 - (serverState.traffic || 0.3));
    for (const c of npcCars) {
      if (Math.hypot(c.knockVx, c.knockVz) > 3) {
        c.x = (c.x + c.knockVx * dt + WORLD_W) % WORLD_W;
        c.z = (c.z + c.knockVz * dt + WORLD_H) % WORLD_H;
        c.knockVx *= Math.pow(0.04, dt);
        c.knockVz *= Math.pow(0.04, dt);
        c.extraYaw += c.spinVel * dt;
        c.spinVel *= Math.pow(0.1, dt);
        c.braking = true;
        continue;
      }
      if (c.stallTimer > 0) {
        c.stallTimer -= dt;
        c.extraYaw *= Math.pow(0.05, dt);
        c.braking = true;
        continue;
      }
      c.extraYaw *= Math.pow(0.05, dt);

      // Slow smoothly if approaching player ahead
      const distPlayer = Math.hypot(c.x - player.x, c.z - player.y);
      const targetSpd = distPlayer < 65 ? 12 : c.baseSpeed * flowFactor;
      c.braking = distPlayer < 65 || flowFactor < 0.45;
      c.curSpeed += (targetSpd - c.curSpeed) * Math.min(1, dt * 5);
      c.wheelSpin += (c.curSpeed * dt) / 2.2;

      const step = c.curSpeed * c.dir * dt;
      if (c.horizontal) c.x = (c.x + step + WORLD_W) % WORLD_W;
      else c.z = (c.z + step + WORLD_H) % WORLD_H;
    }

    // Objective proximity check
    nearObjectiveIdx = -1;
    if (activeWork === null) {
      chData.objectives.forEach((obj, idx) => {
        if (clearedIndices.has(idx)) return;
        if (Math.hypot(player.x - obj.x, player.y - obj.y) < 90) {
          nearObjectiveIdx = idx;
        }
      });
    }

    if (nearObjectiveIdx !== -1) {
      interactText.textContent = `${chData.actionVerb} (${chData.objectives[nearObjectiveIdx].label})`;
      interactBanner.classList.remove("hidden");
    } else {
      interactBanner.classList.add("hidden");
    }

    let closest = LANDMARKS[0];
    let bestD = Infinity;
    for (const lm of LANDMARKS) {
      const d = Math.hypot(player.x - lm.x, player.y - lm.y);
      if (d < bestD) { bestD = d; closest = lm; }
    }
    zoneLabel.textContent = closest.name;

    updateTurnByTurnNav();
  }

  // =========================================================================
  // Articulated 3D Vehicles & Protagonist Rig
  // =========================================================================
  function drawDetailedVehicle(x, z, yaw, vw, vh, vl, bodyCol, accentCol, chapterIdx, braking, steerAngle, wheelSpin, pitch, roll, doorOpen, compactorLift, valveExtend, now, kind = "player") {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const vib = Math.sin(now * 0.04) * 0.08;

    // Ground contact shadow
    pushDynBox(x, 0.55, z, vl * 1.06, 0.12, vw * 1.12, yaw, 0.05, 0.06, 0.09, 14);

    if (kind === "auto") {
      const bounce = Math.sin(now * 0.014 + x) * 0.14;
      pushDynBox(x + vl * 0.42 * cosY, 2.0, z + vl * 0.42 * sinY, 4.2, 4.0, 2.4, yaw, 0.08, 0.09, 0.11, 14, wheelSpin, 0);
      for (const sz of [-vw * 0.46, vw * 0.46]) {
        const rx = x - vl * 0.34 * cosY - sz * sinY;
        const rz = z - vl * 0.34 * sinY + sz * cosY;
        pushDynBox(rx, 2.0, rz, 4.2, 4.0, 2.4, yaw, 0.08, 0.09, 0.11, 14, wheelSpin, 0);
      }
      pushDynBox(x, 5.2 + bounce, z, vl, 4.5, vw, yaw, 0.10, 0.58, 0.24, 13, pitch, roll);
      pushDynBox(x - vl * 0.05 * cosY, 9.6 + bounce, z - vl * 0.05 * sinY, vl * 0.78, 4.8, vw * 0.92, yaw, 0.98, 0.82, 0.14, 14, pitch, roll);
      if (braking) {
        pushDynBox(x - vl * 0.52 * cosY, 4.8, z - vl * 0.52 * sinY, 1.0, 1.8, vw * 0.68, yaw, 1.0, 0.10, 0.10, 14);
      }
      return;
    }

    if (kind === "scooter") {
      pushDynBox(x, 3.2, z, 11, 3.6, 3.8, yaw, 0.85, 0.25, 0.20, 13, pitch, roll);
      pushDynBox(x + 3.8 * cosY, 6.4, z + 3.8 * sinY, 2.4, 4.2, 5.0, yaw, 0.18, 0.20, 0.25, 14);
      pushDynBox(x, 8.2, z, 3.4, 4.6, 3.6, yaw, 0.18, 0.32, 0.55, 14);
      pushDynBox(x, 12.0, z, 3.4, 3.2, 3.4, yaw, 0.92, 0.94, 0.96, 14);
      return;
    }

    // Spinning Wheels (dual rear axle for BMTC Volvo AC Bus)
    const wheelOffsetsX = chapterIdx === 2 ? [-vl * 0.36, -vl * 0.20, vl * 0.32] : [-vl * 0.32, vl * 0.32];
    const wz = vw * 0.49;
    for (const sx of wheelOffsetsX) {
      const wheelYaw = sx > 0 ? yaw + steerAngle : yaw;
      for (const sz of [-wz, wz]) {
        const rx = x + sx * cosY - sz * sinY;
        const rz = z + sx * sinY + sz * cosY;
        pushDynBox(rx, 2.3, rz, 5.2, 4.6, 2.5, wheelYaw, 0.08, 0.09, 0.11, 14, wheelSpin, 0);
        pushDynBox(rx, 2.3, rz, 2.4, 2.4, 2.8, wheelYaw, 0.78, 0.82, 0.88, 14, wheelSpin, 0);
      }
    }

    // Chassis Bumpers
    pushDynBox(x, vh * 0.40 + 2.2 + vib, z, vl + 1.5, vh * 0.44, vw * 0.98, yaw, 0.16, 0.18, 0.22, 14, pitch, roll);

    if (chapterIdx === 2) {
      // BMTC Volvo AC Bus
      pushDynBox(x, vh * 0.66 + 2.4 + vib, z, vl, vh * 0.82, vw, yaw, 1.0, 1.0, 1.0, 8, pitch, roll);
      const wxFront = x + vl * 0.49 * cosY, wzFront = z + vl * 0.49 * sinY;
      pushDynBox(wxFront, vh * 0.78 + 2.4 + vib, wzFront, 1.6, vh * 0.48, vw * 0.88, yaw, 0.08, 0.14, 0.22, 14, pitch, roll);
      pushDynBox(wxFront, vh * 1.04 + 2.4 + vib, wzFront, 1.8, 1.8, vw * 0.72, yaw, 0.98, 0.72, 0.10, 14, pitch, roll);
      pushDynBox(x - vl * 0.1 * cosY, vh * 1.12 + 2.4 + vib, z - vl * 0.1 * sinY, vl * 0.46, 2.2, vw * 0.66, yaw, 0.90, 0.93, 0.96, 13, pitch, roll);

      // Animated sliding passenger doors
      const slide = doorOpen * 4.5;
      const dx = x + (vl * 0.26 - slide) * cosY - (vw * 0.52) * sinY;
      const dz = z + (vl * 0.26 - slide) * sinY + (vw * 0.52) * cosY;
      pushDynBox(dx, 6.0, dz, 6.0, 9.5, 1.2, yaw, doorOpen > 0.1 ? 0.98 : 0.08, doorOpen > 0.1 ? 0.85 : 0.42, doorOpen > 0.1 ? 0.20 : 0.75, 14);
    } else if (chapterIdx === 4) {
      // BWSSB Water Tanker + extendable rear valve/hose assembly
      pushDynBox(x, vh * 0.48 + 2.4 + vib, z, vl, vh * 0.50, vw, yaw, bodyCol[0], bodyCol[1], bodyCol[2], 13, pitch, roll);
      const cabX = x + vl * 0.28 * cosY, cabZ = z + vl * 0.28 * sinY;
      const tankX = x - vl * 0.18 * cosY, tankZ = z - vl * 0.18 * sinY;
      pushDynBox(cabX, vh * 0.86 + 2.4 + vib, cabZ, vl * 0.34, vh * 0.44, vw * 0.86, yaw, accentCol[0], accentCol[1], accentCol[2], 13, pitch, roll);
      pushDynBox(tankX, vh * 0.90 + 2.4 + vib, tankZ, vl * 0.56, vh * 0.52, vw * 0.90, yaw, 0.82, 0.95, 0.99, 13, pitch, roll);
      if (valveExtend > 0.05) {
        const vx = x - (vl * 0.58 + valveExtend * 6) * cosY;
        const vz = z - (vl * 0.58 + valveExtend * 6) * sinY;
        pushDynBox(vx, 4.2, vz, 10 * valveExtend + 2, 2.2, 2.2, yaw, 0.20, 0.75, 0.95, 14);
      }
    } else if (chapterIdx === 5) {
      // BBMP EV Waste Truck + tilting rear hydraulic compactor arm
      pushDynBox(x, vh * 0.48 + 2.4 + vib, z, vl, vh * 0.52, vw, yaw, bodyCol[0], bodyCol[1], bodyCol[2], 13, pitch, roll);
      pushDynBox(x + vl * 0.22 * cosY, vh * 0.86 + 2.4 + vib, z + vl * 0.22 * sinY, vl * 0.40, vh * 0.44, vw * 0.86, yaw, accentCol[0], accentCol[1], accentCol[2], 13, pitch, roll);
      const compX = x - vl * 0.26 * cosY;
      const compZ = z - vl * 0.26 * sinY;
      pushDynBox(compX, vh * 0.88 + 2.4 + compactorLift * 4, compZ, vl * 0.46, vh * 0.52, vw * 0.90, yaw, 0.12, 0.62, 0.30, 13, pitch - compactorLift * 0.45, roll);
    } else {
      pushDynBox(x, vh * 0.48 + 2.4 + vib, z, vl, vh * 0.52, vw, yaw, bodyCol[0], bodyCol[1], bodyCol[2], 13, pitch, roll);
      pushDynBox(x, vh * 0.85 + 2.4 + vib, z, vl * 0.60, vh * 0.42, vw * 0.84, yaw, accentCol[0], accentCol[1], accentCol[2], 13, pitch, roll);
      pushDynBox(x, vh * 0.88 + 2.4 + vib, z, vl * 0.62, vh * 0.22, vw * 0.86, yaw, 0.10, 0.16, 0.26, 14, pitch, roll);
    }

    // Rider on Ch 1 Patrol Bike leaning with bike roll
    if (chapterIdx === 1 && player.inVehicle) {
      pushDynBox(x, 8.6 + vib, z, 3.2, 5.2, 4.4, yaw, 0.95, 0.96, 0.98, 14, pitch, roll * 1.4);
      pushDynBox(x, 12.6 + vib, z, 3.4, 3.4, 3.4, yaw, 0.98, 0.82, 0.22, 14, pitch, roll * 1.4);
      pushDynBox(x + 0.3 * cosY, 14.4 + vib, z + 0.3 * sinY, 4.0, 1.2, 3.8, yaw, 0.12, 0.24, 0.48, 14, pitch, roll * 1.4);
    }

    // Headlights & Night Headlight Cones (Ch 5)
    const fx = x + (vl * 0.52) * cosY, fz = z + (vl * 0.52) * sinY;
    pushDynBox(fx, vh * 0.44 + 2.4, fz, 1.2, 2.2, vw * 0.74, yaw, 1.0, 0.96, 0.72, 14, pitch, roll);
    if (chapterIdx === 5) {
      const coneX = x + (vl * 0.52 + 28) * cosY, coneZ = z + (vl * 0.52 + 28) * sinY;
      pushDynBox(coneX, 0.7, coneZ, 54, 0.15, vw * 2.2, yaw, 1.0, 0.96, 0.72, 14);
    }

    const bx = x - (vl * 0.52) * cosY, bz = z - (vl * 0.52) * sinY;
    pushDynBox(bx, vh * 0.44 + 2.4, bz, 1.2, 2.2, vw * 0.74, yaw, braking ? 1.0 : 0.65, 0.08, 0.08, 14, pitch, roll);

    if (chapterIdx === 1 || chapterIdx === 3) {
      const flash = Math.floor(now / 150) % 2 === 0;
      pushDynBox(x, vh + 5.2, z, 3.6, 2.2, vw * 0.62, yaw, flash ? 1.0 : 0.18, 0.15, flash ? 0.18 : 1.0, 14, pitch, roll);
    }
  }

  function drawProtagonist(x, z, yaw, walkPhase, walkBlend, chapterIdx, isWorking, now) {
    const stride = Math.sin(walkPhase) * walkBlend;
    const bob = Math.abs(stride) * 0.85 + Math.sin(now * 0.0035) * 0.18 * (1 - walkBlend);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const vestColors = {
      1: [0.95, 0.96, 0.98],
      2: [0.06, 0.52, 0.85],
      3: [0.96, 0.62, 0.08],
      4: [0.04, 0.72, 0.84],
      5: [0.14, 0.77, 0.37],
    };
    const vest = vestColors[chapterIdx] || [0.18, 0.65, 0.95];

    const limb = (lx, ly, lz, sx, sy, sz, r, g, b, pitch = 0) => {
      const wx = x + lx * cosY - lz * sinY;
      const wz = z + lx * sinY + lz * cosY;
      pushDynBox(wx, ly, wz, sx, sy, sz, yaw, r, g, b, 14, pitch, 0);
    };

    const kneelY = isWorking && (chapterIdx === 3 || chapterIdx === 4) ? -2.2 : 0;
    const torsoLean = walkBlend * 0.14 + (isWorking && (chapterIdx === 3 || chapterIdx === 4) ? 0.25 : 0);

    // Articulated Upper + Lower Legs & Boots
    limb(stride * 1.4, 4.4 + kneelY * 0.4, -1.6, 2.5, 2.8, 2.3, 0.14, 0.20, 0.38, stride * 0.4);
    limb(stride * 2.1, 1.8, -1.6, 2.4, 2.8, 2.2, 0.10, 0.16, 0.30, -stride * 0.2);
    limb(stride * 2.1, 0.6, -1.6, 3.0, 1.2, 2.4, 0.08, 0.08, 0.10);

    limb(-stride * 1.4, 4.4 + kneelY * 0.4, 1.6, 2.5, 2.8, 2.3, 0.14, 0.20, 0.38, -stride * 0.4);
    limb(-stride * 2.1, 1.8, 1.6, 2.4, 2.8, 2.2, 0.10, 0.16, 0.30, stride * 0.2);
    limb(-stride * 2.1, 0.6, 1.6, 3.0, 1.2, 2.4, 0.08, 0.08, 0.10);

    // Torso, Chapter Vest & Backpack
    limb(0, 8.6 + kneelY + bob, 0, 3.4, 5.6, 5.6, vest[0], vest[1], vest[2], torsoLean);
    limb(-1.8, 8.8 + kneelY + bob, 0, 1.6, 4.2, 4.0, 0.18, 0.22, 0.28, torsoLean);

    // Articulated Upper Arms + Forearms (Chapter-specific work animations!)
    const workSwing = isWorking ? Math.sin(now * 0.015) * 0.75 + 1.05 : 0;
    const rightArmPitch = isWorking ? workSwing : -stride * 0.45;
    const leftArmPitch = isWorking && chapterIdx === 1 ? 1.35 : isWorking ? workSwing * 0.8 : stride * 0.45;

    limb(-stride * 1.1, 9.4 + kneelY + bob, -4.1, 2.2, 2.8, 2.0, vest[0] * 0.85, vest[1] * 0.85, vest[2] * 0.85, rightArmPitch);
    limb(-stride * 1.4 + (isWorking ? 1.4 : 0), 6.6 + kneelY + bob + workSwing * 1.6, -4.1, 2.0, 2.8, 1.8, 0.98, 0.82, 0.22, rightArmPitch * 0.8);

    limb(stride * 1.1, 9.4 + kneelY + bob, 4.1, 2.2, 2.8, 2.0, vest[0] * 0.85, vest[1] * 0.85, vest[2] * 0.85, leftArmPitch);
    limb(stride * 1.4 + (isWorking && chapterIdx === 1 ? 1.6 : 0), 6.6 + kneelY + bob + (isWorking && chapterIdx === 1 ? 2.6 : 0), 4.1, 2.0, 2.8, 1.8, 0.98, 0.82, 0.22, leftArmPitch * 0.8);

    // Chapter Work Tool (Baton / Wrench / Pump Handle)
    if (isWorking) {
      const toolCol = chapterIdx === 1 ? [1.0, 0.2, 0.15] : [0.78, 0.84, 0.90];
      limb(3.0, 10.2 + kneelY + workSwing * 1.8, -4.1, 5.4, 1.2, 1.2, toolCol[0], toolCol[1], toolCol[2], workSwing);
    }

    // Bobbing Head, Visor & Cap
    limb(0, 13.4 + kneelY + bob, 0, 3.8, 3.8, 3.8, 0.98, 0.82, 0.22);
    limb(1.8, 13.6 + kneelY + bob, 0, 0.8, 1.1, 2.6, 0.10, 0.14, 0.20);
    limb(0.3, 15.6 + kneelY + bob, 0, 4.4, 1.2, 4.2, 0.12, 0.24, 0.48);
  }

  function render3D(now, dt) {
    dynCount = 0;

    // 1. Dynamic Traffic Signal Lights
    for (const inter of intersections) {
      if (Math.abs(inter.px - player.x) > 1250 || Math.abs(inter.pz - player.y) > 1250) continue;
      const isGreen = inter.green || Math.floor(now / 3500 + inter.x) % 2 === 0;
      pushDynBox(inter.px, 19.5, inter.pz, 4.4, 1.8, 4.4, 0, isGreen ? 0.14 : 0.96, isGreen ? 0.94 : 0.16, isGreen ? 0.34 : 0.16, 14);
    }

    // 2. Streetlamp Warm Glow in Ch 5 Night Ops
    if (activeChapter === 5) {
      for (const sl of streetlamps) {
        if (Math.abs(sl.x - player.x) > 950 || Math.abs(sl.z - player.y) > 950) continue;
        pushDynBox(sl.x, sl.y, sl.z, 3.2, 1.4, 3.2, 0, 1.0, 0.88, 0.56, 14);
      }
    }

    // 3. Animated Namma Metro Train overhead
    if (Math.abs(metroTrainX - player.x) < 1300 && Math.abs(1020 - player.y) < 1300) {
      for (let coach = -1; coach <= 1; coach++) {
        pushDynBox(metroTrainX + coach * 52, 54, 1020, 46, 11, 14, 0, 0.94, 0.96, 0.98, 13);
        pushDynBox(metroTrainX + coach * 52, 54, 1020, 46.5, 3, 14.4, 0, 0.56, 0.18, 0.78, 14);
      }
    }

    // 4. Tire Skid Marks
    for (const s of skidMarks) {
      if (Math.abs(s.x - player.x) > 900 || Math.abs(s.z - player.y) > 900) continue;
      pushDynBox(s.x, 0.64, s.z, 10, 0.08, 6, s.yaw, 0.08, 0.08, 0.10, 14);
    }

    // 5. 3D GPS Turn-by-Turn Route Chevrons
    if (activeRoute.length > 0) {
      const pts = [{ x: player.x, y: player.y }, ...activeRoute];
      if (activeTargetObj) pts.push({ x: activeTargetObj.x, y: activeTargetObj.y });
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const segDist = Math.hypot(b.x - a.x, b.y - a.y);
        const steps = Math.max(1, Math.floor(segDist / 32));
        const yaw = Math.atan2(b.y - a.y, b.x - a.x);
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          const gx = a.x + (b.x - a.x) * t;
          const gz = a.y + (b.y - a.y) * t;
          if (Math.abs(gx - player.x) > 1100 || Math.abs(gz - player.y) > 1100) continue;
          pushDynBox(gx, 1.05, gz, 11, 0.6, 5, yaw, 0.22, 0.84, 0.99, 14);
        }
      }
    }

    // 6. Objective Beacons & Interactive Props (Articulated Boarding Commuters, Flood Puddle, Pipe Geyser, Waste Piles)
    const chData = CHAPTER_DATA[activeChapter];
    const spin = now * 0.003;
    chData.objectives.forEach((obj, idx) => {
      const done = clearedIndices.has(idx);
      const col = done ? [0.14, 0.82, 0.42] : [0.98, 0.80, 0.08];
      pushDynBox(obj.x, 1.25, obj.y, 28, 1.2, 28, spin, col[0], col[1], col[2], 14);
      if (!done) {
        pushDynBox(obj.x, 26 + Math.sin(now * 0.005) * 4, obj.y, 8, 30, 8, -spin, col[0], col[1], col[2], 14);
        const isHere = activeWork && activeWork.idx === idx;
        const tWork = isHere ? activeWork.timer / activeWork.duration : 0;

        if (activeChapter === 2) {
          // 3 articulated commuters walking single-file from shelter into open bus door
          for (let p = 0; p < 3; p++) {
            const walkProg = isHere ? Math.max(0, Math.min(1, tWork * 1.4 - p * 0.18)) : 0;
            if (walkProg >= 0.98) continue;
            const cz = obj.y + 42 - walkProg * 36;
            const cx = obj.x + (p - 1) * 7 * (1 - walkProg);
            const leg = isHere ? Math.sin(now * 0.015 + p) * 1.4 : 0;
            pushDynBox(cx, 3 + Math.abs(leg) * 0.3, cz, 2.4, 5, 2.2, -Math.PI / 2, 0.14, 0.22, 0.38, 14);
            pushDynBox(cx, 8, cz, 3.2, 5, 4.0, -Math.PI / 2, 0.2 + p * 0.25, 0.45, 0.85, 14);
            pushDynBox(cx, 12.2, cz, 3.2, 3.2, 3.2, -Math.PI / 2, 0.96, 0.80, 0.24, 14);
          }
        } else if (activeChapter === 3) {
          const shrink = isHere ? Math.max(0.12, 1 - tWork) : 1;
          pushDynBox(obj.x, 0.9, obj.y, 58 * shrink, 0.6, 58 * shrink, 0, 0.14, 0.56, 0.84, 7);
        } else if (activeChapter === 4) {
          const jetScale = isHere ? Math.max(0.05, 1 - tWork) : 1;
          const geyserH = (16 + Math.sin(now * 0.02) * 4) * jetScale;
          pushDynBox(obj.x, geyserH / 2 + 1, obj.y, 5 * jetScale, geyserH, 5 * jetScale, spin, 0.38, 0.85, 1.0, 7);
        } else if (activeChapter === 5) {
          const lift = isHere ? tWork * 16 : 0;
          pushDynBox(obj.x + 14, 4 + lift, obj.y + 14, 9, 8, 9, 0, 0.48, 0.52, 0.32, 14);
        }
      }
    });

    // 7. NPC Vehicles
    for (const c of npcCars) {
      if (Math.abs(c.x - player.x) > 1150 || Math.abs(c.z - player.y) > 1150) continue;
      const baseYaw = c.horizontal ? (c.dir > 0 ? 0 : Math.PI) : c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      drawDetailedVehicle(
        c.x, c.z, baseYaw + c.extraYaw,
        9.5, 8, c.kind === "auto" ? 15 : 19,
        c.color, [0.15, 0.20, 0.28], 0, c.braking, 0, c.wheelSpin, 0, 0, 0, 0, 0, now, c.kind
      );
    }

    // 8. Player Vehicle & Protagonist
    const braking = keys.has("KeyS") || keys.has("ArrowDown");
    drawDetailedVehicle(
      vehicle.x, vehicle.y, vehicle.angle,
      chData.vw, chData.vh, chData.vl,
      chData.bodyColor, chData.accentColor,
      activeChapter, braking, vehicle.steerAngle, vehicle.wheelSpin,
      vehicle.pitch, vehicle.roll, vehicle.doorOpen,
      vehicle.compactorLift, vehicle.valveExtend, now, "player"
    );
    if (!player.inVehicle) {
      drawProtagonist(player.x, player.y, player.angle, player.walkPhase, player.walkBlend, activeChapter, activeWork !== null, now);
    }

    // 9. Impact Sparks & Work Particles
    for (const s of impactSparks) {
      pushDynBox(s.x, s.y, s.z, 2.5, 2.5, 2.5, spin, 1.0, 0.72, 0.15, 14);
    }
    for (const p of workParticles) {
      pushDynBox(p.x, p.y, p.z, 2.6, 2.6, 2.6, spin, p.col[0], p.col[1], p.col[2], 14);
    }

    // 10. 3D Monsoon Rain Streaks
    const rain = serverState.rainfall || 0;
    const rainCount = Math.round(rainStreaks.length * rain);
    for (let i = 0; i < rainCount; i++) {
      const r = rainStreaks[i];
      r.oy -= 140 * dt;
      if (r.oy < 0) r.oy = 110;
      pushDynBox(player.x + r.ox, r.oy, player.y + r.oz, 0.4, 6.0, 0.4, 0, 0.65, 0.85, 1.0, 14);
    }

    // Apply Per-Chapter Time-of-Day Lighting Uniforms
    const light = CHAPTER_LIGHTING[activeChapter] || CHAPTER_LIGHTING[1];
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(
      Math.min(1, light.clearColor[0] + lightningFlash * 0.45),
      Math.min(1, light.clearColor[1] + lightningFlash * 0.48),
      Math.min(1, light.clearColor[2] + lightningFlash * 0.55),
      1.0
    );
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const shakeX = crashShake > 0 ? (Math.random() - 0.5) * crashShake * 3 : 0;
    const shakeY = crashShake > 0 ? (Math.random() - 0.5) * crashShake * 3 : 0;
    const aspect = canvas.width / Math.max(1, canvas.height);
    const proj = mat4Perspective((58 * Math.PI) / 180, aspect, 1.0, 1800.0);
    const lookTarget = [
      player.x + Math.cos(player.angle) * 28 + shakeX,
      8 + shakeY,
      player.y + Math.sin(player.angle) * 28,
    ];
    const view = mat4LookAt([cam.x + shakeX, cam.y + shakeY, cam.z], lookTarget);
    const viewProj = mat4Multiply(proj, view);

    gl.uniformMatrix4fv(uViewProjLoc, false, viewProj);
    gl.uniform3f(uCamPosLoc, cam.x, cam.y, cam.z);
    gl.uniform3fv(uSunDirLoc, light.sunDir);
    gl.uniform3fv(uSunColorLoc, light.sunColor);
    gl.uniform3fv(uAmbientSkyLoc, light.ambientSky);
    gl.uniform3fv(uAmbientGroundLoc, light.ambientGround);
    gl.uniform3fv(uFogColorLoc, light.fogColor);
    gl.uniform1f(uRainLoc, rain);
    gl.uniform1f(uNightFactorLoc, light.nightFactor);
    gl.uniform1f(uLightningLoc, lightningFlash);

    // Draw Call 1: Static World VBO (zero per-frame buffer upload!)
    gl.bindVertexArray(staticVao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, staticCount);

    // Draw Call 2: Dynamic Entity VBO
    if (dynCount > 0) {
      gl.bindVertexArray(dynVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dynData.subarray(0, dynCount * FLOATS_PER_INST));
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, dynCount);
    }

    // Always-Visible Minimap
    const sx = miniCanvas.width / WORLD_W;
    const sy = miniCanvas.height / WORLD_H;
    miniCtx.fillStyle = "#0b1322";
    miniCtx.fillRect(0, 0, miniCanvas.width, miniCanvas.height);

    miniCtx.fillStyle = "#14532d";
    miniCtx.fillRect(1190 * sx, 1090 * sy, 660 * sx, 560 * sy);
    miniCtx.fillStyle = "#0e4a6f";
    miniCtx.fillRect(2790 * sx, 1790 * sy, 660 * sx, 560 * sy);
    miniCtx.fillStyle = "#0369a1";
    miniCtx.fillRect(2790 * sx, 1090 * sy, 660 * sx, 560 * sy);
    miniCtx.fillStyle = "#991b1b";
    miniCtx.fillRect(3590 * sx, 1085 * sy, 820 * sx, 570 * sy);

    miniCtx.fillStyle = "#334155";
    for (const rx of ROADS_X) miniCtx.fillRect(rx * sx - 1.2, 0, 2.4, miniCanvas.height);
    for (const ry of ROADS_Y) miniCtx.fillRect(0, ry * sy - 1.2, miniCanvas.width, 2.4);

    if (activeRoute.length > 0) {
      miniCtx.strokeStyle = "#38bdf8";
      miniCtx.lineWidth = 2.2;
      miniCtx.beginPath();
      miniCtx.moveTo(player.x * sx, player.y * sy);
      for (const wp of activeRoute) miniCtx.lineTo(wp.x * sx, wp.y * sy);
      if (activeTargetObj) miniCtx.lineTo(activeTargetObj.x * sx, activeTargetObj.y * sy);
      miniCtx.stroke();
    }

    chData.objectives.forEach((obj, idx) => {
      miniCtx.fillStyle = clearedIndices.has(idx) ? "#22c55e" : "#facc15";
      miniCtx.fillRect(obj.x * sx - 2.5, obj.y * sy - 2.5, 5, 5);
    });

    miniCtx.save();
    miniCtx.translate(player.x * sx, player.y * sy);
    miniCtx.rotate(player.angle);
    miniCtx.fillStyle = "#ffffff";
    miniCtx.beginPath();
    miniCtx.moveTo(5.5, 0);
    miniCtx.lineTo(-3.5, -3.5);
    miniCtx.lineTo(-3.5, 3.5);
    miniCtx.closePath();
    miniCtx.fill();
    miniCtx.restore();
  }

  // =========================================================================
  // Smart FPS Governor (DPR Cap <= 1.25 + Adaptive 0.85x Scaler + 60 FPS Cap)
  // =========================================================================
  let resScale = 1.0;
  let lowFpsStreak = 0;
  let highFpsStreak = 0;

  function applyCanvasResolution() {
    const dpr = Math.min(1.25, window.devicePixelRatio || 1);
    canvas.width = Math.max(320, Math.round(window.innerWidth * dpr * resScale));
    canvas.height = Math.max(200, Math.round(window.innerHeight * dpr * resScale));
  }
  window.addEventListener("resize", applyCanvasResolution);

  // Input & UI Event Listeners
  window.addEventListener("keydown", (e) => {
    if (introTimer > 0 && (e.code === "Space" || e.code === "Escape")) {
      e.preventDefault();
      skipIntro();
      return;
    }
    keys.add(e.code);
    if (e.code === "KeyE") triggerInteract();
    else if (e.code === "KeyF") toggleVehicle();
    else if (e.code === "KeyH") XenonAudio.horn();
    else if (e.code === "KeyR") {
      triggerCurtainTransition(() => {
        syncChapterClient(1);
        sendAction("reset");
      });
    } else if (e.code === "Enter" && !mpModal.classList.contains("hidden")) {
      triggerCurtainTransition(() => sendAction("next_chapter"));
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));

  introOverlay.addEventListener("click", skipIntro);
  btnMute.addEventListener("click", XenonAudio.toggleMute);

  document.querySelectorAll(".ch-btn[data-chapter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ch = Number(btn.dataset.chapter);
      triggerCurtainTransition(() => {
        syncChapterClient(ch);
        sendAction("select_chapter", { chapter: ch });
      });
    });
  });

  document.getElementById("btn-interact").addEventListener("click", triggerInteract);
  document.getElementById("btn-vehicle").addEventListener("click", toggleVehicle);
  document.getElementById("btn-reset").addEventListener("click", () => {
    triggerCurtainTransition(() => {
      syncChapterClient(1);
      sendAction("reset");
    });
  });
  document.getElementById("btn-next-chapter").addEventListener("click", () => {
    mpModal.classList.add("hidden");
    triggerCurtainTransition(() => sendAction("next_chapter"));
  });
  document.getElementById("btn-replay-chapter").addEventListener("click", () => {
    mpModal.classList.add("hidden");
    triggerCurtainTransition(() => {
      syncChapterClient(activeChapter);
      sendAction("replay_chapter");
    });
  });
  document.getElementById("btn-free-roam").addEventListener("click", () => {
    gfModal.classList.add("hidden");
    sendAction("free_roam");
  });
  document.getElementById("btn-new-game-plus").addEventListener("click", () => {
    gfModal.classList.add("hidden");
    triggerCurtainTransition(() => {
      syncChapterClient(1);
      sendAction("new_game_plus");
    });
  });
  interactBanner.addEventListener("click", triggerInteract);

  // Main 60 FPS Capped Loop
  let lastTime = performance.now();
  let fpsFrames = 0;
  let fpsElapsed = 0;
  const MIN_FRAME_MS = 1000 / 60 - 0.8;

  function loop(now) {
    requestAnimationFrame(loop);
    const elapsedMs = now - lastTime;
    if (elapsedMs < MIN_FRAME_MS) return;

    const dt = Math.min(0.05, elapsedMs / 1000);
    lastTime = now;

    fpsFrames += 1;
    fpsElapsed += dt;
    if (fpsElapsed >= 0.5) {
      const fps = Math.min(60, Math.round(fpsFrames / fpsElapsed));
      hudFps.textContent = `${fps}`;
      hudFps.className = `hud-value ${fps >= 45 ? "good" : "warn"}`;

      if (fps < 46) {
        lowFpsStreak += fpsElapsed;
        highFpsStreak = 0;
        if (lowFpsStreak >= 2.0 && resScale > 0.85) {
          resScale = 0.85;
          applyCanvasResolution();
        }
      } else if (fps >= 58) {
        highFpsStreak += fpsElapsed;
        lowFpsStreak = 0;
        if (highFpsStreak >= 2.0 && resScale < 1.0) {
          resScale = 1.0;
          applyCanvasResolution();
        }
      } else {
        lowFpsStreak = 0;
        highFpsStreak = 0;
      }

      fpsFrames = 0;
      fpsElapsed = 0;
    }

    updatePhysics(dt, now);
    render3D(now, dt);
  }

  applyCanvasResolution();
  syncChapterClient(1);
  connectWebSocket();
  setInterval(measureHealthLatency, 4000);
  requestAnimationFrame(loop);
})();
