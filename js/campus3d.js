/* =====================================================================
 *  SƠ ĐỒ 3D KHUÔN VIÊN HCM-UTE (01 Võ Văn Ngân, Thủ Đức)
 *  Toạ độ lấy theo "Sơ đồ vị trí" chính thức của trường (đơn vị: pixel
 *  trên ảnh sơ đồ 1489×2048), quy đổi 10px = 1 đơn vị 3D.
 * ===================================================================== */
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "./vendor/CSS2DRenderer.js";

const box = document.getElementById("campus3d");
if (box) watch();

function watch() {
  let started = false;
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting && !started) { started = true; try { init(); } catch (err) { fail(err); } }
      if (window.__campus) window.__campus.visible = e.isIntersecting;
    });
  }, { threshold: 0.05 });
  io.observe(box);
}
function fail(err) {
  console.error(err);
  box.innerHTML = '<div class="c3d-fallback">Trình duyệt này chưa hiển thị được bản đồ 3D. Xem các bước đi bên dưới nha 👇</div>';
}

// ------------------------------ toạ độ ------------------------------
const S = 10, CX = 760, CY = 1450;
const W = (x, y, h = 0) => new THREE.Vector3((x - CX) / S, h, (y - CY) / S);

// ------------------------------ dữ liệu khuôn viên ------------------------------
const BOUNDARY = [[105, 1835], [160, 1275], [630, 1252], [660, 800], [760, 745], [1030, 668], [1062, 742], [1138, 860], [1392, 1288], [1392, 1492], [1322, 1835]];

// [x, y, rộng, sâu, cao(tầng), màu, nhãn]   màu: d xanh đậm, l xanh nhạt, r đỏ, w trắng
const BUILDINGS = [
  [732, 850, 48, 160, 5, "d", "Khu C"],
  [812, 830, 44, 180, 5, "d", "Khu B"], [856, 925, 40, 26, 4, "d"], [896, 868, 40, 156, 5, "d"],
  [712, 1045, 48, 170, 5, "d", "Khu D"],
  [805, 1047, 104, 50, 4, "d", "Thư viện"],
  [672, 1235, 80, 44, 2, "l"], [785, 1255, 22, 34, 2, "l"], [890, 1255, 80, 34, 2, "l"],
  [675, 1445, 108, 90, 3, "d"], [783, 1452, 80, 88, 4, "d", "Khu A · Toà nhà trung tâm"], [861, 1445, 124, 90, 3, "d"],
  [740, 1535, 236, 14, 1, "w"],
  [1040, 1068, 126, 40, 3, "d", "Xưởng gỗ"], [1040, 1124, 134, 44, 3, "l"], [1035, 1195, 112, 44, 3, "l"],
  [1025, 1243, 116, 62, 6, "d", "Khu F1"], [1015, 1340, 120, 64, 6, "d", "Khu G"],
  [1160, 1265, 166, 190, 5, "d", "Maker Space"],
  [238, 1330, 142, 58, 3, "l", "Khoa In"], [380, 1330, 124, 56, 3, "l", "Cơ khí"],
  [512, 1270, 98, 240, 3, "l", "Khu ăn uống"],
  [355, 1550, 84, 168, 3, "l"], [355, 1722, 86, 40, 2, "l"],
  [800, 1778, 236, 22, 2, "w", "VP tư vấn tuyển sinh"],
  [960, 845, 34, 30, 2, "r", "Y tế"]
];
const HALL = [775, 1308, 96, 70];                  // Hội trường lớn
const ARENA = [455, 1570, 156, 95];                // Nhà thi đấu
const FIELD = [1000, 1492, 168, 205];              // Sân vận động
const PARK = [1180, 1500, 128, 270];               // Nhà xe (dọc sân vận động, cuối là Maker Space)
const FOUNTAIN = [736, 1350];
const GRASS = [
  [668, 1565, 298, 136, "lawn"], [440, 1545, 200, 30], [440, 1665, 200, 50], [180, 1548, 146, 178], [178, 1755, 122, 56],
  [182, 1405, 50, 106], [690, 1285, 75, 140], [790, 1100, 125, 130], [700, 1215, 300, 18],
  [960, 815, 100, 70], [1040, 975, 130, 90], [1150, 1240, 190, 18], [1030, 860, 70, 80],
  [700, 830, 320, 12], [690, 1030, 330, 12], [1140, 1460, 200, 26]
];
const PLAZA = [[890, 1318, 82, 102], [1005, 1230, 150, 190], [235, 1300, 380, 30], [470, 1385, 140, 125]];
const GATES = {
  chinh: { p: [742, 1835], label: "Cổng chính", main: true },
  phu: { p: [330, 1835], label: "Cổng phụ" },
  B: { p: [1140, 872], label: "Cổng B" },
  F: { p: [1352, 1500], label: "Cổng F" }
};
// đường nội bộ có vạch kẻ
const ROADS = [  // gồm đường phía sau Toà nhà trung tâm dẫn tới Hội trường lớn (y≈1416)
 
  [[742, 1835], [742, 1760], [655, 1745], [655, 1416]],
  [[655, 1416], [1000, 1416]], [[995, 1416], [995, 1474], [1340, 1474]],
  [[742, 1745], [1340, 1745]], [[655, 1745], [330, 1745], [330, 1835]], [[655, 1416], [640, 1260]]
];

const MEET = [822, 1398];
const PX = PARK[0] + PARK[2] / 2;
// Đi bộ: Cổng chính -> đi thẳng đường nội bộ (bên trái bãi cỏ & khu A) -> hết khu A rẽ phải -> Hội trường lớn
const WALK = [[742, 1880], [742, 1760], [655, 1745], [655, 1416], [822, 1416], MEET];
// Xe máy: Cổng chính -> rẽ phải -> vào nhà xe dọc sân vận động
const BIKE = [[742, 1880], [742, 1760], [742, 1745], [PX, 1745], [PX, 1650]];
// Gửi xe xong: ra cuối nhà xe (chỗ Maker Space) -> đi thẳng tới Hội trường lớn
const PARK_TO_MEET = [[PX, 1650], [PX, PARK[1] + 10], [PX, 1474], [995, 1474], [995, 1416], [822, 1416], MEET];
// Điểm camera bay tới khi bấm từng bước hướng dẫn
const STEP_FOCUS = {
  walk: [[742, 1820], [655, 1600], [700, 1416], MEET],
  bike: [[742, 1790], [PX, 1660], [PX, PARK[1] + 10], MEET]
};

// ------------------------------ khởi tạo ------------------------------
function init() {
  const CFG = (window.CONFIG && window.CONFIG.campus) || {};
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  box.appendChild(renderer.domElement);
  const labelR = new CSS2DRenderer();
  labelR.domElement.className = "c3d-labels";
  box.appendChild(labelR.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xeaf0ff, 200, 380);
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 1200);
  // góc mặc định tự đổi theo khung: máy tính nhìn chéo gần hơn, điện thoại lùi xa để thấy đủ 2 bên
  const HOME = { pos: new THREE.Vector3(), target: new THREE.Vector3() }, TOP = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  function setHome(aspect) {
    if (aspect < 0.9) { HOME.pos.set(14, 172, 80); HOME.target.set(12, 0, -16); TOP.pos.set(12, 230, 4); TOP.target.set(12, 0, -16); }
    else { HOME.pos.set(-6, 126, 66); HOME.target.set(4, 0, -13); TOP.pos.set(4, 175, 4); TOP.target.set(4, 0, -16); }
  }
  setHome(box.clientWidth / Math.max(1, box.clientHeight));
  camera.position.set(-90, 230, 220);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(HOME.target);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minDistance = 25; controls.maxDistance = 260;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  renderer.domElement.style.touchAction = "pan-y";

  // ánh sáng: trời buổi sáng
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c4e6, 1.5));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.1);
  sun.position.set(-70, 130, 60); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 100, bottom: -100, near: 10, far: 360 });
  scene.add(sun);

  const M = {};
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0 }, o));
  const flat = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2((x - CX) / S, -(y - CY) / S)));

  // ---------- nền ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), mat(0xdfe6f5));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true; scene.add(ground);
  const campus = new THREE.Mesh(new THREE.ExtrudeGeometry(flat(BOUNDARY), { depth: 0.4, bevelEnabled: false }), mat(0xf7f8fb));
  campus.rotation.x = -Math.PI / 2; campus.receiveShadow = true; scene.add(campus);
  // tường rào
  {
    const pts = BOUNDARY.concat([BOUNDARY[0]]);
    const wallM = mat(0xc9d1e6);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = W(pts[i][0], pts[i][1]), b = W(pts[i + 1][0], pts[i + 1][1]), len = a.distanceTo(b);
      if (i === pts.length - 2 && false) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1, .35), wallM);
      m.position.copy(a.clone().add(b).multiplyScalar(.5)).setY(0.9); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.castShadow = true; scene.add(m);
    }
  }

  // ---------- đường phố bên ngoài ----------
  const street = (pts, label, lp, rot) => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(flat(pts)), mat(0x9aa4bd));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.receiveShadow = true; scene.add(m);
    addLabel(label, W(lp[0], lp[1], 0.6), "c3d-road");
  };
  street([[20, 1852], [1350, 1852], [1338, 1912], [20, 1912]], "Đường Võ Văn Ngân", [1000, 1882]);
  street([[1150, 826], [1414, 1276], [1414, 1500], [1345, 1852], [1400, 1852], [1466, 1500], [1466, 1268], [1198, 808]], "Đường Lê Văn Chí", [1440, 1390]);
  // vạch giữa đường Võ Văn Ngân
  for (let x = 40; x < 1320; x += 46) { const d = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .25), new THREE.MeshBasicMaterial({ color: 0xffffff })); d.rotation.x = -Math.PI / 2; d.position.copy(W(x, 1882, 0.06)); scene.add(d); }

  // ---------- đường nội bộ (nhựa xám nhạt + vạch đứt) ----------
  const roadM = mat(0xe3e7ef), dashM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  ROADS.forEach((pts) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = W(pts[i][0], pts[i][1]), b = W(pts[i + 1][0], pts[i + 1][1]), len = a.distanceTo(b), ang = -Math.atan2(b.z - a.z, b.x - a.x);
      const r = new THREE.Mesh(new THREE.BoxGeometry(len + 3.2, .08, 3.2), roadM);
      r.position.copy(a.clone().add(b).multiplyScalar(.5)).setY(0.44); r.rotation.y = ang; r.receiveShadow = true; scene.add(r);
      for (let t = 1.5; t < len - 1; t += 3) {
        const d = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .16), dashM);
        d.rotation.set(-Math.PI / 2, 0, ang); d.position.copy(a.clone().lerp(b, t / len)).setY(0.5); scene.add(d);
      }
    }
  });

  // ---------- cỏ, sân lát ----------
  const grassM = mat(0x93d38a), grass2 = mat(0x84c97c), plazaM = mat(0xdde2ec);
  GRASS.forEach(([x, y, w, h, k]) => {
    let geo;
    if (k === "lawn") {       // bãi cỏ trước khu A có khoảng sân bán nguyệt
      const sh = flat([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
      const hole = new THREE.Path(); const c = W(x + w / 2, y);
      hole.absarc(c.x, -c.z, 7.4, Math.PI, 0, true); hole.lineTo(c.x - 7.4, -c.z);
      sh.holes.push(hole);
      geo = new THREE.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false });
      const g = new THREE.Mesh(geo, grassM); g.rotation.x = -Math.PI / 2; g.position.y = 0.42; g.receiveShadow = true; scene.add(g);
      return;
    }
    const g = new THREE.Mesh(new THREE.BoxGeometry(w / S, .3, h / S), w * h > 20000 ? grassM : grass2);
    g.position.copy(W(x + w / 2, y + h / 2, 0.55)); g.receiveShadow = true; scene.add(g);
  });
  PLAZA.forEach(([x, y, w, h]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w / S, .2, h / S), plazaM); p.position.copy(W(x + w / 2, y + h / 2, 0.5)); p.receiveShadow = true; scene.add(p); });

  // ---------- sân vận động ----------
  {
    const [x, y, w, h] = FIELD;
    const f = new THREE.Mesh(new THREE.BoxGeometry(w / S, .35, h / S), mat(0x6fc26a)); f.position.copy(W(x + w / 2, y + h / 2, 0.6)); f.receiveShadow = true; scene.add(f);
    for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w / S - 2, (h / S - 2) / 16), new THREE.MeshBasicMaterial({ color: 0x5fb35a })); s.rotation.x = -Math.PI / 2; s.position.copy(W(x + w / 2, y + 10 + (h - 20) * (i * 2 + .5) / 16, 0.79)); scene.add(s); }
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w / S - 2.4, h / S - 2.4)), new THREE.LineBasicMaterial({ color: 0xffffff }));
    lines.rotation.x = -Math.PI / 2; lines.position.copy(W(x + w / 2, y + h / 2, 0.82)); scene.add(lines);
    const mid = new THREE.Mesh(new THREE.PlaneGeometry(w / S - 2.4, .12), new THREE.MeshBasicMaterial({ color: 0xffffff })); mid.rotation.x = -Math.PI / 2; mid.position.copy(W(x + w / 2, y + h / 2, 0.82)); scene.add(mid);
    const c = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.86, 40), new THREE.MeshBasicMaterial({ color: 0xffffff })); c.rotation.x = -Math.PI / 2; c.position.copy(W(x + w / 2, y + h / 2, 0.83)); scene.add(c);
    [y + 4, y + h - 4].forEach((gy) => { const g = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, .12), mat(0xffffff)); g.position.copy(W(x + w / 2, gy, 1.2)); scene.add(g); });
    addLabel("Sân vận động", W(x + w / 2, y + h / 2, 2), "c3d-soft");
  }

  // ---------- toà nhà có cửa sổ ----------
  const COL = { d: 0x4b63de, l: 0x9fb2f4, r: 0xff8597, w: 0xeef1f8 };
  function windowTex(base, win) {
    const c = document.createElement("canvas"); c.width = 64; c.height = 64;
    const g = c.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, 64, 64);
    g.fillStyle = win; for (let i = 0; i < 4; i++) g.fillRect(4 + i * 15, 18, 10, 26);
    g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(0, 58, 64, 6);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const TEX = { d: windowTex("#4b63de", "#c9d6ff"), l: windowTex("#9fb2f4", "#eef2ff"), r: windowTex("#ff8597", "#ffe3e8"), w: windowTex("#eef1f8", "#c7d2ea") };
  const roofM = mat(0xf2f4fa), edgeM = new THREE.LineBasicMaterial({ color: 0x24338f, transparent: true, opacity: .25 }), acM = mat(0xcfd5e3);
  const FLOOR = 1.5;
  function building(x, y, w, h, floors, k) {
    const ht = floors * FLOOR, gw = w / S, gd = h / S;
    const side = (rep) => { const t = TEX[k].clone(); t.needsUpdate = true; t.repeat.set(rep, floors); return new THREE.MeshStandardMaterial({ map: t, roughness: .8 }); };
    const g = new THREE.BoxGeometry(gw, ht, gd);
    const sx = side(Math.max(1, Math.round(gd / 1.6))), sz = side(Math.max(1, Math.round(gw / 1.6)));
    const m = new THREE.Mesh(g, [sx, sx, roofM, roofM, sz, sz]);
    m.position.copy(W(x + w / 2, y + h / 2, ht / 2 + 0.45)); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeM); e.position.copy(m.position); scene.add(e);
    // tường mái + cục máy lạnh trên mái
    if (floors >= 3 && gw > 3 && gd > 3) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(gw, .4, gd), mat(COL[k])); p.position.copy(m.position).setY(ht + 0.65); scene.add(p);
      const ins = new THREE.Mesh(new THREE.BoxGeometry(gw - .5, .42, gd - .5), roofM); ins.position.copy(p.position).setY(ht + 0.67); scene.add(ins);
      const n = Math.min(3, Math.floor(gw * gd / 25) + 1);
      for (let i = 0; i < n; i++) { const a = new THREE.Mesh(new THREE.BoxGeometry(.9, .6, .9), acM); a.position.copy(m.position).add(new THREE.Vector3((i - (n - 1) / 2) * Math.min(2, gw / 4), ht / 2 + .5, gd / 5)); a.castShadow = true; scene.add(a); }
    }
    return m;
  }
  const nameLabels = [];
  BUILDINGS.forEach(([x, y, w, h, fl, k, name]) => {
    building(x, y, w, h, fl, k);
    if (name) nameLabels.push(addLabel(name, W(x + w / 2, y + h / 2, fl * FLOOR + 2), "c3d-soft c3d-name"));
  });

  // Nhà thi đấu: mái vòm
  {
    const [x, y, w, h] = ARENA;
    const base = building(x, y, w, h, 4, "l");
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(h / S / 2, h / S / 2, w / S, 32, 1, false, 0, Math.PI), mat(0xdfe6ff, { roughness: .4 }));
    roof.rotation.z = Math.PI / 2; roof.position.copy(base.position).setY(4 * FLOOR + 0.45); roof.scale.set(1, 1, .45); roof.castShadow = true; scene.add(roof);
    addLabel("Nhà thi đấu", W(x + w / 2, y + h / 2, 10), "c3d-soft c3d-name");
  }

  // Hội trường lớn (điểm hẹn): mái đỏ, cột trước, cờ
  {
    const [x, y, w, h] = HALL;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w / S, 6.5, h / S), mat(0xffffff));
    body.position.copy(W(x + w / 2, y + h / 2, 3.7)); body.castShadow = true; body.receiveShadow = true; scene.add(body);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(w / S * .5, 5, h / S + 2.4), mat(0xf6f7fb)); wing.position.copy(body.position).setY(2.95); wing.castShadow = true; scene.add(wing);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0, Math.hypot(w, h) / S / 2 * 1.02, 3.6, 4, 1), mat(0xd7263d, { roughness: .6 }));
    roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.hypot(w, h) * 1.42, 1, h / Math.hypot(w, h) * 1.42); roof.position.copy(body.position).setY(8.75); roof.castShadow = true; scene.add(roof);
    for (let i = 0; i < 6; i++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 4.6, 10), mat(0xffffff)); col.position.copy(W(x + 14 + i * (w - 28) / 5, y + h + 4, 2.75)); col.castShadow = true; scene.add(col); }
    const can = new THREE.Mesh(new THREE.BoxGeometry(w / S * .8, .35, 1.4), mat(0xd7263d)); can.position.copy(W(x + w / 2, y + h + 4, 5.2)); can.castShadow = true; scene.add(can);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 8), mat(0x9aa4bd)); pole.position.copy(W(x + w + 8, y + h + 8, 4.4)); scene.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.3), new THREE.MeshStandardMaterial({ color: 0xda251d, side: THREE.DoubleSide })); flag.position.copy(pole.position).add(new THREE.Vector3(1, 3.2, 0)); scene.add(flag);
    M.flag = flag;
  }

  // đài phun nước + lối đi chéo
  {
    const p = W(FOUNTAIN[0], FOUNTAIN[1]);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, .5, 32), mat(0xe9edf5)); rim.position.copy(p).setY(.75); scene.add(rim);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .1, 32), mat(0x6fb6ff, { roughness: .2, metalness: .1 })); water.position.copy(p).setY(1.0); scene.add(water);
    const jet = new THREE.Mesh(new THREE.ConeGeometry(.25, 1.6, 12), new THREE.MeshStandardMaterial({ color: 0xbfe2ff, transparent: true, opacity: .8 })); jet.position.copy(p).setY(1.8); scene.add(jet); M.jet = jet;
    const a = W(700, 1418), b = W(775, 1352), len = a.distanceTo(b);
    const path = new THREE.Mesh(new THREE.BoxGeometry(len, .1, 1.4), plazaM); path.position.copy(a.clone().add(b).multiplyScalar(.5)).setY(.62); path.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); scene.add(path);
  }

  // ---------- nhà xe: mái che vàng, số hàng H1–H4 ----------
  {
    const [x, y, w, h] = PARK;
    const p = new THREE.Mesh(new THREE.BoxGeometry(w / S, .3, h / S), mat(0xd6dbe7)); p.position.copy(W(x + w / 2, y + h / 2, 0.55)); p.receiveShadow = true; scene.add(p);
    const rows = 4, colM = mat(0x8a93b4), roofYM = mat(0xffcf4d, { transparent: true, opacity: .9 }), bikeM = new THREE.InstancedMesh(new THREE.BoxGeometry(.4, .85, 1.5), mat(0x3a4373), 260);
    let bi = 0; const m4 = new THREE.Matrix4();
    for (let r = 0; r < rows; r++) {
      const rx = x + 16 + r * ((w - 32) / (rows - 1));
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.4, .18, h / S - 2.5), roofYM); roof.position.copy(W(rx, y + h / 2, 3.1)); roof.rotation.z = r % 2 ? .08 : -.08; roof.castShadow = true; scene.add(roof);
      for (let c = 0; c < 5; c++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 2.6), colM); col.position.copy(W(rx, y + 16 + c * (h - 32) / 4, 1.8)); scene.add(col); }
      for (let c = 0; c < 60 && bi < 260; c++) { if ((r * 13 + c * 7) % 6 === 0) continue; const v = W(rx + (c % 2 ? 4 : -4), y + 12 + c * ((h - 24) / 60), 1.15); m4.makeTranslation(v.x, v.y, v.z); bikeM.setMatrixAt(bi++, m4); }
      addLabel("H" + (r + 1), W(rx, y + h - 6, 3.8), "c3d-row");
    }
    bikeM.count = bi; bikeM.castShadow = true; scene.add(bikeM);
    addLabel("🏍️ " + (CFG.parkingLabel || "Nhà xe"), W(x + w / 2, y + h * .55, 6), "c3d-park");
    addLabel("cuối nhà xe", W(PX, y + 8, 4.2), "c3d-row");
  }

  // ---------- cổng ----------
  Object.entries(GATES).forEach(([k, g]) => {
    const [x, y] = g.p;
    if (g.main) {   // cổng chính: 2 trụ nâu + bảng tên trường
      const pm = mat(0x7a3b2e);
      [-1, 1].forEach((d) => { const c = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6, 1.3), pm); c.position.copy(W(x, y, 3.4)).add(new THREE.Vector3(d * 5, 0, 0)); c.castShadow = true; scene.add(c); });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.6, 1), pm); beam.position.copy(W(x, y, 6.8)); beam.castShadow = true; scene.add(beam);
      const cv = document.createElement("canvas"); cv.width = 512; cv.height = 64; const cg = cv.getContext("2d");
      cg.fillStyle = "#7a3b2e"; cg.fillRect(0, 0, 512, 64); cg.fillStyle = "#ffe8b0"; cg.font = "bold 30px sans-serif"; cg.textAlign = "center"; cg.textBaseline = "middle"; cg.fillText("HCM-UTE", 256, 34);
      const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.2), new THREE.MeshBasicMaterial({ map: st })); sign.position.copy(W(x, y + 5.2, 6.8)); scene.add(sign);
    } else {
      const pm = mat(0x7a86b8);
      [-1, 1].forEach((d) => { const c = new THREE.Mesh(new THREE.BoxGeometry(.7, 3, .7), pm); c.position.copy(W(x, y, 1.9)).add(k === "phu" ? new THREE.Vector3(d * 2.2, 0, 0) : new THREE.Vector3(d * 1.8, 0, d * -1.3)); c.castShadow = true; scene.add(c); });
    }
    addLabel(g.label, W(x, y + (g.main ? 6 : 0), g.main ? 10 : 5.5), g.main ? "c3d-gate main" : "c3d-gate");
  });

  // ---------- cây xanh (tán tròn + thông) ----------
  {
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.25, 1), mat(0x4fae60, { flatShading: true }), 220);
    const pine = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 2.8, 7), mat(0x3d9a57, { flatShading: true }), 120);
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.18, .26, 1.5), mat(0x8f6b4a), 340);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let nc = 0, np = 0, nt = 0;
    const inside = (px, py, r) => px > r[0] && px < r[0] + r[2] && py > r[1] && py < r[1] + r[3];
    const place = (px, py) => {
      if (inside(px, py, FIELD) || inside(px, py, [FIELD[0] - 4, FIELD[1] - 4, FIELD[2] + 8, FIELD[3] + 8])) return;
      const v = W(px, py), s = .75 + rnd() * .55;
      if (rnd() < .3 && np < 120) { m4.compose(new THREE.Vector3(v.x, 2.2 * s + .4, v.z), q, new THREE.Vector3(s, s, s)); pine.setMatrixAt(np++, m4); }
      else if (nc < 220) { m4.compose(new THREE.Vector3(v.x, 2.5 * s + .3, v.z), q, new THREE.Vector3(s, s * .9, s)); crown.setMatrixAt(nc++, m4); }
      if (nt < 340) { m4.compose(new THREE.Vector3(v.x, 1.15, v.z), q, new THREE.Vector3(1, 1, 1)); trunk.setMatrixAt(nt++, m4); }
    };
    GRASS.forEach(([x, y, w, h, k]) => {
      if (k === "lawn") { for (let i = 0; i < 10; i++) place(x + 8 + i * (w - 16) / 9, y + h - 8); for (let i = 0; i < 4; i++) place(x + 8 + rnd() * 50, y + 30 + rnd() * 90), place(x + w - 58 + rnd() * 50, y + 30 + rnd() * 90); return; }
      const n = Math.max(1, Math.round(w * h / 4200));
      for (let i = 0; i < n; i++) place(x + 6 + rnd() * (w - 12), y + 6 + rnd() * (h - 12));
    });
    for (let x = 40; x < 1320; x += 34) place(x, 1845);           // hàng cây dọc Võ Văn Ngân
    for (let y = 1480; y < 1740; y += 26) place(672, y);            // dọc đường đi bộ
    crown.count = nc; pine.count = np; trunk.count = nt;
    [crown, pine, trunk].forEach((m) => { m.castShadow = true; scene.add(m); });
  }

  // ---------- điểm hẹn ----------
  const pin = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 24), mat(0xd7263d, { emissive: 0x4a0710 })); cone.rotation.x = Math.PI; cone.position.y = 1.6;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.3, 24, 16), mat(0xd7263d, { emissive: 0x4a0710 })); ball.position.y = 3.4;
  pin.add(cone, ball); pin.position.copy(W(MEET[0], MEET[1], .5)); scene.add(pin);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 48), new THREE.MeshBasicMaterial({ color: 0xd7263d, transparent: true, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.copy(W(MEET[0], MEET[1], .6)); scene.add(ring);
  addLabel("📍 " + (CFG.meetLabel || "Điểm hẹn · trước Hội trường lớn"), W(MEET[0] - 40, 1292, 12), "c3d-meet");

  // ---------- tuyến đường ----------
  function tube(pts, color) {
    const path = new THREE.CurvePath(); const v = pts.map(([x, y]) => W(x, y, 1.0));
    for (let i = 0; i < v.length - 1; i++) path.add(new THREE.LineCurve3(v[i], v[i + 1]));
    const m = new THREE.Mesh(new THREE.TubeGeometry(path, 220, 0.5, 10, false), mat(color, { emissive: color, emissiveIntensity: .35 }));
    scene.add(m);
    // mũi tên chỉ hướng dọc tuyến
    const arrows = new THREE.Group(), len = path.getLength();
    for (let t = 6; t < len - 3; t += 9) {
      const a = new THREE.Mesh(new THREE.ConeGeometry(.6, 1.4, 3), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const p0 = path.getPointAt(t / len), p1 = path.getPointAt(Math.min(1, (t + .5) / len));
      a.position.copy(p0).setY(1.6); a.lookAt(p1.clone().setY(1.6)); a.rotateX(Math.PI / 2); arrows.add(a);
    }
    scene.add(arrows);
    return { mesh: m, arrows, path, len };
  }
  const ROUTES = {
    walk: [{ seg: tube(WALK, 0x0f7b5f), icon: "🚶" }],
    bike: [{ seg: tube(BIKE, 0x1f4fe0), icon: "🏍️" }, { seg: tube(PARK_TO_MEET, 0x0f7b5f), icon: "🚶" }]
  };
  // người / xe di chuyển: sprite 3D (bị toà nhà che khi đi phía sau, không nổi lên mái)
  function emojiTex(ch) {
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.fill();
    g.lineWidth = 6; g.strokeStyle = "#B08A3E"; g.stroke();
    g.font = "64px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const TRAV = { "🚶": new THREE.SpriteMaterial({ map: emojiTex("🚶"), depthTest: true }), "🏍️": new THREE.SpriteMaterial({ map: emojiTex("🏍️"), depthTest: true }) };
  const tObj = new THREE.Sprite(TRAV["🚶"]); tObj.scale.set(3.6, 3.6, 1); scene.add(tObj);

  // điểm sáng khi bấm vào một bước
  const spot = new THREE.Mesh(new THREE.RingGeometry(2, 2.6, 48), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, side: THREE.DoubleSide }));
  spot.rotation.x = -Math.PI / 2; spot.visible = false; scene.add(spot);

  // ---------- nhãn ----------
  function addLabel(text, pos, cls) {
    const d = document.createElement("div"); d.className = "c3d-label " + (cls || ""); d.textContent = text;
    const o = new CSS2DObject(d); o.position.copy(pos); scene.add(o); return o;
  }

  // ---------- camera bay mượt ----------
  let fly = null;
  function flyTo(pos, target, ms = 1100) {
    if (reduce) { camera.position.copy(pos); controls.target.copy(target); return; }
    fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), s: performance.now(), d: ms };
  }
  function focusPoint(px, py) {
    const t = W(px, py, 0), off = new THREE.Vector3(-12, 46, 40);
    flyTo(t.clone().add(off), t);
    spot.position.copy(t).setY(.7); spot.visible = true; spot.userData.t = performance.now();
  }

  // ---------- điều khiển ----------
  let mode = "walk", t0 = performance.now();
  function setMode(m) {
    mode = m;
    Object.entries(ROUTES).forEach(([k, segs]) => segs.forEach((s) => { s.seg.mesh.visible = s.seg.arrows.visible = k === m; }));
    document.querySelectorAll("[data-route]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.route === m)));
    document.querySelectorAll("[data-steps]").forEach((el) => el.classList.toggle("hidden", el.dataset.steps !== m));
    document.querySelectorAll(".route-steps li").forEach((li) => li.classList.remove("on"));
    spot.visible = false; t0 = performance.now();
  }
  document.querySelectorAll("[data-route]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.route)));
  const $ = (id) => document.getElementById(id);
  if ($("c3d-reset")) $("c3d-reset").onclick = () => { flyTo(HOME.pos, HOME.target); spot.visible = false; };
  if ($("c3d-top")) $("c3d-top").onclick = () => flyTo(TOP.pos, TOP.target);
  if ($("c3d-meet")) $("c3d-meet").onclick = () => focusPoint(MEET[0], MEET[1]);
  if ($("c3d-names")) {
    const sync = () => nameLabels.forEach((o) => { o.visible = $("c3d-names").checked; o.element.style.display = $("c3d-names").checked ? "" : "none"; });
    $("c3d-names").onchange = sync; sync();
  }
  // bấm vào từng bước -> camera bay tới
  function bindSteps() {
    ["walk", "bike"].forEach((m) => {
      document.querySelectorAll('[data-steps="' + m + '"] li').forEach((li, i) => {
        li.tabIndex = 0; li.setAttribute("role", "button");
        const go = () => {
          if (mode !== m) setMode(m);
          document.querySelectorAll(".route-steps li").forEach((x) => x.classList.toggle("on", x === li));
          const p = STEP_FOCUS[m][Math.min(i, STEP_FOCUS[m].length - 1)]; focusPoint(p[0], p[1]);
          box.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
        };
        li.onclick = go; li.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
      });
    });
  }
  bindSteps();
  new MutationObserver(bindSteps).observe(document.querySelector(".c3d-wrap") || document.body, { childList: true, subtree: true });

  // ---------- vòng lặp ----------
  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h); labelR.setSize(w, h);
    camera.aspect = w / h; camera.fov = w / h < 0.9 ? 52 : 40; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(box); resize();
  const state = (window.__campus = { visible: true });
  setMode("walk");
  flyTo(HOME.pos, HOME.target, 1800);   // chuyển động mở màn duy nhất: bay từ trên cao xuống
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  renderer.setAnimationLoop((t) => {
    if (!state.visible) return;
    if (fly) {
      const k = Math.min(1, (t - fly.s) / fly.d), e = ease(k);
      camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e);
      if (k >= 1) fly = null;
    }
    controls.update();
    const segs = ROUTES[mode], total = segs.reduce((a, s) => a + s.seg.len, 0);
    const dur = total * 85, k = reduce ? 1 : ((t - t0) % (dur + 1400)) / dur;
    let d = Math.min(k, 1) * total, cur = segs[segs.length - 1], local = 1;
    for (const s of segs) { if (d <= s.seg.len) { cur = s; local = d / s.seg.len; break; } d -= s.seg.len; }
    const pt = cur.seg.path.getPointAt(Math.min(Math.max(local, 0), .999));
    if (pt) tObj.position.copy(pt).add(new THREE.Vector3(0, 2.3, 0));
    if (tObj.material !== TRAV[cur.icon]) tObj.material = TRAV[cur.icon];
    if (!reduce) {
      pin.position.y = .5 + Math.sin(t / 380) * .5;
      const p = (t / 1600) % 1; ring.scale.setScalar(1 + p * 2.4); ring.material.opacity = 1 - p;
      if (M.flag) M.flag.rotation.y = Math.sin(t / 500) * .25;
      if (M.jet) M.jet.scale.y = 1 + Math.sin(t / 200) * .15;
      if (spot.visible) { const q = ((t - spot.userData.t) / 1200) % 1; spot.scale.setScalar(1 + q * .8); spot.material.opacity = 1 - q * .7; }
    }
    renderer.render(scene, camera); labelR.render(scene, camera);
  });
}
