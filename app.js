const body = document.body;
const canvas = document.querySelector(".webgl");
const memoryPhotoSource = document.getElementById("memoryPhoto");
const replayButton = document.getElementById("replayButton");
const floatingNote = document.getElementById("floatingNote");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const messages = [
  "Bee, I appreciate you more than I say enough.",
  "Your smile and your soft heart stay with me.",
  "Thank you for every memory we have made together.",
];

let messageIndex = 0;

if (replayButton && floatingNote) {
  replayButton.addEventListener("click", () => {
    messageIndex = (messageIndex + 1) % messages.length;
    floatingNote.textContent = messages[messageIndex];
    floatingNote.classList.remove("is-visible");
    void floatingNote.offsetWidth;
    floatingNote.classList.add("is-visible");
  });
}

if (!window.THREE || !canvas || !memoryPhotoSource) {
  setSceneState(false);
} else {
  initThreeScene();
}

function setSceneState(enabled) {
  body.classList.toggle("scene-ready", enabled);
  body.classList.toggle("scene-disabled", !enabled);
}

function initThreeScene() {
  try {
    const scene = new THREE.Scene();
    const particleTexture = createParticleTexture();
    const clock = new THREE.Clock();
    const pointer = { x: 0, y: 0 };
    const layout = { baseY: 0.2 };
    let pulseStrength = 0;

    scene.fog = new THREE.FogExp2(0x140b14, 0.12);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const cameraRig = new THREE.Group();
    const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.25, 8.8);
    cameraRig.add(camera);
    scene.add(cameraRig);

    const ambientLight = new THREE.AmbientLight(0xfff1df, 1.55);
    scene.add(ambientLight);

    const warmLight = new THREE.PointLight(0xff8f72, 35, 20, 2);
    warmLight.position.set(3.4, 2.2, 4.2);
    scene.add(warmLight);

    const mintLight = new THREE.PointLight(0x80e6dc, 26, 24, 2);
    mintLight.position.set(-4.2, 1.6, 1.5);
    scene.add(mintLight);

    const baseGlow = new THREE.PointLight(0xffc77b, 18, 18, 2);
    baseGlow.position.set(0, -3.4, 3.2);
    scene.add(baseGlow);

    const memoryGroup = new THREE.Group();
    scene.add(memoryGroup);

    const ringGroup = new THREE.Group();
    memoryGroup.add(ringGroup);

    const photoWidth = 3.3;
    const photoHeight = 4.4;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(photoWidth + 0.35, photoHeight + 0.35, 0.15),
      new THREE.MeshPhysicalMaterial({
        color: 0x2a1719,
        roughness: 0.45,
        metalness: 0.18,
        clearcoat: 0.85,
        emissive: 0x17090c,
        emissiveIntensity: 0.4,
      })
    );
    frame.position.z = -0.04;
    memoryGroup.add(frame);

    const photo = new THREE.Mesh(
      new THREE.PlaneGeometry(photoWidth, photoHeight),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.58,
        metalness: 0.05,
      })
    );
    photo.position.z = 0.05;
    memoryGroup.add(photo);

    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(photoWidth, photoHeight),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.08,
        metalness: 0,
        transparent: true,
        opacity: 0.12,
        clearcoat: 1,
      })
    );
    glass.position.z = 0.08;
    memoryGroup.add(glass);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.045, 20, 180),
      new THREE.MeshStandardMaterial({
        color: 0xffc77b,
        emissive: 0xff9a79,
        emissiveIntensity: 1.3,
        roughness: 0.3,
        metalness: 0.4,
      })
    );
    ring.rotation.set(0.85, 0.28, 0.15);
    ring.position.z = -0.55;
    ringGroup.add(ring);

    const ringTwo = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.03, 20, 160),
      new THREE.MeshStandardMaterial({
        color: 0x80e6dc,
        emissive: 0x4ed0c1,
        emissiveIntensity: 1.1,
        roughness: 0.28,
        metalness: 0.45,
      })
    );
    ringTwo.rotation.set(1.08, -0.2, 0.34);
    ringTwo.position.z = -0.95;
    ringGroup.add(ringTwo);

    const heart = new THREE.Mesh(
      buildHeartGeometry(),
      new THREE.MeshStandardMaterial({
        color: 0xff8f72,
        emissive: 0xff6a52,
        emissiveIntensity: 1.15,
        roughness: 0.24,
        metalness: 0.28,
      })
    );
    heart.position.set(0, 0.04, -1.2);
    heart.rotation.set(-0.1, 0, Math.PI);
    memoryGroup.add(heart);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture("#ff8f72"),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.72,
      })
    );
    halo.scale.set(8.4, 8.4, 1);
    halo.position.z = -1.7;
    memoryGroup.add(halo);

    const tealHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture("#80e6dc"),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.35,
      })
    );
    tealHalo.scale.set(7.1, 7.1, 1);
    tealHalo.position.set(-0.4, 0.4, -2.1);
    memoryGroup.add(tealHalo);

    const warmDust = createDust({
      count: 180,
      radius: 8.5,
      size: 0.11,
      colorA: new THREE.Color(0xffc77b),
      colorB: new THREE.Color(0xff8f72),
      particleTexture,
    });
    scene.add(warmDust);

    const coolDust = createDust({
      count: 120,
      radius: 9.4,
      size: 0.09,
      colorA: new THREE.Color(0x80e6dc),
      colorB: new THREE.Color(0xffffff),
      particleTexture,
    });
    scene.add(coolDust);

    const blobs = createClubLights();
    blobs.forEach((blob) => scene.add(blob));

    const renderOnce = () => renderer.render(scene, camera);

    const applyPhotoTexture = () => {
      const photoTexture = new THREE.Texture(memoryPhotoSource);
      photoTexture.colorSpace = THREE.SRGBColorSpace;
      photoTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      photoTexture.needsUpdate = true;
      photo.material.map = photoTexture;
      photo.material.needsUpdate = true;
      renderOnce();
    };

    if (memoryPhotoSource.complete) {
      applyPhotoTexture();
    } else {
      memoryPhotoSource.addEventListener("load", applyPhotoTexture, { once: true });
    }

    const updateLayout = () => {
      const isTablet = window.innerWidth < 920;
      const isPhone = window.innerWidth < 640;

      camera.position.z = isPhone ? 11.5 : isTablet ? 10.2 : 8.8;
      camera.position.y = isTablet ? 0.05 : 0.25;

      memoryGroup.position.x = isTablet ? 0 : 1.15;
      layout.baseY = isPhone ? -0.3 : isTablet ? -0.18 : 0.2;
      memoryGroup.position.y = layout.baseY;
      memoryGroup.scale.setScalar(isPhone ? 0.72 : isTablet ? 0.84 : 1);
      renderOnce();
    };

    updateLayout();

    window.addEventListener("pointermove", (event) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    });

    window.addEventListener(
      "touchmove",
      (event) => {
        const touch = event.touches[0];
        if (!touch) {
          return;
        }

        pointer.x = (touch.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(touch.clientY / window.innerHeight) * 2 + 1;
      },
      { passive: true }
    );

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
      renderer.setSize(window.innerWidth, window.innerHeight);
      updateLayout();
    });

    if (replayButton) {
      replayButton.addEventListener("click", () => {
        pulseStrength = 1;

        if (prefersReducedMotion) {
          renderOnce();
        }
      });
    }

    setSceneState(true);

    if (prefersReducedMotion) {
      renderOnce();
      return;
    }

    renderer.setAnimationLoop(() => {
      const elapsed = clock.getElapsedTime();
      const easedX = pointer.x * 0.22;
      const easedY = pointer.y * 0.16;

      cameraRig.rotation.y += ((easedX * 0.6) - cameraRig.rotation.y) * 0.04;
      cameraRig.rotation.x += ((-easedY * 0.35) - cameraRig.rotation.x) * 0.04;

      memoryGroup.rotation.y = Math.sin(elapsed * 0.38) * 0.08 + easedX * 0.12;
      memoryGroup.rotation.x = Math.cos(elapsed * 0.46) * 0.05 + easedY * 0.08;
      memoryGroup.position.y += ((layout.baseY + Math.sin(elapsed * 0.9) * 0.08) - memoryGroup.position.y) * 0.04;

      ringGroup.rotation.z += 0.0035;
      ring.rotation.x += 0.0015;
      ringTwo.rotation.y -= 0.0024;

      heart.rotation.z = Math.PI + Math.sin(elapsed * 0.7) * 0.06;
      heart.rotation.y = Math.sin(elapsed * 0.45) * 0.18;

      const pulse = 1 + Math.sin(elapsed * 1.8) * 0.04 + pulseStrength * 0.14;
      halo.scale.setScalar(8.4 * pulse);
      tealHalo.scale.setScalar(7.1 * (1 + Math.cos(elapsed * 1.5) * 0.025 + pulseStrength * 0.08));

      warmDust.rotation.y += 0.0008;
      warmDust.rotation.x += 0.0002;
      coolDust.rotation.y -= 0.0006;

      blobs.forEach((blob, index) => {
        blob.position.y = blob.userData.baseY + Math.sin(elapsed * (0.8 + index * 0.1) + index) * 0.16;
        blob.material.opacity =
          blob.userData.baseOpacity +
          Math.sin(elapsed * (1.2 + index * 0.15) + index) * 0.05;
      });

      pulseStrength *= 0.93;

      renderer.render(scene, camera);
    });
  } catch (error) {
    console.error("Three.js scene failed to initialize.", error);
    setSceneState(false);
  }
}

function createGlowTexture(color) {
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = 256;
  glowCanvas.height = 256;

  const context = glowCanvas.getContext("2d");
  const gradient = context.createRadialGradient(128, 128, 12, 128, 128, 128);
  gradient.addColorStop(0, `${color}ff`);
  gradient.addColorStop(0.35, `${color}88`);
  gradient.addColorStop(0.72, `${color}20`);
  gradient.addColorStop(1, `${color}00`);

  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(glowCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createParticleTexture() {
  const particleCanvas = document.createElement("canvas");
  particleCanvas.width = 128;
  particleCanvas.height = 128;

  const context = particleCanvas.getContext("2d");
  context.clearRect(0, 0, 128, 128);
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.arc(64, 64, 30, 0, Math.PI * 2);
  context.fill();

  const texture = new THREE.CanvasTexture(particleCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createDust({ count, radius, size, colorA, colorB, particleTexture }) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();

  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const distance = radius * (0.2 + Math.random());
    const height = (Math.random() - 0.5) * 8;
    const spread = (Math.random() - 0.5) * 2.2;
    const mixedColor = colorA.clone().lerp(colorB, Math.random() * 0.7);

    positions[i * 3] = Math.cos(angle) * distance + spread;
    positions[i * 3 + 1] = height;
    positions[i * 3 + 2] = Math.sin(angle) * distance;

    colors[i * 3] = mixedColor.r;
    colors[i * 3 + 1] = mixedColor.g;
    colors[i * 3 + 2] = mixedColor.b;
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size,
      transparent: true,
      opacity: 0.84,
      vertexColors: true,
      map: particleTexture,
      alphaMap: particleTexture,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    })
  );
}

function createClubLights() {
  const entries = [
    { color: 0xff8f72, scale: 2.6, position: [3.8, 2.2, -2.6], opacity: 0.24 },
    { color: 0x80e6dc, scale: 2.1, position: [-4.2, 1.4, -2.2], opacity: 0.18 },
    { color: 0xffc77b, scale: 1.8, position: [0.2, -3.1, -1.8], opacity: 0.16 },
  ];

  return entries.map((entry) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture(`#${new THREE.Color(entry.color).getHexString()}`),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: entry.opacity,
      })
    );

    sprite.scale.set(entry.scale, entry.scale, 1);
    sprite.position.set(...entry.position);
    sprite.userData.baseY = entry.position[1];
    sprite.userData.baseOpacity = entry.opacity;
    return sprite;
  });
}

function buildHeartGeometry() {
  const points = [];

  for (let i = 0; i <= 120; i += 1) {
    const t = (i / 120) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t);

    points.push(new THREE.Vector3(x * 0.12, y * 0.12, Math.sin(t * 3) * 0.12));
  }

  const curve = new THREE.CatmullRomCurve3(points, true);
  return new THREE.TubeGeometry(curve, 220, 0.045, 10, true);
}
