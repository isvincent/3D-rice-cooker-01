'use strict';
/* 經典電鍋立體拆解與原理互動實驗室：主程式 */
// ============================================================================
// 1. GLOBAL STATE & DATA DEFINITIONS
// ============================================================================
const APP = {
  explodeFactor: 0,
  targetExplode: 0,
  isXRay: false,
  showLabels: true,
  soundEnabled: true,
  voiceEnabled: false,
  autoRotate: false,
  shellColor: 'red',
  selectedPartId: null,
  // Simulation State
  sim: {
    stage: 1, // 1:Idle, 2:Boiling, 3:DryOut, 4:Snap, 5:Warm
    running: false,
    speed: 1,
    waterCups: 1.0,
    maxWaterMl: 180,
    waterMl: 180,
    outerTemp: 25,
    innerTemp: 25,
    power: 0,
    cookLed: false,
    warmLed: false,
    leverDown: false,
    bimetalBend: 0, // 0 to 1
    riceExpand: 0,  // 0 to 1
    progress: 0,    // 0 to 100
    historyOuter: Array(60).fill(25),
    historyInner: Array(60).fill(25),
    historyPower: Array(60).fill(0),
    sampleTimer: 0,
    snapTimer: 0
  }
};

const SHELL_COLORS = {
  red: { hex: 0xc81e1e, name: '經典大紅' },
  green: { hex: 0x15803d, name: '大同綠' },
  silver: { hex: 0xcbd5e1, name: '不鏽鋼銀' }
};

// 10 Independent Rice Cooker Parts
const PARTS_DATA = [
  {
    id: 'outerLid', num: 1, name: '外鍋蓋（含隔熱提把與微縫蒸汽口）',
    material: '304 不鏽鋼穹頂・耐熱電木提把',
    explodeY: 3.1,
    desc: '穹頂式設計可讓凝結水珠順著蓋緣滑回外鍋，不會直接滴入飯中。加熱沸騰時，多餘水蒸氣會由鍋蓋微縫自然洩壓排出。'
  },
  {
    id: 'innerLid', num: 2, name: '內鍋蓋',
    material: '304 食品級拉絲不鏽鋼',
    explodeY: 2.35,
    desc: '覆蓋於內鍋上方，防止外鍋高溫水蒸氣凝結後滴入米飯或料理中，維持米飯乾爽 Q 彈與蒸蛋表面平滑。'
  },
  {
    id: 'innerPot', num: 3, name: '不鏽鋼內鍋（含白米／米飯）',
    material: '304 食品級不鏽鋼（無塗層）',
    explodeY: 1.55,
    desc: '盛裝白米與內鍋水，透過外鍋水蒸氣進行 360° 均勻間接加熱。無化學不沾塗層，耐用安全且好清洗。'
  },
  {
    id: 'steamRack', num: 4, name: '不鏽鋼蒸架／鍋底墊片',
    material: '304 不鏽鋼沖孔墊片',
    explodeY: 0.75,
    desc: '放置於外鍋底部墊高內鍋，讓沸騰水蒸氣能順暢在內鍋底部對流循環，避免內鍋直接貼死電熱盤導致受熱不均。'
  },
  {
    id: 'outerPot', num: 5, name: '鋁合金外鍋（儲水槽）',
    material: '高導熱鋁合金一體成型',
    explodeY: 0.15,
    desc: '盛裝「外鍋水」的核心腔體。鋁合金導熱極快，將底部電熱盤熱能迅速傳遞給水，利用水的沸點鎖定 100°C 穩定蒸煮。'
  },
  {
    id: 'outerShell', num: 6, name: '隔熱外殼與雙耳提把',
    material: '烤漆鋼板・防燙電木雙耳',
    explodeY: -0.35,
    desc: '包覆外鍋並形成空氣隔熱層，減少熱能散失並防止燙傷。兩側配有經典耐熱電木提把，方便端取移動。'
  },
  {
    id: 'mainHeater', num: 7, name: '環形主電熱盤（約 800W）',
    material: '鑄鋁包覆鎳鉻合金電熱管',
    explodeY: -1.1,
    desc: '緊貼外鍋底部的核心熱源，功率約 800W。通電時迅速發熱，將外鍋水加熱至沸騰產生大量蒸汽。'
  },
  {
    id: 'bimetalSwitch', num: 8, name: '雙金屬片溫控開關組（核心機構）',
    material: '高膨脹黃銅＋低膨脹恆範鋼（Invar）',
    explodeY: -1.85,
    desc: '電鍋最精妙的純機械自動控制核心！由兩種熱膨脹係數不同的金屬貼合而成。外鍋水燒乾、溫度飆破 140°C 時劇烈彎曲，頂開連桿發出「啪！」聲彈起開關。'
  },
  {
    id: 'warmHeater', num: 9, name: '保溫加熱片（約 40W）',
    material: '雲母絕緣電熱帶（低功率）',
    explodeY: -2.4,
    desc: '環繞於外鍋側壁或底部，功率僅約 40W。當主加熱跳起斷電後，持續提供微弱熱量，使鍋內維持在 65°C～75°C 黃金保溫區間。'
  },
  {
    id: 'controlBase', num: 10, name: '控制面板、烹煮撥桿與雙指示燈',
    material: '阻燃 ABS 底座・機械撥桿・LED 指示燈',
    explodeY: -3.05,
    desc: '包含實體上下彈跳的烹煮撥桿、煮飯（紅）／保溫（橘）雙指示燈、防滑絕緣底座與接地電源線組。'
  }
];

// 4 Interactive Characters
const CHARS_DATA = [
  {
    id: 'lin', name: '林總工程師', role: '結構解剖專家', icon: '👷‍♂️',
    pos: { x: -3.3, y: 0, z: 1.5 },
    color: 0x2563eb,
    speech: '你好！我是林總工程師。經典電鍋之所以能用三十年不壞，秘訣就在於「間接加熱結構」與「純機械溫控」。你可以拖動拆解滑桿，或是點下方按鈕讓我為你一鍵展開 10 大零件！',
    actionLabel: '💥 一鍵展開 10 大結構',
    actionFn: () => setExplode(1)
  },
  {
    id: 'chen', name: '陳物理老師', role: '熱力學與控制專家', icon: '👨‍🏫',
    pos: { x: 3.3, y: 0, z: 1.4 },
    color: 0x059669,
    speech: '同學你好！電鍋運作藏著兩個超棒的物理原理：第一是「100°C 沸點鎖定」，只要外鍋還有水，鍋底溫度就不會超過 100°C；第二是水燒乾後溫度飆升，讓「雙金屬片」因熱膨脹係數不同而彎曲跳脫！',
    actionLabel: '🔬 模擬乾燒跳脫特寫',
    actionFn: () => {
      focusCamera('bimetal');
      setExplode(0.65);
      jumpToStage(3);
      APP.sim.running = true;
    }
  },
  {
    id: 'mei', name: '秀梅烹飪達人', role: '使用說明與保養師', icon: '👩‍🍳',
    pos: { x: -2.9, y: 0, z: -2.2 },
    color: 0xdb2777,
    speech: '嗨～我是秀梅！想煮出餐廳級 Q 彈白飯，秘訣是「開關跳起後千萬別急著開蓋」，再燜 10 到 15 分鐘讓米粒充分收水。平常外鍋若有水垢，用檸檬酸加水煮沸就亮晶晶囉！',
    actionLabel: '📖 開啟完整使用說明',
    actionFn: () => switchTab('manual')
  },
  {
    id: 'bot', name: '小智巡檢機器人', role: '懸浮 AI 助教', icon: '🤖',
    pos: { x: 2.2, y: 2.6, z: -1.5 },
    color: 0x0ea5e9,
    speech: '逼逼！我是小智 AI 巡檢員，正在 24 小時監測電鍋熱像與電路狀態。想測試看看你對電鍋結構與原理了解多少嗎？點擊下方按鈕，馬上挑戰 5 題互動隨堂測驗！',
    actionLabel: '📝 開始 5 題隨堂測驗',
    actionFn: () => switchTab('quiz')
  }
];

// 5 Quiz Questions
const QUIZ_DATA = [
  {
    q: '1. 經典間接加熱式電鍋在沸騰蒸煮階段，外鍋底部溫度為何能穩定維持在約 100°C？',
    opts: ['A. 內建微電腦晶片精準控溫', 'B. 受到外鍋水沸點（100°C）與汽化吸熱限制', 'C. 電熱盤最高只能加熱到 100°C', 'D. 因為外鍋蓋完全密封加壓'],
    ans: 1,
    exp: '正確！在常壓下水沸騰維持 100°C，熱能全數轉為汽化潛熱，直到外鍋水燒乾前，鍋底溫度都會鎖定在 100°C 左右。'
  },
  {
    q: '2. 電鍋煮完飯自動「啪！」一聲跳起切斷主電源，是依靠哪個核心零件的物理特性？',
    opts: ['A. 紅外線溫度感測器', 'B. 雙金屬片（不同熱膨脹係數合金）', 'C. 機械式發條計時器', 'D. 水位浮球開關'],
    ans: 1,
    exp: '正確！外鍋水燒乾後溫度驟升至 140°C 以上，雙金屬片因兩層金屬熱膨脹係數不同而劇烈彎曲，觸發連桿彈起開關。'
  },
  {
    q: '3. 關於外鍋水量與烹煮時間的關係，下列何者正確？',
    opts: ['A. 外鍋水加越多，沸騰蒸煮時間越長', 'B. 外鍋水加越多，跳起速度越快', 'C. 外鍋可以完全不加水直接煮飯', 'D. 外鍋水量與烹煮時間毫無關係'],
    ans: 0,
    exp: '正確！電鍋是靠外鍋水燒乾才跳起，因此外鍋水量直接決定了 100°C 蒸汽加熱的持續時間。'
  },
  {
    q: '4. 煮白飯時，當電鍋開關跳起切換至保溫燈後，達人建議怎麼做能讓米飯更 Q 彈？',
    opts: ['A. 立刻打開鍋蓋散熱', 'B. 馬上拔插頭並把內鍋拿去沖冷水', 'C. 保持蓋上鍋蓋，利用餘溫再燜 10～15 分鐘', 'D. 再按一次煮飯開關重煮'],
    ans: 2,
    exp: '正確！跳起後再燜 10～15 分鐘能讓米粒中心徹底糊化並吸收表面多餘水氣，口感最 Q 彈。'
  },
  {
    q: '5. 下列哪一項屬於「錯誤且危險」的電鍋清潔與使用方式？',
    opts: ['A. 用檸檬酸加水煮沸去除外鍋水垢', 'B. 使用獨立插座避免延長線過載', 'C. 將整台電鍋本體浸泡在水槽中刷洗', 'D. 內鍋放置於蒸架或外鍋內加水蒸煮'],
    ans: 2,
    exp: '正確！電鍋底座藏有電熱盤、雙金屬開關與電源線路，嚴禁整台浸水或沖洗，以免短路觸電。'
  }
];

// ============================================================================
// 2. SOUND ENGINE (Tone.js) & VOICE (Web Speech API)
// ============================================================================
const AudioEngine = {
  ready: false,
  clickSynth: null,
  snapSynth: null,
  uiSynth: null,
  steamNoise: null,
  steamFilter: null,
  steamGain: null,
  humOsc: null,
  humGain: null,

  async init() {
    if (this.ready) return;
    try {
      await Tone.start();
      this.clickSynth = new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 4, envelope: { attack: 0.001, decay: 0.08, sustain: 0 } }).toDestination();
      this.snapSynth = new Tone.MetalSynth({ frequency: 420, envelope: { attack: 0.001, decay: 0.14, release: 0.05 }, harmonicity: 5.1, modulationIndex: 32, resonance: 4000, octaves: 1.5 }).toDestination();
      this.snapSynth.volume.value = -6;

      this.uiSynth = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.005, decay: 0.09, sustain: 0, release: 0.1 } }).toDestination();
      this.uiSynth.volume.value = -12;

      // Boiling / Steam continuous sound
      this.steamGain = new Tone.Gain(0).toDestination();
      this.steamFilter = new Tone.Filter(900, 'bandpass').connect(this.steamGain);
      this.steamNoise = new Tone.Noise('pink').connect(this.steamFilter).start();

      // Warm hum
      this.humGain = new Tone.Gain(0).toDestination();
      this.humOsc = new Tone.Oscillator(120, 'sine').connect(this.humGain).start();

      this.ready = true;
    } catch (e) {
      console.warn('Tone.js init skipped:', e);
    }
  },

  // 同一瞬間連續觸發同一個合成器時，Tone.js 會丟出
  // "Start time must be strictly greater…" 錯誤；這裡統一攔截，避免中斷互動
  safe(fn) {
    try { fn(); } catch (e) { /* 忽略重疊觸發 */ }
  },

  playClick() {
    if (!APP.soundEnabled) return;
    this.init().then(() => {
      if (this.clickSynth) this.safe(() => this.clickSynth.triggerAttackRelease('C2', '16n'));
    });
  },

  playSnap() {
    if (!APP.soundEnabled) return;
    this.init().then(() => {
      if (this.snapSynth) this.safe(() => this.snapSynth.triggerAttackRelease('32n'));
      if (this.clickSynth) this.safe(() => this.clickSynth.triggerAttackRelease('G3', '32n', '+0.02'));
    });
  },

  playUI(note = 'E5') {
    if (!APP.soundEnabled) return;
    this.init().then(() => {
      if (this.uiSynth) this.safe(() => this.uiSynth.triggerAttackRelease(note, '16n'));
    });
  },

  playFanfare() {
    if (!APP.soundEnabled) return;
    this.init().then(() => {
      if (!this.uiSynth) return;
      const now = Tone.now();
      this.uiSynth.triggerAttackRelease('C5', '16n', now);
      this.uiSynth.triggerAttackRelease('E5', '16n', now + 0.1);
      this.uiSynth.triggerAttackRelease('G5', '16n', now + 0.2);
      this.uiSynth.triggerAttackRelease('C6', '8n', now + 0.3);
    });
  },

  updateAmbient(stage, running) {
    if (!this.ready) return;
    if (!APP.soundEnabled || !running) {
      this.steamGain.gain.rampTo(0, 0.3);
      this.humGain.gain.rampTo(0, 0.3);
      return;
    }
    if (stage === 2) {
      this.steamGain.gain.rampTo(0.06, 0.4);
      this.humGain.gain.rampTo(0.008, 0.3);
    } else if (stage === 3) {
      this.steamGain.gain.rampTo(0.02, 0.3);
      this.humGain.gain.rampTo(0.015, 0.3);
    } else if (stage === 5) {
      this.steamGain.gain.rampTo(0, 0.4);
      this.humGain.gain.rampTo(0.012, 0.3);
    } else {
      this.steamGain.gain.rampTo(0, 0.3);
      this.humGain.gain.rampTo(0, 0.3);
    }
  }
};

function speakText(text) {
  if (!APP.voiceEnabled || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'zh-TW';
  utter.rate = 1.05;
  window.speechSynthesis.speak(utter);
}

// ============================================================================
// 3. PROCEDURAL CANVAS TEXTURES
// ============================================================================
function createTileTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillRect(256, 256, 256, 256);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a16207';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(69, 26, 3, ${Math.random() * 0.16})`;
    ctx.fillRect(0, Math.random() * 512, 512, 2 + Math.random() * 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createBlueprintMatTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c192c';
  ctx.fillRect(0, 0, 1024, 512);
  // Grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
  }
  // Outer glowing border
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 988, 476);
  // Target circles at center
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.lineWidth = 2;
  [90, 145, 195].forEach(r => {
    ctx.beginPath(); ctx.arc(512, 256, r, 0, Math.PI * 2); ctx.stroke();
  });
  // Crosshair
  ctx.beginPath();
  ctx.moveTo(290, 256); ctx.lineTo(734, 256);
  ctx.moveTo(512, 40); ctx.lineTo(512, 472);
  ctx.stroke();
  // Text
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 20px Inter, sans-serif';
  ctx.fillText('ELECTRIC RICE COOKER LAB // CAD BENCH v3.0', 36, 52);
  ctx.font = '15px Inter, sans-serif';
  ctx.fillText('AC 110V / 60Hz  |  MAIN: 800W  |  WARM: 40W  |  BIMETAL THERMOSTAT', 36, 478);
  return new THREE.CanvasTexture(c);
}

// ============================================================================
// 4. THREE.JS SCENE SETUP
// ============================================================================
let scene, camera, renderer, controls;
let raycaster = new THREE.Raycaster();
let mouse = new THREE.Vector2();
let clock = new THREE.Clock();

const clickableObjects = [];
const cookerParts = {};
const partBasePositions = {};
const charMeshes = {};
let alignLineGroup;
let exhaustFan, robotArmGroup, scanLaser;
let steamParticles, bubbleParticles;
let waterMesh, riceMesh, mainHeaterMat, bimetalTop, bimetalBot, leverMesh, cookLedMesh, warmLedMesh, outerShellMat;

// 3D Monitor Canvases
const monitors = {};

function initThree() {
  const container = document.getElementById('canvas-container');
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdbeafe);
  scene.fog = new THREE.Fog(0xdbeafe, 16, 36);

  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 4.2, 8.8);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(pixelRatio());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(0, 1.5, 0);
  controls.minDistance = 2.2;
  controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x94a3b8, 0.78);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.05);
  dirLight.position.set(6, 11, 7);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 28;
  const d = 9;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  const warmLight = new THREE.PointLight(0xffedd5, 0.6, 14);
  warmLight.position.set(-4, 4.5, 3);
  scene.add(warmLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.35);
  rimLight.position.set(-6, 5, -6);
  scene.add(rimLight);

  buildLabEnvironment();
  buildRiceCooker();
  build3DMonitors();
  buildCharacters();
  build3DLabels();

  window.addEventListener('resize', onWindowResize);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
}

// ============================================================================
// 5. BUILD LAB & KITCHEN ENVIRONMENT
// ============================================================================
function buildLabEnvironment() {
  // Checkered Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.MeshStandardMaterial({ map: createTileTexture(), roughness: 0.45, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Back Wall & Glass Partition
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(22, 8, 0.3), wallMat);
  backWall.position.set(0, 4, -5.5);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Left Glass Lab Partition
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0.1 });
  const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.15, 6, 10), glassMat);
  leftGlass.position.set(-7.5, 3, -0.5);
  scene.add(leftGlass);

  // Central Island Workbench (Stainless Steel + Wood + Blueprint Mat)
  const benchGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(), roughness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.28, metalness: 0.75 });

  const benchBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.9, 2.8), woodMat);
  benchBase.position.y = 0.45;
  benchBase.castShadow = true;
  benchBase.receiveShadow = true;
  benchGroup.add(benchBase);

  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.12, 3.1), steelMat);
  benchTop.position.y = 0.96;
  benchTop.castShadow = true;
  benchTop.receiveShadow = true;
  benchGroup.add(benchTop);

  // Glowing Blueprint Mat
  const matMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 2.2),
    new THREE.MeshStandardMaterial({ map: createBlueprintMatTexture(), roughness: 0.35, emissive: 0x0c4a6e, emissiveIntensity: 0.25 })
  );
  matMesh.rotation.x = -Math.PI / 2;
  matMesh.position.y = 1.025;
  matMesh.receiveShadow = true;
  benchGroup.add(matMesh);
  scene.add(benchGroup);

  // Overhead Track Lights & Range Hood
  const hoodGroup = new THREE.Group();
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.9), steelMat);
  hoodTop.position.set(0, 6.6, 0);
  hoodGroup.add(hoodTop);
  const hoodCone = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.8, 0.7, 4), steelMat);
  hoodCone.rotation.y = Math.PI / 4;
  hoodCone.position.set(0, 5.4, 0);
  hoodGroup.add(hoodCone);
  scene.add(hoodGroup);

  // Props on Workbench: Measuring Cup, Rice Bucket, Rice Paddle, Steaming Dish
  // 1. Measuring Cup
  const cupMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, roughness: 0.1 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.26, 20, 1, true), cupMat);
  cup.position.set(1.65, 1.15, 0.65);
  scene.add(cup);
  const cupWater = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.18, 20), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 }));
  cupWater.position.set(1.65, 1.11, 0.65);
  scene.add(cupWater);

  // 2. Rice Bucket
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.55, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
  bucket.position.set(-1.95, 1.3, -0.55);
  bucket.castShadow = true;
  scene.add(bucket);
  const bucketLid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 }));
  bucketLid.position.set(-1.95, 1.59, -0.55);
  scene.add(bucketLid);

  // 3. Rice Paddle
  const paddleGroup = new THREE.Group();
  const paddleHead = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3 }));
  paddleHead.scale.set(1, 1, 1.4);
  const paddleHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.28), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3 }));
  paddleHandle.position.z = 0.22;
  paddleGroup.add(paddleHead, paddleHandle);
  paddleGroup.position.set(-1.6, 1.04, 0.65);
  paddleGroup.rotation.y = 0.5;
  scene.add(paddleGroup);

  // 4. Steaming Dish
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }));
  dish.position.set(1.85, 1.06, -0.45);
  scene.add(dish);

  // Wall Exhaust Fan (Animated)
  const fanFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.18), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 }));
  fanFrame.position.set(-5.8, 4.8, -5.3);
  scene.add(fanFrame);
  exhaustFan = new THREE.Group();
  exhaustFan.position.set(-5.8, 4.8, -5.18);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 });
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.03), bladeMat);
    blade.position.y = 0.22;
    const pivot = new THREE.Group();
    pivot.rotation.z = (i * Math.PI) / 2;
    pivot.add(blade);
    exhaustFan.add(pivot);
  }
  scene.add(exhaustFan);

  // Robotic Inspection Arm on Rail
  const rail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.14), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 }));
  rail.position.set(0, 1.06, -1.35);
  scene.add(rail);

  robotArmGroup = new THREE.Group();
  robotArmGroup.position.set(-1.4, 1.1, -1.35);
  const armBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 }));
  const armLower = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 12), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7 }));
  armLower.position.set(0, 0.45, 0);
  const armHead = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.28), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  armHead.position.set(0, 0.92, 0.12);
  // Scanning Laser Cone
  scanLaser = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 1.2, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
  );
  scanLaser.rotation.x = -Math.PI / 2;
  scanLaser.position.set(0, 0.92, 0.85);
  robotArmGroup.add(armBase, armLower, armHead, scanLaser);
  scene.add(robotArmGroup);
}

// ============================================================================
// 6. BUILD 10-PART 3D ELECTRIC RICE COOKER
// ============================================================================
function registerPart(id, group, baseY) {
  group.position.set(0, baseY, 0);
  group.userData = { type: 'part', id };
  group.traverse(child => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData = { type: 'part', id };
      clickableObjects.push(child);
    }
  });
  cookerParts[id] = group;
  partBasePositions[id] = baseY;
  scene.add(group);
}

function buildRiceCooker() {
  const baseBenchY = 1.03;
  const stainlessMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
  const brushedSteelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.35 });
  const bakeliteMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.1 });

  // --- PART 10: Control Base, Lever & Dual LEDs ---
  const gBase = new THREE.Group();
  const baseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.02, 0.24, 48), bakeliteMat);
  baseBody.position.y = 0.12;
  gBase.add(baseBody);
  // Feet
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 12), bakeliteMat);
    foot.position.set(Math.cos(ang) * 0.82, 0.03, Math.sin(ang) * 0.82);
    gBase.add(foot);
  }
  // Front Control Panel Plate
  const panelPlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.14), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.3 }));
  panelPlate.position.set(0, 0.32, 0.96);
  gBase.add(panelPlate);
  // Mechanical Switch Lever
  leverMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.22), bakeliteMat);
  leverMesh.position.set(0, 0.36, 1.08);
  gBase.add(leverMesh);
  // Cook LED (Red) & Warm LED (Orange)
  cookLedMesh = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 16), new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0x000000 }));
  cookLedMesh.position.set(-0.2, 0.36, 1.04);
  warmLedMesh = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 16), new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0x000000 }));
  warmLedMesh.position.set(0.2, 0.36, 1.04);
  gBase.add(cookLedMesh, warmLedMesh);
  registerPart('controlBase', gBase, baseBenchY);

  // --- PART 9: Warm Heater Band (40W) ---
  const gWarm = new THREE.Group();
  const warmBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.89, 0.89, 0.16, 40, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide })
  );
  warmBand.position.y = 0.55;
  gWarm.add(warmBand);
  registerPart('warmHeater', gWarm, baseBenchY);

  // --- PART 8: Bimetal Thermostat Switch Assembly ---
  const gBimetal = new THREE.Group();
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.32), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7 }));
  mount.position.y = 0.24;
  gBimetal.add(mount);
  // Dual-color Bimetal Strip (Top: Brass/High-Exp, Bottom: Invar/Low-Exp)
  bimetalTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.12), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 }));
  bimetalTop.position.set(0.12, 0.31, 0);
  bimetalBot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.12), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 }));
  bimetalBot.position.set(0.12, 0.285, 0);
  // Linkage Rod to Front Lever
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8 }));
  rod.rotation.x = Math.PI / 2;
  rod.position.set(0, 0.31, 0.48);
  gBimetal.add(bimetalTop, bimetalBot, rod);
  registerPart('bimetalSwitch', gBimetal, baseBenchY);

  // --- PART 7: Main Ring Heater (800W) ---
  const gHeater = new THREE.Group();
  mainHeaterMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4, emissive: 0x000000, emissiveIntensity: 0 });
  const heaterRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.075, 16, 48), mainHeaterMat);
  heaterRing.rotation.x = Math.PI / 2;
  heaterRing.position.y = 0.38;
  const heaterPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.04, 36), brushedSteelMat);
  heaterPlate.position.y = 0.42;
  gHeater.add(heaterRing, heaterPlate);
  registerPart('mainHeater', gHeater, baseBenchY);

  // --- PART 6: Outer Shell & Bakelite Handles ---
  const gShell = new THREE.Group();
  outerShellMat = new THREE.MeshStandardMaterial({
    color: SHELL_COLORS.red.hex,
    metalness: 0.35,
    roughness: 0.28,
    side: THREE.DoubleSide,
    transparent: false,
    opacity: 1
  });
  const shellCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.98, 1.08, 48, 1, true), outerShellMat);
  shellCyl.position.y = 0.78;
  const shellRim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.03, 12, 48), stainlessMat);
  shellRim.rotation.x = Math.PI / 2;
  shellRim.position.y = 1.32;
  gShell.add(shellCyl, shellRim);
  // Side Handles
  [-1, 1].forEach(side => {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), bakeliteMat);
    handle.position.set(side * 1.1, 1.05, 0);
    gShell.add(handle);
  });
  registerPart('outerShell', gShell, baseBenchY);

  // --- PART 5: Aluminum Outer Pot (Water Chamber) ---
  const gOuterPot = new THREE.Group();
  const outerPotWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.87, 0.84, 0.88, 40, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide })
  );
  outerPotWall.position.y = 0.88;
  const outerPotBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.03, 40), brushedSteelMat);
  outerPotBottom.position.y = 0.45;
  // Dynamic Water Mesh inside Outer Pot
  waterMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.83, 0.82, 0.22, 32),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.58, roughness: 0.1 })
  );
  waterMesh.position.y = 0.57;
  gOuterPot.add(outerPotWall, outerPotBottom, waterMesh);
  registerPart('outerPot', gOuterPot, baseBenchY);

  // --- PART 4: Stainless Steam Rack ---
  const gRack = new THREE.Group();
  const rackDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.025, 32), stainlessMat);
  rackDisc.position.y = 0.54;
  gRack.add(rackDisc);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.09, 8), stainlessMat);
    leg.position.set(Math.cos(a) * 0.55, 0.495, Math.sin(a) * 0.55);
    gRack.add(leg);
  }
  registerPart('steamRack', gRack, baseBenchY);

  // --- PART 3: Stainless Inner Pot + Rice ---
  const gInnerPot = new THREE.Group();
  const innerWall = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.7, 0.72, 40, 1, true), stainlessMat);
  innerWall.position.y = 0.93;
  const innerBot = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.03, 40), stainlessMat);
  innerBot.position.y = 0.57;
  // Rice Mesh (Expands during cooking)
  riceMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.69, 0.68, 0.34, 32),
    new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.85 })
  );
  riceMesh.position.y = 0.76;
  gInnerPot.add(innerWall, innerBot, riceMesh);
  registerPart('innerPot', gInnerPot, baseBenchY);

  // --- PART 2: Inner Lid ---
  const gInnerLid = new THREE.Group();
  const iLid = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.03, 40), brushedSteelMat);
  iLid.position.y = 1.31;
  const iKnob = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 8, 20, Math.PI), stainlessMat);
  iKnob.position.y = 1.33;
  gInnerLid.add(iLid, iKnob);
  registerPart('innerLid', gInnerLid, baseBenchY);

  // --- PART 1: Outer Dome Lid ---
  const gOuterLid = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.01, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.34),
    stainlessMat
  );
  dome.position.y = 0.86;
  const lidKnobBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.08, 20), bakeliteMat);
  lidKnobBase.position.y = 1.88;
  const lidKnobTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.1, 20), bakeliteMat);
  lidKnobTop.position.y = 1.96;
  gOuterLid.add(dome, lidKnobBase, lidKnobTop);
  registerPart('outerLid', gOuterLid, baseBenchY);

  // Vertical Dashed Alignment Guide Line (visible when exploded)
  alignLineGroup = new THREE.Group();
  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.2, 0),
    new THREE.Vector3(0, 5.2, 0)
  ]);
  const lineMat = new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.14, gapSize: 0.08, transparent: true, opacity: 0 });
  const guideLine = new THREE.Line(lineGeo, lineMat);
  guideLine.computeLineDistances();
  alignLineGroup.add(guideLine);
  scene.add(alignLineGroup);

  // Steam Particles
  const steamCount = 70;
  const steamGeo = new THREE.BufferGeometry();
  const steamPos = new Float32Array(steamCount * 3);
  for (let i = 0; i < steamCount; i++) {
    const a = Math.random() * Math.PI * 2;
    steamPos[i * 3] = Math.cos(a) * 0.95;
    steamPos[i * 3 + 1] = 2.35 + Math.random() * 1.8;
    steamPos[i * 3 + 2] = Math.sin(a) * 0.95;
  }
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  steamParticles = new THREE.Points(
    steamGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0, depthWrite: false })
  );
  scene.add(steamParticles);

  // Boiling Bubbles inside Outer Pot
  const bubCount = 40;
  const bubGeo = new THREE.BufferGeometry();
  const bubPos = new Float32Array(bubCount * 3);
  for (let i = 0; i < bubCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.72 + Math.random() * 0.08;
    bubPos[i * 3] = Math.cos(a) * r;
    bubPos[i * 3 + 1] = 1.52 + Math.random() * 0.22;
    bubPos[i * 3 + 2] = Math.sin(a) * r;
  }
  bubGeo.setAttribute('position', new THREE.BufferAttribute(bubPos, 3));
  bubbleParticles = new THREE.Points(
    bubGeo,
    new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.07, transparent: true, opacity: 0 })
  );
  scene.add(bubbleParticles);
}

// ============================================================================
// 7. BUILD 3D REAL-TIME MONITORS (CanvasTexture)
// ============================================================================
function createMonitorMesh(w, h, x, y, z, rotY) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);

  const group = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.6 })
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  screen.position.z = 0.065;
  group.add(frame, screen);
  group.position.set(x, y, z);
  group.rotation.y = rotY;
  scene.add(group);
  return { canvas, ctx, tex, group };
}

function build3DMonitors() {
  monitors.curve = createMonitorMesh(3.2, 2.0, -3.6, 3.3, -5.2, 0.12);
  monitors.circuit = createMonitorMesh(3.2, 2.0, 0.0, 3.3, -5.3, 0);
  monitors.chart = createMonitorMesh(3.2, 2.0, 3.6, 3.3, -5.2, -0.12);
  drawWaterChartMonitor(); // Static reference chart
}

function drawCurveMonitor() {
  const { ctx, tex } = monitors.curve;
  ctx.fillStyle = '#090f1d';
  ctx.fillRect(0, 0, 512, 320);
  // Title
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px Noto Sans TC, sans-serif';
  ctx.fillText('📈 即時溫度與功率曲線監測', 18, 30);

  // Legend
  ctx.font = '13px Noto Sans TC, sans-serif';
  ctx.fillStyle = '#fb7185'; ctx.fillText('● 外鍋溫度(°C)', 20, 54);
  ctx.fillStyle = '#fbbf24'; ctx.fillText('● 內鍋溫度(°C)', 140, 54);
  ctx.fillStyle = '#38bdf8'; ctx.fillText('▮ 功率(W)', 260, 54);

  // Graph Area
  const gx = 44, gy = 72, gw = 445, gh = 215;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = gy + (gh / 4) * i;
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = '11px Inter';
    ctx.fillText(`${200 - i * 50}°`, 8, y + 4);
  }
  // 100°C Boiling Line
  const y100 = gy + gh * (1 - 100 / 200);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(gx, y100); ctx.lineTo(gx + gw, y100); ctx.stroke();
  ctx.setLineDash([]);

  // Power Bars
  const len = APP.sim.historyPower.length;
  const stepX = gw / (len - 1);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  for (let i = 0; i < len; i++) {
    const ph = (APP.sim.historyPower[i] / 900) * gh;
    ctx.fillRect(gx + i * stepX - 2, gy + gh - ph, 4, ph);
  }

  // Outer Temp Line (Red)
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 3;
  ctx.beginPath();
  APP.sim.historyOuter.forEach((v, i) => {
    const x = gx + i * stepX;
    const y = gy + gh * (1 - Math.min(200, v) / 200);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Inner Temp Line (Orange)
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  APP.sim.historyInner.forEach((v, i) => {
    const x = gx + i * stepX;
    const y = gy + gh * (1 - Math.min(200, v) / 200);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();

  tex.needsUpdate = true;
}

function drawCircuitMonitor(time) {
  const { ctx, tex } = monitors.circuit;
  ctx.fillStyle = '#090f1d';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 18px Noto Sans TC, sans-serif';
  ctx.fillText('⚡ 動態電路與雙金屬片原理看板', 18, 30);

  const isCooking = APP.sim.stage === 2 || APP.sim.stage === 3;
  const isWarm = APP.sim.stage === 5;
  const pulse = (time * 40) % 24;

  // AC 110V Source
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(65, 170, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px Inter';
  ctx.fillText('AC', 55, 166);
  ctx.fillText('110V', 48, 182);

  // Main Bus Lines
  ctx.strokeStyle = (isCooking || isWarm) ? '#ef4444' : '#475569';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(65, 144); ctx.lineTo(65, 95); ctx.lineTo(445, 95); ctx.lineTo(445, 245); ctx.lineTo(65, 245); ctx.lineTo(65, 196);
  ctx.stroke();

  // Animated Current Pulses
  if (isCooking || isWarm) {
    ctx.strokeStyle = isCooking ? '#fde047' : '#38bdf8';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 16]);
    ctx.lineDashOffset = -pulse;
    ctx.beginPath();
    ctx.moveTo(65, 95); ctx.lineTo(445, 95);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Thermal Fuse
  ctx.fillStyle = '#1e293b'; ctx.fillRect(115, 82, 68, 26);
  ctx.strokeStyle = '#38bdf8'; ctx.strokeRect(115, 82, 68, 26);
  ctx.fillStyle = '#e0f2fe'; ctx.font = '12px Noto Sans TC'; ctx.fillText('溫度保險絲', 119, 100);

  // Main Heater 800W Branch
  ctx.fillStyle = isCooking ? '#991b1b' : '#1e293b';
  ctx.fillRect(230, 130, 145, 36);
  ctx.strokeStyle = isCooking ? '#f87171' : '#64748b';
  ctx.strokeRect(230, 130, 145, 36);
  ctx.fillStyle = '#fff'; ctx.fillText('主電熱盤 (800W)', 246, 153);

  // Bimetal Switch Symbol
  ctx.strokeStyle = isCooking ? '#22c55e' : '#f59e0b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(150, 148);
  if (isCooking) ctx.lineTo(225, 148); // Closed
  else ctx.lineTo(215, 122); // Open / Bent
  ctx.stroke();
  ctx.fillStyle = '#fde047'; ctx.font = '12px Noto Sans TC';
  ctx.fillText(isCooking ? '雙金屬片：導通' : '雙金屬片：跳脫斷路', 135, 182);

  // Warm Heater 40W Branch
  ctx.fillStyle = isWarm ? '#92400e' : '#1e293b';
  ctx.fillRect(230, 210, 145, 32);
  ctx.strokeStyle = isWarm ? '#fbbf24' : '#64748b';
  ctx.strokeRect(230, 210, 145, 32);
  ctx.fillStyle = '#fff'; ctx.fillText('保溫片 (40W)', 260, 231);

  // Status Footer
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px Noto Sans TC';
  ctx.fillText(`目前狀態：${isCooking ? '800W 主加熱全速運轉' : isWarm ? '40W 低功率恆溫保溫中' : '待機斷路'}`, 20, 298);

  tex.needsUpdate = true;
}

function drawWaterChartMonitor() {
  const { ctx, tex } = monitors.chart;
  ctx.fillStyle = '#090f1d';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 18px Noto Sans TC, sans-serif';
  ctx.fillText('💧 外鍋水量與烹煮時間對照表', 18, 32);

  const rows = [
    ['料理項目', '外鍋水量', '預估時間'],
    ['加熱便當／包子', '0.5 杯 (90mL)', '8 ～ 10 分'],
    ['滑嫩蒸蛋／蒸魚', '0.8 杯 (145mL)', '12 ～ 15 分'],
    ['香 Q 白米飯', '1.0 杯 (180mL)', '18 ～ 22 分'],
    ['燉排骨湯／咖哩', '1.5 杯 (270mL)', '28 ～ 35 分'],
    ['紅豆湯／滷肉', '2.0 杯 (360mL)', '40 ～ 50 分']
  ];

  rows.forEach((r, idx) => {
    const y = 68 + idx * 40;
    if (idx === 0) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(16, y - 22, 480, 32);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 15px Noto Sans TC';
    } else {
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(30,41,59,0.4)' : 'transparent';
      ctx.fillRect(16, y - 22, 480, 32);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '15px Noto Sans TC';
    }
    ctx.fillText(r[0], 28, y);
    ctx.fillText(r[1], 215, y);
    ctx.fillText(r[2], 370, y);
  });
  tex.needsUpdate = true;
}

// ============================================================================
// 8. BUILD 4 INTERACTIVE 3D CHARACTERS
// ============================================================================
function buildCharacters() {
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.6 });

  CHARS_DATA.forEach(ch => {
    const group = new THREE.Group();
    group.position.set(ch.pos.x, ch.pos.y, ch.pos.z);

    if (ch.id === 'bot') {
      // Floating AI Robot
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.2 }));
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.18), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 }));
      visor.position.set(0, 0.05, 0.24);
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      eyeL.position.set(-0.1, 0.05, 0.33);
      const eyeR = eyeL.clone(); eyeR.position.x = 0.1;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 12, 32), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.35;
      group.add(body, visor, eyeL, eyeR, ring);
    } else {
      // Humanoid Character
      const clothMat = new THREE.MeshStandardMaterial({ color: ch.color, roughness: 0.6 });
      const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

      // Legs
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.78, 12), legMat);
      legL.position.set(-0.12, 0.39, 0);
      const legR = legL.clone(); legR.position.x = 0.12;
      // Torso
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.68, 16), clothMat);
      torso.position.y = 1.1;
      // Head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 20), skinMat);
      head.position.y = 1.66;
      // Hair / Hat
      const hairColor = ch.id === 'lin' ? 0x1e293b : ch.id === 'chen' ? 0x475569 : 0x78350f;
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: hairColor }));
      hair.position.y = 1.69;
      // Arms
      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.55, 10), clothMat);
      armL.position.set(-0.31, 1.1, 0);
      armL.rotation.z = 0.18;
      const armR = armL.clone();
      armR.position.set(0.31, 1.1, 0.08);
      armR.rotation.z = -0.22;
      armR.rotation.x = -0.4;

      group.add(legL, legR, torso, head, hair, armL, armR);
      group.lookAt(0, 0, 0);
    }

    group.traverse(c => {
      if (c.isMesh) {
        c.castShadow = true;
        c.userData = { type: 'character', id: ch.id };
        clickableObjects.push(c);
      }
    });

    charMeshes[ch.id] = group;
    scene.add(group);
  });
}

// ============================================================================
// 9. 3D FLOATING LABELS
// ============================================================================
const labelElements = {};

function build3DLabels() {
  const layer = document.getElementById('labels-layer');
  layer.innerHTML = '';

  PARTS_DATA.forEach(p => {
    const el = document.createElement('div');
    el.className = 'label-3d';
    el.textContent = `${p.num}. ${p.name.split('（')[0]}`;
    el.addEventListener('click', () => selectPart(p.id));
    layer.appendChild(el);
    labelElements['part_' + p.id] = { el, type: 'part', id: p.id };
  });

  CHARS_DATA.forEach(c => {
    const el = document.createElement('div');
    el.className = 'label-3d char-label';
    el.textContent = `${c.icon} ${c.name}`;
    el.addEventListener('click', () => selectCharacter(c.id));
    layer.appendChild(el);
    labelElements['char_' + c.id] = { el, type: 'char', id: c.id };
  });
}

function update3DLabels() {
  const layer = document.getElementById('labels-layer');
  layer.style.display = APP.showLabels ? 'block' : 'none';
  if (!APP.showLabels) return;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const tempV = new THREE.Vector3();

  Object.values(labelElements).forEach(item => {
    if (item.type === 'part') {
      const mesh = cookerParts[item.id];
      if (!mesh) return;
      // Only show all 10 part labels when exploded > 15% or selected
      if (APP.explodeFactor < 0.15 && APP.selectedPartId !== item.id) {
        item.el.style.display = 'none';
        return;
      }
      tempV.copy(mesh.position);
      tempV.y += 0.9;
      tempV.x += (PARTS_DATA.find(p => p.id === item.id).num % 2 === 0 ? 1.15 : -1.15);
    } else {
      const mesh = charMeshes[item.id];
      if (!mesh) return;
      tempV.copy(mesh.position);
      tempV.y += item.id === 'bot' ? 0.55 : 2.15;
    }

    tempV.project(camera);
    if (tempV.z > 1) {
      item.el.style.display = 'none';
    } else {
      item.el.style.display = 'block';
      item.el.style.left = `${(tempV.x * 0.5 + 0.5) * w}px`;
      item.el.style.top = `${(-tempV.y * 0.5 + 0.5) * h}px`;
    }
  });
}

// ============================================================================
// 10. INTERACTION: RAYCASTING, CAMERA PRESETS, EXPLODE, POPUP
// ============================================================================
let pointerDownPos = { x: 0, y: 0 };

function onPointerDown(e) {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  AudioEngine.init();
}

function onPointerUp(e) {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return; // Ignore drag

  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(clickableObjects, false);
  if (hits.length > 0) {
    const data = hits[0].object.userData;
    if (data.type === 'part') selectPart(data.id);
    else if (data.type === 'character') selectCharacter(data.id);
  }
}

function focusCamera(preset) {
  AudioEngine.playUI('G5');
  const presets = {
    overview: { pos: [0, 4.2, 8.8], target: [0, 1.5, 0] },
    top: { pos: [0, 7.6, 2.2], target: [0, 1.5, 0] },
    bimetal: { pos: [1.9, 1.5, 2.6], target: [0, 1.1, 0] },
    monitors: { pos: [0, 3.4, 1.6], target: [0, 3.2, -5.2] }
  };
  const p = presets[preset] || presets.overview;
  gsap.to(camera.position, { x: p.pos[0], y: p.pos[1], z: p.pos[2], duration: 1.0, ease: 'power2.inOut' });
  gsap.to(controls.target, { x: p.target[0], y: p.target[1], z: p.target[2], duration: 1.0, ease: 'power2.inOut' });
}

function setExplode(val) {
  APP.targetExplode = Math.max(0, Math.min(1, val));
  document.getElementById('explode-slider').value = Math.round(APP.targetExplode * 100);
  document.getElementById('explode-val').textContent = `${Math.round(APP.targetExplode * 100)}%`;

  gsap.to(APP, {
    explodeFactor: APP.targetExplode,
    duration: 0.75,
    ease: 'power2.out',
    onUpdate: () => {
      PARTS_DATA.forEach(p => {
        const g = cookerParts[p.id];
        if (g) g.position.y = partBasePositions[p.id] + p.explodeY * APP.explodeFactor;
      });
      if (alignLineGroup) {
        alignLineGroup.children[0].material.opacity = APP.explodeFactor * 0.7;
      }
    }
  });
}

function selectPart(id) {
  const part = PARTS_DATA.find(p => p.id === id);
  if (!part) return;
  APP.selectedPartId = id;
  AudioEngine.playUI('A5');

  const mesh = cookerParts[id];
  const targetY = mesh.position.y + 0.85;
  gsap.to(camera.position, { x: 2.6, y: targetY + 0.8, z: 3.4, duration: 0.9, ease: 'power2.out' });
  gsap.to(controls.target, { x: 0, y: targetY, z: 0, duration: 0.9, ease: 'power2.out' });

  showPopup('🔧', `${part.num}. ${part.name}`, part.material, part.desc, [
    { label: '🏠 回到全景', fn: () => focusCamera('overview') }
  ]);
  speakText(`${part.name}。${part.desc}`);
}

function selectCharacter(id) {
  const ch = CHARS_DATA.find(c => c.id === id);
  if (!ch) return;
  AudioEngine.playUI('C6');

  const m = charMeshes[id];
  const camOffset = id === 'bot' ? { x: 0, y: 0.4, z: 2.4 } : { x: m.position.x > 0 ? -1.8 : 1.8, y: 1.8, z: 2.4 };
  gsap.to(camera.position, { x: m.position.x + camOffset.x, y: m.position.y + camOffset.y, z: m.position.z + camOffset.z, duration: 1.0, ease: 'power2.inOut' });
  gsap.to(controls.target, { x: m.position.x, y: m.position.y + (id === 'bot' ? 0 : 1.4), z: m.position.z, duration: 1.0, ease: 'power2.inOut' });

  showPopup(ch.icon, ch.name, ch.role, ch.speech, [
    { label: ch.actionLabel, primary: true, fn: ch.actionFn },
    { label: '🏠 回到全景', fn: () => focusCamera('overview') }
  ]);
  speakText(ch.speech);
}

function showPopup(icon, title, subtitle, desc, actions = []) {
  const box = document.getElementById('info-popup');
  document.getElementById('popup-icon').textContent = icon;
  document.getElementById('popup-title').textContent = title;
  document.getElementById('popup-subtitle').textContent = subtitle;
  document.getElementById('popup-desc').textContent = desc;
  const actDiv = document.getElementById('popup-actions');
  actDiv.innerHTML = '';
  actions.forEach(a => {
    const btn = document.createElement('button');
    btn.className = a.primary
      ? 'bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition'
      : 'glass-btn text-xs font-semibold px-3 py-1.5 rounded-xl text-slate-200';
    btn.textContent = a.label;
    btn.addEventListener('click', a.fn);
    actDiv.appendChild(btn);
  });
  box.classList.remove('hidden');
}

function showToast(msg) {
  const t = document.getElementById('toast-box');
  t.textContent = msg;
  t.style.opacity = '1';
  t.style.transform = 'translate(-50%, 0)';
  clearTimeout(t._timer);
  t._timer = setTimeout(() => {
    t.style.opacity = '0';
    t.style.transform = 'translate(-50%, -10px)';
  }, 2600);
}

// ============================================================================
// 11. COOKING PHYSICS SIMULATION ENGINE
// ============================================================================
function jumpToStage(stageNum) {
  const s = APP.sim;
  s.stage = stageNum;
  if (stageNum === 1) {
    s.running = false;
    s.waterMl = s.maxWaterMl;
    s.outerTemp = 25; s.innerTemp = 25; s.power = 0;
    s.leverDown = false; s.cookLed = false; s.warmLed = false;
    s.bimetalBend = 0; s.riceExpand = 0; s.progress = 0;
  } else if (stageNum === 2) {
    s.running = true;
    s.waterMl = Math.max(40, s.maxWaterMl * 0.85);
    s.outerTemp = 100; s.innerTemp = 92; s.power = 800;
    s.leverDown = true; s.cookLed = true; s.warmLed = false;
    s.bimetalBend = 0.15; s.progress = 35;
  } else if (stageNum === 3) {
    s.running = true;
    s.waterMl = 0;
    s.outerTemp = 115; s.innerTemp = 99; s.power = 800;
    s.leverDown = true; s.cookLed = true; s.warmLed = false;
    s.bimetalBend = 0.45; s.riceExpand = 0.85; s.progress = 75;
  } else if (stageNum === 4) {
    s.running = true;
    s.waterMl = 0;
    s.outerTemp = 165; s.innerTemp = 100; s.power = 0;
    s.leverDown = false; s.cookLed = false; s.warmLed = true;
    s.bimetalBend = 1.0; s.riceExpand = 1.0; s.progress = 90;
    s.snapTimer = 0;
    AudioEngine.playSnap();
    showToast('⚡ 啪！雙金屬片受熱彎曲跳脫，主電源已切斷！');
  } else if (stageNum === 5) {
    s.running = true;
    s.waterMl = 0;
    s.outerTemp = 72; s.innerTemp = 74; s.power = 40;
    s.leverDown = false; s.cookLed = false; s.warmLed = true;
    s.bimetalBend = 0.1; s.riceExpand = 1.0; s.progress = 100;
    showToast('🍚 進入 40W 保溫模式！建議再燜 10～15 分鐘米飯更 Q 彈。');
  }
  updateHUD();
}

function updateSimulation(dt) {
  const s = APP.sim;
  const step = dt * s.speed;

  if (s.running) {
    if (s.stage === 2) {
      // Boiling Plateau
      s.power = 800;
      s.leverDown = true; s.cookLed = true; s.warmLed = false;
      s.outerTemp = Math.min(100, s.outerTemp + 28 * step);
      s.innerTemp = Math.min(99, s.innerTemp + 16 * step);
      if (s.outerTemp >= 99) {
        s.waterMl = Math.max(0, s.waterMl - 18 * step);
        s.riceExpand = Math.min(0.9, s.riceExpand + 0.08 * step);
      }
      s.bimetalBend = 0.15;
      s.progress = 10 + (1 - s.waterMl / s.maxWaterMl) * 60;
      if (s.waterMl <= 0) {
        s.stage = 3;
        showToast('🔥 外鍋水已完全蒸發，鍋底溫度開始驟升！');
      }
    } else if (s.stage === 3) {
      // Dry-out Rapid Temp Spike
      s.power = 800;
      s.outerTemp = Math.min(168, s.outerTemp + 24 * step);
      s.innerTemp = Math.min(100, s.innerTemp + 2 * step);
      s.bimetalBend = Math.min(1, (s.outerTemp - 100) / 65);
      s.progress = 70 + ((s.outerTemp - 100) / 65) * 18;
      if (s.outerTemp >= 165) {
        s.stage = 4;
        s.snapTimer = 0;
        s.leverDown = false; s.cookLed = false; s.warmLed = true; s.power = 0;
        AudioEngine.playSnap();
        showToast('⚡ 啪！雙金屬片彎曲跳脫，開關自動彈起！');
      }
    } else if (s.stage === 4) {
      // Snap transition to Warm
      s.snapTimer += dt;
      s.progress = 92;
      if (s.snapTimer > 1.8) {
        s.stage = 5;
        showToast('🍚 自動切換至 40W 保溫！請再燜 10～15 分鐘。');
      }
    } else if (s.stage === 5) {
      // Warm 65-75°C
      s.power = 40;
      s.outerTemp += (70 - s.outerTemp) * 0.6 * step;
      s.innerTemp += (72 - s.innerTemp) * 0.5 * step;
      s.bimetalBend += (0.08 - s.bimetalBend) * 0.8 * step;
      s.riceExpand = 1.0;
      s.progress = 100;
    }
  }

  // Record Curve History every 0.35s
  s.sampleTimer += dt;
  if (s.sampleTimer >= 0.35) {
    s.sampleTimer = 0;
    s.historyOuter.push(s.outerTemp); s.historyOuter.shift();
    s.historyInner.push(s.innerTemp); s.historyInner.shift();
    s.historyPower.push(s.power); s.historyPower.shift();
    drawCurveMonitor();
  }

  AudioEngine.updateAmbient(s.stage, s.running);
  updateHUD();
}

function updateHUD() {
  const s = APP.sim;
  const stageNames = {
    1: '階段 1：待機準備',
    2: '階段 2：沸騰蒸煮 (100°C)',
    3: '階段 3：水乾溫度驟升',
    4: '階段 4：雙金屬片跳脫！',
    5: '階段 5：自動保溫燜飯'
  };
  document.getElementById('hud-stage-badge').textContent = stageNames[s.stage];
  document.getElementById('hud-outer-temp').textContent = `${Math.round(s.outerTemp)}°C`;
  document.getElementById('hud-inner-temp').textContent = `${Math.round(s.innerTemp)}°C`;
  document.getElementById('hud-water').textContent = `${Math.round(s.waterMl)}mL`;
  document.getElementById('hud-power').textContent = `${s.power}W`;
  document.getElementById('hud-progress').style.width = `${Math.min(100, s.progress)}%`;

  document.getElementById('hud-led-cook').className = `w-2.5 h-2.5 rounded-full inline-block ${s.cookLed ? 'led-red-on' : 'led-off'}`;
  document.getElementById('hud-led-warm').className = `w-2.5 h-2.5 rounded-full inline-block ${s.warmLed ? 'led-orange-on' : 'led-off'}`;
}

// ============================================================================
// 12. ANIMATION LOOP
// ============================================================================
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.getElapsedTime();

  updateSimulation(dt);
  drawCircuitMonitor(t);

  // 3D Cooker Mechanical & Visual Animations
  const s = APP.sim;
  // 1. Water Level
  if (waterMesh) {
    const ratio = Math.max(0.001, s.waterMl / 360);
    waterMesh.scale.y = ratio;
    waterMesh.visible = s.waterMl > 1;
  }
  // 2. Rice Expansion
  if (riceMesh) {
    riceMesh.scale.y = 1 + s.riceExpand * 0.38;
  }
  // 3. Main Heater Glow
  if (mainHeaterMat) {
    const glow = s.power === 800 ? 0.55 + Math.sin(t * 6) * 0.15 : 0;
    mainHeaterMat.emissive.setHex(s.power === 800 ? 0xff3d00 : 0x000000);
    mainHeaterMat.emissiveIntensity = glow;
  }
  // 4. Bimetal Strip Bending
  if (bimetalTop && bimetalBot) {
    const bendAng = s.bimetalBend * 0.45;
    bimetalTop.rotation.z = bendAng;
    bimetalBot.rotation.z = bendAng;
  }
  // 5. Switch Lever & 3D LEDs
  if (leverMesh) {
    leverMesh.position.y = s.leverDown ? 0.28 : 0.36;
    leverMesh.rotation.x = s.leverDown ? 0.25 : -0.15;
  }
  if (cookLedMesh) {
    cookLedMesh.material.emissive.setHex(s.cookLed ? 0xef4444 : 0x000000);
    cookLedMesh.material.emissiveIntensity = s.cookLed ? 2.5 : 0;
  }
  if (warmLedMesh) {
    warmLedMesh.material.emissive.setHex(s.warmLed ? 0xf59e0b : 0x000000);
    warmLedMesh.material.emissiveIntensity = s.warmLed ? 2.5 : 0;
  }

  // 6. Steam & Boiling Bubbles
  const isBoiling = s.stage === 2 && s.outerTemp >= 95 && s.running;
  if (steamParticles) {
    steamParticles.material.opacity = isBoiling ? 0.48 : 0;
    if (isBoiling) {
      const pos = steamParticles.geometry.attributes.position.array;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 1] += dt * 1.4;
        if (pos[i + 1] > 4.4) pos[i + 1] = 2.35;
      }
      steamParticles.geometry.attributes.position.needsUpdate = true;
    }
  }
  if (bubbleParticles) {
    bubbleParticles.material.opacity = isBoiling ? 0.75 : 0;
    if (isBoiling) {
      const pos = bubbleParticles.geometry.attributes.position.array;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 1] += dt * 0.6;
        if (pos[i + 1] > 1.78) pos[i + 1] = 1.52;
      }
      bubbleParticles.geometry.attributes.position.needsUpdate = true;
    }
  }

  // 7. Environment Animations (Fan, Robot Arm, Characters)
  if (exhaustFan) exhaustFan.rotation.z -= dt * 3.5;
  if (robotArmGroup) {
    robotArmGroup.position.x = Math.sin(t * 0.55) * 1.5;
    scanLaser.material.opacity = 0.12 + Math.abs(Math.sin(t * 3)) * 0.14;
  }
  // Characters idle breathing & Bot orbit
  Object.entries(charMeshes).forEach(([id, grp]) => {
    if (id === 'bot') {
      grp.position.x = Math.cos(t * 0.45) * 2.5;
      grp.position.z = Math.sin(t * 0.45) * 2.1;
      grp.position.y = 2.6 + Math.sin(t * 2.2) * 0.16;
      grp.lookAt(0, 1.8, 0);
    } else {
      grp.position.y = Math.sin(t * 1.8 + grp.position.x) * 0.025;
    }
  });

  controls.autoRotate = APP.autoRotate;
  controls.autoRotateSpeed = 1.1;
  controls.update();
  update3DLabels();
  renderer.render(scene, camera);
}

// 手機降低解析度以節省效能與電力
function pixelRatio() {
  return Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ============================================================================
// 13. UI INITIALIZATION & EVENT BINDINGS
// ============================================================================
function switchTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach(b => {
    const active = b.dataset.tab === tabId;
    b.classList.toggle('border-sky-400', active);
    b.classList.toggle('text-sky-300', active);
    b.classList.toggle('bg-sky-500/10', active);
    b.classList.toggle('border-transparent', !active);
    b.classList.toggle('text-slate-400', !active);
  });
  document.querySelectorAll('.tab-content').forEach(c => {
    c.classList.toggle('hidden', c.id !== 'tab-' + tabId);
  });
  // Ensure drawer is open
  const drawer = document.getElementById('teaching-drawer');
  drawer.classList.remove('translate-x-[110%]');
  document.getElementById('btn-toggle-drawer').classList.add('active');
}

function initUI() {
  // Populate 10 Parts List
  const partsList = document.getElementById('parts-list');
  PARTS_DATA.forEach(p => {
    const btn = document.createElement('button');
    btn.className = 'w-full text-left glass-btn rounded-xl p-2.5 flex items-center justify-between gap-2';
    btn.innerHTML = `
      <div>
        <div class="font-bold text-slate-100">${p.num}. ${p.name}</div>
        <div class="text-[10px] text-sky-300/90">${p.material}</div>
      </div>
      <span class="text-slate-400 text-xs">➔</span>
    `;
    btn.addEventListener('click', () => selectPart(p.id));
    partsList.appendChild(btn);
  });

  // Populate Characters List
  const charList = document.getElementById('char-list');
  CHARS_DATA.forEach(c => {
    const btn = document.createElement('button');
    btn.className = 'w-full text-left glass-btn rounded-xl p-3 flex items-center gap-3';
    btn.innerHTML = `
      <div class="text-2xl">${c.icon}</div>
      <div class="flex-1">
        <div class="font-bold text-white">${c.name} <span class="text-[10px] text-amber-300 font-normal">・${c.role}</span></div>
        <div class="text-[11px] text-slate-300 line-clamp-1">${c.speech}</div>
      </div>
    `;
    btn.addEventListener('click', () => selectCharacter(c.id));
    charList.appendChild(btn);
  });

  // Populate Quiz
  initQuiz();

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.addEventListener('click', () => {
      AudioEngine.playUI('E5');
      switchTab(b.dataset.tab);
    });
  });

  // Top Quick Buttons
  document.getElementById('btn-reset-view').addEventListener('click', () => focusCamera('overview'));
  document.querySelectorAll('.cam-preset-btn').forEach(b => {
    b.addEventListener('click', () => focusCamera(b.dataset.cam));
  });

  document.getElementById('btn-xray').addEventListener('click', (e) => {
    APP.isXRay = !APP.isXRay;
    e.currentTarget.classList.toggle('active', APP.isXRay);
    outerShellMat.transparent = APP.isXRay;
    outerShellMat.opacity = APP.isXRay ? 0.25 : 1.0;
    outerShellMat.needsUpdate = true;
    AudioEngine.playUI('D5');
    showToast(APP.isXRay ? '🔍 已開啟外殼透視 X-Ray 模式' : '已關閉透視模式');
  });

  document.getElementById('btn-labels').addEventListener('click', (e) => {
    APP.showLabels = !APP.showLabels;
    e.currentTarget.classList.toggle('active', APP.showLabels);
    AudioEngine.playUI('F5');
  });

  document.getElementById('btn-sound').addEventListener('click', (e) => {
    APP.soundEnabled = !APP.soundEnabled;
    e.currentTarget.classList.toggle('active', APP.soundEnabled);
    e.currentTarget.textContent = APP.soundEnabled ? '🔊' : '🔇';
    if (APP.soundEnabled) AudioEngine.playUI('G5');
  });

  document.getElementById('btn-voice').addEventListener('click', (e) => {
    APP.voiceEnabled = !APP.voiceEnabled;
    e.currentTarget.classList.toggle('active', APP.voiceEnabled);
    if (!APP.voiceEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    showToast(APP.voiceEnabled ? '🗣️ 已開啟繁體中文語音導覽' : '已關閉語音導覽');
  });

  document.getElementById('btn-autorotate').addEventListener('click', (e) => {
    APP.autoRotate = !APP.autoRotate;
    e.currentTarget.classList.toggle('active', APP.autoRotate);
  });

  // Color Dots
  document.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const key = dot.dataset.color;
      APP.shellColor = key;
      outerShellMat.color.setHex(SHELL_COLORS[key].hex);
      document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('ring-2', 'ring-white'));
      dot.classList.add('ring-2', 'ring-white');
      AudioEngine.playUI('B5');
      showToast(`🎨 已切換電鍋配色：${SHELL_COLORS[key].name}`);
    });
  });

  // Drawer Toggle
  const drawer = document.getElementById('teaching-drawer');
  document.getElementById('btn-toggle-drawer').addEventListener('click', (e) => {
    const hidden = drawer.classList.toggle('translate-x-[110%]');
    e.currentTarget.classList.toggle('active', !hidden);
  });
  // Auto collapse drawer on narrow mobile screens initially
  if (window.innerWidth < 768) {
    drawer.classList.add('translate-x-[110%]');
    document.getElementById('btn-toggle-drawer').classList.remove('active');
  }

  // Close Popup
  document.getElementById('btn-close-popup').addEventListener('click', () => {
    document.getElementById('info-popup').classList.add('hidden');
  });

  // Explode Controls
  document.getElementById('explode-slider').addEventListener('input', (e) => {
    setExplode(Number(e.target.value) / 100);
  });
  document.getElementById('btn-explode-full').addEventListener('click', () => {
    AudioEngine.playUI('A5');
    setExplode(1);
  });
  document.getElementById('btn-explode-reset').addEventListener('click', () => {
    AudioEngine.playUI('E5');
    setExplode(0);
  });

  // Simulation Controls
  document.querySelectorAll('.water-cup-btn').forEach(b => {
    b.addEventListener('click', () => {
      const cups = Number(b.dataset.cups);
      APP.sim.waterCups = cups;
      APP.sim.maxWaterMl = Math.round(cups * 180);
      if (APP.sim.stage === 1) APP.sim.waterMl = APP.sim.maxWaterMl;
      document.querySelectorAll('.water-cup-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      AudioEngine.playUI('F5');
      updateHUD();
      showToast(`💧 已設定外鍋水量：${cups} 杯 (${APP.sim.maxWaterMl}mL)`);
    });
  });

  document.getElementById('btn-press-switch').addEventListener('click', () => {
    AudioEngine.playClick();
    if (APP.sim.stage === 1 || APP.sim.stage === 5) {
      APP.sim.waterMl = APP.sim.maxWaterMl;
      APP.sim.outerTemp = 25;
      APP.sim.innerTemp = 25;
      APP.sim.riceExpand = 0;
      APP.sim.stage = 2;
      APP.sim.running = true;
      showToast('👇 喀噠！已按下煮飯開關，800W 主電熱盤開始加熱！');
    } else {
      APP.sim.running = !APP.sim.running;
    }
  });

  document.getElementById('btn-sim-reset').addEventListener('click', () => {
    AudioEngine.playUI('C5');
    jumpToStage(1);
    showToast('↺ 已重置回待機狀態');
  });

  document.querySelectorAll('.speed-btn').forEach(b => {
    b.addEventListener('click', () => {
      APP.sim.speed = Number(b.dataset.speed);
      document.getElementById('sim-speed-badge').textContent = `速度 ${APP.sim.speed}x`;
      document.querySelectorAll('.speed-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    });
  });

  document.getElementById('btn-focus-bimetal').addEventListener('click', () => {
    setExplode(0.65);
    focusCamera('bimetal');
  });

  document.querySelectorAll('.stage-jump-btn').forEach(b => {
    b.addEventListener('click', () => {
      AudioEngine.playUI('G5');
      jumpToStage(Number(b.dataset.stage));
    });
  });
}

// ============================================================================
// 14. QUIZ SYSTEM
// ============================================================================
function initQuiz() {
  const container = document.getElementById('quiz-container');
  const scoreEl = document.getElementById('quiz-score');
  const restartBtn = document.getElementById('btn-quiz-restart');
  let score = 0;
  let answered = 0;

  function render() {
    container.innerHTML = '';
    score = 0; answered = 0;
    scoreEl.textContent = `0 / ${QUIZ_DATA.length}`;
    restartBtn.classList.add('hidden');

    QUIZ_DATA.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'bg-slate-800/60 rounded-xl p-3 space-y-2';
      card.innerHTML = `<div class="font-bold text-slate-100 leading-snug">${item.q}</div>`;

      const optsDiv = document.createElement('div');
      optsDiv.className = 'space-y-1.5';
      const expDiv = document.createElement('div');
      expDiv.className = 'hidden text-[11px] p-2 rounded-lg mt-1.5';

      item.opts.forEach((optText, oIdx) => {
        const btn = document.createElement('button');
        btn.className = 'w-full text-left glass-btn rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200';
        btn.textContent = optText;
        btn.addEventListener('click', () => {
          if (card.dataset.done) return;
          card.dataset.done = '1';
          answered++;
          const isCorrect = oIdx === item.ans;
          if (isCorrect) {
            score++;
            btn.classList.add('!bg-emerald-600/80', '!border-emerald-400', '!text-white');
            expDiv.className = 'text-[11px] p-2 rounded-lg mt-1.5 bg-emerald-950/70 text-emerald-200 border border-emerald-500/30';
            AudioEngine.playFanfare();
          } else {
            btn.classList.add('!bg-rose-600/80', '!border-rose-400', '!text-white');
            expDiv.className = 'text-[11px] p-2 rounded-lg mt-1.5 bg-rose-950/70 text-rose-200 border border-rose-500/30';
            AudioEngine.playClick();
          }
          expDiv.textContent = item.exp;
          scoreEl.textContent = `${score} / ${QUIZ_DATA.length}`;
          if (answered === QUIZ_DATA.length) {
            restartBtn.classList.remove('hidden');
            showToast(`🎉 測驗完成！總分 ${score} / ${QUIZ_DATA.length}`);
          }
        });
        optsDiv.appendChild(btn);
      });

      card.appendChild(optsDiv);
      card.appendChild(expDiv);
      container.appendChild(card);
    });
  }

  restartBtn.addEventListener('click', render);
  render();
}

// ============================================================================
// 15. BOOTSTRAP ON WINDOW LOAD
// ============================================================================
window.onload = function () {
  initThree();
  initUI();
  drawCurveMonitor();
  animate();
};
