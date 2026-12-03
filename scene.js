let threeScene; // 宣告全域變數儲存 Three.js 的 3D 場景物件
let waterSurface; // 宣告全域變數儲存 #0077b6 水面網格
let movingActors = []; // 宣告全域陣列儲存所有在平台上移動的路人與騎腳踏車路人
let selectableCharacters = []; // 宣告全域陣列儲存四位可選擇角色（Hello Kitty、Kuromi、Cinnamoroll、小孩）
let selectedCharacterIndex = 0; // 宣告全域變數記錄目前被選取的角色索引

let customPlayerGroup = null; // 宣告全域變數儲存玩家自訂角色 3D 群組
let customPlayerPos = new THREE.Vector3(0, 0.88, 2.2); // 宣告全域變數儲存玩家目前 3D 位置
let customPlayerTarget = null; // 宣告全域變數儲存滑鼠點擊後玩家前往的目標位置
let customPlayerRadius = 0.42; // 宣告全域變數儲存玩家碰撞半徑
let customPetMesh = null; // 宣告全域變數儲存玩家寵物網格（若開啟攜帶寵物）

let walkableRects = []; // 宣告陣列儲存所有可通行平面矩形區域
let walkableSegments = []; // 宣告陣列儲存斜向橋樑線段 { ax, az, bx, bz, halfWidth }
let obstacleColliders = []; // 宣告陣列儲存不可穿越物品的圓柱碰撞體 { x, z, radius }

// 定義 5 個集章點座標（分布於中央主平台與春、夏、秋、冬四個季節平台上，避開物品與路中）
const stampPointDefs = [ // 宣告 5 個集章點陣列
  { id: 0, title: '主平台集章點', pos: new THREE.Vector3( 0.0, 0.88,  3.8), solved: false }, // 集章點 1：中央主平台前方
  { id: 1, title: '春之平台集章點', pos: new THREE.Vector3(-12.5, 0.88, -11.5), solved: false }, // 集章點 2：春之平台
  { id: 2, title: '夏之平台集章點', pos: new THREE.Vector3( 12.5, 0.88, -11.5), solved: false }, // 集章點 3：夏之平台
  { id: 4, title: '秋之平台集章點', pos: new THREE.Vector3(-12.5, 0.88,  11.5), solved: false }, // 集章點 4：秋之平台
  { id: 3, title: '冬之平台集章點', pos: new THREE.Vector3( 12.5, 0.88,  11.5), solved: false }  // 集章點 5：冬之平台
]; // 集章點陣列結束

// 定義加大後的中央主平台與加大後的四個季節平台（春、夏、秋、冬）
const platformDefs = [ // 宣告平台定義陣列
  { id: 'hub',    name: '中央主平台', season: null,     color: 0xf7dc6f, x:   0.0, z:   0.0, w: 12.6, d: 12.6 }, // 加大中央主平台
  { id: 'spring', name: '春之平台',   season: 'spring', color: 0xffd6e7, x: -15.5, z: -15.5, w: 11.2, d: 11.2 }, // 加大春之平台（左後）
  { id: 'summer', name: '夏之平台',   season: 'summer', color: 0x80ed99, x:  15.5, z: -15.5, w: 11.2, d: 11.2 }, // 加大夏之平台（右後）
  { id: 'autumn', name: '秋之平台',   season: 'autumn', color: 0xf4a261, x: -15.5, z:  15.5, w: 11.2, d: 11.2 }, // 加大秋之平台（左前）
  { id: 'winter', name: '冬之平台',   season: 'winter', color: 0xcaf0f8, x:  15.5, z:  15.5, w: 11.2, d: 11.2 }  // 加大冬之平台（右前）
]; // 平台定義陣列結束

function initWorldScene(playerConfig) { // 定義初始化完整 3D 場景的主函式
  threeScene = new THREE.Scene(); // 初始化 Three.js 3D 場景
  threeScene.background = new THREE.Color(0xdcf0ff); // 設定天空背景色
  threeScene.fog = new THREE.FogExp2(0xdcf0ff, 0.0065); // 加入指數霧效

  walkableRects = []; // 重設可通行矩形陣列
  walkableSegments = []; // 重設可通行橋樑線段陣列
  obstacleColliders = []; // 重設障礙物碰撞體陣列
  selectableCharacters = []; // 重設可選角色陣列
  movingActors = []; // 重設移動人物陣列

  stampPointDefs.forEach((sp) => { // 重設 5 個集章點答題狀態
    sp.solved = false; // 初始皆為未答對狀態
  }); // 重設迴圈結束

  addSceneLights(); // 建立環境光與柔和陰影平行光源
  buildWaterSurface(); // 建立顏色為 #0077b6 的水面
  buildPlatformsAndBridges(); // 建立加大中央主平台、加大四個季節平台與連接橋樑
  buildTokyoTowerAndSeasonalLandmarks(); // 建立東京鐵塔與四個季節平台日本景點
  buildTreesBenchesAndLamps(); // 建立不擋在路中間的綠/紫多面體樹、長椅與路燈
  buildSelectableCharacters(); // 建立 Hello Kitty、Kuromi、Cinnamoroll 與一位小孩
  buildCustomPlayerCharacter(playerConfig || {}); // 建立玩家自訂外觀角色
  buildMovingWalkersAndCyclists(); // 建立在平台上移動且不穿越物品的路人與單車騎士
} // initWorldScene 函式結束

function registerWalkableRect(minX, maxX, minZ, maxZ) { // 定義登錄可通行平面矩形範圍的函式
  walkableRects.push({ minX, maxX, minZ, maxZ }); // 加入可通行矩形陣列
} // registerWalkableRect 函式結束

function registerWalkableSegment(ax, az, bx, bz, halfWidth) { // 定義登錄斜向橋樑可通行線段範圍的函式
  walkableSegments.push({ ax, az, bx, bz, halfWidth }); // 加入橋樑線段陣列
} // registerWalkableSegment 函式結束

function pointToSegmentDist2D(px, pz, ax, az, bx, bz) { // 定義計算點到 2D 線段最短距離的函式
  const vx = bx - ax; // 線段 X 分量
  const vz = bz - az; // 線段 Z 分量
  const wx = px - ax; // 起點到點 X 分量
  const wz = pz - az; // 起點到點 Z 分量
  const lenSq = vx * vx + vz * vz; // 線段長度平方
  if (lenSq <= 0.00001) return Math.hypot(px - ax, pz - az); // 退化為點距離
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)); // 投影比例限制在 [0, 1]
  const projX = ax + t * vx; // 最近點 X
  const projZ = az + t * vz; // 最近點 Z
  return Math.hypot(px - projX, pz - projZ); // 回傳最短距離
} // pointToSegmentDist2D 函式結束

function registerObstacle(x, z, radius) { // 定義登錄不可穿越物品圓形碰撞體的函式
  obstacleColliders.push({ x, z, radius }); // 加入碰撞體陣列
} // registerObstacle 函式結束

function isPointWalkable(x, z, margin) { // 定義檢查 (x, z) 是否在任一平台矩形或斜向橋樑線段內的函式
  for (let i = 0; i < walkableRects.length; i++) { // 逐一檢查可通行平台矩形
    const r = walkableRects[i]; // 取得矩形邊界
    if ( // 判斷是否在矩形範圍內
      x >= r.minX + margin && // 左邊界
      x <= r.maxX - margin && // 右邊界
      z >= r.minZ + margin && // 上邊界
      z <= r.maxZ - margin    // 下邊界
    ) { // 符合條件
      return true; // 回傳可通行
    } // 判斷結束
  } // 迴圈結束

  for (let i = 0; i < walkableSegments.length; i++) { // 逐一檢查斜向橋樑線段
    const seg = walkableSegments[i]; // 取得橋樑線段
    const allowedHalfW = Math.max(0.25, seg.halfWidth - margin); // 扣除安全邊距後的半寬
    if (pointToSegmentDist2D(x, z, seg.ax, seg.az, seg.bx, seg.bz) <= allowedHalfW) { // 在橋面寬度內
      return true; // 回傳可通行
    } // 判斷結束
  } // 迴圈結束

  return false; // 不在任何可通行區域內
} // isPointWalkable 函式結束

function constrainToWalkableAndObstacles(pos, prevPos, agentRadius) { // 定義限制在可通行平台/橋樑內且不穿越物品的函式
  const margin = agentRadius + 0.06; // 距離邊緣安全內距

  // 1. 若超出可通行區域，嘗試沿單軸滑動或還原至上一合法位置
  if (!isPointWalkable(pos.x, pos.z, margin)) { // 超出可通行範圍
    const tryX = new THREE.Vector3(pos.x, pos.y, prevPos.z); // 嘗試僅沿 X 移動
    const tryZ = new THREE.Vector3(prevPos.x, pos.y, pos.z); // 嘗試僅沿 Z 移動
    if (isPointWalkable(tryX.x, tryX.z, margin)) { // 可沿 X 滑動
      pos.z = prevPos.z; // 還原 Z
    } else if (isPointWalkable(tryZ.x, tryZ.z, margin)) { // 可沿 Z 滑動
      pos.x = prevPos.x; // 還原 X
    } else { // 兩軸皆超出則還原
      pos.x = prevPos.x; // 還原 X
      pos.z = prevPos.z; // 還原 Z
    } // 滑動分支結束
  } // 邊界判斷結束

  // 2. 與所有物品做圓形推開碰撞，避免穿越
  for (let i = 0; i < obstacleColliders.length; i++) { // 逐一檢查障礙物
    const obs = obstacleColliders[i]; // 障礙物
    const dx = pos.x - obs.x; // X 差值
    const dz = pos.z - obs.z; // Z 差值
    const dist = Math.hypot(dx, dz); // 平面距離
    const minDist = obs.radius + agentRadius; // 最小允許距離

    if (dist < minDist) { // 若發生重疊／穿越
      if (dist > 0.0001) { // 沿推離方向推開
        const push = (minDist - dist) / dist; // 推開比例
        pos.x += dx * push; // 推開 X
        pos.z += dz * push; // 推開 Z
      } else { // 若恰巧重疊中心
        pos.x += minDist; // 往 X 正向推開
      } // 重疊分支結束
    } // 碰撞判斷結束
  } // 障礙物迴圈結束

  // 3. 推開後若離開可通行邊界，還原至前一步位置確保不會掉出平台
  if (!isPointWalkable(pos.x, pos.z, margin)) { // 再次檢查邊界
    pos.x = prevPos.x; // 還原 X
    pos.z = prevPos.z; // 還原 Z
  } // 邊界檢查結束
} // constrainToWalkableAndObstacles 函式結束

function addSceneLights() { // 定義場景光源與柔和陰影設定函式
  const ambient = new THREE.AmbientLight(0xffffff, 0.65); // 建立白色環境光
  threeScene.add(ambient); // 加入場景

  const hemi = new THREE.HemisphereLight(0xeef7ff, 0x0077b6, 0.35); // 建立半球光模擬天空與 #0077b6 海水反光
  hemi.position.set(0, 40, 0); // 位置
  threeScene.add(hemi); // 加入場景

  const dirLight = new THREE.DirectionalLight(0xfffdf5, 0.88); // 建立暖白色平行方向光作為主光源
  dirLight.position.set(26, 40, 24); // 主光源位於右上方
  dirLight.castShadow = true; // 開啟柔和陰影投射
  dirLight.shadow.mapSize.width = 2048; // 陰影貼圖寬度 2048
  dirLight.shadow.mapSize.height = 2048; // 陰影貼圖高度 2048
  dirLight.shadow.camera.near = 1; // 最近裁切距離
  dirLight.shadow.camera.far = 120; // 最遠裁切距離
  const shadowExtent = 36; // 陰影計算邊界半徑
  dirLight.shadow.camera.left = -shadowExtent; // 左邊界
  dirLight.shadow.camera.right = shadowExtent; // 右邊界
  dirLight.shadow.camera.top = shadowExtent; // 上邊界
  dirLight.shadow.camera.bottom = -shadowExtent; // 下邊界
  dirLight.shadow.bias = -0.0005; // 避免自陰影條紋
  dirLight.shadow.radius = 4; // 柔和陰影模糊半徑
  threeScene.add(dirLight); // 加入場景
} // addSceneLights 函式結束

function buildWaterSurface() { // 定義建立顏色為 #0077b6 水面的函式
  const geo = new THREE.PlaneGeometry(260, 260, 32, 32); // 建立寬高 260 的水面平面幾何體
  const mat = new THREE.MeshPhongMaterial({ // 建立 #0077b6 海水材質
    color: 0x0077b6, // 指定海水顏色為 0x0077b6（#0077b6）
    emissive: 0x005582, // 搭配同色系深調自發光
    emissiveIntensity: 0.25, // 自發光強度
    specular: 0x90e0ef, // 水面高光反射
    shininess: 85, // 高光銳利度
    transparent: true, // 啟用透明度
    opacity: 0.95 // 不透明度
  }); // 材質結束
  waterSurface = new THREE.Mesh(geo, mat); // 建立水面網格
  waterSurface.rotation.x = -Math.PI / 2; // 水平鋪設水面
  waterSurface.position.y = 0; // 水面高度位於 Y = 0
  waterSurface.receiveShadow = true; // 接收上方柔和陰影
  threeScene.add(waterSurface); // 加入場景
} // buildWaterSurface 函式結束

function makeHazardStripeTexture() { // 定義繪製黃黑斜條紋貼圖的函式
  const c = document.createElement('canvas'); // 建立離屏 Canvas 畫布
  c.width = 256; // 貼圖寬度 256
  c.height = 64; // 貼圖高度 64
  const ctx = c.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = '#f1c40f'; // 黃色底色
  ctx.fillRect(0, 0, c.width, c.height); // 填滿黃色

  ctx.fillStyle = '#1c1c1c'; // 黑色斜條紋
  const stripeW = 24; // 每條黑斜線寬度
  for (let x = -64; x < c.width + 64; x += stripeW * 2) { // 迴圈繪製斜條紋
    ctx.beginPath(); // 開始路徑
    ctx.moveTo(x, 0); // 左上
    ctx.lineTo(x + stripeW, 0); // 右上
    ctx.lineTo(x + stripeW - 32, c.height); // 右下斜切
    ctx.lineTo(x - 32, c.height); // 左下斜切
    ctx.closePath(); // 封閉路徑
    ctx.fill(); // 填滿黑色
  } // 迴圈結束

  const tex = new THREE.CanvasTexture(c); // 建立 Three.js 貼圖
  tex.wrapS = THREE.RepeatWrapping; // 水平重複
  tex.wrapT = THREE.RepeatWrapping; // 垂直重複
  tex.repeat.set(4, 1); // 重複次數
  return tex; // 回傳黃黑斜條紋貼圖
} // makeHazardStripeTexture 函式結束

function buildPlatformsAndBridges() { // 定義建立加大中央主平台、加大四個季節平台與黃色欄杆橋樑的函式
  const stripeTex = makeHazardStripeTexture(); // 取得黃黑斜條紋貼圖
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.8 }); // 平台底面材質
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.5 }); // 平台側面黃黑斜條紋材質

  platformDefs.forEach((p) => { // 逐一建立中央主平台與四個季節平台
    const topMat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.65 }); // 平台頂面顏色
    const mats = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat]; // 六面材質
    const geo = new THREE.BoxGeometry(p.w, 0.85, p.d); // 方塊平台幾何體
    const mesh = new THREE.Mesh(geo, mats); // 建立平台網格
    mesh.position.set(p.x, 0.45, p.z); // 設定位置
    mesh.castShadow = true; // 開啟陰影
    mesh.receiveShadow = true; // 開啟接收陰影
    threeScene.add(mesh); // 加入場景

    registerWalkableRect(p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2); // 登錄可通行區域
  }); // 平台迴圈結束

  const deckY = 0.88; // 橋面高度
  buildYellowRailBridge(new THREE.Vector3(-4.4, deckY, -4.4), new THREE.Vector3(-11.6, deckY, -11.6), 2.6); // 連接主平台與春之平台
  buildYellowRailBridge(new THREE.Vector3( 4.4, deckY, -4.4), new THREE.Vector3( 11.6, deckY, -11.6), 2.6); // 連接主平台與夏之平台
  buildYellowRailBridge(new THREE.Vector3(-4.4, deckY,  4.4), new THREE.Vector3(-11.6, deckY,  11.6), 2.6); // 連接主平台與秋之平台
  buildYellowRailBridge(new THREE.Vector3( 4.4, deckY,  4.4), new THREE.Vector3( 11.6, deckY,  11.6), 2.6); // 連接主平台與冬之平台
} // buildPlatformsAndBridges 函式結束

function buildYellowRailBridge(startPos, endPos, width) { // 定義建立單座黃色欄杆橋樑並登錄精確可通行線段的函式
  const group = new THREE.Group(); // 橋樑群組
  const dist = startPos.distanceTo(endPos); // 橋樑長度
  const center = new THREE.Vector3().addVectors(startPos, endPos).multiplyScalar(0.5); // 中心點

  const deck = new THREE.Mesh( // 橋面方塊
    new THREE.BoxGeometry(width, 0.18, dist + 0.5), // 橋面尺寸
    new THREE.MeshStandardMaterial({ color: 0xd7ccc8, roughness: 0.7 }) // 橋面材質
  ); // 橋面建立結束
  deck.castShadow = true; // 開啟陰影
  deck.receiveShadow = true; // 開啟接收陰影
  group.add(deck); // 加入群組

  const railMat = new THREE.MeshStandardMaterial({ color: 0xf1c40f, roughness: 0.35, metalness: 0.2 }); // 黃色欄杆材質
  const railH = 0.75; // 欄杆高度
  const offset = width / 2 - 0.1; // 左右欄杆偏移

  [-offset, offset].forEach((ox) => { // 左右兩側黃色欄杆
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, dist), railMat); // 頂部橫桿
    topBar.position.set(ox, railH, 0); // 高度
    topBar.castShadow = true; // 開啟陰影
    group.add(topBar); // 加入群組

    const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, dist), railMat); // 中段橫桿
    midBar.position.set(ox, railH * 0.5, 0); // 高度
    midBar.castShadow = true; // 開啟陰影
    group.add(midBar); // 加入群組

    const posts = Math.max(3, Math.floor(dist / 1.1) + 1); // 立柱數量
    for (let i = 0; i < posts; i++) { // 建立圓柱立柱
      const zPos = -dist / 2 + (dist / (posts - 1)) * i; // 位置
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, railH, 8), railMat); // 立柱圓柱
      post.position.set(ox, railH / 2, zPos); // 座標
      post.castShadow = true; // 開啟陰影
      group.add(post); // 加入群組
    } // 立柱迴圈結束
  }); // 左右欄杆迴圈結束

  group.position.copy(center); // 設定橋樑位置
  group.lookAt(endPos); // 面向終點
  threeScene.add(group); // 加入場景

  const dir = new THREE.Vector3().subVectors(endPos, startPos).normalize(); // 橋樑方向向量
  const pA = startPos.clone().addScaledVector(dir, -0.8); // 延伸起點
  const pB = endPos.clone().addScaledVector(dir, 0.8); // 延伸終點
  registerWalkableSegment(pA.x, pA.z, pB.x, pB.z, width * 0.5); // 登錄精確可通行線段
} // buildYellowRailBridge 函式結束

function buildTokyoTower(x, y, z) { // 定義在中央大島嶼建立日本東京鐵塔的函式
  const g = new THREE.Group(); // 東京鐵塔群組
  const redMat = new THREE.MeshStandardMaterial({ color: 0xe74c3c, roughness: 0.4, metalness: 0.25 }); // 鐵塔紅材質
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.15 }); // 鐵塔白材質

  const segments = [ // 紅白相間鐵塔分段（由下而上）
    { y0: 0.0, h: 1.4, rBottom: 1.35, rTop: 1.0,  mat: redMat },   // 下段紅
    { y0: 1.4, h: 1.2, rBottom: 1.0,  rTop: 0.72, mat: whiteMat }, // 中下段白
    { y0: 2.6, h: 1.2, rBottom: 0.72, rTop: 0.48, mat: redMat },   // 中上段紅
    { y0: 3.8, h: 1.1, rBottom: 0.48, rTop: 0.26, mat: whiteMat }, // 上段白
    { y0: 4.9, h: 1.2, rBottom: 0.26, rTop: 0.05, mat: redMat }    // 塔尖紅
  ]; // 分段陣列結束

  segments.forEach((seg) => { // 逐段建立圓錐桁架塔身
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(seg.rTop, seg.rBottom, seg.h, 8), seg.mat); // 八角塔身
    cone.position.y = seg.y0 + seg.h / 2; // 高度
    cone.castShadow = true; // 開啟陰影
    cone.receiveShadow = true; // 開啟接收陰影
    g.add(cone); // 加入群組
  }); // 塔身迴圈結束

  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.22, 1.55), whiteMat); // 主展望台
  deck1.position.y = 2.55; // 高度
  deck1.castShadow = true; // 開啟陰影
  g.add(deck1); // 加入群組

  const deck2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.95), redMat); // 特別展望台
  deck2.position.y = 4.25; // 高度
  deck2.castShadow = true; // 開啟陰影
  g.add(deck2); // 加入群組

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 1.1, 8), whiteMat); // 鐵塔天線
  antenna.position.y = 6.6; // 高度
  g.add(antenna); // 加入群組

  g.position.set(x, y, z); // 設定東京鐵塔座標
  threeScene.add(g); // 加入場景
  registerObstacle(x, z, 1.45); // 登錄不可穿越碰撞半徑
} // buildTokyoTower 函式結束

function buildMountFuji(x, y, z, accentHex) { // 定義建立春之平台富士山景點的函式
  const g = new THREE.Group(); // 富士山群組
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x3b6998, roughness: 0.75, flatShading: true }); // 山體材質
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 2.5, 2.3, 16), baseMat); // 圓錐山體
  base.position.y = 1.15; // 高度
  base.castShadow = true; // 開啟陰影
  base.receiveShadow = true; // 開啟接收陰影
  g.add(base); // 加入群組

  const snow = new THREE.Mesh( // 山頂積雪
    new THREE.CylinderGeometry(0.4, 0.95, 0.9, 16), // 山頂圓錐
    new THREE.MeshStandardMaterial({ color: 0xfff5f8, roughness: 0.35, flatShading: true }) // 白雪材質
  ); // 山頂建立結束
  snow.position.y = 2.7; // 高度
  snow.castShadow = true; // 開啟陰影
  g.add(snow); // 加入群組

  const bush = new THREE.Mesh( // 春季櫻花多面體灌木
    new THREE.IcosahedronGeometry(0.55, 0), // 多面體球
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.6, flatShading: true }) // 櫻花粉材質
  ); // 灌木建立結束
  bush.position.set(-1.65, 0.25, 1.25); // 位置
  bush.castShadow = true; // 開啟陰影
  g.add(bush); // 加入群組

  g.position.set(x, y, z); // 設定座標
  threeScene.add(g); // 加入場景
  registerObstacle(x, z, 2.25); // 登錄碰撞半徑
} // buildMountFuji 函式結束

function buildRedTorii(x, y, z, accentHex) { // 定義建立夏之平台紅色鳥居景點的函式
  const g = new THREE.Group(); // 鳥居群組
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd9381e, roughness: 0.45 }); // 朱紅材質
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.5 }); // 黑瓦材質

  [-1.1, 1.1].forEach((px) => { // 左右主柱
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.35, 12), blackMat); // 柱礎
    base.position.set(px, 0.175, 0); // 高度
    base.castShadow = true; // 開啟陰影
    g.add(base); // 加入群組

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.8, 14), redMat); // 主柱
    pillar.position.set(px, 1.575, 0); // 高度
    pillar.castShadow = true; // 開啟陰影
    pillar.receiveShadow = true; // 開啟接收陰影
    g.add(pillar); // 加入群組
  }); // 迴圈結束

  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 0.16), redMat); // 下層橫樑
  lower.position.set(0, 2.28, 0); // 高度
  lower.castShadow = true; // 開啟陰影
  g.add(lower); // 加入群組

  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.2), blackMat); // 匾額
  tablet.position.set(0, 2.55, 0); // 高度
  g.add(tablet); // 加入群組

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.22, 0.28), redMat); // 頂部主橫樑
  topBeam.position.set(0, 2.85, 0); // 高度
  topBeam.castShadow = true; // 開啟陰影
  g.add(topBeam); // 加入群組

  const cap = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.12, 0.34), blackMat); // 黑瓦笠木
  cap.position.set(0, 3.01, 0); // 高度
  cap.castShadow = true; // 開啟陰影
  g.add(cap); // 加入群組

  const bush = new THREE.Mesh( // 夏日翠綠多面體灌木
    new THREE.IcosahedronGeometry(0.55, 0), // 多面體球
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.6, flatShading: true }) // 夏綠材質
  ); // 灌木建立結束
  bush.position.set(1.65, 0.25, 0.6); // 位置
  bush.castShadow = true; // 開啟陰影
  g.add(bush); // 加入群組

  g.position.set(x, y, z); // 設定座標
  g.rotation.y = -0.35; // 微轉向鏡頭
  threeScene.add(g); // 加入場景
  registerObstacle(x, z, 1.4); // 登錄碰撞半徑
} // buildRedTorii 函式結束

function buildGoldenPavilion(x, y, z, accentHex) { // 定義建立秋之平台金閣寺景點的函式
  const g = new THREE.Group(); // 金閣寺群組
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4d03f, roughness: 0.25, metalness: 0.65 }); // 金箔材質
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfdfefe, roughness: 0.6 }); // 白牆材質
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.75 }); // 屋頂材質

  const f1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 1.85), whiteMat); // 一樓白牆
  f1.position.y = 0.39; // 高度
  f1.castShadow = true; // 開啟陰影
  f1.receiveShadow = true; // 開啟接收陰影
  g.add(f1); // 加入群組

  const r1 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.7, 0.3, 4), roofMat); // 一樓屋頂
  r1.rotation.y = Math.PI / 4; // 對齊
  r1.position.y = 0.92; // 高度
  r1.castShadow = true; // 開啟陰影
  g.add(r1); // 加入群組

  const f2 = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.68, 1.45), goldMat); // 二樓金牆
  f2.position.y = 1.4; // 高度
  f2.castShadow = true; // 開啟陰影
  g.add(f2); // 加入群組

  const r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.35, 0.28, 4), roofMat); // 二樓屋頂
  r2.rotation.y = Math.PI / 4; // 對齊
  r2.position.y = 1.88; // 高度
  r2.castShadow = true; // 開啟陰影
  g.add(r2); // 加入群組

  const f3 = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.58, 1.08), goldMat); // 三樓金牆
  f3.position.y = 2.31; // 高度
  f3.castShadow = true; // 開啟陰影
  g.add(f3); // 加入群組

  const r3 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.96, 0.48, 4), roofMat); // 三樓尖頂
  r3.rotation.y = Math.PI / 4; // 對齊
  r3.position.y = 2.84; // 高度
  r3.castShadow = true; // 開啟陰影
  g.add(r3); // 加入群組

  const phoenix = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), goldMat); // 金鳳凰球飾
  phoenix.position.y = 3.16; // 高度
  g.add(phoenix); // 加入群組

  const bush = new THREE.Mesh( // 秋楓多面體灌木
    new THREE.IcosahedronGeometry(0.55, 0), // 多面體球
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.6, flatShading: true }) // 楓橘材質
  ); // 灌木建立結束
  bush.position.set(1.5, 0.25, 1.0); // 位置
  bush.castShadow = true; // 開啟陰影
  g.add(bush); // 加入群組

  g.position.set(x, y, z); // 設定座標
  threeScene.add(g); // 加入場景
  registerObstacle(x, z, 1.55); // 登錄碰撞半徑
} // buildGoldenPavilion 函式結束

function buildJapaneseCastle(x, y, z, accentHex) { // 定義建立冬之平台日本城堡景點的函式
  const g = new THREE.Group(); // 城堡群組
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7f8c8d, roughness: 0.85, flatShading: true }); // 石垣材質
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }); // 白牆材質
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1f2d3d, roughness: 0.65 }); // 黑瓦材質
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf1c40f, roughness: 0.3, metalness: 0.6 }); // 鯱鉾材質
  const snowMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4, flatShading: true }); // 冬雪材質

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.8, 0.78, 4), stoneMat); // 石垣底座
  base.rotation.y = Math.PI / 4; // 對齊
  base.position.y = 0.39; // 高度
  base.castShadow = true; // 開啟陰影
  base.receiveShadow = true; // 開啟接收陰影
  g.add(base); // 加入群組

  const t1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 1.6), wallMat); // 一層白牆
  t1.position.y = 1.1; // 高度
  t1.castShadow = true; // 開啟陰影
  g.add(t1); // 加入群組

  const cr1 = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.4, 0.3, 4), roofMat); // 一層黑瓦
  cr1.rotation.y = Math.PI / 4; // 對齊
  cr1.position.y = 1.58; // 高度
  cr1.castShadow = true; // 開啟陰影
  g.add(cr1); // 加入群組

  const t2 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.56, 1.12), wallMat); // 二層白牆
  t2.position.y = 2.01; // 高度
  t2.castShadow = true; // 開啟陰影
  g.add(t2); // 加入群組

  const cr2 = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 1.0, 0.28, 4), roofMat); // 二層黑瓦
  cr2.rotation.y = Math.PI / 4; // 對齊
  cr2.position.y = 2.43; // 高度
  cr2.castShadow = true; // 開啟陰影
  g.add(cr2); // 加入群組

  const t3 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 0.72), wallMat); // 三層白牆
  t3.position.y = 2.79; // 高度
  t3.castShadow = true; // 開啟陰影
  g.add(t3); // 加入群組

  const cr3 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.7, 0.38, 4), roofMat); // 三層黑瓦
  cr3.rotation.y = Math.PI / 4; // 對齊
  cr3.position.y = 3.21; // 高度
  cr3.castShadow = true; // 開啟陰影
  g.add(cr3); // 加入群組

  [-0.16, 0.16].forEach((sx) => { // 屋脊金色鯱鉾
    const shachi = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 8), goldMat); // 鯱鉾圓錐
    shachi.position.set(sx, 3.44, 0); // 高度
    g.add(shachi); // 加入群組
  }); // 迴圈結束

  const snowBush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), snowMat); // 冬雪多面體堆
  snowBush.position.set(-1.55, 0.25, 1.1); // 位置
  snowBush.castShadow = true; // 開啟陰影
  g.add(snowBush); // 加入群組

  g.position.set(x, y, z); // 設定座標
  threeScene.add(g); // 加入場景
  registerObstacle(x, z, 1.6); // 登錄碰撞半徑
} // buildJapaneseCastle 函式結束

function buildTokyoTowerAndSeasonalLandmarks() { // 定義建立中央東京鐵塔與四個季節平台日本景點的函式
  const topY = 0.88; // 平台頂面高度
  buildTokyoTower(0.0, topY, -2.4); // 中央加大島嶼：東京鐵塔

  buildMountFuji(-17.4, topY, -17.4, 0xff9ebb);     // 春之平台：富士山
  buildRedTorii(17.4, topY, -17.2, 0x2ecc71);       // 夏之平台：紅色鳥居
  buildGoldenPavilion(-17.2, topY, 17.2, 0xe67e22); // 秋之平台：金閣寺
  buildJapaneseCastle(17.2, topY, 17.2, 0xebf5fb);  // 冬之平台：日本城堡
} // buildTokyoTowerAndSeasonalLandmarks 函式結束

function buildPolyTree(x, y, z, isPurple) { // 定義建立多邊形樹的函式
  const g = new THREE.Group(); // 樹木群組

  const trunk = new THREE.Mesh( // 圓柱樹幹
    new THREE.CylinderGeometry(0.22, 0.34, 1.5, 8), // 樹幹圓柱幾何
    new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.85 }) // 咖啡色樹幹材質
  ); // 樹幹建立結束
  trunk.position.y = 0.75; // 高度貼齊平台
  trunk.castShadow = true; // 開啟陰影
  trunk.receiveShadow = true; // 開啟接收陰影
  g.add(trunk); // 加入群組

  const palette = isPurple // 依旗標選擇紫色或綠色多面體球
    ? [0x9b59b6, 0x8e44ad, 0xbb8fce] // 紫色多面體球色票
    : [0x2ecc71, 0x27ae60, 0x58d68d]; // 綠色多面體球色票

  const spheres = [ // 三顆大小不同的多面體球參數
    { r: 1.05, ox:  0.00, oy: 1.85, oz:  0.00, c: palette[0] }, // 大多面體球
    { r: 0.78, ox:  0.55, oy: 2.35, oz:  0.25, c: palette[1] }, // 中多面體球
    { r: 0.62, ox: -0.45, oy: 2.55, oz: -0.20, c: palette[2] }  // 小多面體球
  ]; // 參數結束

  spheres.forEach((s) => { // 逐一建立三顆多面體球
    const mesh = new THREE.Mesh( // 多面體球網格
      new THREE.IcosahedronGeometry(s.r, 0), // 正二十面體多面體球
      new THREE.MeshStandardMaterial({ color: s.c, roughness: 0.6, flatShading: true }) // 平面著色材質
    ); // 建立結束
    mesh.position.set(s.ox, s.oy, s.oz); // 位置
    mesh.rotation.set(s.r, s.ox, s.oz); // 切面旋轉
    mesh.castShadow = true; // 開啟柔和陰影投射
    mesh.receiveShadow = true; // 開啟接收陰影
    g.add(mesh); // 加入群組
  }); // 迴圈結束

  g.position.set(x, y, z); // 設定樹木座標
  threeScene.add(g); // 加入場景
  registerObstacle(x, z, 0.75); // 登錄樹碰撞半徑
} // buildPolyTree 函式結束

function buildBench(x, y, z, rotY) { // 定義建立長椅的函式
  const g = new THREE.Group(); // 長椅群組
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xd38b47, roughness: 0.65 }); // 木板材質
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.4, metalness: 0.5 }); // 椅腳材質

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.55), woodMat); // 座面方塊
  seat.position.set(0, 0.42, 0); // 高度
  seat.castShadow = true; // 開啟陰影
  seat.receiveShadow = true; // 開啟接收陰影
  g.add(seat); // 加入群組

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 0.08), woodMat); // 椅背方塊
  back.position.set(0, 0.72, -0.24); // 位置
  back.rotation.x = -0.15; // 微傾
  back.castShadow = true; // 開啟陰影
  back.receiveShadow = true; // 開啟接收陰影
  g.add(back); // 加入群組

  [[-0.6, -0.2], [0.6, -0.2], [-0.6, 0.2], [0.6, 0.2]].forEach(([lx, lz]) => { // 四隻方塊椅腳
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), legMat); // 椅腳方塊
    leg.position.set(lx, 0.21, lz); // 位置
    leg.castShadow = true; // 開啟陰影
    g.add(leg); // 加入群組
  }); // 迴圈結束

  g.position.set(x, y, z); // 設定長椅座標
  g.rotation.y = rotY; // 旋轉角度
  threeScene.add(g); // 加入場景
  registerObstacle(x, z, 0.85); // 登錄長椅碰撞半徑
} // buildBench 函式結束

function buildStreetLamp(x, y, z) { // 定義建立路燈的函式
  const g = new THREE.Group(); // 路燈群組
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x34495e, roughness: 0.35, metalness: 0.6 }); // 燈柱材質

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.25, 12), poleMat); // 圓柱底座
  base.position.y = 0.125; // 高度
  base.castShadow = true; // 開啟陰影
  g.add(base); // 加入群組

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.7, 12), poleMat); // 圓柱燈桿
  pole.position.y = 1.45; // 高度
  pole.castShadow = true; // 開啟陰影
  g.add(pole); // 加入群組

  const bulb = new THREE.Mesh( // 球體發光燈罩
    new THREE.SphereGeometry(0.28, 16, 16), // 燈罩球體
    new THREE.MeshStandardMaterial({ color: 0xfff9c4, emissive: 0xffd54f, emissiveIntensity: 0.85, roughness: 0.2 }) // 暖黃發光材質
  ); // 燈罩建立結束
  bulb.position.y = 2.9; // 高度
  g.add(bulb); // 加入群組

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.34, 0.16, 12), poleMat); // 圓錐頂蓋
  cap.position.y = 3.16; // 高度
  cap.castShadow = true; // 開啟陰影
  g.add(cap); // 加入群組

  g.position.set(x, y, z); // 設定路燈座標
  threeScene.add(g); // 加入場景
  registerObstacle(x, z, 0.4); // 登錄路燈碰撞半徑
} // buildStreetLamp 函式結束

function buildTreesBenchesAndLamps() { // 定義放置綠/紫多面體樹、長椅與路燈的函式
  const topY = 0.88; // 平台頂面高度

  buildPolyTree(-19.5, topY, -12.2, false); // 春之平台左側綠樹
  buildPolyTree(-12.2, topY, -19.5, true);  // 春之平台後側紫樹
  buildPolyTree( 19.5, topY, -12.2, true);  // 夏之平台右側紫樹
  buildPolyTree( 12.2, topY, -19.5, false); // 夏之平台後側綠樹
  buildPolyTree(-19.5, topY,  12.2, false); // 秋之平台左側綠樹
  buildPolyTree(-12.2, topY,  19.5, true);  // 秋之平台前側紫樹
  buildPolyTree( 19.5, topY,  12.2, false); // 冬之平台右側綠樹
  buildPolyTree( 12.2, topY,  19.5, true);  // 冬之平台前側紫樹

  buildPolyTree(-4.8, topY, -1.2, false); // 中央主平台西側綠樹
  buildPolyTree( 4.8, topY, -1.2, true);  // 中央主平台東側紫樹
  buildPolyTree(-4.8, topY,  1.4, true);  // 中央主平台西南側紫樹
  buildPolyTree( 4.8, topY,  1.4, false); // 中央主平台東南側綠樹

  buildBench(-13.8, topY, -14.2, Math.PI * 0.75);  // 春之平台長椅
  buildBench( 13.8, topY, -14.2, -Math.PI * 0.75); // 夏之平台長椅
  buildBench(-13.8, topY,  14.2, Math.PI * 0.25);   // 秋之平台長椅
  buildBench( 13.8, topY,  14.2, -Math.PI * 0.25);  // 冬之平台長椅
  buildBench( 0.0,  topY,  1.2, 0);                // 中央主平台長椅

  buildStreetLamp(-11.8, topY, -13.6); // 春之平台角落路燈
  buildStreetLamp( 11.8, topY, -13.6); // 夏之平台角落路燈
  buildStreetLamp(-11.8, topY,  13.6); // 秋之平台角落路燈
  buildStreetLamp( 11.8, topY,  13.6); // 冬之平台角落路燈
  buildStreetLamp(-3.2,  topY,  0.0);  // 中央主平台西側路燈
  buildStreetLamp( 3.2,  topY,  0.0);  // 中央主平台東側路燈
} // buildTreesBenchesAndLamps 函式結束

function buildCustomPlayerCharacter(cfg) { // 定義依玩家自訂設定建立玩家角色的函式
  const g = new THREE.Group(); // 玩家角色群組

  const shirtHex = cfg.shirtColor || '#3498db'; // 玩家設定上衣顏色
  const hairHex = cfg.hairColor || '#4a2e16'; // 玩家設定頭髮顏色
  const hasHat = Boolean(cfg.hasHat); // 是否戴帽子
  const hasBackpack = Boolean(cfg.hasBackpack); // 是否背背包
  const hasPet = Boolean(cfg.hasPet); // 是否帶著寵物

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.45 }); // 膚色材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.5 }); // 自訂上衣材質
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.65 }); // 自訂頭髮材質
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.7 }); // 長褲材質
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xe74c3c, roughness: 0.4 }); // 帽子材質
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.6 }); // 背包材質
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 }); // 眼珠材質

  const halo = new THREE.Mesh( // 腳下指示環
    new THREE.RingGeometry(0.46, 0.64, 24), // 圓環幾何
    new THREE.MeshBasicMaterial({ color: 0xff9800, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }) // 橘色環
  ); // 指示環建立結束
  halo.rotation.x = -Math.PI / 2; // 水平放置
  halo.position.y = 0.03; // 微高於地面
  g.add(halo); // 加入群組

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.44, 14), shirtMat); // 上衣圓柱
  torso.position.y = 0.48; // 高度
  torso.castShadow = true; // 開啟陰影
  g.add(torso); // 加入群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 16), skinMat); // 頭部球體
  head.position.y = 0.94; // 高度
  head.castShadow = true; // 開啟陰影
  g.add(head); // 加入群組

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.285, 16, 14), hairMat); // 頭髮球體
  hair.position.set(0, 0.98, -0.04); // 位置
  hair.castShadow = true; // 開啟陰影
  g.add(hair); // 加入群組

  [-0.09, 0.09].forEach((ex) => { // 雙眼迴圈
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), blackMat); // 眼珠
    eye.position.set(ex, 0.92, 0.25); // 位置
    g.add(eye); // 加入群組
  }); // 雙眼迴圈結束

  [-0.1, 0.1].forEach((lx) => { // 雙腿迴圈
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 10), pantsMat); // 腿圓柱
    leg.position.set(lx, 0.14, 0); // 位置
    leg.castShadow = true; // 開啟陰影
    g.add(leg); // 加入群組
  }); // 雙腿迴圈結束

  if (hasHat) { // 若勾選戴帽子
    const hatTop = new THREE.Mesh(new THREE.SphereGeometry(0.295, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hatMat); // 帽冠
    hatTop.position.set(0, 1.01, 0); // 位置
    hatTop.castShadow = true; // 開啟陰影
    g.add(hatTop); // 加入群組

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.03, 14), hatMat); // 帽舌
    brim.scale.set(1.0, 1.0, 1.35); // 拉長帽舌
    brim.position.set(0, 1.03, 0.22); // 位置
    g.add(brim); // 加入群組
  } // 帽子判斷結束

  if (hasBackpack) { // 若勾選背背包
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.18), bagMat); // 背包方塊
    bag.position.set(0, 0.52, -0.25); // 位於背後
    bag.castShadow = true; // 開啟陰影
    g.add(bag); // 加入群組
  } // 背包判斷結束

  customPlayerPos.set(0, 0.88, 2.2); // 初始位置在中央主平台前方
  customPlayerTarget = null; // 初始無點擊目標
  g.position.copy(customPlayerPos); // 設定群組位置
  threeScene.add(g); // 加入場景
  customPlayerGroup = g; // 儲存玩家群組

  if (hasPet) { // 若勾選帶著寵物
    const pet = new THREE.Group(); // 寵物群組
    const petBody = new THREE.Mesh( // 寵物身體球體
      new THREE.SphereGeometry(0.18, 14, 14), // 球體
      new THREE.MeshStandardMaterial({ color: 0xffb6c1, roughness: 0.45 }) // 粉紅寵物材質
    ); // 寵物身體建立結束
    petBody.position.y = 0.18; // 高度
    petBody.castShadow = true; // 開啟陰影
    pet.add(petBody); // 加入寵物群組

    [-0.1, 0.1].forEach((pex) => { // 寵物小耳朵
      const pear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0xff69b4 })); // 耳朵
      pear.position.set(pex, 0.36, 0); // 位置
      pet.add(pear); // 加入寵物群組
    }); // 耳朵迴圈結束

    pet.position.set(customPlayerPos.x + 0.75, 0.88, customPlayerPos.z + 0.65); // 初始位置
    threeScene.add(pet); // 加入場景
    customPetMesh = pet; // 儲存寵物群組
  } else { // 未帶寵物
    customPetMesh = null; // 清空寵物參考
  } // 寵物判斷結束
} // buildCustomPlayerCharacter 函式結束

function setPlayerMoveTarget(worldPoint) { // 定義設定玩家滑鼠點擊移動目標點的函式
  if (!worldPoint) return; // 防呆
  customPlayerTarget = new THREE.Vector3(worldPoint.x, 0.88, worldPoint.z); // 設定目標座標
} // setPlayerMoveTarget 函式結束

function applyPlayerHorizontalStep(dx, dz, dt, speed, allowTangentSlide) { // 定義套用水平位移、邊界防穿越與轉向的共用函式
  const prevPos = customPlayerPos.clone(); // 記錄前一步位置
  const len = Math.hypot(dx, dz); // 位移長度
  if (len < 0.00001) return false; // 無位移

  const dirX = dx / len; // 單位方向 X
  const dirZ = dz / len; // 單位方向 Z
  const step = Math.min(speed * dt, len); // 本幀步長

  customPlayerPos.x += dirX * step; // 更新 X
  customPlayerPos.z += dirZ * step; // 更新 Z
  customPlayerPos.y = 0.88; // 固定高度

  constrainToWalkableAndObstacles(customPlayerPos, prevPos, customPlayerRadius); // 限制在平台/橋樑內且不穿越物品

  let movedDist = Math.hypot(customPlayerPos.x - prevPos.x, customPlayerPos.z - prevPos.z); // 實際移動距離
  if (movedDist < 0.0005 && allowTangentSlide) { // 受阻時嘗試沿切線微調
    const tangentX = -dirZ * step; // 左切線 X
    const tangentZ =  dirX * step; // 左切線 Z
    const testPos = new THREE.Vector3(prevPos.x + tangentX, 0.88, prevPos.z + tangentZ); // 測試切線
    constrainToWalkableAndObstacles(testPos, prevPos, customPlayerRadius); // 檢查切線
    if (Math.hypot(testPos.x - prevPos.x, testPos.z - prevPos.z) > 0.001) { // 可沿切線走
      customPlayerPos.x = testPos.x; // 套用 X
      customPlayerPos.z = testPos.z; // 套用 Z
      movedDist = Math.hypot(customPlayerPos.x - prevPos.x, customPlayerPos.z - prevPos.z); // 重算位移
    } // 切線判斷結束
  } // 切線分支結束

  const actualDx = customPlayerPos.x - prevPos.x; // 實際 X 位移
  const actualDz = customPlayerPos.z - prevPos.z; // 實際 Z 位移
  if (Math.hypot(actualDx, actualDz) > 0.0005) { // 面向實際移動方向
    customPlayerGroup.lookAt(new THREE.Vector3(customPlayerPos.x + actualDx, 0.88, customPlayerPos.z + actualDz)); // 轉向
    return true; // 有成功移動
  } // 轉向判斷結束
  return false; // 未能移動
} // applyPlayerHorizontalStep 函式結束

function stepCustomPlayer(dt, elapsed, keyInputVec) { // 定義每幀更新玩家鍵盤/滑鼠移動與寵物跟隨的函式
  if (!customPlayerGroup) return; // 防呆

  const speed = 7.2; // 玩家移動速度（每秒單位）
  const hasKeyInput = keyInputVec && (Math.abs(keyInputVec.x) > 0.01 || Math.abs(keyInputVec.z) > 0.01); // 是否有鍵盤前後左右輸入

  if (hasKeyInput) { // 優先處理鍵盤前後左右移動
    customPlayerTarget = null; // 改用鍵盤控制時取消滑鼠自動尋路目標
    applyPlayerHorizontalStep(keyInputVec.x * speed * dt, keyInputVec.z * speed * dt, dt, speed, true); // 執行鍵盤移動
  } else if (customPlayerTarget) { // 否則處理滑鼠左鍵點擊移動目標
    const toTarget = new THREE.Vector3().subVectors(customPlayerTarget, customPlayerPos); // 往目標向量
    toTarget.y = 0; // 水平面移動
    const dist = toTarget.length(); // 剩餘距離

    if (dist < 0.22) { // 抵達目標點
      customPlayerTarget = null; // 清除目標
    } else { // 朝目標點前進
      const moved = applyPlayerHorizontalStep(toTarget.x, toTarget.z, dt, speed, true); // 執行滑鼠點擊移動
      if (!moved) { // 完全受阻無法靠近目標時停止
        customPlayerTarget = null; // 清除目標
      } // 受阻停止判斷結束
    } // 抵達判斷結束
  } // 移動分支結束

  const isMoving = Boolean(hasKeyInput || customPlayerTarget); // 是否正在移動
  const bob = isMoving ? Math.abs(Math.sin(elapsed * 9)) * 0.035 : 0; // 移動時微幅步態起伏
  customPlayerGroup.position.set(customPlayerPos.x, 0.88 + bob, customPlayerPos.z); // 同步玩家 3D 位置

  if (customPetMesh) { // 若玩家帶著寵物，平滑跟隨在側後方
    const desiredPetX = customPlayerPos.x + 0.72; // 期望 X
    const desiredPetZ = customPlayerPos.z + 0.68; // 期望 Z
    customPetMesh.position.x += (desiredPetX - customPetMesh.position.x) * Math.min(1, dt * 6); // 平滑 X
    customPetMesh.position.z += (desiredPetZ - customPetMesh.position.z) * Math.min(1, dt * 6); // 平滑 Z
    customPetMesh.position.y = 0.88 + Math.abs(Math.sin(elapsed * 11)) * 0.05; // 寵物跳動
  } // 寵物跟隨結束
} // stepCustomPlayer 函式結束

function makeHelloKittyCharacter(x, y, z) { // 定義建立 Hello Kitty 3D 角色的函式
  const kitty = new THREE.Group(); // 角色群組
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }); // 白色材質
  const redMat = new THREE.MeshStandardMaterial({ color: 0xe74c3c, roughness: 0.4 }); // 紅色材質
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf1c40f, roughness: 0.3 }); // 黃色材質
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 }); // 黑色材質

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.55, 16), redMat); // 紅色身體
  body.position.y = 0.35; // 高度
  body.castShadow = true; // 開啟陰影
  kitty.add(body); // 加入群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), whiteMat); // 白色頭部
  head.scale.set(1.18, 0.92, 0.95); // 比例
  head.position.y = 0.88; // 高度
  head.castShadow = true; // 開啟陰影
  kitty.add(head); // 加入群組

  [-0.3, 0.3].forEach((ex) => { // 左右貓耳
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 12), whiteMat); // 貓耳
    ear.position.set(ex, 1.24, 0); // 位置
    ear.rotation.z = ex > 0 ? -0.35 : 0.35; // 外傾
    ear.castShadow = true; // 開啟陰影
    kitty.add(ear); // 加入群組
  }); // 迴圈結束

  const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), redMat); // 蝴蝶結中心
  bowCenter.position.set(0.28, 1.18, 0.24); // 位置
  kitty.add(bowCenter); // 加入群組
  [-0.09, 0.09].forEach((bx) => { // 蝴蝶結左右翼
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), redMat); // 翼球體
    wing.position.set(0.28 + bx, 1.18 - bx * 0.2, 0.24); // 位置
    kitty.add(wing); // 加入群組
  }); // 迴圈結束

  [-0.17, 0.17].forEach((eyeX) => { // 黑色雙眼
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), blackMat); // 眼珠
    eye.scale.set(0.8, 1.3, 0.6); // 橢圓眼
    eye.position.set(eyeX, 0.86, 0.38); // 位置
    kitty.add(eye); // 加入群組
  }); // 迴圈結束

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), yellowMat); // 黃色小鼻
  nose.scale.set(1.3, 0.8, 0.7); // 橢圓鼻
  nose.position.set(0, 0.8, 0.4); // 位置
  kitty.add(nose); // 加入群組

  [-0.16, 0.16].forEach((lx) => { // 手與腳
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 12), whiteMat); // 腳
    foot.position.set(lx, 0.07, 0.04); // 位置
    kitty.add(foot); // 加入群組
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), whiteMat); // 手
    arm.position.set(lx * 2.1, 0.46, 0.05); // 位置
    kitty.add(arm); // 加入群組
  }); // 迴圈結束

  kitty.position.set(x, y, z); // 設定位置
  kitty.rotation.y = 0.4; // 面向鏡頭
  threeScene.add(kitty); // 加入場景
  return { name: 'Hello Kitty', group: kitty, labelHeight: 1.62 }; // 回傳角色資料
} // makeHelloKittyCharacter 函式結束

function makeKuromiCharacter(x, y, z) { // 定義建立 Kuromi 3D 角色的函式
  const kuromi = new THREE.Group(); // 角色群組
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.45 }); // 黑色材質
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }); // 白色材質
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff69b4, roughness: 0.35 }); // 粉紅材質

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.48, 16), whiteMat); // 身體
  body.position.y = 0.32; // 高度
  body.castShadow = true; // 開啟陰影
  kuromi.add(body); // 加入群組

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.12, 16), blackMat); // 領巾
  collar.position.y = 0.56; // 高度
  kuromi.add(collar); // 加入群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 16), blackMat); // 頭套
  head.scale.set(1.12, 0.95, 0.95); // 比例
  head.position.y = 0.86; // 高度
  head.castShadow = true; // 開啟陰影
  kuromi.add(head); // 加入群組

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 16), whiteMat); // 臉龐
  face.scale.set(1.08, 0.85, 0.6); // 比例
  face.position.set(0, 0.83, 0.19); // 位置
  kuromi.add(face); // 加入群組

  [-0.26, 0.26].forEach((ex) => { // 尖耳與粉紅耳尖球
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55, 12), blackMat); // 尖耳
    ear.position.set(ex, 1.38, 0); // 位置
    ear.rotation.z = ex > 0 ? -0.32 : 0.32; // 外傾
    ear.castShadow = true; // 開啟陰影
    kuromi.add(ear); // 加入群組

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), pinkMat); // 粉紅球
    tip.position.set(ex * 1.35, 1.63, 0); // 位置
    kuromi.add(tip); // 加入群組
  }); // 迴圈結束

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), pinkMat); // 粉紅骷髏飾
  skull.position.set(0, 1.07, 0.36); // 位置
  kuromi.add(skull); // 加入群組

  [-0.14, 0.14].forEach((eyeX) => { // 雙眼
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), blackMat); // 眼珠
    eye.position.set(eyeX, 0.83, 0.38); // 位置
    kuromi.add(eye); // 加入群組
  }); // 迴圈結束

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), pinkMat); // 粉紅小鼻
  nose.position.set(0, 0.78, 0.4); // 位置
  kuromi.add(nose); // 加入群組

  [-0.14, 0.14].forEach((lx) => { // 手與腳
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 12), whiteMat); // 腳
    foot.position.set(lx, 0.07, 0.03); // 位置
    kuromi.add(foot); // 加入群組
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), whiteMat); // 手
    arm.position.set(lx * 2.1, 0.42, 0.05); // 位置
    kuromi.add(arm); // 加入群組
  }); // 迴圈結束

  kuromi.position.set(x, y, z); // 設定位置
  kuromi.rotation.y = -0.35; // 面向鏡頭
  threeScene.add(kuromi); // 加入場景
  return { name: 'Kuromi', group: kuromi, labelHeight: 1.92 }; // 回傳角色資料
} // makeKuromiCharacter 函式結束

function makeCinnamorollCharacter(x, y, z) { // 定義建立 Cinnamoroll 3D 角色的函式
  const cinna = new THREE.Group(); // 角色群組
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }); // 白色材質
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x5dade2, roughness: 0.3 }); // 藍色材質
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xffb6c1, roughness: 0.4 }); // 腮紅材質

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.42, 16), whiteMat); // 身體
  body.position.y = 0.28; // 高度
  body.castShadow = true; // 開啟陰影
  cinna.add(body); // 加入群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), whiteMat); // 頭部
  head.scale.set(1.22, 0.88, 0.95); // 比例
  head.position.y = 0.76; // 高度
  head.castShadow = true; // 開啟陰影
  cinna.add(head); // 加入群組

  [-0.55, 0.55].forEach((earX) => { // 長垂耳
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), whiteMat); // 長耳
    ear.scale.set(1.75, 0.65, 0.55); // 拉長
    ear.position.set(earX, 0.72, -0.02); // 位置
    ear.rotation.z = earX > 0 ? -0.38 : 0.38; // 下垂
    ear.castShadow = true; // 開啟陰影
    cinna.add(ear); // 加入群組
  }); // 迴圈結束

  [-0.18, 0.18].forEach((eyeX) => { // 藍眼與腮紅
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), blueMat); // 藍眼
    eye.scale.set(0.85, 1.3, 0.6); // 橢圓
    eye.position.set(eyeX, 0.76, 0.38); // 位置
    cinna.add(eye); // 加入群組

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), blushMat); // 腮紅
    blush.scale.set(1.3, 0.7, 0.5); // 橢圓
    blush.position.set(eyeX * 1.45, 0.68, 0.35); // 位置
    cinna.add(blush); // 加入群組
  }); // 迴圈結束

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), whiteMat); // 尾巴
  tail.position.set(0, 0.25, -0.28); // 位置
  cinna.add(tail); // 加入群組

  [-0.13, 0.13].forEach((lx) => { // 手與腳
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 12), whiteMat); // 腳
    foot.position.set(lx, 0.06, 0.04); // 位置
    cinna.add(foot); // 加入群組
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), whiteMat); // 手
    arm.position.set(lx * 2.0, 0.38, 0.06); // 位置
    cinna.add(arm); // 加入群組
  }); // 迴圈結束

  cinna.position.set(x, y, z); // 設定位置
  threeScene.add(cinna); // 加入場景
  return { name: 'Cinnamoroll', group: cinna, labelHeight: 1.45 }; // 回傳角色資料
} // makeCinnamorollCharacter 函式結束

function makeChildCharacter(x, y, z) { // 定義建立「一位小孩」3D 角色的函式
  const child = new THREE.Group(); // 小孩群組
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.45 }); // 膚色材質
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x4a2e16, roughness: 0.7 }); // 髮色材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x3498db, roughness: 0.5 }); // 上衣材質
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0xf39c12, roughness: 0.6 }); // 短褲材質
  const capMat = new THREE.MeshStandardMaterial({ color: 0xe74c3c, roughness: 0.4 }); // 帽子材質
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }); // 鞋子材質
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 }); // 眼珠材質

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.38, 14), shirtMat); // 上衣
  torso.position.y = 0.46; // 高度
  torso.castShadow = true; // 開啟陰影
  child.add(torso); // 加入群組

  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.16, 14), shortsMat); // 短褲
  shorts.position.y = 0.24; // 高度
  shorts.castShadow = true; // 開啟陰影
  child.add(shorts); // 加入群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 16), skinMat); // 頭部
  head.position.y = 0.88; // 高度
  head.castShadow = true; // 開啟陰影
  child.add(head); // 加入群組

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), hairMat); // 頭髮
  hair.position.set(0, 0.91, -0.04); // 位置
  child.add(hair); // 加入群組

  const capCrown = new THREE.Mesh(new THREE.SphereGeometry(0.285, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), capMat); // 帽冠
  capCrown.position.set(0, 0.93, 0); // 位置
  capCrown.castShadow = true; // 開啟陰影
  child.add(capCrown); // 加入群組

  const capVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 14), capMat); // 帽舌
  capVisor.scale.set(1.0, 1.0, 1.3); // 拉長
  capVisor.position.set(0, 0.95, 0.22); // 位置
  capVisor.rotation.x = 0.12; // 微揚
  child.add(capVisor); // 加入群組

  [-0.09, 0.09].forEach((eyeX) => { // 雙眼
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), blackMat); // 眼珠
    eye.position.set(eyeX, 0.85, 0.25); // 位置
    child.add(eye); // 加入群組
  }); // 迴圈結束

  [-0.1, 0.1].forEach((lx) => { // 手腳與鞋
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), skinMat); // 腿
    leg.position.set(lx, 0.11, 0); // 位置
    child.add(leg); // 加入群組

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.17), shoeMat); // 鞋
    shoe.position.set(lx, 0.035, 0.03); // 位置
    shoe.castShadow = true; // 開啟陰影
    child.add(shoe); // 加入群組

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 10), skinMat); // 手臂
    arm.position.set(lx * 2.5, 0.54, 0.04); // 位置
    arm.rotation.z = lx > 0 ? -0.65 : 0.45; // 揮手
    arm.castShadow = true; // 開啟陰影
    child.add(arm); // 加入群組
  }); // 迴圈結束

  child.position.set(x, y, z); // 設定位置
  child.rotation.y = -0.25; // 面向鏡頭
  threeScene.add(child); // 加入場景
  return { name: '小孩', group: child, labelHeight: 1.5 }; // 回傳角色資料
} // makeChildCharacter 函式結束

function buildSelectableCharacters() { // 定義建立四位角色並配置於各平台的函式
  const topY = 0.88; // 平台頂面高度
  selectableCharacters.push(makeHelloKittyCharacter(-14.5, topY, -14.5)); // 春之平台：Hello Kitty
  selectableCharacters.push(makeKuromiCharacter( 14.5, topY, -14.5));      // 夏之平台：Kuromi
  selectableCharacters.push(makeCinnamorollCharacter(-14.5, topY, 14.5)); // 秋之平台：Cinnamoroll
  selectableCharacters.push(makeChildCharacter( 14.5, topY, 14.5));       // 冬之平台：小孩
} // buildSelectableCharacters 函式結束

function makeWalkerModel(shirtColor, pantsColor) { // 定義建立走路路人 3D 模型的函式
  const group = new THREE.Group(); // 路人群組
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.5 }); // 膚色材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.6 }); // 上衣材質
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.7 }); // 長褲材質

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.2), shirtMat); // 軀幹
  torso.position.y = 0.68; // 高度
  torso.castShadow = true; // 開啟陰影
  group.add(torso); // 加入群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), skinMat); // 頭部
  head.position.y = 1.08; // 高度
  head.castShadow = true; // 開啟陰影
  group.add(head); // 加入群組

  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 8), pantsMat); // 左腿
  leftLeg.position.set(-0.09, 0.23, 0); // 位置
  leftLeg.castShadow = true; // 開啟陰影
  group.add(leftLeg); // 加入群組

  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 8), pantsMat); // 右腿
  rightLeg.position.set(0.09, 0.23, 0); // 位置
  rightLeg.castShadow = true; // 開啟陰影
  group.add(rightLeg); // 加入群組

  return { group, leftLeg, rightLeg }; // 回傳模型與腿部參照
} // makeWalkerModel 函式結束

function makeCyclistModel(frameColor, riderColor) { // 定義建立騎腳踏車路人 3D 模型的函式
  const group = new THREE.Group(); // 單車騎士群組
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 }); // 輪胎材質
  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.3, metalness: 0.5 }); // 車架材質
  const riderMat = new THREE.MeshStandardMaterial({ color: riderColor, roughness: 0.5 }); // 服裝材質
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.5 }); // 膚色材質

  const frontWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 16), wheelMat); // 前輪
  frontWheel.rotation.z = Math.PI / 2; // 立起車輪
  frontWheel.position.set(0, 0.26, 0.48); // 位置
  frontWheel.castShadow = true; // 開啟陰影
  group.add(frontWheel); // 加入群組

  const backWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 16), wheelMat); // 後輪
  backWheel.rotation.z = Math.PI / 2; // 立起車輪
  backWheel.position.set(0, 0.26, -0.48); // 位置
  backWheel.castShadow = true; // 開啟陰影
  group.add(backWheel); // 加入群組

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.96), frameMat); // 車架
  frame.position.set(0, 0.48, 0); // 高度
  frame.castShadow = true; // 開啟陰影
  group.add(frame); // 加入群組

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), frameMat); // 車把手
  handle.rotation.z = Math.PI / 2; // 橫向
  handle.position.set(0, 0.72, 0.42); // 位置
  group.add(handle); // 加入群組

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.22), riderMat); // 騎士軀幹
  body.position.set(0, 0.76, -0.05); // 位置
  body.rotation.x = 0.22; // 微前傾
  body.castShadow = true; // 開啟陰影
  group.add(body); // 加入群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), skinMat); // 騎士頭部
  head.position.set(0, 1.12, 0.03); // 高度
  head.castShadow = true; // 開啟陰影
  group.add(head); // 加入群組

  return { group, frontWheel, backWheel }; // 回傳模型與前後輪參照
} // makeCyclistModel 函式結束

function pickSafePointInPlatform(platformIndex) { // 定義在指定平台內挑選安全點位的函式
  const p = platformDefs[platformIndex] || platformDefs[0]; // 取得平台定義
  const halfW = p.w / 2 - 1.3; // 安全半寬
  const halfD = p.d / 2 - 1.3; // 安全半深
  for (let attempt = 0; attempt < 25; attempt++) { // 嘗試尋找不靠近障礙物的點位
    const rx = p.x + (Math.random() * 2 - 1) * halfW; // 隨機 X
    const rz = p.z + (Math.random() * 2 - 1) * halfD; // 隨機 Z
    let safe = true; // 安全旗標
    for (let i = 0; i < obstacleColliders.length; i++) { // 檢查是否太靠近物品
      const obs = obstacleColliders[i]; // 障礙物
      if (Math.hypot(rx - obs.x, rz - obs.z) < obs.radius + 0.9) { // 太近則重抽
        safe = false; // 標記不安全
        break; // 跳出
      } // 距離判斷結束
    } // 迴圈結束
    if (safe) return new THREE.Vector3(rx, 0.88, rz); // 回傳安全點位
  } // 嘗試迴圈結束
  return new THREE.Vector3(p.x, 0.88, p.z); // 備用回傳平台中心
} // pickSafePointInPlatform 函式結束

function buildMovingWalkersAndCyclists() { // 定義建立走路路人與騎腳踏車路人的函式
  const configs = [ // 走路路人與騎腳踏車路人設定
    { kind: 'cyclist', name: '單車路人A', platformIndex: 1, speed: 3.6, frame: 0xe74c3c, wear: 0x3498db }, // 騎腳踏車路人 A
    { kind: 'cyclist', name: '單車路人B', platformIndex: 2, speed: 3.4, frame: 0x2ecc71, wear: 0x9b59b6 }, // 騎腳踏車路人 B
    { kind: 'walker',  name: '走路路人C', platformIndex: 3, speed: 2.2, frame: 0xf39c12, wear: 0x2c3e50 }, // 走路路人 C
    { kind: 'walker',  name: '走路路人D', platformIndex: 4, speed: 2.1, frame: 0xe84393, wear: 0x34495e }  // 走路路人 D
  ]; // 設定結束

  configs.forEach((cfg) => { // 逐一建立移動人物
    const startPt = pickSafePointInPlatform(cfg.platformIndex); // 起點
    const targetPt = pickSafePointInPlatform(cfg.platformIndex); // 目標點
    const radius = cfg.kind === 'cyclist' ? 0.52 : 0.38; // 碰撞半徑

    if (cfg.kind === 'cyclist') { // 騎腳踏車路人
      const c = makeCyclistModel(cfg.frame, cfg.wear); // 單車模型
      c.group.position.copy(startPt); // 設定起點
      threeScene.add(c.group); // 加入場景
      movingActors.push({ // 存入陣列
        kind: 'cyclist', // 類型
        name: cfg.name, // 名字
        platformIndex: cfg.platformIndex, // 平台索引
        radius, // 碰撞半徑
        mesh: c.group, // 模型群組
        frontWheel: c.frontWheel, // 前輪
        backWheel: c.backWheel, // 後輪
        targetPos: targetPt, // 目標點
        speed: cfg.speed, // 速度
        labelHeight: 1.45 // 名字高度
      }); // 存入結束
    } else { // 走路路人
      const w = makeWalkerModel(cfg.frame, cfg.wear); // 走路模型
      w.group.position.copy(startPt); // 設定起點
      threeScene.add(w.group); // 加入場景
      movingActors.push({ // 存入陣列
        kind: 'walker', // 類型
        name: cfg.name, // 名字
        platformIndex: cfg.platformIndex, // 平台索引
        radius, // 碰撞半徑
        mesh: w.group, // 模型群組
        leftLeg: w.leftLeg, // 左腿
        rightLeg: w.rightLeg, // 右腿
        targetPos: targetPt, // 目標點
        speed: cfg.speed, // 速度
        labelHeight: 1.4 // 名字高度
      }); // 存入結束
    } // 分支結束
  }); // 迴圈結束
} // buildMovingWalkersAndCyclists 函式結束

function stepWorldActors(dt, elapsed) { // 定義每幀更新路人與單車騎士移動與防穿越的函式
  const topY = 0.88; // 基準高度
  movingActors.forEach((actor) => { // 逐一更新移動人物
    const prevPos = actor.mesh.position.clone(); // 記錄前一步位置
    const toTarget = new THREE.Vector3().subVectors(actor.targetPos, actor.mesh.position); // 往目標向量
    toTarget.y = 0; // 水平面移動
    const dist = toTarget.length(); // 剩餘距離

    if (dist < 0.35) { // 抵達後挑選同平台下一個安全點
      actor.targetPos = pickSafePointInPlatform(actor.platformIndex); // 新目標點
    } else { // 朝目標點前進
      toTarget.normalize(); // 單位化方向
      const stepDist = Math.min(actor.speed * dt, dist); // 本幀步長
      actor.mesh.position.x += toTarget.x * stepDist; // 更新 X
      actor.mesh.position.z += toTarget.z * stepDist; // 更新 Z
      actor.mesh.position.y = topY; // 固定高度

      constrainToWalkableAndObstacles(actor.mesh.position, prevPos, actor.radius); // 限制在平台上且不穿越物品

      const lookTarget = new THREE.Vector3( // 朝向目標點
        actor.mesh.position.x + toTarget.x, // 前方 X
        topY, // 同高 Y
        actor.mesh.position.z + toTarget.z  // 前方 Z
      ); // 目標向量結束
      actor.mesh.lookAt(lookTarget); // 轉向行進方向
    } // 移動判斷結束

    if (actor.kind === 'walker') { // 走路路人擺腿
      const swing = Math.sin(elapsed * 9) * 0.45; // 擺腿角度
      actor.leftLeg.rotation.x = swing; // 左腿擺動
      actor.rightLeg.rotation.x = -swing; // 右腿反向擺動
      actor.mesh.position.y = topY + Math.abs(Math.sin(elapsed * 9)) * 0.03; // 微幅起伏
    } else if (actor.kind === 'cyclist') { // 騎腳踏車路人轉輪
      actor.frontWheel.rotation.x += dt * 9; // 前輪轉動
      actor.backWheel.rotation.x += dt * 9; // 後輪轉動
    } // 動作分支結束
  }); // 迴圈結束
} // stepWorldActors 函式結束