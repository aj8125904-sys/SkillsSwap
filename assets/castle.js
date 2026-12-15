import * as THREE from './three.module.min.js';

function makeCanvasTexture(size, drawFn, { repeat = [1, 1], color = true, anisotropy = 4 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createProceduralTextures(anisotropy) {
  const textures = [];
  const reg = tex => { textures.push(tex); return tex; };

  // 1. Ashlar carved moonstone masonry (color + bump)
  const stoneMap = reg(makeCanvasTexture(256, (ctx, S) => {
    ctx.fillStyle = '#c8d9ee';
    ctx.fillRect(0, 0, S, S);
    const rows = 8;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const cw = S / cols;
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        const y = r * rh;
        const shade = 200 + ((r * 17 + c * 31) & 15);
        const blue = Math.min(248, shade + 24);
        ctx.fillStyle = `rgb(${shade - 8},${shade + 6},${blue})`;
        ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
        // Top highlight bevel
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x + 2, y + 2, cw - 4, 3);
        // Subtle shadow bevel
        ctx.fillStyle = 'rgba(28,45,92,0.26)';
        ctx.fillRect(x + 2, y + rh - 5, cw - 4, 3);
      }
    }
    // Mortar lines
    ctx.strokeStyle = 'rgba(42,63,115,0.45)';
    ctx.lineWidth = 2;
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * rh);
      ctx.lineTo(S, r * rh);
      ctx.stroke();
    }
  }, { repeat: [2, 2], color: true, anisotropy }));

  const stoneBump = reg(makeCanvasTexture(256, (ctx, S) => {
    ctx.fillStyle = '#b0b0b0';
    ctx.fillRect(0, 0, S, S);
    const rows = 8;
    const rh = S / rows;
    ctx.fillStyle = '#404040';
    for (let r = 0; r < rows; r++) {
      ctx.fillRect(0, r * rh, S, 3);
      const cw = S / 4;
      const off = (r % 2) * (cw * 0.5);
      for (let c = 0; c < 5; c++) ctx.fillRect(c * cw + off, r * rh, 3, rh);
    }
  }, { repeat: [2, 2], color: false, anisotropy }));

  // 2. Royal twilight scalloped slate roof shingles (color + bump)
  const roofMap = reg(makeCanvasTexture(256, (ctx, S) => {
    const grad = ctx.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0, '#4f8df7');
    grad.addColorStop(0.5, '#2b55b8');
    grad.addColorStop(1, '#1d3680');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
    const rows = 10;
    const rh = S / rows;
    const cols = 8;
    const cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const cx = c * cw + off + cw * 0.5;
        const cy = r * rh + rh * 0.45;
        ctx.beginPath();
        ctx.arc(cx, cy, cw * 0.46, 0, Math.PI, false);
        ctx.fillStyle = (r + c) % 3 === 0 ? 'rgba(130,200,255,0.22)' : 'rgba(16,30,72,0.28)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(195,232,255,0.26)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }, { repeat: [3, 2], color: true, anisotropy }));

  const roofBump = reg(makeCanvasTexture(256, (ctx, S) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, S, S);
    const rows = 10, rh = S / rows, cols = 8, cw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.beginPath();
        ctx.arc(c * cw + off + cw * 0.5, r * rh + rh * 0.45, cw * 0.44, 0, Math.PI, false);
        ctx.fillStyle = '#d4d4d4';
        ctx.fill();
      }
    }
  }, { repeat: [3, 2], color: false, anisotropy }));

  // 3. Layered mountain cliff rock with glowing cyan crystal veins
  const cliffMap = reg(makeCanvasTexture(256, (ctx, S) => {
    const grad = ctx.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0, '#2a4a82');
    grad.addColorStop(0.45, '#1d3266');
    grad.addColorStop(1, '#121d42');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
    // Horizontal strata bands
    for (let y = 0; y < S; y += 14) {
      ctx.fillStyle = y % 28 === 0 ? 'rgba(98,144,218,0.16)' : 'rgba(10,16,38,0.28)';
      ctx.fillRect(0, y, S, 7);
    }
    // Diagonal crystal veins
    ctx.strokeStyle = 'rgba(103,232,249,0.34)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 48, 0);
      ctx.lineTo(i * 48 + 34, S * 0.55);
      ctx.lineTo(i * 48 + 12, S);
      ctx.stroke();
    }
  }, { repeat: [2, 2], color: true, anisotropy }));

  // 4. Twilight emerald meadow grass
  const meadowMap = reg(makeCanvasTexture(256, (ctx, S) => {
    ctx.fillStyle = '#53c894';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = (i * 53) % S;
      const y = (i * 97) % S;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(190,245,135,0.45)' : i % 3 === 1 ? 'rgba(34,118,96,0.35)' : 'rgba(116,232,174,0.32)';
      ctx.fillRect(x, y, 4, 9);
    }
  }, { repeat: [3, 3], color: true, anisotropy }));

  return { stoneMap, stoneBump, roofMap, roofBump, cliffMap, meadowMap, textures };
}

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x111a3a);

  const panels = [
    { pos: [0, 10, 0], scale: [20, 0.5, 20], color: 0x67b5ff },
    { pos: [10, 4, 8], scale: [10, 8, 0.5], color: 0xffe4a8 },
    { pos: [-10, 3, -6], scale: [10, 7, 0.5], color: 0x5eead4 },
    { pos: [0, -8, 0], scale: [18, 0.5, 18], color: 0x1e2c64 }
  ];
  const geos = [];
  const mats = [];
  for (const p of panels) {
    const g = new THREE.BoxGeometry(p.scale[0], p.scale[1], p.scale[2]);
    const m = new THREE.MeshBasicMaterial({ color: p.color });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    envScene.add(mesh);
    geos.push(g);
    mats.push(m);
  }
  const rt = pmrem.fromScene(envScene, 0.04);
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
  pmrem.dispose();
  return rt;
}

function buildSkyCitadel(scene, anisotropy) {
  const root = new THREE.Group();
  scene.add(root);

  const geometries = [];
  const materials = [];
  const regGeo = g => { geometries.push(g); return g; };
  const regMat = m => { materials.push(m); return m; };

  const tex = createProceduralTextures(anisotropy);

  // Materials (textured surfaces keep color: 0xffffff so texture luminance stays accurate)
  const stoneMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.stoneMap,
    bumpMap: tex.stoneBump,
    bumpScale: 0.045,
    roughness: 0.68,
    metalness: 0.08
  }));
  const stoneTrimMat = regMat(new THREE.MeshStandardMaterial({
    color: 0x456099,
    roughness: 0.58,
    metalness: 0.22
  }));
  const goldTrimMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xf4c96b,
    emissive: 0x6b4708,
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.78
  }));
  const roofMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.roofMap,
    bumpMap: tex.roofBump,
    bumpScale: 0.05,
    roughness: 0.48,
    metalness: 0.18
  }));
  const cliffMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.cliffMap,
    roughness: 0.88,
    metalness: 0.06,
    flatShading: true
  }));
  const meadowMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.meadowMap,
    roughness: 0.82,
    metalness: 0.02
  }));
  const grassEdgeMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xb8ef88,
    roughness: 0.78,
    metalness: 0.04
  }));
  const woodMat = regMat(new THREE.MeshStandardMaterial({
    color: 0x5d3d2e,
    roughness: 0.88,
    metalness: 0.04
  }));
  const pineDarkMat = regMat(new THREE.MeshStandardMaterial({
    color: 0x1d546e,
    roughness: 0.78,
    flatShading: true
  }));
  const pineLightMat = regMat(new THREE.MeshStandardMaterial({
    color: 0x58d49e,
    roughness: 0.72,
    flatShading: true
  }));
  const winGlowMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xfff0b3,
    emissive: 0xffc84a,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.1
  }));
  const arcaneMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xb8ef88,
    emissive: 0x5eead4,
    emissiveIntensity: 1.25,
    roughness: 0.12,
    metalness: 0.35
  }));
  const cyanCrystalMat = regMat(new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.25,
    flatShading: true
  }));
  const waterMat = regMat(new THREE.MeshStandardMaterial({
    color: 0x7ef2ff,
    emissive: 0x0e7490,
    emissiveIntensity: 0.55,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.88
  }));
  const bannerMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xb8ef88,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.42,
    roughness: 0.45,
    side: THREE.DoubleSide
  }));
  const gateVoidMat = regMat(new THREE.MeshStandardMaterial({
    color: 0x0e1836,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.35,
    roughness: 0.85
  }));
  const cloudMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0x3b4d8f,
    emissiveIntensity: 0.25,
    roughness: 0.9,
    transparent: true,
    opacity: 0.62,
    flatShading: true
  }));

  const addMesh = (geo, mat, [x, y, z], parent = root, rot = null) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(m);
    return m;
  };

  // =========================================================================
  // 1. SCULPTED FLOATING SKY-ISLAND (faceted tapering granite + emerald plateau)
  // =========================================================================
  const islandGroup = new THREE.Group();
  root.add(islandGroup);

  // Sculpted organic cliff core using vertex-displaced cone & cylinder strata
  const cliffUpperGeo = regGeo(new THREE.CylinderGeometry(5.15, 4.15, 1.55, 11, 2));
  const posU = cliffUpperGeo.attributes.position;
  for (let i = 0; i < posU.count; i++) {
    const vx = posU.getX(i), vy = posU.getY(i), vz = posU.getZ(i);
    if (vy < 0.72) {
      const n = 1 + 0.08 * Math.sin(Math.atan2(vz, vx) * 5 + vy * 2.1);
      posU.setX(i, vx * n);
      posU.setZ(i, vz * n);
    }
  }
  cliffUpperGeo.computeVertexNormals();
  addMesh(cliffUpperGeo, cliffMat, [0, -1.05, 0], islandGroup);

  const cliffSpireGeo = regGeo(new THREE.ConeGeometry(4.15, 3.35, 10, 2));
  const posS = cliffSpireGeo.attributes.position;
  for (let i = 0; i < posS.count; i++) {
    const vx = posS.getX(i), vy = posS.getY(i), vz = posS.getZ(i);
    const n = 1 + 0.1 * Math.cos(Math.atan2(vz, vx) * 4 - vy * 1.4);
    posS.setX(i, vx * n);
    posS.setZ(i, vz * n);
  }
  cliffSpireGeo.computeVertexNormals();
  addMesh(cliffSpireGeo, cliffMat, [0, -3.45, 0], islandGroup, [Math.PI, 0.2, 0]);

  // Lush emerald plateau crown + lime rim bevel
  addMesh(regGeo(new THREE.CylinderGeometry(5.28, 5.18, 0.36, 12)), meadowMat, [0, -0.1, 0], islandGroup);
  addMesh(regGeo(new THREE.CylinderGeometry(5.02, 5.26, 0.18, 12)), grassEdgeMat, [0, 0.14, 0], islandGroup);

  // Embedded luminous cyan crystal clusters beneath the floating rock
  const crystalShardGeo = regGeo(new THREE.OctahedronGeometry(0.45, 0));
  const crystalPositions = [
    [-2.1, -2.5, 1.8, 0.4, 0.2],
    [2.3, -2.3, -1.5, -0.35, 0.4],
    [0.2, -4.6, 0.3, 0.1, 0],
    [-1.4, -3.4, -1.9, 0.3, -0.3],
    [1.8, -3.1, 1.6, -0.25, -0.2]
  ];
  for (const [cx, cy, cz, rx, rz] of crystalPositions) {
    const c = addMesh(crystalShardGeo, cyanCrystalMat, [cx, cy, cz], islandGroup, [rx, 0, rz]);
    c.scale.set(0.65, 1.55, 0.65);
  }

  // Hovering rock fragments below the main island
  const debrisChunks = [];
  const debrisGeo = regGeo(new THREE.DodecahedronGeometry(0.42, 0));
  for (const [dx, dy, dz, sc, ph] of [
    [-3.1, -3.2, 2.2, 0.95, 0.3],
    [3.2, -2.9, -2.0, 0.85, 1.8],
    [-1.8, -4.4, -2.5, 0.72, 3.1],
    [2.1, -4.1, 2.4, 0.8, 4.4],
    [0.4, -5.5, -0.6, 0.6, 5.2]
  ]) {
    const chunk = addMesh(debrisGeo, cliffMat, [dx, dy, dz], islandGroup, [ph, ph * 0.7, 0]);
    chunk.scale.set(sc, sc * 0.75, sc);
    debrisChunks.push({ mesh: chunk, baseY: dy, phase: ph });
  }

  // =========================================================================
  // 2. GRAND STEPPED CITADEL PLINTH & CURTAIN WALLS
  // =========================================================================
  addMesh(regGeo(new THREE.CylinderGeometry(3.75, 4.05, 0.44, 8)), stoneTrimMat, [0, 0.42, 0], root, [0, Math.PI / 8, 0]);
  addMesh(regGeo(new THREE.CylinderGeometry(3.45, 3.65, 0.24, 8)), stoneMat, [0, 0.74, 0], root, [0, Math.PI / 8, 0]);

  const wallH = 1.75;
  const wallY = 0.86 + wallH / 2;
  const wallGeoNS = regGeo(new THREE.BoxGeometry(4.2, wallH, 0.56));
  const wallGeoEW = regGeo(new THREE.BoxGeometry(0.56, wallH, 4.2));
  const frontWallSeg = regGeo(new THREE.BoxGeometry(1.48, wallH, 0.56));
  addMesh(wallGeoNS, stoneMat, [0, wallY, -2.18]);
  addMesh(wallGeoEW, stoneMat, [-2.18, wallY, 0]);
  addMesh(wallGeoEW, stoneMat, [2.18, wallY, 0]);
  addMesh(frontWallSeg, stoneMat, [-1.42, wallY, 2.18]);
  addMesh(frontWallSeg, stoneMat, [1.42, wallY, 2.18]);

  // Crenellations & golden cornice line along curtain walls
  const merlonGeo = regGeo(new THREE.BoxGeometry(0.36, 0.3, 0.64));
  const merlonSideGeo = regGeo(new THREE.BoxGeometry(0.64, 0.3, 0.36));
  for (let i = -1.5; i <= 1.51; i += 0.75) {
    addMesh(merlonGeo, stoneTrimMat, [i, wallY + wallH / 2 + 0.15, -2.18]);
    addMesh(merlonSideGeo, stoneTrimMat, [-2.18, wallY + wallH / 2 + 0.15, i]);
    addMesh(merlonSideGeo, stoneTrimMat, [2.18, wallY + wallH / 2 + 0.15, i]);
  }

  // =========================================================================
  // 3. OCTAGONAL ROYAL KEEP, FLYING BUTTRESSES & SOARING SPIRE
  // =========================================================================
  const keepBaseY = 0.86;
  const keepLowerH = 2.65;
  const keepUpperH = 1.65;
  const keepZ = -0.15;

  // Lower octagonal citadel drum
  addMesh(regGeo(new THREE.CylinderGeometry(1.62, 1.76, keepLowerH, 8)), stoneMat, [0, keepBaseY + keepLowerH / 2, keepZ], root, [0, Math.PI / 8, 0]);
  // Gilded balcony cornice
  addMesh(regGeo(new THREE.CylinderGeometry(1.86, 1.74, 0.22, 8)), stoneTrimMat, [0, keepBaseY + keepLowerH + 0.11, keepZ], root, [0, Math.PI / 8, 0]);
  addMesh(regGeo(new THREE.TorusGeometry(1.78, 0.06, 8, 24)), goldTrimMat, [0, keepBaseY + keepLowerH + 0.22, keepZ], root, [Math.PI / 2, 0, 0]);

  // Upper royal sanctuary octagon
  const upperBaseY = keepBaseY + keepLowerH + 0.22;
  addMesh(regGeo(new THREE.CylinderGeometry(1.24, 1.34, keepUpperH, 8)), stoneMat, [0, upperBaseY + keepUpperH / 2, keepZ], root, [0, Math.PI / 8, 0]);
  addMesh(regGeo(new THREE.CylinderGeometry(1.42, 1.32, 0.2, 8)), stoneTrimMat, [0, upperBaseY + keepUpperH + 0.1, keepZ], root, [0, Math.PI / 8, 0]);

  // Sculpted Gothic spire roof + gilded collar
  const spireBaseY = upperBaseY + keepUpperH + 0.2;
  addMesh(regGeo(new THREE.ConeGeometry(1.52, 2.55, 8)), roofMat, [0, spireBaseY + 1.25, keepZ], root, [0, Math.PI / 8, 0]);
  addMesh(regGeo(new THREE.TorusGeometry(1.44, 0.065, 8, 24)), goldTrimMat, [0, spireBaseY + 0.04, keepZ], root, [Math.PI / 2, 0, 0]);
  // Spire finial pedestal
  const spireTipY = spireBaseY + 2.52;
  addMesh(regGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.35, 8)), goldTrimMat, [0, spireTipY + 0.05, keepZ]);

  // Arched Gothic stained-glass windows around all 8 sides of the Keep
  const archFrameGeo = regGeo(new THREE.BoxGeometry(0.34, 0.68, 0.1));
  const archGlowGeo = regGeo(new THREE.BoxGeometry(0.24, 0.56, 0.12));
  for (let i = 0; i < 8; i++) {
    const theta = (i * Math.PI) / 4;
    const rLow = 1.64;
    const rHigh = 1.26;
    const wgLow = new THREE.Group();
    wgLow.position.set(Math.sin(theta) * rLow, keepBaseY + 1.55, keepZ + Math.cos(theta) * rLow);
    wgLow.rotation.y = theta;
    addMesh(archFrameGeo, stoneTrimMat, [0, 0, 0], wgLow);
    addMesh(archGlowGeo, winGlowMat, [0, 0, 0.02], wgLow);
    root.add(wgLow);

    if (i % 2 === 0) {
      const wgHigh = new THREE.Group();
      wgHigh.position.set(Math.sin(theta) * rHigh, upperBaseY + 0.85, keepZ + Math.cos(theta) * rHigh);
      wgHigh.rotation.y = theta;
      addMesh(archFrameGeo, goldTrimMat, [0, 0, 0], wgHigh);
      addMesh(archGlowGeo, winGlowMat, [0, 0, 0.02], wgHigh);
      root.add(wgHigh);
    }
  }

  // 4 Flying Buttresses anchoring the Royal Keep onto the courtyard plinth
  const buttressGeo = regGeo(new THREE.BoxGeometry(0.26, 2.0, 0.95));
  for (let i = 0; i < 4; i++) {
    const theta = (i * Math.PI) / 2 + Math.PI / 4;
    const bg = new THREE.Group();
    bg.position.set(Math.sin(theta) * 1.82, keepBaseY + 0.92, keepZ + Math.cos(theta) * 1.82);
    bg.rotation.y = theta;
    addMesh(buttressGeo, stoneTrimMat, [0, 0, 0], bg, [0.34, 0, 0]);
    root.add(bg);
  }

  // =========================================================================
  // 4. LEVITATING ARCANE KNOWLEDGE CRYSTAL + DUAL GOLDEN ASTROLABE RINGS
  // =========================================================================
  const arcaneGroup = new THREE.Group();
  arcaneGroup.position.set(0, spireTipY + 1.15, keepZ);
  root.add(arcaneGroup);

  const crystalCore = addMesh(regGeo(new THREE.OctahedronGeometry(0.46, 0)), arcaneMat, [0, 0, 0], arcaneGroup);
  crystalCore.scale.set(0.75, 1.48, 0.75);

  const astrolabeOuter = addMesh(regGeo(new THREE.TorusGeometry(1.12, 0.045, 10, 44)), goldTrimMat, [0, 0, 0], arcaneGroup, [0.62, 0.25, 0]);
  const astrolabeInner = addMesh(regGeo(new THREE.TorusGeometry(0.82, 0.035, 10, 36)), cyanCrystalMat, [0, 0, 0], arcaneGroup, [-0.74, 0.4, 0.3]);

  // 3 orbiting energy motes on the astrolabe ring
  const moteGeo = regGeo(new THREE.OctahedronGeometry(0.11, 0));
  const astrolabeMotes = [];
  for (let i = 0; i < 3; i++) {
    const m = addMesh(moteGeo, winGlowMat, [Math.cos(i * 2.09) * 1.12, 0, Math.sin(i * 2.09) * 1.12], astrolabeOuter);
    astrolabeMotes.push(m);
  }

  // =========================================================================
  // 5. FOUR CYLINDRICAL CORNER WATCHTOWERS + CONICAL SPIRES + BANNERS
  // =========================================================================
  const flags = [];
  const towerBodyGeo = regGeo(new THREE.CylinderGeometry(0.64, 0.72, 1, 10));
  const towerCrownGeo = regGeo(new THREE.CylinderGeometry(0.8, 0.68, 0.24, 10));
  const towerGoldGeo = regGeo(new THREE.TorusGeometry(0.74, 0.045, 8, 20));
  const towerRoofGeo = regGeo(new THREE.ConeGeometry(0.86, 1.55, 10));
  const poleGeo = regGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 6));
  const flagGeo = regGeo(new THREE.PlaneGeometry(0.62, 0.26, 4, 1));
  const towerWinGeo = regGeo(new THREE.BoxGeometry(0.22, 0.44, 0.1));

  const towerDefs = [
    { x: -2.28, z: -2.28, h: 3.1 },
    { x: 2.28, z: -2.28, h: 3.45 },
    { x: -2.28, z: 2.28, h: 2.85 },
    { x: 2.28, z: 2.28, h: 3.05 }
  ];
  towerDefs.forEach((td, idx) => {
    const tg = new THREE.Group();
    tg.position.set(td.x, keepBaseY, td.z);
    root.add(tg);

    const body = addMesh(towerBodyGeo, stoneMat, [0, td.h / 2, 0], tg);
    body.scale.y = td.h;
    addMesh(towerCrownGeo, stoneTrimMat, [0, td.h + 0.12, 0], tg);
    addMesh(towerGoldGeo, goldTrimMat, [0, td.h + 0.22, 0], tg, [Math.PI / 2, 0, 0]);
    addMesh(towerRoofGeo, roofMat, [0, td.h + 0.98, 0], tg);

    // Pole + fluttering lime heraldic pennant
    addMesh(poleGeo, goldTrimMat, [0, td.h + 2.02, 0], tg);
    const pennant = addMesh(flagGeo, bannerMat, [0.32, td.h + 2.26, 0], tg);
    flags.push({ mesh: pennant, phase: idx * 1.55 });

    // Glowing tower windows facing outward
    const wy = td.h * 0.65;
    addMesh(towerWinGeo, winGlowMat, [0, wy, td.z > 0 ? 0.68 : -0.68], tg);
    addMesh(towerWinGeo, winGlowMat, [td.x > 0 ? 0.68 : -0.68, wy, 0], tg, [0, Math.PI / 2, 0]);
  });

  // =========================================================================
  // 6. GRAND CATHEDRAL GATEHOUSE, ARCHED LANTERNS & STONE BRIDGE
  // =========================================================================
  addMesh(regGeo(new THREE.BoxGeometry(1.72, 2.2, 0.96)), stoneMat, [0, keepBaseY + 1.1, 2.26]);
  addMesh(regGeo(new THREE.BoxGeometry(1.9, 0.22, 1.12)), stoneTrimMat, [0, keepBaseY + 2.3, 2.26]);
  addMesh(regGeo(new THREE.ConeGeometry(1.18, 1.05, 4)), roofMat, [0, keepBaseY + 2.9, 2.26], root, [0, Math.PI / 4, 0]);
  // Recessed portal arch + warm lantern sconces
  addMesh(regGeo(new THREE.BoxGeometry(0.86, 1.32, 1.02)), gateVoidMat, [0, keepBaseY + 0.66, 2.28]);
  addMesh(regGeo(new THREE.CylinderGeometry(0.43, 0.43, 1.02, 12, 1, false, 0, Math.PI)), gateVoidMat, [0, keepBaseY + 1.32, 2.28], root, [Math.PI / 2, 0, Math.PI / 2]);
  const lanternGeo = regGeo(new THREE.OctahedronGeometry(0.14, 0));
  addMesh(lanternGeo, winGlowMat, [-0.62, keepBaseY + 1.28, 2.82]);
  addMesh(lanternGeo, winGlowMat, [0.62, keepBaseY + 1.28, 2.82]);

  // Arched stone causeway bridge leading to the island rim
  addMesh(regGeo(new THREE.BoxGeometry(1.16, 0.2, 2.18)), stoneMat, [0, 0.34, 3.72]);
  addMesh(regGeo(new THREE.BoxGeometry(0.16, 0.42, 2.1)), stoneTrimMat, [-0.64, 0.56, 3.7]);
  addMesh(regGeo(new THREE.BoxGeometry(0.16, 0.42, 2.1)), stoneTrimMat, [0.64, 0.56, 3.7]);
  addMesh(lanternGeo, winGlowMat, [-0.64, 0.88, 4.65]);
  addMesh(lanternGeo, winGlowMat, [0.64, 0.88, 4.65]);

  // =========================================================================
  // 7. STYLIZED LAYERED PINE GROVES ON THE MEADOW RIM
  // =========================================================================
  const trunkGeo = regGeo(new THREE.CylinderGeometry(0.09, 0.14, 0.52, 6));
  const cone1Geo = regGeo(new THREE.ConeGeometry(0.58, 0.72, 7));
  const cone2Geo = regGeo(new THREE.ConeGeometry(0.44, 0.62, 7));
  const cone3Geo = regGeo(new THREE.ConeGeometry(0.28, 0.5, 7));
  const pines = [
    [-3.75, 2.65, 1.05], [-4.15, -0.55, 1.22], [-3.45, -3.2, 0.95],
    [3.85, 2.55, 1.15], [4.1, -1.1, 1.08], [3.35, -3.35, 0.92],
    [-1.4, -3.85, 1.0], [1.65, -3.75, 0.88]
  ];
  for (const [px, pz, sc] of pines) {
    const pg = new THREE.Group();
    pg.position.set(px, 0.16, pz);
    pg.scale.setScalar(sc);
    addMesh(trunkGeo, woodMat, [0, 0.26, 0], pg);
    addMesh(cone1Geo, pineDarkMat, [0, 0.76, 0], pg);
    addMesh(cone2Geo, pineLightMat, [0, 1.18, 0], pg);
    addMesh(cone3Geo, grassEdgeMat, [0, 1.54, 0], pg);
    root.add(pg);
  }

  // =========================================================================
  // 8. TWO ORBITING SATELLITE SHRINE ISLETS WITH LANTERNS
  // =========================================================================
  const satellites = [];
  const satRockGeo = regGeo(new THREE.ConeGeometry(1.05, 1.55, 7));
  const satTopGeo = regGeo(new THREE.CylinderGeometry(1.12, 1.04, 0.24, 7));
  const satPillarGeo = regGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.75, 6));
  const satCapGeo = regGeo(new THREE.ConeGeometry(0.42, 0.52, 6));
  for (const cfg of [
    { x: -6.2, y: 0.9, z: -0.9, phase: 0.4, speed: 0.85 },
    { x: 6.1, y: 1.35, z: 0.7, phase: 2.8, speed: 0.95 }
  ]) {
    const sg = new THREE.Group();
    sg.position.set(cfg.x, cfg.y, cfg.z);
    addMesh(satRockGeo, cliffMat, [0, -0.82, 0], sg, [Math.PI, 0, 0]);
    addMesh(satTopGeo, meadowMat, [0, 0.04, 0], sg);
    addMesh(satPillarGeo, stoneMat, [0, 0.52, 0], sg);
    addMesh(satCapGeo, roofMat, [0, 1.15, 0], sg);
    addMesh(lanternGeo, cyanCrystalMat, [0, 0.72, 0], sg);
    root.add(sg);
    satellites.push({ group: sg, baseY: cfg.y, phase: cfg.phase, speed: cfg.speed });
  }

  // =========================================================================
  // 9. CASCADING MULTI-STREAM WATERFALLS & MIST RINGS
  // =========================================================================
  const waterfalls = [];
  const streamGeo = regGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.62, 6));
  const poolGeo = regGeo(new THREE.CylinderGeometry(0.62, 0.68, 0.14, 8));
  for (const side of [-1, 1]) {
    addMesh(poolGeo, waterMat, [side * 4.55, 0.22, 0.75]);
    for (let k = 0; k < 6; k++) {
      const seg = addMesh(streamGeo, waterMat, [side * (4.95 + k * 0.04), -0.15 - k * 0.62, 0.75]);
      waterfalls.push({ mesh: seg, baseY: -0.15 - k * 0.62, offset: k * 0.3 + (side > 0 ? 1.2 : 0) });
    }
  }

  // =========================================================================
  // 10. DRIFTING LOW-POLY CLOUDS + ANIMATED FIREFLIES + TWILIGHT COSMOS
  // =========================================================================
  const clouds = [];
  const puffGeo = regGeo(new THREE.DodecahedronGeometry(0.75, 1));
  const cloudDefs = [
    { x: -6.4, y: -1.8, z: 3.4, sc: 1.05, phase: 0.2 },
    { x: 6.2, y: -2.2, z: -2.6, sc: 1.15, phase: 2.1 },
    { x: -2.2, y: -3.1, z: -5.4, sc: 0.9, phase: 4.0 },
    { x: 3.6, y: 3.6, z: -5.8, sc: 0.95, phase: 1.3 }
  ];
  for (const cd of cloudDefs) {
    const cg = new THREE.Group();
    cg.position.set(cd.x, cd.y, cd.z);
    cg.scale.setScalar(cd.sc);
    addMesh(puffGeo, cloudMat, [0, 0, 0], cg).scale.set(1.4, 0.65, 0.9);
    addMesh(puffGeo, cloudMat, [-0.85, -0.1, 0.12], cg).scale.set(0.95, 0.55, 0.8);
    addMesh(puffGeo, cloudMat, [0.9, -0.08, -0.1], cg).scale.set(1.05, 0.58, 0.82);
    root.add(cg);
    clouds.push({ group: cg, baseY: cd.y, phase: cd.phase });
  }

  // Animated firefly / stardust particle cloud around the citadel
  const fireflyCount = 64;
  const fireflyPos = new Float32Array(fireflyCount * 3);
  const fireflyBase = [];
  for (let i = 0; i < fireflyCount; i++) {
    const a = i * 2.39996;
    const rad = 2.4 + (i % 7) * 0.72;
    const y = -1.2 + (i % 9) * 0.92;
    fireflyBase.push({ a, rad, y, speed: 0.22 + (i % 5) * 0.08 });
    fireflyPos[i * 3] = Math.cos(a) * rad;
    fireflyPos[i * 3 + 1] = y;
    fireflyPos[i * 3 + 2] = Math.sin(a) * rad;
  }
  const fireflyGeo = regGeo(new THREE.BufferGeometry());
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
  const fireflyMat = regMat(new THREE.PointsMaterial({
    color: 0xd9f99d,
    size: 0.16,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
  root.add(fireflies);

  // Backdrop cosmos: ringed lavender planet + twinkling starfield
  const skyGroup = new THREE.Group();
  scene.add(skyGroup);
  const planetMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xa78bfa,
    emissive: 0x3b2878,
    emissiveIntensity: 0.55,
    roughness: 0.45
  }));
  const planet = addMesh(regGeo(new THREE.IcosahedronGeometry(1.55, 3)), planetMat, [-8.2, 5.4, -12.8], skyGroup);
  const planetRingMat = regMat(new THREE.MeshStandardMaterial({
    color: 0xe9d5ff,
    emissive: 0x6d52c9,
    emissiveIntensity: 0.45,
    roughness: 0.35
  }));
  addMesh(regGeo(new THREE.TorusGeometry(2.6, 0.12, 10, 48)), planetRingMat, [-8.2, 5.4, -12.8], skyGroup, [1.22, 0.34, -0.24]);

  const starGeo = regGeo(new THREE.OctahedronGeometry(0.11, 0));
  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996;
    addMesh(starGeo, winGlowMat, [-15 + (i % 10) * 3.3 + Math.sin(a), 3.1 + (i % 6) * 1.35, -13 - (i % 4) * 2.6], skyGroup);
  }

  return {
    root,
    arcaneGroup,
    crystalCore,
    astrolabeOuter,
    astrolabeInner,
    flags,
    waterfalls,
    satellites,
    debrisChunks,
    clouds,
    fireflies,
    fireflyBase,
    planet,
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of tex.textures) t.dispose();
    }
  };
}

function mountCastleDiorama(container) {
  if (!container) return null;
  if (typeof container.__castleCleanup === 'function') container.__castleCleanup();

  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) return null;

  const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
  const rendererStr = debugExt ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '') : '';
  const isSoftGl = /swiftshader|llvmpipe|software|angle.*swiftshader/i.test(rendererStr);

  const canvas = document.createElement('canvas');
  canvas.className = 'castle3d';
  canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !isSoftGl, powerPreference: 'high-performance' });
  renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 90);

  // Studio environment reflections (skipped in software WebGL for fast capture speed)
  let envRT = null;
  if (!isSoftGl) {
    envRT = createStudioEnvironment(renderer);
    scene.environment = envRT.texture;
  }

  // Rich 4-light cinematic twilight studio rig
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1a2654, 1.45));
  const keyLight = new THREE.DirectionalLight(0xfff1cc, 1.85);
  keyLight.position.set(9, 13, 10);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x5eead4, 1.05);
  rimLight.position.set(-10, 7, -9);
  scene.add(rimLight);
  const warmSanctuary = new THREE.PointLight(0xffcb66, 1.65, 22);
  warmSanctuary.position.set(0, 3.6, 5.2);
  scene.add(warmSanctuary);
  const arcaneAura = new THREE.PointLight(0x7ef2ff, 1.35, 16);
  arcaneAura.position.set(1.8, 7.6, 0.5);
  scene.add(arcaneAura);

  const maxAniso = isSoftGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const built = buildSkyCitadel(scene, maxAniso);

  const ORBIT_RADIUS = 19.8;
  const CAMERA_Y = 6.4;
  const LOOK_TARGET = new THREE.Vector3(-2.85, 2.35, 0);
  const PERIOD_SEC = 34;

  let angle = 0.38;
  let manualAngle = false;
  let disposed = false;
  let visible = true;
  let rafId = 0;
  let timerId = 0;
  let lastMs = performance.now();

  // Gentle interactive pointer parallax
  let ptrTargetX = 0, ptrTargetY = 0;
  let ptrX = 0, ptrY = 0;
  const onPointerMove = e => {
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    ptrTargetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    ptrTargetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };
  const onPointerLeave = () => { ptrTargetX = 0; ptrTargetY = 0; };
  container.addEventListener('pointermove', onPointerMove, { passive: true });
  container.addEventListener('pointerleave', onPointerLeave, { passive: true });

  function resize() {
    const rect = container.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(220, Math.round(rect.height));
    const capW = isSoftGl ? Math.min(w, 720) : w;
    const capH = isSoftGl ? Math.min(h, Math.round(capW * (h / w))) : h;
    renderer.setSize(capW, capH, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const mobileView = w < 720;
    LOOK_TARGET.set(mobileView ? 0 : -2.85, mobileView ? 2.2 : 2.35, 0);
  }
  resize();

  function applyPose(t) {
    ptrX += (ptrTargetX - ptrX) * 0.08;
    ptrY += (ptrTargetY - ptrY) * 0.08;

    built.root.rotation.y = angle + ptrX * 0.14;
    built.root.position.set(2.1, -1.25 + Math.sin(t * 0.85) * 0.11, 0);

    camera.position.set(ptrX * 0.9, CAMERA_Y - ptrY * 0.55, ORBIT_RADIUS);
    camera.lookAt(LOOK_TARGET);

    // Levitating arcane crystal & counter-rotating golden astrolabe rings
    built.crystalCore.rotation.y = t * 1.15;
    built.crystalCore.position.y = Math.sin(t * 2.1) * 0.16;
    built.astrolabeOuter.rotation.z = t * 0.72;
    built.astrolabeOuter.rotation.y = t * 0.45;
    built.astrolabeInner.rotation.x = -t * 0.95;
    built.astrolabeInner.rotation.z = -t * 0.58;

    // Heraldic pennants flutter
    for (const f of built.flags) {
      f.mesh.rotation.y = Math.sin(t * 3.4 + f.phase) * 0.28;
    }

    // Cascading waterfalls
    for (const w of built.waterfalls) {
      const cycle = ((t * 1.45 + w.offset) % 1);
      w.mesh.position.y = w.baseY - cycle * 0.46;
      w.mesh.scale.y = 0.85 + Math.sin(t * 4.2 + w.offset) * 0.18;
    }

    // Bobbing satellite shrine islands & underside rock debris
    for (const sat of built.satellites) {
      sat.group.position.y = sat.baseY + Math.sin(t * sat.speed + sat.phase) * 0.22;
      sat.group.rotation.y = Math.sin(t * 0.4 + sat.phase) * 0.25;
    }
    for (const d of built.debrisChunks) {
      d.mesh.position.y = d.baseY + Math.sin(t * 1.15 + d.phase) * 0.14;
      d.mesh.rotation.y = t * 0.3 + d.phase;
    }

    // Soft drifting clouds
    for (const c of built.clouds) {
      c.group.position.y = c.baseY + Math.sin(t * 0.55 + c.phase) * 0.18;
    }

    // Orbiting fireflies
    const posAttr = built.fireflies.geometry.attributes.position;
    for (let i = 0; i < built.fireflyBase.length; i++) {
      const b = built.fireflyBase[i];
      const ang = b.a + t * b.speed;
      posAttr.setXYZ(
        i,
        Math.cos(ang) * b.rad,
        b.y + Math.sin(t * 1.6 + b.a) * 0.25,
        Math.sin(ang) * b.rad
      );
    }
    posAttr.needsUpdate = true;

    // Gentle planet rotation
    built.planet.rotation.y = t * 0.12;
  }

  function renderFrame(now) {
    if (disposed) return;
    const dtSec = Math.min(0.1, Math.max(0, (now - lastMs) / 1000));
    lastMs = now;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.dataset.motion === 'off';
    if (!manualAngle && !reduceMotion && !document.hidden && visible) {
      angle = (angle + (dtSec * Math.PI * 2) / PERIOD_SEC) % (Math.PI * 2);
    }
    applyPose(now * 0.001);
    renderer.render(scene, camera);
  }

  function scheduleNext() {
    if (disposed) return;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.dataset.motion === 'off';
    if (reduceMotion || document.hidden || !visible || manualAngle) return;
    if (isSoftGl) {
      timerId = setTimeout(() => {
        timerId = 0;
        renderFrame(performance.now());
        scheduleNext();
      }, 260);
    } else {
      rafId = requestAnimationFrame(now => {
        rafId = 0;
        renderFrame(now);
        scheduleNext();
      });
    }
  }

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    if (disposed) return;
    resize();
    renderFrame(performance.now());
  }) : null;
  ro?.observe(container);

  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    visible = Boolean(entries[0]?.isIntersecting);
    if (visible && !disposed) {
      lastMs = performance.now();
      renderFrame(lastMs);
      scheduleNext();
    }
  }) : null;
  io?.observe(container);

  const onVis = () => {
    if (!document.hidden && visible && !disposed) {
      lastMs = performance.now();
      renderFrame(lastMs);
      scheduleNext();
    }
  };
  document.addEventListener('visibilitychange', onVis);

  const mo = new MutationObserver(() => {
    if (!disposed) {
      renderFrame(performance.now());
      scheduleNext();
    }
  });
  mo.observe(document.body, { attributes: true, attributeFilter: ['data-motion', 'data-theme'] });

  renderFrame(performance.now());
  scheduleNext();

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (timerId) clearTimeout(timerId);
    ro?.disconnect();
    io?.disconnect();
    mo.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    container.removeEventListener('pointermove', onPointerMove);
    container.removeEventListener('pointerleave', onPointerLeave);
    if (envRT) envRT.dispose();
    built.dispose();
    renderer.dispose();
    canvas.remove();
    if (window.__castleScene?.container === container) delete window.__castleScene;
  }

  container.__castleCleanup = dispose;
  window.__castleScene = {
    container,
    isWebGL: true,
    setAngle(rad) {
      manualAngle = true;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (timerId) { clearTimeout(timerId); timerId = 0; }
      angle = ((Number(rad) || 0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      renderFrame(performance.now());
    },
    resume() {
      manualAngle = false;
      lastMs = performance.now();
      scheduleNext();
    },
    getAngle() { return angle; }
  };

  return dispose;
}

window.mountCastleDiorama = mountCastleDiorama;
