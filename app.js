import * as THREE from "three";
const canvas = document.querySelector("#scene"),
  status = document.querySelector("#status"),
  magic = document.querySelector("#magic"),
  gesture = document.querySelector("#gesture"),
  video = document.querySelector("#video");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
} catch (e) {
  status.textContent = "当前浏览器无法显示 3D 画面，请尝试其他浏览器。";
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setClearColor(0x000000);
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
scene.add(new THREE.AmbientLight(0xffffff, 1.1));
const giftLight = new THREE.DirectionalLight(0xffd7e9, 2.2);
giftLight.position.set(-4, 8, 10);
scene.add(giftLight);
camera.position.set(0, 4.4, 18);
camera.lookAt(0, 4.2, 0);
const group = new THREE.Group();
scene.add(group);
const mobile = matchMedia("(max-width: 700px)").matches,
  n = mobile ? 110000 : 170000,
  pos = new Float32Array(n * 3),
  dest = new Float32Array(n * 3),
  scatter = new Float32Array(n * 3),
  colors = new Float32Array(n * 3),
  sizes = new Float32Array(n),
  edgeWeight = new Float32Array(n),
  visibility = new Float32Array(n);
const rand = (a, b) => a + Math.random() * (b - a);
// Build each tier from individual radial boughs and their smaller side shoots.
for (let i = 0; i < n; i++) {
  const layer = Math.floor(Math.pow(Math.random(), 1.28) * 10);
  // Secondary sprays fill the space between the main boughs with quieter foliage.
  const isFiller = Math.random() < 0.32;
  const h = Math.max(0.01, Math.min(0.95, (layer + 0.34 + (isFiller ? rand(-0.48, 0.48) : 0)) / 10));
  const branchIndex = Math.floor(Math.random() * 20);
  const branchAngle = branchIndex * Math.PI * 2 / 20 + layer * 0.44;
  const extent = 3.45 * Math.pow(1 - h, 0.86) * (0.91 + 0.09 * Math.sin(branchIndex * 7.1 + layer));
  const along = 0.12 + 0.86 * Math.pow(Math.random(), 0.42);
  const isBough = Math.random() < 0.78;
  const twig = isBough ? (Math.floor(Math.random() * 31) - 15) / 15 : rand(-1, 1);
  const shoot = Math.abs(twig) * 0.12 * along;
  const side = twig * 0.15 * (0.35 + 0.65 * along);
  // Keep the inner foliage open and let every bough read as its own strand.
  const forward = Math.min(1, 0.34 + along * 0.66 + shoot * 0.18);
  const branchAngleWithTwig = branchAngle + side * 0.20;
  const leafSpread = isBough ? rand(-0.025, 0.025) : rand(-0.19, 0.19);
  const jitter = isBough ? 0.025 : 0.10;
  const x = extent * (Math.cos(branchAngleWithTwig) * forward - Math.sin(branchAngleWithTwig) * side) - Math.sin(branchAngleWithTwig) * leafSpread + rand(-jitter, jitter);
  const z = extent * (Math.sin(branchAngleWithTwig) * forward + Math.cos(branchAngleWithTwig) * side) + Math.cos(branchAngleWithTwig) * leafSpread + rand(-jitter, jitter);
  const branchRise = (1 - forward) * 0.25 - Math.pow(forward, 1.7) * (0.36 + Math.abs(twig) * 0.26) - shoot * 0.10;
  const scallop = Math.sin(branchIndex * 2.4 + layer * 1.7 + forward * 3.4) * 0.12 * forward;
  const y = Math.min(8.14, h * 8.2 + branchRise + scallop + twig * 0.045 * forward + leafSpread * 0.35 + rand(isBough ? -0.035 : -0.22, isBough ? 0.035 : 0.22));
  const isTrunk = i < n * 0.025;
  if (isTrunk) {
    const trunkHeight = rand(0, 8.0);
    const trunkAngle = rand(0, Math.PI * 2);
    const trunkRadius = Math.sqrt(Math.random()) * 0.26 * (1 - trunkHeight / 13);
    dest.set([Math.cos(trunkAngle) * trunkRadius, trunkHeight, Math.sin(trunkAngle) * trunkRadius], i * 3);
  } else {
    dest.set([x, y, z], i * 3);
  }
  const a = Math.random() * Math.PI * 2;
  const rr = rand(3, 9);
  scatter.set([Math.cos(a) * rr, rand(-0.3, 8), Math.sin(a) * rr], i * 3);
  pos.set([scatter[i * 3], scatter[i * 3 + 1], scatter[i * 3 + 2]], i * 3);
  const highlight = Math.random() < 0.035 + forward * 0.085;
  const brightness = (highlight ? rand(0.88, 0.99) : isBough ? rand(0.60, 0.90) : rand(0.42, 0.70)) * (0.42 + forward * 0.58) * (isFiller ? 0.86 : 1);
  edgeWeight[i] = isTrunk ? 0.20 : 0.08 + 0.92 * Math.min(1, Math.max(0, (forward - 0.25) / 0.75));
  const c = new THREE.Color().setHSL(rand(0.92, 0.985), rand(0.12, 0.38), brightness);
  colors.set([c.r, c.g, c.b], i * 3);
  sizes[i] = (highlight ? rand(1.8, 2.8) : rand(1.15, 2.25)) * (1 - 0.25 * h);
}
const geo = new THREE.BufferGeometry();
geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
geo.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
geo.setAttribute("edgeWeight", new THREE.BufferAttribute(edgeWeight, 1));
geo.setAttribute("visibility", new THREE.BufferAttribute(visibility, 1));
const mat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.NormalBlending,
  vertexColors: true,
  uniforms: { time: { value: 0 } },
  vertexShader: `attribute float size; attribute float visibility; attribute float edgeWeight; uniform float time; varying float vVisibility; varying float vShimmer; varying float vEdge; varying vec3 vColor; void main(){vVisibility=visibility;vEdge=edgeWeight;vColor=color;float seed=fract(sin(dot(position.xyz,vec3(12.9898,78.233,37.719)))*43758.5453);vShimmer=mix(0.78,1.0,0.5+0.5*sin(time*(0.6+seed)+seed*6.283));float sway=.035*sin(time*.8+position.y*2.+atan(position.z,position.x)*3.);vec4 p=modelViewMatrix*vec4(position+vec3(0.,sway,0.),1.);gl_PointSize=size*(30. / -p.z);gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying float vVisibility; varying float vShimmer; varying float vEdge; varying vec3 vColor; void main(){float d=length(gl_PointCoord-.5);float a=1.0-smoothstep(.22,.5,d);gl_FragColor=vec4(vColor,a*.68*vVisibility*vShimmer*vEdge);}`,
});
const tree = new THREE.Points(geo, mat);
group.add(tree);
function points(count, make, color, size) {
  const p = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) p.set(make(i), i * 3);
  let g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  return new THREE.Points(
    g,
    new THREE.PointsMaterial({
      color,
      size,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
}
// Pair each background star with its counterpart so both sides stay balanced.
let starPair;
const stars = points(
  mobile ? 1100 : 2000,
  (i) => {
    if (i % 2 === 0) starPair = [rand(0, 22), rand(-5, 20), rand(-20, 0)];
    return [i % 2 === 0 ? -starPair[0] : starPair[0], starPair[1], starPair[2]];
  },
  0xffdced,
  0.045,
);
scene.add(stars);

// A continuous light strip follows the outer foliage, with its rear hidden.
const ribbonPath = [];
for (let i = 0; i <= 360; i++) {
  const h = i / 360;
  const angle = h * Math.PI * 2 * 5.5;
  const radius = 2.65 * Math.pow(1 - h, 0.9) + 0.05;
  ribbonPath.push(new THREE.Vector3(Math.cos(angle) * radius, h * 8.1 + 0.12, Math.sin(angle) * radius));
}
const ribbonGeometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribbonPath), 720, 0.048, 6, false);
const ribbonCount = ribbonGeometry.index.count;
ribbonGeometry.setDrawRange(0, 0);
const ribbonMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { tint: { value: new THREE.Color(0xfff3c7) }, opacity: { value: 0.96 }, expansion: { value: 0 } },
  vertexShader: `
    varying float vFacing;
    uniform float expansion;
    void main() {
      vec3 center = (modelMatrix * vec4(0., position.y, 0., 1.)).xyz;
      vec3 outward = normalize(mat3(modelMatrix) * vec3(position.x, 0., position.z));
      vec3 towardCamera = normalize(cameraPosition - center);
      vFacing = smoothstep(-0.08, 0.28, dot(outward, towardCamera));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * expansion, 1.);
    }`,
  fragmentShader: `
    uniform vec3 tint;
    uniform float opacity;
    varying float vFacing;
    void main() {
      gl_FragColor = vec4(tint, opacity * vFacing);
      #include <colorspace_fragment>
    }`,
});
const ribbon = new THREE.Mesh(ribbonGeometry, ribbonMaterial);
ribbon.renderOrder = 4;
group.add(ribbon);
// Reuse the strip geometry for a restrained warm halo, without changing the tree.
const ribbonHalos = [
  { expansion: 0.05, opacity: 0.18 },
  { expansion: 0.12, opacity: 0.09 },
  { expansion: 0.21, opacity: 0.035 },
].map(({ expansion, opacity }) => {
  const material = ribbonMaterial.clone();
  material.blending = THREE.AdditiveBlending;
  material.uniforms.tint.value.set(0xffb861);
  material.uniforms.expansion.value = expansion;
  material.uniforms.opacity.value = opacity;
  const halo = new THREE.Mesh(ribbonGeometry, material);
  halo.renderOrder = 3;
  group.add(halo);
  return { material, opacity };
});
const trailGeometry = new THREE.BufferGeometry();
const trailPositions = new Float32Array(360 * 3);
const trailFade = new Float32Array(360);
for (let i = 0; i < 360; i++) trailFade[i] = Math.pow(i / 359, 1.8);
trailGeometry.setAttribute("position", new THREE.BufferAttribute(trailPositions, 3));
trailGeometry.setAttribute("fade", new THREE.BufferAttribute(trailFade, 1));
trailGeometry.setDrawRange(0, 0);
const trailMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { tint: { value: new THREE.Color(0xf9c3e0) }, opacity: { value: 0.8 } },
  vertexShader: `attribute float fade; varying float vFade; void main(){vFade=fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform vec3 tint; uniform float opacity; varying float vFade; void main(){gl_FragColor=vec4(tint,opacity*vFade);}`
});
const trail = new THREE.Line(trailGeometry, trailMaterial);
group.add(trail);
const trailHalo = new THREE.Points(trailGeometry, new THREE.PointsMaterial({color: 0xffb9df, size: 0.19, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false}));
group.add(trailHalo);
// Fine sparks give the moving light a soft, granular body and a fading tail.
const dustCount = mobile ? 1800 : 2800;
const dustPositions = new Float32Array(dustCount * 3);
const dustOffsets = new Float32Array(dustCount * 3);
const dustFade = new Float32Array(dustCount);
for (let i = 0; i < dustCount; i++) {
  dustOffsets.set([rand(-1, 1), rand(-1, 1), rand(-1, 1)], i * 3);
  dustFade[i] = Math.pow((i % 360) / 359, 1.6) * rand(0.3, 1);
}
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
dustGeometry.setAttribute('fade', new THREE.BufferAttribute(dustFade, 1));
const dustMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { tint: { value: new THREE.Color(0xf9c3e0) } },
  vertexShader: `attribute float fade; varying float vFade; void main(){vFade=fade;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=1.5*(24. / -p.z);gl_Position=projectionMatrix*p;}`,
  fragmentShader: `uniform vec3 tint; varying float vFade; void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,(1.-smoothstep(.05,.5,d))*vFade*.5);}`
});
const lightDust = new THREE.Points(dustGeometry, dustMaterial);
lightDust.visible = false;
group.add(lightDust);
// A full-screen burst disperses from the moving light, then gathers into foliage.
const burstCount = mobile ? 18000 : 28000;
const burstPositions = new Float32Array(burstCount * 3);
const burstSeeds = new Float32Array(burstCount * 3);
for (let i = 0; i < burstCount; i++) {
  const direction = rand(0, Math.PI * 2);
  const distance = Math.sqrt(Math.random()) * 2.1;
  burstSeeds[i * 3] = Math.cos(direction) * distance;
  burstSeeds[i * 3 + 1] = Math.sin(direction) * distance;
  burstSeeds[i * 3 + 2] = rand(-1, 1);
}
const burstGeometry = new THREE.BufferGeometry();
burstGeometry.setAttribute("position", new THREE.BufferAttribute(burstPositions, 3));
const burstTextureCanvas = document.createElement("canvas");
burstTextureCanvas.width = burstTextureCanvas.height = 32;
const burstTextureContext = burstTextureCanvas.getContext("2d");
const burstGradient = burstTextureContext.createRadialGradient(16, 16, 0, 16, 16, 16);
burstGradient.addColorStop(0, "rgba(255,255,255,1)");
burstGradient.addColorStop(0.45, "rgba(255,255,255,0.8)");
burstGradient.addColorStop(1, "rgba(255,255,255,0)");
burstTextureContext.fillStyle = burstGradient;
burstTextureContext.fillRect(0, 0, 32, 32);
const burstTexture = new THREE.CanvasTexture(burstTextureCanvas);
const burstMaterial = new THREE.PointsMaterial({color: 0xffc9e4, map: burstTexture, size: 0.085, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending});
const burst = new THREE.Points(burstGeometry, burstMaterial);
burst.visible = false;
group.add(burst);
const spark = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial({color: 0xffeaf5}));
group.add(spark);
const gift = new THREE.Group();
const boxMaterial = new THREE.MeshStandardMaterial({color: 0xc8c3c9, roughness: 0.62, metalness: 0.13});
const lidMaterial = new THREE.MeshStandardMaterial({color: 0xebe5e8, roughness: 0.55, metalness: 0.1});
const satin = new THREE.MeshStandardMaterial({color: 0xe798b4, roughness: 0.4, metalness: 0.12});
const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.56), boxMaterial);
const lid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.62), lidMaterial);
lid.position.y = 0.255;
const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.57), satin);
const crossBand = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.44, 0.08), satin);
const lidBandA = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.625), satin);
const lidBandB = new THREE.Mesh(new THREE.BoxGeometry(0.625, 0.012, 0.09), satin);
lidBandA.position.y = lidBandB.position.y = 0.052;
lid.add(lidBandA, lidBandB);
const bow = new THREE.Group();
for (const side of [-1, 1]) {
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(side * 0.1, 0.1, 0),
    new THREE.Vector3(side * 0.23, 0.14, 0),
    new THREE.Vector3(side * 0.24, 0.06, 0),
    new THREE.Vector3(side * 0.12, 0.005, 0),
    new THREE.Vector3(0, 0, 0),
  ]);
  const loop = new THREE.Mesh(new THREE.TubeGeometry(path, 32, 0.022, 8, false), satin);
  bow.add(loop);
}
bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), satin));
bow.position.y = 0.31;
gift.add(box, lid, band, crossBand, bow);
gift.position.y = 4.0;
gift.rotation.y = -0.38;
gift.rotation.x = -0.1;
gift.scale.setScalar(1.7);
group.add(gift);

// Bright fine particles trace the contour; a dimmer sparse core preserves depth.
const heartCount = 1900;
const heartPositions = new Float32Array(heartCount * 3);
const heartColors = new Float32Array(heartCount * 3);
for (let i = 0; i < heartCount; i++) {
  const outline = i < 1150;
  const angle = outline ? (i / 1150) * Math.PI * 2 : rand(0, Math.PI * 2);
  const fill = outline ? 1 : Math.sqrt(Math.random()) * 0.95;
  const x = Math.pow(Math.sin(angle), 3) * 0.43 * fill;
  const y = (13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle) + 2.5) / 17 * 0.43 * fill;
  const dust = outline ? 0.008 : 0.012;
  heartPositions.set([x + rand(-dust, dust), y + rand(-dust, dust), rand(-0.045, 0.045)], i * 3);
  const light = outline ? rand(0.72, 1) : rand(0.25, 0.5);
  heartColors.set([light, light, light], i * 3);
}
const heartGeometry = new THREE.BufferGeometry();
heartGeometry.setAttribute('position', new THREE.BufferAttribute(heartPositions, 3));
heartGeometry.setAttribute('color', new THREE.BufferAttribute(heartColors, 3));
const top = new THREE.Points(heartGeometry, new THREE.PointsMaterial({
  color: 0xf3b5d4, vertexColors: true, size: 0.023, transparent: true, opacity: 0.85, depthWrite: false,
}));
top.position.set(0, 8.7, 0);
group.add(top);
// Small ornaments sit on different boughs and rotate with the tree.
const ornaments = [];
const ornamentMaterials = [
  new THREE.MeshStandardMaterial({ color: 0xb52235, metalness: 0.48, roughness: 0.3 }),
  new THREE.MeshStandardMaterial({ color: 0xd2a45f, metalness: 0.58, roughness: 0.32 }),
];
const ballGeometry = new THREE.SphereGeometry(0.095, 12, 8);
const bellGeometry = new THREE.CylinderGeometry(0.04, 0.085, 0.13, 10);
for (let tier = 0; tier < 7; tier++) {
  const height = 1.0 + tier * 0.94;
  const radius = 2.6 * Math.pow(1 - height / 8.4, 0.9);
  const count = tier < 4 ? 5 : 4;
  for (let j = 0; j < count; j++) {
    const angle = j * Math.PI * 2 / count + tier * 1.2;
    const isBell = (tier + j) % 6 === 0;
    const ornament = new THREE.Mesh(isBell ? bellGeometry : ballGeometry, ornamentMaterials[(tier + j) % 2]);
    ornament.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    ornament.visible = false;
    group.add(ornament);
    ornaments.push(ornament);
  }
}
// A few small pinecones and bells sit between the brighter light-strip turns.
const pineMaterial = new THREE.MeshStandardMaterial({ color: 0x765037, roughness: 0.85 });
const pineScaleMaterial = new THREE.MeshStandardMaterial({ color: 0xa67b59, roughness: 0.8 });
const pineBodyGeometry = new THREE.SphereGeometry(0.075, 10, 8);
const pineScaleGeometry = new THREE.TorusGeometry(0.064, 0.007, 5, 12);
const bellClapperGeometry = new THREE.SphereGeometry(0.025, 8, 6);
for (let tier = 0; tier < 5; tier++) {
  const height = 1.42 + tier * 1.12;
  const radius = 2.42 * Math.pow(1 - height / 8.4, 0.9);
  const stripAngle = (height - 0.12) / 8.1 * Math.PI * 11;
  for (let j = 0; j < 2; j++) {
    let angle = tier * 1.73 + j * Math.PI + 0.6;
    const difference = Math.atan2(Math.sin(angle - stripAngle), Math.cos(angle - stripAngle));
    if (Math.abs(difference) < 0.45) angle += difference < 0 ? -0.55 : 0.55;
    const ornament = new THREE.Group();
    if ((tier + j) % 2 === 0) {
      const body = new THREE.Mesh(pineBodyGeometry, pineMaterial);
      body.scale.set(0.85, 1.45, 0.85);
      ornament.add(body);
      for (const y of [-0.045, 0, 0.045]) {
        const scale = new THREE.Mesh(pineScaleGeometry, pineScaleMaterial);
        scale.rotation.x = Math.PI / 2;
        scale.position.y = y;
        scale.scale.setScalar(y === 0 ? 1 : 0.78);
        ornament.add(scale);
      }
      ornament.rotation.z = 0.18;
    } else {
      const bell = new THREE.Mesh(bellGeometry, ornamentMaterials[1]);
      const clapper = new THREE.Mesh(bellClapperGeometry, ornamentMaterials[1]);
      clapper.position.y = -0.075;
      ornament.add(bell, clapper);
      ornament.rotation.z = -0.12;
    }
    ornament.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    ornament.visible = false;
    group.add(ornament);
    ornaments.push(ornament);
  }
}
const glow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: (() => {
      let c = document.createElement("canvas");
      c.width = c.height = 128;
      let q = c.getContext("2d"),
        g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,229,195,.5)");
      g.addColorStop(0.1, "rgba(244,190,133,.25)");
      g.addColorStop(1, "rgba(232,163,152,0)");
      q.fillStyle = g;
      q.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
);
glow.position.y = 8.7;
glow.material.color.set(0xf7b7d8);
glow.scale.set(0.7, 0.7, 1);
group.add(glow);
const sparkGlow = new THREE.Sprite(glow.material.clone());
sparkGlow.material.color.set(0xffc5e6);
sparkGlow.scale.set(1.8, 1.8, 1);
group.add(sparkGlow);
const burstFlash = new THREE.Sprite(glow.material.clone());
burstFlash.material.color.set(0xffb9dd);
burstFlash.scale.set(6, 6, 1);
burstFlash.visible = false;
group.add(burstFlash);
let scattered = false,
  amount = 0,
  rotation = 0,
  drag = false,
  lastX = 0,
  entranceProgress = 0,
  entranceMode = "spiral",
  entranceTurns = rand(4.6, 6.4);
const colorInput = document.querySelector("#color"),
  entranceSelect = document.querySelector("#entrance");
entranceSelect.value = "spiral";
const recipientInput = document.querySelector("#recipient");
const backgroundMusic = document.querySelector("#background-music");
const musicButton = document.querySelector("#music");
let musicAttempted = false;
let musicEnabled = true;
backgroundMusic.volume = 0.45;
musicButton.setAttribute("aria-pressed", "true");
async function playMusic() {
  if (!musicEnabled) return;
  try {
    await backgroundMusic.play();
    musicButton.textContent = "♫ 关闭音乐";
    musicButton.setAttribute("aria-pressed", "true");
  } catch (_) {
    // Browsers may block autoplay until the first user gesture. Keep the
    // default enabled state and let the same button start it when tapped.
    musicButton.textContent = "♫ 开启音乐";
    musicButton.setAttribute("aria-pressed", "false");
  }
}
musicButton.addEventListener("click", () => {
  if (!backgroundMusic.paused) {
    musicEnabled = false;
    backgroundMusic.pause();
    musicButton.textContent = "♫ 开启音乐";
  } else {
    musicEnabled = true;
    playMusic();
  }
});
try {
  recipientInput.value = localStorage.getItem("christmas-recipient") || "亲爱的你";
  recipientInput.addEventListener("input", () => localStorage.setItem("christmas-recipient", recipientInput.value));
} catch (_) {
  // Editing remains available if browser storage is disabled.
}
const originalColors = colors.slice();
colorInput.addEventListener("input", () => {
  let tint = new THREE.Color(colorInput.value),
    base = new THREE.Color("#f2abc9");
  top.material.color.copy(tint).lerp(new THREE.Color("#fff1f7"), 0.35);
  glow.material.color.copy(tint).lerp(new THREE.Color("#fff1f7"), 0.25);
  trail.material.uniforms.tint.value.copy(tint).lerp(new THREE.Color("#ffffff"), 0.35);
  dustMaterial.uniforms.tint.value.copy(tint).lerp(new THREE.Color("#ffffff"), 0.35);
  for (let i = 0; i < n; i++) {
    colors[i * 3] = Math.min(1, (originalColors[i * 3] * tint.r) / base.r);
    colors[i * 3 + 1] = Math.min(
      1,
      (originalColors[i * 3 + 1] * tint.g) / base.g,
    );
    colors[i * 3 + 2] = Math.min(
      1,
      (originalColors[i * 3 + 2] * tint.b) / base.b,
    );
  }
  geo.attributes.color.needsUpdate = true;
});
function replay() {
  backgroundMusic.pause();
  backgroundMusic.currentTime = 0;
  musicAttempted = false;
  musicButton.textContent = musicEnabled ? "♫ 关闭音乐" : "♫ 开启音乐";
  musicButton.setAttribute("aria-pressed", String(musicEnabled));
  entranceMode = entranceSelect.value;
  entranceTurns = rand(4.6, 6.4);
  entranceProgress = 0;
  scattered = false;
  amount = 0;
  document.body.classList.add("intro-playing");
  magic.textContent = "✦ 散落星光";
}
document.querySelector("#replay").onclick = replay;
entranceSelect.onchange = replay;
magic.onclick = () => {
  scattered = !scattered;
  magic.textContent = scattered ? "✦ 点亮圣诞树" : "✦ 散落星光";
};
canvas.addEventListener("pointerdown", (e) => {
  drag = true;
  lastX = e.clientX;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (drag) {
    rotation += (e.clientX - lastX) * 0.008;
    lastX = e.clientX;
  }
});
canvas.addEventListener("pointerup", () => (drag = false));
canvas.addEventListener("pointercancel", () => (drag = false));
function resize() {
  const w = Math.max(1, Math.round(innerWidth)),
    h = Math.max(1, Math.round(innerHeight)),
    aspect = w / h,
    portrait = aspect < 0.82;
  renderer.setSize(w, h, false);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  camera.aspect = aspect;
  camera.position.x = 0;
  camera.position.z = portrait ? (h <= 680 ? 32 : 26) : aspect < 1.15 ? 21 : 18;
  camera.position.y = portrait ? (h <= 680 ? 4.8 : 4.65) : 4.4;
  group.position.set(0, 0, 0);
  camera.lookAt(0, 4.2, 0);
  camera.updateProjectionMatrix();
}
let resizeFrame = 0;
function scheduleResize() {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(resize);
}
addEventListener("resize", scheduleResize);
addEventListener("orientationchange", scheduleResize);
visualViewport?.addEventListener("resize", scheduleResize);
resize();
let stream = null,
  hand = null,
  lastVideo = -1,
  detecting = false,
  wasOpen = null,
  candidateGesture = null,
  candidateFrames = 0,
  lastDetection = 0;
async function stop() {
  detecting = false;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  hand?.close();
  hand = null;
  wasOpen = null;
  candidateGesture = null;
  candidateFrames = 0;
  gesture.classList.remove("active");
  gesture.textContent = "✋ 开启手势";
  status.textContent = "";
}
gesture.onclick = async () => {
  if (stream) {
    await stop();
    return;
  }
  gesture.disabled = true;
  status.textContent = "正在加载手势识别…";
  try {
    const { FilesetResolver, HandLandmarker } =
      await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/+esm");
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm",
    );
    hand = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
      },
      runningMode: "VIDEO",
      numHands: 1,
    });
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });
    video.srcObject = stream;
    await video.play();
    detecting = true;
    gesture.classList.add("active");
    gesture.textContent = "关闭手势";
    status.textContent = "张开手掌散开 · 握拳聚合";
  } catch (e) {
    await stop();
    if (!window.isSecureContext) {
      status.textContent = "手势需要通过 HTTPS 网页打开。";
    } else if (e.name === "NotAllowedError" || e.name === "PermissionDeniedError") {
      status.textContent = "摄像头权限未开启，请在浏览器设置中允许后重试。";
    } else if (e.name === "NotFoundError" || e.name === "DevicesNotFoundError") {
      status.textContent = "没有找到可用摄像头，请连接摄像头后重试。";
    } else if (e.name === "NotReadableError") {
      status.textContent = "摄像头暂时无法使用，请检查是否被其他应用占用。";
    } else {
      status.textContent = "手势识别加载失败，请检查网络后重试。";
    }
  } finally {
    gesture.disabled = false;
  }
};
function track() {
  if (
    !detecting ||
    !hand ||
    video.readyState < 2 ||
    video.currentTime === lastVideo ||
    performance.now() - lastDetection < 66
  )
    return;
  lastVideo = video.currentTime;
  lastDetection = performance.now();
  try {
    let result = hand.detectForVideo(video, performance.now());
    let l = result.landmarks?.[0];
    if (!l) return;
    let wrist = l[0],
      palm = Math.hypot(l[9].x - wrist.x, l[9].y - wrist.y),
      extended = [8, 12, 16, 20].filter(
        (i) => Math.hypot(l[i].x - wrist.x, l[i].y - wrist.y) > palm * 1.55,
      ).length;
    let open = extended >= 3,
      closed = extended <= 1;
    const nextGesture = open ? "open" : closed ? "closed" : null;
    if (nextGesture !== candidateGesture) {
      candidateGesture = nextGesture;
      candidateFrames = 0;
    }
    candidateFrames++;
    if (nextGesture && candidateFrames >= 3 && open !== wasOpen) {
      scattered = open;
      wasOpen = open;
      magic.textContent = scattered ? "✦ 点亮圣诞树" : "✦ 散落星光";
    }
    rotation += (0.5 - l[9].x) * 0.015;
  } catch (e) {
    stop();
    status.textContent = "手势识别中断，请重新开启";
  }
}
let previousFrame = performance.now();
let lastRenderedProgress = -1;
let lastRenderedAmount = -1;
function frame(now) {
  requestAnimationFrame(frame);
  amount += (Number(scattered) - amount) * 0.025;
  const dt = Math.min((now - previousFrame) / 1000, 0.05);
  previousFrame = now;
  entranceProgress = Math.min(1, entranceProgress + dt / 13);
  if (entranceProgress >= 0.43 && !musicAttempted) {
    musicAttempted = true;
    playMusic();
  }
  document.body.classList.toggle("intro-playing", entranceProgress < 1);
  const atmosphere = Math.max(0, Math.min(1, (entranceProgress - 0.82) / 0.18));
  stars.material.opacity = 0.8 * atmosphere;
  let ease = 1 - Math.pow(1 - entranceProgress, 3);
  const cinematic = entranceMode === "spiral";
  const meteor = entranceMode === "bloom";
  const growth = cinematic || meteor ? Math.max(0, Math.min(1, (entranceProgress - 0.43) / 0.38)) : entranceProgress;
  const draw = Math.max(0, Math.min(1, (entranceProgress - (cinematic ? 0.10 : 0)) / (cinematic ? 0.21 : 0.27)));
  for (let k = 0; k < 360; k++) {
    const t = k / 359 * draw;
    const angle = t * Math.PI * (meteor ? 7 : entranceTurns);
    const radius = 5.0 * (1 - t) * (1 - Math.exp(-t * 14));
    if (meteor && t < 0.22) {
      const u = t / 0.22;
      trailPositions.set([-7 * (1 - u), 9.0 - 7.8 * u, 0], k * 3);
    } else {
      const u = meteor ? (t - 0.22) / 0.78 : t;
      const turn = meteor ? u * Math.PI * 7 : angle;
      const r = meteor ? 3.1 * (1 - u) * (1 - Math.exp(-u * 14)) : radius;
      const y = cinematic ? 4.25 - 3.5 * Math.sin(Math.PI * u) + 4.1 * u : 0.48 + u * 7.9;
      trailPositions.set([Math.cos(turn) * r, y, Math.sin(turn) * r], k * 3);
    }
  }
  trailGeometry.attributes.position.needsUpdate = true;
  const burstStart = cinematic ? 0.31 : 0.37;
  trailGeometry.setDrawRange(0, (cinematic || meteor) && draw > 0 && entranceProgress < burstStart + 0.04 ? 360 : 0);
  trailMaterial.uniforms.opacity.value = cinematic || meteor ? Math.max(0, Math.min(0.8, (burstStart + 0.04 - entranceProgress) * 8)) : 0;
  spark.visible = (cinematic || meteor) && entranceProgress >= (cinematic ? 0.10 : 0) && entranceProgress < burstStart;
  trailHalo.visible = spark.visible;
  lightDust.visible = spark.visible;
  if (lightDust.visible) {
    for (let i = 0; i < dustCount; i++) {
      const j = i * 3;
      const trailIndex = (i % 360) * 3;
      const width = 0.07 + 0.13 * (1 - (i % 360) / 359);
      dustPositions[j] = trailPositions[trailIndex] + dustOffsets[j] * width;
      dustPositions[j + 1] = trailPositions[trailIndex + 1] + dustOffsets[j + 1] * width;
      dustPositions[j + 2] = trailPositions[trailIndex + 2] + dustOffsets[j + 2] * width;
    }
    dustGeometry.attributes.position.needsUpdate = true;
  }
  spark.position.fromArray(trailPositions, 359 * 3);
  sparkGlow.visible = spark.visible;
  sparkGlow.position.copy(spark.position);
  const burstPhase = (entranceProgress - burstStart) / 0.31;
  burst.visible = (cinematic || meteor) && burstPhase > 0 && burstPhase < 1;
  burstFlash.visible = burst.visible && burstPhase < 0.23;
  burstFlash.position.copy(spark.position);
  burstFlash.material.opacity = burstFlash.visible ? Math.sin(Math.PI * burstPhase / 0.23) * 0.8 : 0;
  if (burst.visible) {
    const spread = 1 - Math.pow(1 - Math.min(1, burstPhase * 3.2), 3);
    const gather = Math.max(0, Math.min(1, (burstPhase - 0.32) / 0.68));
    const smoothGather = gather * gather * (3 - 2 * gather);
    const fade = Math.min(1, burstPhase * 10) * Math.min(1, (1 - burstPhase) * 4);
    const viewHeight = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const viewWidth = viewHeight * camera.aspect;
    burstMaterial.opacity = 0.9 * fade;
    for (let i = 0; i < burstCount; i++) {
      const j = i * 3;
      const target = (i % n) * 3;
      const startX = spark.position.x + burstSeeds[j] * viewWidth * 0.75 * spread;
      const startY = spark.position.y + burstSeeds[j + 1] * viewHeight * 0.85 * spread;
      const startZ = spark.position.z + burstSeeds[j + 2] * 3 * spread;
      burstPositions[j] = startX * (1 - smoothGather) + dest[target] * smoothGather;
      burstPositions[j + 1] = startY * (1 - smoothGather) + dest[target + 1] * smoothGather;
      burstPositions[j + 2] = startZ * (1 - smoothGather) + dest[target + 2] * smoothGather;
    }
    burstGeometry.attributes.position.needsUpdate = true;
  }
  gift.visible = cinematic && entranceProgress < 0.15;
  const giftExit = Math.max(0, Math.min(1, (entranceProgress - 0.11) / 0.04));
  gift.scale.setScalar(1.7 * (1 - giftExit));
  const giftOpen = Math.max(0, Math.min(1, (entranceProgress - 0.045) / 0.075));
  lid.position.y = 0.255 + giftOpen * 0.32;
  bow.position.y = 0.31 + giftOpen * 0.32;
  top.visible = entranceProgress > 0.80 && amount < 0.8;
  for (const ornament of ornaments) {
    const facing = -ornament.position.x * Math.sin(group.rotation.y) + ornament.position.z * Math.cos(group.rotation.y);
    ornament.visible = entranceProgress >= 1 && amount < 0.12 && facing > 0.12;
  }
  glow.visible = top.visible;
  ribbonGeometry.setDrawRange(0, Math.floor(ribbonCount * Math.max(0, Math.min(1, (entranceProgress - 0.62) / 0.22)) / 3) * 3);
  ribbonMaterial.uniforms.opacity.value = 0.96 * (1 - amount);
  for (const halo of ribbonHalos) halo.material.uniforms.opacity.value = halo.opacity * (1 - amount);

  const targetAmount = Number(scattered);
  if (Math.abs(amount - targetAmount) < 0.001) amount = targetAmount;
  const particlesChanged = entranceProgress !== lastRenderedProgress || amount !== lastRenderedAmount;
  if (particlesChanged) for (let i = 0; i < n; i++) {
    let j = i * 3,
      x = dest[j],
      y = dest[j + 1],
      z = dest[j + 2];
    let sx, sy, sz;
    if (entranceMode === "spiral") {
      let phase = Math.max(0, Math.min(1, (growth * 1.5 - (y / 8.2) * 0.65)));
      let settled = phase * phase * (3 - 2 * phase);
      let turn = (1 - settled) * Math.PI * (2.0 + (i % 37) / 50),
        scale = 1 + (1 - settled) * (1.5 + (i % 19) / 25);
      sx = (x * Math.cos(turn) - z * Math.sin(turn)) * scale;
      sz = (x * Math.sin(turn) + z * Math.cos(turn)) * scale;
      sy = y + (1 - settled) * (1.8 + Math.sin(i) * 0.8);
    } else if (entranceMode === "rain") {
      sx = x + (1 - ease) * Math.sin(i * 2) * 1.5;
      sy = y + (1 - ease) * (6 + (i % 97) / 20);
      sz = z;
    } else {
      const phase = Math.max(0, Math.min(1, growth * 1.5 - y / 8.2 * 0.55));
      const settled = phase * phase * (3 - 2 * phase);
      const turn = (1 - settled) * Math.PI * (1.4 + (i % 31) / 50);
      const scale = 1 + (1 - settled) * 1.7;
      sx = (x * Math.cos(turn) - z * Math.sin(turn)) * scale;
      sz = (x * Math.sin(turn) + z * Math.cos(turn)) * scale;
      sy = y + (1 - settled) * Math.sin(i * 1.7);
    }
    visibility[i] = cinematic || meteor ? Math.max(0, Math.min(1, (growth * 1.5 - y / 8.2 * 0.65) * 5)) : ease;
    pos[j] = sx * (1 - amount) + scatter[j] * amount;
    pos[j + 1] = sy * (1 - amount) + scatter[j + 1] * amount;
    pos[j + 2] = sz * (1 - amount) + scatter[j + 2] * amount;
  }
  if (particlesChanged) {
    geo.attributes.position.needsUpdate = true;
    geo.attributes.visibility.needsUpdate = true;
    lastRenderedProgress = entranceProgress;
    lastRenderedAmount = amount;
  }
  rotation += dt * 0.10;
  group.rotation.y += (rotation - group.rotation.y) * Math.min(1, dt * 5);
  top.rotation.y += dt * 0.5;
  glow.material.opacity = 0.65 + 0.25 * Math.sin(now * 0.002);
  mat.uniforms.time.value = now * 0.001;
  track();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
