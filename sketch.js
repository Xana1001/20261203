let threeCam; // 宣告全域變數儲存 Three.js 透視攝影機
let threeRenderer; // 宣告全域變數儲存 Three.js WebGL 渲染器

let gameStarted = false; // 宣告布林值記錄是否已完成角色自訂並開始遊戲
let viewSize = 42; // 宣告縮放變數 viewSize（由滑鼠滾輪增減控制縮放）
let camYaw = Math.PI / 4; // 宣告攝影機水平旋轉角，預設 45 度位於右上方
let camPitch = Math.PI / 4; // 宣告攝影機垂直俯仰角，預設 45 度往下看
let draggingLeft = false; // 宣告布林值記錄是否按住滑鼠左鍵旋轉攝影機
let movedWhileDragging = false; // 宣告布林值記錄拖曳過程中是否有移動滑鼠
let lastPtrX = 0; // 宣告變數記錄上一幀滑鼠 X 座標
let lastPtrY = 0; // 宣告變數記錄上一幀滑鼠 Y 座標
let prevMs = 0; // 宣告變數記錄上一幀毫秒時間戳記

// 玩家自訂設定狀態（上衣顏色、頭髮顏色、是否戴帽子、是否背背包、是否帶著寵物、暱稱）
const shirtColorOptions = [ // 可選上衣顏色清單
  { label: '天空藍', hex: '#3498db' }, // 天空藍
  { label: '櫻花粉', hex: '#ff69b4' }, // 櫻花粉
  { label: '草木綠', hex: '#2ecc71' }, // 草木綠
  { label: '暖陽橘', hex: '#e67e22' }  // 暖陽橘
]; // 上衣顏色選項結束

const hairColorOptions = [ // 可選頭髮顏色清單
  { label: '深棕髮', hex: '#4a2e16' }, // 深棕髮
  { label: '曜石黑', hex: '#1c1c1c' }, // 曜石黑
  { label: '栗子棕', hex: '#8d5524' }, // 栗子棕
  { label: '暖金髮', hex: '#f1c40f' }  // 暖金髮
]; // 頭髮顏色選項結束

let playerConfig = { // 宣告玩家自訂外觀與暱稱物件
  nickname: '旅人', // 預設暱稱
  shirtColorIndex: 0, // 上衣顏色索引
  hairColorIndex: 0, // 頭髮顏色索引
  hasHat: true, // 是否戴帽子
  hasBackpack: true, // 是否背背包
  hasPet: true // 是否帶著寵物
}; // 玩家自訂設定結束

let nicknameInputDom = null; // 宣告 DOM 文字輸入框變數供玩家輸入暱稱
let startGameBtnRect = { x: 0, y: 0, w: 220, h: 48 }; // 宣告開始遊戲按鈕區域

// 數學選擇題彈窗狀態（觸發或前往集章點時出題，提供四個選項）
let activeQuiz = null; // 目前進行中的數學選擇題物件 { stampIndex, questionText, options, correctIndex }
let wrongFeedbackTimer = 0; // 答錯時顯示打叉符號的倒數秒數

function setup() { // p5.js 初始化函式，程式啟動時執行一次
  const p5Canvas = createCanvas(windowWidth, windowHeight); // 建立滿版 p5.js 畫布
  p5Canvas.style('position', 'fixed'); // 固定定位
  p5Canvas.style('top', '0'); // 對齊上方
  p5Canvas.style('left', '0'); // 對齊左側
  p5Canvas.style('z-index', '2'); // 置於上層處理點擊、題目與集章畫面

  threeCam = new THREE.PerspectiveCamera(50, windowWidth / windowHeight, 0.1, 1000); // 建立初始 FOV 50 度的透視攝影機
  threeRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); // 建立抗鋸齒 WebGL 渲染器
  threeRenderer.setSize(windowWidth, windowHeight); // 設定渲染器尺寸為滿版視窗
  threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); // 設定像素比
  threeRenderer.shadowMap.enabled = true; // 開啟柔和陰影貼圖
  threeRenderer.shadowMap.type = THREE.PCFSoftShadowMap; // 設定為 PCF 柔和陰影
  threeRenderer.domElement.style.position = 'fixed'; // 固定定位
  threeRenderer.domElement.style.top = '0'; // 對齊上方
  threeRenderer.domElement.style.left = '0'; // 對齊左側
  threeRenderer.domElement.style.zIndex = '1'; // 置於底層繪製 3D 場景
  document.body.appendChild(threeRenderer.domElement); // 加入網頁 body

  createNicknameInputIfNeeded(); // 建立玩家輸入暱稱的 DOM 輸入框
  applyCameraPose(); // 設定攝影機初始右上方 45 度位置與朝向
  prevMs = millis(); // 初始化時間戳記
} // setup 函式結束

function createNicknameInputIfNeeded() { // 定義建立與定位玩家暱稱輸入框的函式
  if (!nicknameInputDom) { // 尚未建立則建立
    nicknameInputDom = createInput(playerConfig.nickname); // 建立輸入框
    nicknameInputDom.attribute('placeholder', '請輸入暱稱'); // 設定提示文字
    nicknameInputDom.style('padding', '6px 12px'); // 內距
    nicknameInputDom.style('font-size', '15px'); // 字體大小
    nicknameInputDom.style('border-radius', '8px'); // 圓角
    nicknameInputDom.style('border', '1.5px solid #88a8c8'); // 邊框
    nicknameInputDom.style('z-index', '5'); // 置於最上層
  } // 建立判斷結束
  const w = 220; // 輸入框寬度
  const h = 32; // 輸入框高度
  nicknameInputDom.size(w, h); // 設定尺寸
  nicknameInputDom.position(width / 2 - w / 2, height * 0.25); // 置中定位
  if (gameStarted) { // 進入遊戲後隱藏暱稱輸入框
    nicknameInputDom.hide(); // 隱藏輸入框
  } else { // 自訂畫面顯示輸入框
    nicknameInputDom.show(); // 顯示輸入框
  } // 顯示判斷結束
} // createNicknameInputIfNeeded 函式結束

function launchGameWithCustomPlayer() { // 定義套用玩家自訂角色設定並啟動 3D 遊戲的函式
  const typedName = nicknameInputDom ? nicknameInputDom.value().trim() : ''; // 讀取輸入暱稱
  playerConfig.nickname = typedName.length > 0 ? typedName : '旅人'; // 若空白則用預設暱稱

  const buildCfg = { // 組合 3D 角色外觀設定
    nickname: playerConfig.nickname, // 暱稱
    shirtColor: shirtColorOptions[playerConfig.shirtColorIndex].hex, // 上衣顏色
    hairColor: hairColorOptions[playerConfig.hairColorIndex].hex, // 頭髮顏色
    hasHat: playerConfig.hasHat, // 是否戴帽子
    hasBackpack: playerConfig.hasBackpack, // 是否背背包
    hasPet: playerConfig.hasPet // 是否帶著寵物
  }; // 設定物件結束

  initWorldScene(buildCfg); // 初始化 3D 場景與玩家自訂角色
  activeQuiz = null; // 清除進行中題目
  wrongFeedbackTimer = 0; // 重設打叉回饋計時
  gameStarted = true; // 切換為已開始遊戲
  if (nicknameInputDom) nicknameInputDom.hide(); // 隱藏暱稱輸入框
  prevMs = millis(); // 重設時間戳記
} // launchGameWithCustomPlayer 函式結束

function drawCharacterCustomizationScreen() { // 定義遊戲開始前「玩家自訂角色外觀與暱稱」畫面函式
  background(214, 238, 255); // 繪製柔和背景
  createNicknameInputIfNeeded(); // 確保輸入框位置與顯示狀態正確

  push(); // 保存狀態
  textAlign(CENTER, CENTER); // 置中對齊
  fill(20, 40, 70); // 深藍文字
  textSize(28); // 主標題字體
  text('自訂你的角色外觀與暱稱', width / 2, height * 0.14); // 主標題

  textSize(14); // 暱稱標籤大小
  fill(50, 75, 105); // 次要文字色
  text('玩家暱稱：', width / 2, height * 0.22); // 暱稱提示

  const panelW = min(640, width - 48); // 設定面板寬度
  const panelX = (width - panelW) / 2; // 面板起始 X
  const row1Y = height * 0.34; // 第一列：上衣顏色
  const row2Y = height * 0.44; // 第二列：頭髮顏色
  const row3Y = height * 0.54; // 第三列：帽子／背包／寵物開關

  textAlign(LEFT, CENTER); // 靠左對齊
  fill(25, 45, 75); // 文字色
  textSize(15); // 字體大小
  text('上衣顏色：', panelX, row1Y + 15); // 標籤
  shirtColorOptions.forEach((opt, idx) => { // 繪製上衣顏色按鈕
    const bx = panelX + 105 + idx * 122; // 按鈕 X
    const bw = 112; // 按鈕寬
    const bh = 30; // 按鈕高
    const active = (idx === playerConfig.shirtColorIndex); // 是否選中
    fill(active ? color(25, 45, 75) : color(255, 255, 255, 235)); // 底色
    stroke(active ? color(255, 152, 0) : color(160, 190, 220)); // 邊框色
    strokeWeight(active ? 2.5 : 1.2); // 邊框粗細
    rect(bx, row1Y, bw, bh, 8); // 按鈕矩形
    noStroke(); // 無邊框
    fill(active ? color(255) : color(30, 50, 75)); // 文字色
    textAlign(CENTER, CENTER); // 置中
    text(opt.label, bx + bw / 2, row1Y + bh / 2 + 0.5); // 顯示顏色名稱
  }); // 上衣顏色迴圈結束

  textAlign(LEFT, CENTER); // 靠左
  fill(25, 45, 75); // 文字色
  textSize(15); // 字體大小
  text('頭髮顏色：', panelX, row2Y + 15); // 標籤
  hairColorOptions.forEach((opt, idx) => { // 繪製頭髮顏色按鈕
    const bx = panelX + 105 + idx * 122; // 按鈕 X
    const bw = 112; // 按鈕寬
    const bh = 30; // 按鈕高
    const active = (idx === playerConfig.hairColorIndex); // 是否選中
    fill(active ? color(25, 45, 75) : color(255, 255, 255, 235)); // 底色
    stroke(active ? color(255, 152, 0) : color(160, 190, 220)); // 邊框色
    strokeWeight(active ? 2.5 : 1.2); // 邊框粗細
    rect(bx, row2Y, bw, bh, 8); // 按鈕矩形
    noStroke(); // 無邊框
    fill(active ? color(255) : color(30, 50, 75)); // 文字色
    textAlign(CENTER, CENTER); // 置中
    text(opt.label, bx + bw / 2, row2Y + bh / 2 + 0.5); // 顯示髮色名稱
  }); // 頭髮顏色迴圈結束

  const toggles = [ // 三項外觀配件開關
    { key: 'hasHat', label: '戴帽子', val: playerConfig.hasHat }, // 是否戴帽子
    { key: 'hasBackpack', label: '背背包', val: playerConfig.hasBackpack }, // 是否背背包
    { key: 'hasPet', label: '帶寵物', val: playerConfig.hasPet } // 是否帶著寵物
  ]; // 開關陣列結束
  toggles.forEach((tg, idx) => { // 繪製三顆切換按鈕
    const bx = panelX + idx * 175; // 按鈕 X
    const bw = 158; // 按鈕寬
    const bh = 34; // 按鈕高
    fill(tg.val ? color(46, 134, 222) : color(255, 255, 255, 235)); // 啟用藍色／未啟用白色
    stroke(tg.val ? color(21, 67, 96) : color(160, 190, 220)); // 邊框色
    strokeWeight(1.5); // 邊框粗細
    rect(bx, row3Y, bw, bh, 8); // 繪製按鈕
    noStroke(); // 無邊框
    fill(tg.val ? color(255) : color(50, 70, 95)); // 文字色
    textAlign(CENTER, CENTER); // 置中
    text(`${tg.label}：${tg.val ? '是' : '否'}`, bx + bw / 2, row3Y + bh / 2 + 0.5); // 顯示狀態
  }); // 開關迴圈結束

  startGameBtnRect.w = 220; // 按鈕寬度
  startGameBtnRect.h = 48; // 按鈕高度
  startGameBtnRect.x = width / 2 - startGameBtnRect.w / 2; // 置中 X
  startGameBtnRect.y = height * 0.68; // 置中 Y

  const hoverStart = ( // 滑鼠是否懸停於開始按鈕
    mouseX >= startGameBtnRect.x &&
    mouseX <= startGameBtnRect.x + startGameBtnRect.w &&
    mouseY >= startGameBtnRect.y &&
    mouseY <= startGameBtnRect.y + startGameBtnRect.h
  ); // 懸停判斷結束

  fill(hoverStart ? color(230, 126, 34) : color(243, 156, 18)); // 橘色按鈕底色
  noStroke(); // 無邊框
  rect(startGameBtnRect.x, startGameBtnRect.y, startGameBtnRect.w, startGameBtnRect.h, 24); // 圓角按鈕
  fill(255); // 白色文字
  textSize(18); // 字體大小
  text('開始遊戲', startGameBtnRect.x + startGameBtnRect.w / 2, startGameBtnRect.y + startGameBtnRect.h / 2 + 1); // 按鈕文字
  pop(); // 還原狀態
} // drawCharacterCustomizationScreen 函式結束

function handleCustomizationClick(mx, my) { // 定義角色自訂畫面的滑鼠點擊處理函式
  const panelW = min(640, width - 48); // 面板寬度
  const panelX = (width - panelW) / 2; // 面板 X
  const row1Y = height * 0.34; // 上衣列 Y
  const row2Y = height * 0.44; // 頭髮列 Y
  const row3Y = height * 0.54; // 配件列 Y

  for (let idx = 0; idx < shirtColorOptions.length; idx++) { // 檢查上衣顏色按鈕
    const bx = panelX + 105 + idx * 122; // X
    if (mx >= bx && mx <= bx + 112 && my >= row1Y && my <= row1Y + 30) { // 命中
      playerConfig.shirtColorIndex = idx; // 更新上衣顏色索引
      return; // 結束
    } // 判斷結束
  } // 迴圈結束

  for (let idx = 0; idx < hairColorOptions.length; idx++) { // 檢查頭髮顏色按鈕
    const bx = panelX + 105 + idx * 122; // X
    if (mx >= bx && mx <= bx + 112 && my >= row2Y && my <= row2Y + 30) { // 命中
      playerConfig.hairColorIndex = idx; // 更新頭髮顏色索引
      return; // 結束
    } // 判斷結束
  } // 迴圈結束

  const toggleKeys = ['hasHat', 'hasBackpack', 'hasPet']; // 開關欄位名稱
  for (let idx = 0; idx < toggleKeys.length; idx++) { // 檢查配件開關按鈕
    const bx = panelX + idx * 175; // X
    if (mx >= bx && mx <= bx + 158 && my >= row3Y && my <= row3Y + 34) { // 命中
      const k = toggleKeys[idx]; // 欄位名
      playerConfig[k] = !playerConfig[k]; // 切換布林值
      return; // 結束
    } // 判斷結束
  } // 迴圈結束

  if ( // 檢查是否點到「開始遊戲」按鈕
    mx >= startGameBtnRect.x &&
    mx <= startGameBtnRect.x + startGameBtnRect.w &&
    my >= startGameBtnRect.y &&
    my <= startGameBtnRect.y + startGameBtnRect.h
  ) { // 命中開始按鈕
    launchGameWithCustomPlayer(); // 啟動遊戲
  } // 開始按鈕判斷結束
} // handleCustomizationClick 函式結束

function getKeyboardMoveVector() { // 定義讀取鍵盤前後左右（方向鍵 ↑↓←→ 與 WASD）並依攝影機方向轉為世界 XZ 位移向量的函式
  let screenRight = 0; // 螢幕水平右 (+) / 左 (-)
  let screenForward = 0; // 螢幕前後：上/前 (+) / 下/後 (-)

  if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) screenRight -= 1;  // 左方向鍵 或 A：往左
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) screenRight += 1; // 右方向鍵 或 D：往右
  if (keyIsDown(UP_ARROW) || keyIsDown(87)) screenForward += 1;   // 上方向鍵 或 W：往前
  if (keyIsDown(DOWN_ARROW) || keyIsDown(83)) screenForward -= 1; // 下方向鍵 或 S：往後

  if (screenRight === 0 && screenForward === 0) { // 無按鍵按下
    return { x: 0, z: 0 }; // 回傳零向量
  } // 無按鍵判斷結束

  // 攝影機位置在 (sin(camYaw), ..., cos(camYaw))，往原點看的前方水平向量為 (-sin(camYaw), -cos(camYaw))
  const fwdX = -Math.sin(camYaw); // 世界平面「前」向量 X
  const fwdZ = -Math.cos(camYaw); // 世界平面「前」向量 Z
  // 螢幕「右」向量為前向量順時針轉 90 度：(cos(camYaw), -sin(camYaw))
  const rightX =  Math.cos(camYaw); // 世界平面「右」向量 X
  const rightZ = -Math.sin(camYaw); // 世界平面「右」向量 Z

  let worldX = fwdX * screenForward + rightX * screenRight; // 合成世界 X 分量
  let worldZ = fwdZ * screenForward + rightZ * screenRight; // 合成世界 Z 分量
  const mag = Math.hypot(worldX, worldZ); // 向量長度
  if (mag > 0.0001) { // 斜向移動時正規化避免速度變快
    worldX /= mag; // 單位化 X
    worldZ /= mag; // 單位化 Z
  } // 正規化判斷結束

  return { x: worldX, z: worldZ }; // 回傳世界 XZ 移動方向
} // getKeyboardMoveVector 函式結束

function generateMathChoiceQuestion(stampIndex) { // 定義產生數學選擇題（含四個選項）的函式
  const a = 6 + ((stampIndex * 5 + floor(random(2, 8))) % 24); // 產生第一個數字
  const b = 4 + ((stampIndex * 3 + floor(random(2, 9))) % 18); // 產生第二個數字
  const isAdd = (stampIndex % 2 === 0); // 偶數題為加法，奇數題為減法
  const questionText = isAdd ? `${a} + ${b} = ?` : `${Math.max(a, b + 3)} - ${Math.min(a, b + 3)} = ?`; // 題目文字
  const trueAns = isAdd ? (a + b) : (Math.max(a, b + 3) - Math.min(a, b + 3)); // 正確數值

  const candidateSet = new Set([trueAns]); // 收集四個不重複選項
  const offsets = [-5, -2, 2, 4, 7]; // 干擾項偏移量
  for (let i = 0; i < offsets.length && candidateSet.size < 4; i++) { // 補足四個選項
    const val = trueAns + offsets[(stampIndex + i) % offsets.length]; // 計算干擾選項
    if (val >= 0 && !candidateSet.has(val)) { // 避免負數與重複
      candidateSet.add(val); // 加入選項集合
    } // 判斷結束
  } // 迴圈結束
  while (candidateSet.size < 4) { // 保底確保剛好四個選項
    candidateSet.add(trueAns + candidateSet.size + 3); // 加入數值
  } // 保底迴圈結束

  const options = Array.from(candidateSet); // 轉為陣列
  const shift = stampIndex % 4; // 旋轉位移
  for (let s = 0; s < shift; s++) { // 旋轉選項
    options.push(options.shift()); // 移至尾端
  } // 旋轉迴圈結束

  return { // 回傳數學選擇題物件
    stampIndex, // 對應集章點索引
    questionText, // 題目字串
    options, // 四個選項陣列
    correctIndex: options.indexOf(trueAns) // 正確選項索引 (0~3)
  }; // 回傳結束
} // generateMathChoiceQuestion 函式結束

function triggerStampQuizIfNear(stampIndex) { // 定義觸發或前往集章點時出數學選擇題的函式
  const sp = stampPointDefs[stampIndex]; // 取得集章點
  if (!sp || sp.solved) return; // 已答對完成的集章點不再重複出題
  if (activeQuiz && activeQuiz.stampIndex === stampIndex) return; // 已在答同一題則不重複開窗
  activeQuiz = generateMathChoiceQuestion(stampIndex); // 產生一道數學選擇題
} // triggerStampQuizIfNear 函式結束

function checkPlayerArrivedAtStampPoint() { // 定義檢查玩家是否走到 5 個集章點附近並觸發考題的函式
  if (!customPlayerGroup || activeQuiz) return; // 防呆與避免答題中重入
  for (let i = 0; i < stampPointDefs.length; i++) { // 逐一檢查 5 個集章點
    const sp = stampPointDefs[i]; // 集章點
    if (!sp.solved) { // 尚未答對的集章點
      const d = dist(customPlayerPos.x, customPlayerPos.z, sp.pos.x, sp.pos.z); // 計算平面距離
      if (d < 1.15) { // 走到集章點範圍內即觸發考題
        customPlayerTarget = null; // 停止自動移動
        triggerStampQuizIfNear(i); // 觸發數學選擇題
        break; // 一次觸發一題
      } // 距離判斷結束
    } // 未答對判斷結束
  } // 迴圈結束
} // checkPlayerArrivedAtStampPoint 函式結束

function getQuizOptionRects() { // 定義計算數學選擇題四個選項按鈕矩形位置的函式
  const boxW = min(460, width - 60); // 題目視窗寬度
  const boxH = 260; // 題目視窗高度
  const bx = (width - boxW) / 2; // 視窗 X
  const by = (height - boxH) / 2; // 視窗 Y
  const optW = (boxW - 48) / 2; // 單一選項按鈕寬度
  const optH = 44; // 單一選項按鈕高度
  const rects = []; // 儲存四個選項矩形

  for (let i = 0; i < 4; i++) { // 2x2 排列四個選項
    const col = i % 2; // 欄位 (0 或 1)
    const row = floor(i / 2); // 列數 (0 或 1)
    rects.push({ // 加入選項矩形
      index: i, // 選項索引
      x: bx + 18 + col * (optW + 12), // 按鈕 X
      y: by + 115 + row * (optH + 12), // 按鈕 Y
      w: optW, // 寬度
      h: optH  // 高度
    }); // 加入結束
  } // 迴圈結束
  return { boxX: bx, boxY: by, boxW, boxH, rects }; // 回傳視窗與四個選項矩形
} // getQuizOptionRects 函式結束

function drawMathQuizModal() { // 定義繪製數學選擇題彈窗的函式
  if (!activeQuiz) return; // 無進行中題目則返回

  const layout = getQuizOptionRects(); // 取得視窗與選項座標
  const sp = stampPointDefs[activeQuiz.stampIndex]; // 對應集章點

  push(); // 保存狀態
  fill(0, 0, 0, 110); // 半透明遮罩
  noStroke(); // 無邊框
  rect(0, 0, width, height); // 覆蓋全螢幕

  fill(255); // 白色題目卡片
  stroke(243, 156, 18); // 橘色邊框
  strokeWeight(2.5); // 邊框粗細
  rect(layout.boxX, layout.boxY, layout.boxW, layout.boxH, 14); // 繪製卡片

  noStroke(); // 無邊框
  fill(90, 110, 135); // 次要文字色
  textSize(14); // 字體大小
  textAlign(CENTER, CENTER); // 置中
  text(`${sp ? sp.title : '集章點'} — 數學選擇題`, layout.boxX + layout.boxW / 2, layout.boxY + 32); // 標題

  fill(20, 40, 70); // 題目文字色
  textSize(24); // 題目大小
  text(activeQuiz.questionText, layout.boxX + layout.boxW / 2, layout.boxY + 74); // 顯示數學題目

  const labels = ['A', 'B', 'C', 'D']; // 四個選項代號
  layout.rects.forEach((r) => { // 逐一繪製四個選項按鈕
    const hover = (mouseX >= r.x && mouseX <= r.x + r.w && mouseY >= r.y && mouseY <= r.y + r.h); // 滑鼠懸停
    fill(hover ? color(255, 243, 224) : color(242, 246, 252)); // 按鈕底色
    stroke(hover ? color(243, 156, 18) : color(170, 195, 220)); // 邊框色
    strokeWeight(1.5); // 邊框粗細
    rect(r.x, r.y, r.w, r.h, 8); // 繪製選項按鈕

    noStroke(); // 無邊框
    fill(25, 45, 75); // 選項文字色
    textSize(16); // 選項字體大小
    text(`${labels[r.index]}. ${activeQuiz.options[r.index]}`, r.x + r.w / 2, r.y + r.h / 2 + 1); // 顯示選項內容
  }); // 選項迴圈結束
  pop(); // 還原狀態
} // drawMathQuizModal 函式結束

function handleQuizClick(mx, my) { // 定義處理數學選擇題四個選項點擊判定的函式
  if (!activeQuiz) return false; // 無進行中題目
  const layout = getQuizOptionRects(); // 取得選項矩形
  for (let i = 0; i < layout.rects.length; i++) { // 檢查點擊哪一個選項
    const r = layout.rects[i]; // 選項矩形
    if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) { // 命中選項
      if (i === activeQuiz.correctIndex) { // 答對：標記該集章點為已答對
        stampPointDefs[activeQuiz.stampIndex].solved = true; // 設為已答對
        activeQuiz = null; // 關閉題目視窗
      } else { // 答錯：顯示打叉符號，可重新作答
        wrongFeedbackTimer = 1.6; // 顯示打叉符號 1.6 秒
      } // 對錯判斷結束
      return true; // 已處理點擊
    } // 命中判斷結束
  } // 迴圈結束
  return true; // 題目彈窗開啟時攔截外部點擊
} // handleQuizClick 函式結束

function projectWorldToScreen(worldVec) { // 定義將 3D 世界座標投影至 2D 螢幕座標的函式
  const v = worldVec.clone().project(threeCam); // 投影座標
  return { // 回傳螢幕座標與是否在攝影機前方
    x: (v.x * 0.5 + 0.5) * width, // 螢幕 X
    y: (-v.y * 0.5 + 0.5) * height, // 螢幕 Y
    inFront: v.z < 1 // 前方判斷
  }; // 回傳結束
} // projectWorldToScreen 函式結束

function drawStampPointsOnMap() { // 定義在地圖上繪製 5 個集章點（未答對：空心橘色圓圈；答對：原本位置畫實心橘色圓圈）的函式
  stampPointDefs.forEach((sp, idx) => { // 逐一繪製 5 個集章點
    const pt = projectWorldToScreen(sp.pos); // 投影集章點 3D 座標至 2D 螢幕
    if (!pt.inFront) return; // 若在攝影機後方則不繪製

    push(); // 保存狀態
    stroke(243, 156, 18); // 橘色線條
    strokeWeight(3); // 線條粗細
    if (sp.solved) { // 答對時：在原本集章點位置畫上實心橘色圓圈
      fill(243, 156, 18); // 實心橘色填滿
    } else { // 原本／尚未答對時：空心橘色圓圈
      noFill(); // 空心不填滿
    } // 實心／空心判斷結束
    ellipse(pt.x, pt.y, 26, 26); // 繪製圓圈標記

    noStroke(); // 無邊框
    fill(25, 45, 75); // 編號文字色
    textSize(11); // 編號大小
    textAlign(CENTER, CENTER); // 置中
    text(sp.solved ? '✓' : `${idx + 1}`, pt.x, pt.y + 0.5); // 顯示編號或打勾
    pop(); // 還原狀態
  }); // 集章點迴圈結束
} // drawStampPointsOnMap 函式結束

function drawNameTag(labelText, screenPt, isHighlight) { // 定義在角色頭頂繪製名字標籤的函式
  if (!screenPt.inFront) return; // 在後方則不繪製
  push(); // 保存狀態
  textSize(13); // 字體大小
  textAlign(CENTER, CENTER); // 置中
  const padX = 8; // 左右內距
  const boxW = textWidth(labelText) + padX * 2; // 標籤寬度
  const boxH = 22; // 標籤高度

  noStroke(); // 無邊框
  fill(isHighlight ? color(243, 156, 18, 240) : color(25, 45, 70, 210)); // 玩家用橘色底，其餘深藍底
  rectMode(CENTER); // 中心定位
  rect(screenPt.x, screenPt.y, boxW, boxH, 10); // 圓角背景

  fill(255); // 白色文字
  text(labelText, screenPt.x, screenPt.y + 0.5); // 繪製名字
  pop(); // 還原狀態
} // drawNameTag 函式結束

function drawCharacterNameLabels() { // 定義繪製所有角色與路人頭頂名字的函式
  if (customPlayerGroup) { // 玩家自訂角色頭頂暱稱
    const topPos = new THREE.Vector3(customPlayerGroup.position.x, customPlayerGroup.position.y + 1.55, customPlayerGroup.position.z); // 頭頂座標
    drawNameTag(playerConfig.nickname, projectWorldToScreen(topPos), true); // 繪製玩家暱稱
  } // 玩家暱稱判斷結束

  selectableCharacters.forEach((charObj) => { // 四位角色頭頂名字
    const topPos = new THREE.Vector3(charObj.group.position.x, charObj.group.position.y + charObj.labelHeight, charObj.group.position.z); // 頭頂座標
    drawNameTag(charObj.name, projectWorldToScreen(topPos), false); // 繪製角色名字
  }); // 迴圈結束

  movingActors.forEach((actor) => { // 走路路人與騎腳踏車路人頭頂名字
    const topPos = new THREE.Vector3(actor.mesh.position.x, actor.mesh.position.y + actor.labelHeight, actor.mesh.position.z); // 頭頂座標
    drawNameTag(actor.name, projectWorldToScreen(topPos), false); // 繪製路人名字
  }); // 迴圈結束
} // drawCharacterNameLabels 函式結束

function drawTopLeftStampProgressAndHud() { // 定義繪製左上角打勾進度、完成訊息、操作說明與答錯打叉符號的函式
  const solvedCount = stampPointDefs.filter((s) => s.solved).length; // 計算已答對集章數
  const totalCount = stampPointDefs.length; // 總集章數（5）

  push(); // 保存狀態
  noStroke(); // 無邊框
  textAlign(LEFT, TOP); // 靠左對齊

  let checkMarks = ''; // 打勾進度字串
  for (let i = 0; i < totalCount; i++) { // 組成 5 格進度符號
    checkMarks += (i < solvedCount ? '✓ ' : '○ '); // 已答對顯示 ✓
  } // 進度迴圈結束

  fill(20, 40, 65, 230); // 深藍文字
  textSize(15); // 進度字體大小
  text(`集章進度：${checkMarks}（${solvedCount}/${totalCount}）`, 16, 14); // 顯示打勾進度

  if (solvedCount === totalCount) { // 全部 5 題皆答對
    fill(39, 174, 96); // 綠色完成訊息色
    textSize(16); // 完成訊息字體大小
    text('恭喜完成所有 5 個集章數學挑戰！全部答對完成！', 16, 36); // 顯示完成訊息
  } // 完成判斷結束

  const hintY = (solvedCount === totalCount) ? 60 : 38; // 說明文字起始 Y
  fill(35, 60, 90, 220); // 說明文字色
  textSize(13); // 說明字體大小
  text( // 顯示操作提示
    `玩家：${playerConfig.nickname} ｜ 鍵盤 ↑↓←→ 或 WASD：前後左右移動 ｜ 左鍵點擊：移動到該位置 ｜ 左鍵拖曳：旋轉視角 ｜ 滾輪：viewSize(${viewSize.toFixed(1)}) ｜ 滑鼠上下：FOV(${threeCam.fov.toFixed(1)}°)`, // 提示內容
    16, hintY // 位置
  ); // 說明結束

  if (wrongFeedbackTimer > 0) { // 若仍在打叉顯示時間內
    fill(231, 76, 60); // 紅色打叉
    textSize(48); // 大號打叉符號
    textAlign(CENTER, CENTER); // 置中
    text('✕ 答錯了！', width / 2, height * 0.22); // 顯示打叉符號與提示
  } // 打叉判斷結束
  pop(); // 還原狀態
} // drawTopLeftStampProgressAndHud 函式結束

function screenToPlatformWorldPoint(mx, my) { // 定義將螢幕滑鼠點擊座標轉換為平台高度 (Y = 0.88) 3D 世界座標的函式
  const ndcX = (mx / width) * 2 - 1; // 標準化裝置座標 X (-1 ~ 1)
  const ndcY = -(my / height) * 2 + 1; // 標準化裝置座標 Y (-1 ~ 1)
  const raycaster = new THREE.Raycaster(); // 建立射線投射器
  raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), threeCam); // 從攝影機穿過滑鼠位置投射射線

  const planeY = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.88); // 平台頂面水平面 Y = 0.88
  const hitPoint = new THREE.Vector3(); // 交點向量
  if (raycaster.ray.intersectPlane(planeY, hitPoint)) { // 計算射線與平台平面交點
    return hitPoint; // 回傳 3D 交點座標
  } // 交點判斷結束
  return null; // 未相交
} // screenToPlatformWorldPoint 函式結束

function tryClickStampDirectly(mx, my) { // 定義點擊地圖上集章點圓圈時直接觸發該集章點數學考題的函式
  for (let i = 0; i < stampPointDefs.length; i++) { // 逐一檢查 5 個集章點
    const sp = stampPointDefs[i]; // 集章點
    if (sp.solved) continue; // 已答對者略過
    const pt = projectWorldToScreen(sp.pos); // 投影座標
    if (pt.inFront && dist(mx, my, pt.x, pt.y) < 24) { // 點擊到集章點圓圈範圍
      setPlayerMoveTarget(sp.pos); // 同時讓玩家往該集章點移動
      triggerStampQuizIfNear(i); // 出該集章點的數學選擇題
      return true; // 已處理
    } // 命中判斷結束
  } // 迴圈結束
  return false; // 未直接點到集章點
} // tryClickStampDirectly 函式結束

function draw() { // p5.js 主繪圖循環函式
  clear(); // 清空 p5 畫布

  if (!gameStarted) { // 遊戲開始前：顯示玩家自訂角色與暱稱畫面
    drawCharacterCustomizationScreen(); // 繪製自訂角色畫面
    return; // 尚未進入遊戲
  } // 未開始分支結束

  if (!threeRenderer || !threeScene || !threeCam) return; // 防呆檢查

  const nowMs = millis(); // 目前毫秒數
  const dt = Math.min((nowMs - prevMs) / 1000, 0.1); // 幀間秒數差
  prevMs = nowMs; // 更新時間戳記

  if (wrongFeedbackTimer > 0) { // 更新答錯打叉符號計時
    wrongFeedbackTimer = Math.max(0, wrongFeedbackTimer - dt); // 遞減計時
  } // 計時更新結束

  const clampedY = constrain(mouseY, 0, height); // 限制滑鼠 Y
  const desiredFov = map(clampedY, 0, height, 50, 20); // 對應 50 度到 20 度
  if (Math.abs(threeCam.fov - desiredFov) > 0.01) { // 有變化時更新
    threeCam.fov = desiredFov; // 設定 FOV
    threeCam.updateProjectionMatrix(); // 更新投影矩陣
  } // FOV 更新結束

  const keyInputVec = activeQuiz ? { x: 0, z: 0 } : getKeyboardMoveVector(); // 答題彈窗開啟時暫停鍵盤移動
  stepCustomPlayer(dt, nowMs / 1000, keyInputVec); // 更新玩家鍵盤/滑鼠移動與寵物跟隨
  checkPlayerArrivedAtStampPoint(); // 檢查是否走到 5 個集章點並觸發考題
  stepWorldActors(dt, nowMs / 1000); // 更新路人與騎腳踏車路人移動
  applyCameraPose(); // 更新攝影機右上方 45 度與 viewSize 縮放位置
  threeRenderer.render(threeScene, threeCam); // 渲染 3D 場景

  drawStampPointsOnMap(); // 繪製 5 個集章點
  drawCharacterNameLabels(); // 繪製頭頂名字與暱稱
  drawTopLeftStampProgressAndHud(); // 繪製左上角打勾進度、完成訊息、提示與打叉符號
  drawMathQuizModal(); // 若有觸發考題則繪製數學選擇題彈窗
} // draw 函式結束

function applyCameraPose() { // 定義計算攝影機右上方 45 度與 viewSize 縮放位置的函式
  const dist = viewSize; // 縮放距離
  const x = dist * Math.cos(camPitch) * Math.sin(camYaw); // X 座標
  const y = dist * Math.sin(camPitch); // Y 座標
  const z = dist * Math.cos(camPitch) * Math.cos(camYaw); // Z 座標

  threeCam.position.set(x, y, z); // 設定攝影機位置
  threeCam.lookAt(0, 0.8, 0); // 往下看向中央主平台與四周季節平台
} // applyCameraPose 函式結束

function keyPressed() { // 鍵盤按下事件：防止方向鍵觸發瀏覽器捲動
  if (!gameStarted || activeQuiz) return; // 未開始或答題中不攔截
  if (keyCode === UP_ARROW || keyCode === DOWN_ARROW || keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW) { // 方向鍵
    return false; // 防止網頁捲動
  } // 方向鍵判斷結束
} // keyPressed 函式結束

function mousePressed() { // 滑鼠按下事件
  if (!gameStarted) { // 遊戲開始前自訂角色畫面
    if (mouseButton === LEFT) { // 左鍵點擊
      handleCustomizationClick(mouseX, mouseY); // 處理外觀與開始按鈕點擊
    } // 左鍵判斷結束
    return; // 不處理 3D 事件
  } // 未開始分支結束

  if (activeQuiz) { // 數學選擇題開啟時優先處理選項點擊
    if (mouseButton === LEFT) { // 左鍵點擊
      handleQuizClick(mouseX, mouseY); // 判定作答
    } // 左鍵判斷結束
    return; // 不拖曳攝影機
  } // 答題分支結束

  if (mouseButton === LEFT) { // 遊戲中按下左鍵
    draggingLeft = true; // 準備旋轉攝影機或點擊移動
    movedWhileDragging = false; // 重設拖曳旗標
    lastPtrX = mouseX; // 記錄 X
    lastPtrY = mouseY; // 記錄 Y
  } // 左鍵判斷結束
} // mousePressed 函式結束

function mouseDragged() { // 滑鼠拖曳事件：按住左鍵旋轉攝影機角度
  if (!gameStarted || activeQuiz) return; // 未開始或答題中不旋轉
  if (draggingLeft && mouseButton === LEFT) { // 左鍵拖曳中
    const dx = mouseX - lastPtrX; // 水平位移
    const dy = mouseY - lastPtrY; // 垂直位移
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) movedWhileDragging = true; // 標記為拖曳

    camYaw -= dx * 0.008; // 旋轉水平角
    camPitch += dy * 0.008; // 調整俯仰角
    camPitch = constrain(camPitch, radians(12), radians(85)); // 限制俯仰角

    lastPtrX = mouseX; // 更新 X
    lastPtrY = mouseY; // 更新 Y
  } // 判斷結束
} // mouseDragged 函式結束

function mouseReleased() { // 滑鼠放開事件：單純左鍵按下放開時讓玩家移動到點擊位置
  if (!gameStarted || activeQuiz) { // 未開始或答題中不處理
    draggingLeft = false; // 結束拖曳
    return; // 返回
  } // 分支結束

  if (mouseButton === LEFT && !movedWhileDragging) { // 單純滑鼠按下放開
    if (!tryClickStampDirectly(mouseX, mouseY)) { // 若未直接點到集章點圓圈，則轉換為世界座標讓玩家移動到該位置
      const pt = screenToPlatformWorldPoint(mouseX, mouseY); // 取得 3D 交點
      if (pt) { // 有交點
        setPlayerMoveTarget(pt); // 設定玩家移動目標位置
      } // 交點判斷結束
    } // 點集章判斷結束
  } // 單純點擊判斷結束

  draggingLeft = false; // 結束拖曳
} // mouseReleased 函式結束

function mouseWheel(event) { // 滑鼠滾輪事件：改變 viewSize 縮放
  if (!gameStarted) return false; // 未開始防止捲動
  if (activeQuiz) return false; // 答題中防止捲動
  viewSize += event.delta * 0.015; // 增減 viewSize
  viewSize = constrain(viewSize, 14, 80); // 限制 viewSize 範圍
  return false; // 防止網頁捲動
} // mouseWheel 函式結束

function windowResized() { // 視窗大小改變事件
  resizeCanvas(windowWidth, windowHeight); // 調整 p5 畫布尺寸
  createNicknameInputIfNeeded(); // 重新定位暱稱輸入框
  if (threeCam && threeRenderer) { // 同步更新 3D 攝影機與渲染器
    threeCam.aspect = windowWidth / windowHeight; // 更新長寬比
    threeCam.updateProjectionMatrix(); // 更新投影矩陣
    threeRenderer.setSize(windowWidth, windowHeight); // 更新渲染器尺寸
  } // 判斷結束
} // windowResized 函式結束