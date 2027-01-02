"use strict";
const asset = path => window.embeddedFigures?.[path] || path;
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
let zh = false;
let scene = 0, condition = 0;

const scenes = [
  ["The blue overlay shows how noisy joint readings can shift the planner’s estimate of the robot’s arms.", "蓝色虚影表示关节读数受扰时，规划器对双臂姿态的误判。"],
  ["The simulated robot positions a box over a basket.", "仿真机器人将盒子移到篮子上方。"],
  ["The robot reaches for a drawer handle.", "机器人伸手抓取抽屉把手。"],
  ["The robot grasps a box with both hands beside a sofa.", "机器人在沙发旁双手抓住盒子。"],
  ["The robot reaches over a kitchen counter with a box in hand.", "机器人手持盒子，伸手越过厨房台面。"]
];
const figures = {
  overview: ["overview.jpg", "Simulation examples from the paper. The blue overlay illustrates a pose error caused by corrupted joint readings.", "论文中的仿真实例。蓝色虚影表示关节信号受扰引起的姿态误判。"],
  method: ["method.png", "Five conditioning strategies. LPC uses single-frame flow matching with a 128-dimensional motion target during training.", "五种本体感知条件化策略。LPC 在训练时对 128 维单帧运动编码进行流匹配。"],
  drift: ["drift.png", "Swapping the joint readings while holding the image fixed leaves LPC’s planned actions unchanged. Altering the image still affects its features.", "保持图像不变、替换关节读数时，LPC 生成的动作保持不变。改变图像仍会影响它的特征。"],
  noise: ["noise.png", "The simulator models thermal drift, zero-point offset, Gaussian noise, communication latency and short bursts of packet loss. The composite test combines all five.", "仿真器分别模拟温漂、零点偏差、高斯噪声、通信延迟和短时丢包。复合噪声测试将这五种扰动叠加。"]
};
const local = pair => pair[zh ? 1 : 0];
const press = (buttons, active) => buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === active)));

// Use the surrounding typeface for the entire subscript, including the decimal point.
function writeText(element, text) {
  element.replaceChildren(...text.split(/(Ψ₀|π₀\.₅|Latent Proprioceptive Conditioning \(LPC\))/).map(part => {
    if (part === "Ψ₀" || part === "π₀.₅") {
      const model = document.createElement("span");
      model.className = "model-name";
      const index = document.createElement("sub");
      index.textContent = part === "Ψ₀" ? "0" : "0.5";
      model.append(part[0], index);
      return model;
    }
    if (part === "Latent Proprioceptive Conditioning (LPC)" && element.closest(".synopsis")) {
      const strong = document.createElement("strong");
      strong.textContent = part;
      return strong;
    }
    return part;
  }));
}

const viewFiles = ["pose-mismatch.jpg", "basket.jpg", "drawer.jpg", "box.jpg", "counter.jpg"];
const stills = all(".still");
function setScene(index) {
  scene = (index + scenes.length) % scenes.length;
  press(stills, scene);
  stills.forEach((button, i) => button.querySelector("img").alt = local(scenes[i]));
  const image = $("#main-image");
  image.src = asset("assets/" + viewFiles[scene]);
  image.alt = local(scenes[scene]);
  $("#shot-index").textContent = String(scene+1).padStart(2, "0") + " / 05";
  $("#scene-name").textContent = image.alt;
}
stills.forEach((button, i) => button.onclick = () => setScene(i));
$("#shot-prev").onclick = () => setScene(scene - 1);
$("#shot-next").onclick = () => setScene(scene + 1);
$(".center-shot").onclick = () => openImage($("#main-image").src, local(scenes[scene]));

// Paper, p. 10, Tables VI (S2) and V (clean). Rates are percentages, not fractions.
const backbones = ["Ψ₀", "π₀.₅", "GR00T N1.6"];
const legend = { state: ["Explicit state", "显式状态"], vision: ["Vision-only", "纯视觉"], lpc: ["LPC", "LPC"] };
const evaluations = [
  {
    state: [52.78, 23.70, 27.59], lpc: [54.78, 42.13, 32.78],
    title: ["The largest gain is on π₀.₅", "π₀.₅ 的提升幅度最大"],
    detail: ["With S2 composite noise, π₀.₅ improves from 23.70% to 42.13% with LPC, a gain of 18.43 percentage points. The gains for Ψ₀ and GR00T N1.6 are 2.00 and 5.19 points.", "在 S2 复合噪声下，使用 LPC 后，π₀.₅ 的成功率从 23.70% 升至 42.13%，提高 18.43 个百分点。Ψ₀ 和 GR00T N1.6 分别提高 2.00 和 5.19 个百分点。"],
    note: ["Across 12 simulated tasks, noise affected the controller and any planner that used live joint readings. Ψ₀ used 5 seeds and 1,800 episodes. Each other model used 3 seeds and 1,080 episodes.", "在 12 项仿真任务中，噪声影响底层控制器，也影响使用实时关节读数的高层规划器。Ψ₀ 评估 5 个随机种子、1,800 个回合，其余两种模型各评估 3 个种子、1,080 个回合。"]
  },
  {
    state: [61.56, 52.89, 32.39], vision: [55.22, 57.61, 38.28], lpc: [64.22, 56.78, 45.44],
    title: ["LPC on Ψ₀, clean SIMPLE", "Ψ₀ 在 SIMPLE 上的无噪声表现"],
    detail: ["On Ψ₀, LPC gains 9.00 percentage points over vision-only and 2.66 over explicit state. On π₀.₅, vision-only has a small lead over LPC.", "在 Ψ₀ 上，LPC 比纯视觉和显式状态分别高出 9.00 和 2.66 个百分点。在 π₀.₅ 上，纯视觉的成功率略高于 LPC。"],
    note: ["12 simulated manipulation tasks across 3 levels of scene variation, 5 seeds and 1,800 episodes per configuration. Each backbone uses its native execution protocol.", "每种配置评估 12 项仿真操作任务、3 种场景随机化等级、5 个随机种子，共 1,800 个回合。各主干模型采用原生执行协议。"]
  },
  {
    state: [57.25, 60.50, 70.00], vision: [59.50, 42.50, 63.25], lpc: [58.00, 58.00, 64.25],
    title: ["Results depend on the backbone", "不同主干模型表现各异"],
    detail: ["Vision-only leads on Ψ₀. Explicit state leads on both π₀.₅ and GR00T N1.6. LPC ranks second on all three backbones in this benchmark.", "Ψ₀ 上纯视觉的表现最好。π₀.₅ 和 GR00T N1.6 上显式状态输入的表现最好。LPC 在这项基准的三种主干模型上都排第二。"],
    note: ["4 simulated HumanoidArena tasks, 5 seeds and 400 episodes per configuration, using each backbone’s native execution protocol.", "每种配置在 HumanoidArena 上评估 4 项仿真任务、5 个随机种子，共 400 个回合。各主干模型采用原生执行协议。"]
  }
];
evaluations[0].detail = [
  "Success on π₀.₅ rises from 23.70% to 42.13% with LPC. This model feeds joint readings directly into its vision-language context. On Ψ₀ and GR00T N1.6, state enters the Action Expert. The gains there are 2.00 and 5.19 percentage points.",
  "π₀.₅ 的成功率从 23.70% 升至 42.13%。它将关节读数直接送进视觉语言模型。Ψ₀ 与 GR00T N1.6 只把状态送进动作专家，分别提高了 2.00 和 5.19 个百分点。"
];
evaluations.push({
  state:[59.41,56.70,51.20],vision:[57.36,50.06,50.77],lpc:[61.11,57.39,54.85],
  title:["LPC leads on the two-benchmark mean","两项基准等权平均后，LPC 在三种主干上都领先"],
  detail:["Averaging the two clean benchmarks gives LPC a lead over explicit state of 1.70 points on Ψ₀, 0.69 on π₀.₅ and 3.65 on GR00T N1.6. On HumanoidArena alone, explicit state leads on the latter two backbones.","两项无噪声基准等权平均，LPC 比显式状态基线在 Ψ₀ 上高 1.70 个百分点，在 π₀.₅ 上高 0.69 个百分点，在 GR00T N1.6 上高 3.65 个百分点。单看 HumanoidArena，后两种主干仍落后于显式状态。"],
  note:["Table V gives each benchmark equal weight, regardless of the number of episodes. Values use the precision reported in the paper.","按论文表 V 报告的精度展示。平均值按基准等权计算，每项基准各占一半，不按回合数加权。"]
});
const conditionButtons = all("#conditions button");
function renderResults(index) {
  condition = index;
  $("#results [data-open-gallery]").hidden = index !== 0;
  $("#key-number").textContent = ["+18.43 " + local(["pp","个百分点"]), "64.22%", "4 " + local(["tasks","项任务"]), "3 / 3"][index];
  press(conditionButtons, index);
  const data = evaluations[index];
  const methods = Object.keys(legend).filter(k => data[k]);
  $("#key").innerHTML = methods.map(k => '<span class="' + k + '">' + local(legend[k]) + '</span>').join("");
  const rows = backbones.map((backbone, i) => {
    const bars = methods.map(k => {
      const pct = data[k][i].toFixed(2) + "%";
      const label = backbone + " · " + local(legend[k]) + " " + pct;
      return '<div class="meter ' + k + '" role="img" aria-label="' + label + '" title="' + label + '"><span class="track"><i style="--pct:' + pct + '"></i></span><span>' + pct + '</span></div>';
    });
    return '<div class="row"><b></b><div class="meters">' + bars.join("") + '</div></div>';
  });
  $("#rows").innerHTML = rows.join("");
  all("#rows .row b").forEach((el, i) => writeText(el, backbones[i]));
  writeText($("#result-highlight"), local(data.title));
  writeText($("#result-body"), local(data.detail));
  writeText($("#result-note"), local(data.note));
}
conditionButtons.forEach((button, i) => button.onclick = () => renderResults(i));

const dialog = $("#viewer"), canvas = $(".viewer-canvas");
function setZoom(zoom) {
  canvas.classList.toggle("zoomed", zoom);
  $("#zoom-control").setAttribute("aria-pressed", String(zoom));
  $("#zoom-control use").setAttribute("href", zoom ? "#minus" : "#zoom");
  canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2;
  canvas.scrollTop = (canvas.scrollHeight - canvas.clientHeight) / 2;
}
function openImage(src, description, position = -1) {
  selectedFigure = position;
  $("#sequence").hidden = position === -1;
  if (position !== -1) $("#position").textContent = (position + 1) + " / " + gallery.length;
  $("#large").src = src;
  $("#large").alt = description;
  writeText($("#description"), description);
  if (!dialog.open) dialog.showModal();
  setZoom(false);
}
all("[data-figure]").forEach(button => button.onclick = () => {
  const info = figures[button.dataset.figure];
  openImage(asset("assets/" + info[0]), info[zh ? 2 : 1]);
});
$("#large").onclick = $("#zoom-control").onclick = () => setZoom(!canvas.classList.contains("zoomed"));
$("#dismiss").onclick = () => dialog.close();
dialog.addEventListener("click", e => {
  if (e.target === canvas || e.target === dialog) dialog.close();
});

const gallery = [
  ["overview.jpg", "Humanoid manipulation", "人形机器人操作任务", "The blue overlay illustrates how the planning model can misjudge arm pose when joint readings are corrupted.", "蓝色虚影展示关节读数发生偏差时，规划器可能误判的手臂位置。"],
  ["jitter.jpg", "Hand jitter and missed grasps", "手部抖动与抓取失败", "Transient errors can cause tremor near contact. A persistent bias can shift a grasp away from the target.", "短时扰动会引起接触前的手部抖动，持续偏差则可能使抓取位置偏离目标。"],
  ["noise.png", "Sources of joint noise", "关节噪声的来源", "Sensor drift, calibration error, measurement noise and communication faults affect joint readings in different ways.", "传感器温漂、标定偏差、测量噪声和通信故障以不同方式影响关节读数。"],
  ["severity.png", "Noise severity and task success", "噪声强度与任务成功率", "For the explicit-state Ψ₀ baseline on SIMPLE, success falls from 61.6% to 23.4% under S4 composite noise.", "在 SIMPLE 上，使用显式状态输入的 Ψ₀ 基线从无噪声时的 61.6% 降至 S4 复合噪声下的 23.4%。"],
  ["stalling.jpg", "GR00T N1.6 and action horizon", "GR00T N1.6 与动作预测时域", "In this simulated trial, the 16-step schedule stalls during a turn. The 30-step schedule reaches the table and places the object.", "在这次仿真中，16 步方案在转身时停滞。30 步方案让机器人到达桌边并放下物体。"],
  ["continuity.jpg", "π₀.₅ and real-time chunking", "π₀.₅ 与实时动作分块", "With real-time chunking enabled, the robot completes the handover and places the object without the repeated oscillations shown above.", "启用实时动作分块后，机器人完成交接和放置，避免了上排画面中的反复摆动。"],
  ["method.png", "Conditioning strategies", "本体感知条件化策略", "The controlled comparison varies both how the planner uses joint information and how body pose is represented.", "受控实验比较规划器使用关节信息的不同方式，以及身体姿态的不同表示方法。"],
  ["training.png", "Training dynamics", "训练动态", "Held-out base yaw-rate error and Action Expert gradient norms over 40,000 training steps on SIMPLE.", "在 SIMPLE 上训练 40,000 步期间，测试集底座偏航角速度误差和动作专家梯度范数的变化。"],
  ["parts.png", "Errors by body region", "不同部位的预测误差", "The training loss and held-out errors cover the arms, torso, mobile base and hands. ARDY supervision excludes the finger joints.", "各曲线展示训练损失以及双臂、躯干、底座与手部的测试误差。ARDY 监督不包含手指关节。"],
  ["arm.png", "Decoding arm pose", "双臂姿态解码", "The last Action Expert layer makes arm pose easier to decode. The right panel compares 3D errors after forward kinematics.", "动作专家最后一层的特征更容易解码出双臂姿态。右图比较正向运动学计算后的三维位置误差。"],
  ["joints.png", "Error along the kinematic chain", "运动链上的位置误差", "LPC has a 31-joint mean position error of 1.53 cm across 12 tasks. The right panel traces error from waist to hand.", "LPC 在 12 项任务上的 31 关节平均位置误差为 1.53 厘米。右图展示误差从腰部到手部的变化。"],
  ["rank.png", "Pose probes and target geometry", "姿态探针与目标空间", "Bar heights show pose R² and the labels report angular error in degrees. The remaining panels compare how variance is distributed across target dimensions.", "左图柱高为姿态预测的 R²，标注为角度平均绝对误差。其余两图比较不同监督目标各个维度的方差分布。"],
  ["drift.png", "Input conflicts and feature drift", "输入冲突与特征漂移", "Exchanging joint readings at a fixed image leaves LPC’s action unchanged. Visual perturbations still affect model features.", "固定图像并替换关节读数时，LPC 生成的动作保持不变。视觉扰动仍会影响模型特征。"],
  ["interventions.png", "Testing the role of pose", "姿态信息的作用", "The tests compare offline action error, removal of pose information from internal features and masking of arm pixels in the image.", "实验比较离线动作误差、移除内部特征中的姿态信息，以及遮挡图像中手臂像素的影响。"],
  ["similarity.png", "Similarity across models", "模型间的表征相似度", "Centered kernel alignment (CKA) compares model features at each depth. These curves pool frames across tasks.", "中心化核对齐（CKA）用于比较各层的模型特征。这些曲线汇总了不同任务的样本帧。"],
  ["emergence.png", "Structure across layers", "层间表征演化", "Across six layers, the features lose alignment with input noise and gain alignment with the actions and body configuration.", "随着网络层数增加，特征与输入噪声的对齐程度降低，与动作和身体构型的对齐程度提高。"],
  ["gain.png", "Changes in the final layer", "最后一层的表征变化", "The difference between layers six and five measures how strongly each model gains alignment with actions, posture and motion codes.", "第六层与第五层之间的 CKA 差值衡量各模型与动作、姿态和运动编码的对齐程度变化。"],
  ["denoising.png", "Pose during action denoising", "动作去噪中的姿态信息", "Dual-arm pose accuracy and action prediction error are tracked at every step of the ten-step denoising process.", "在十步去噪过程的每一步，分别跟踪双臂姿态预测精度和动作预测误差。"]
];
let collection = 0, selectedFigure = -1;
const categories = all("#collections button");
function showFigure(i) {
  i = (i + gallery.length) % gallery.length;
  const entry = gallery[i];
  openImage(asset("assets/" + entry[0]), entry[zh ? 4 : 3], i);
}
function setCollection(index) {
  collection = index;
  press(categories, index);
  const grid = $("#gallery-grid");
  grid.replaceChildren();
  const offset = index * 6;
  gallery.slice(offset, offset + 6).forEach((entry, n) => {
    const title = entry[zh ? 2 : 1];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gallery-card";
    button.innerHTML = '<span class="gallery-preview"><img loading="lazy" alt=""></span><span class="gallery-name"><span></span><svg class="icon" aria-hidden="true"><use href="#expand"/></svg></span>';
    button.querySelector("img").src = asset("assets/" + entry[0]);
    writeText(button.querySelector(".gallery-name span"), title);
    button.onclick = () => showFigure(offset + n);
    grid.append(button);
  });
}
categories.forEach((button, i) => button.onclick = () => setCollection(i));
all("[data-open-gallery]").forEach(button => button.onclick = () => showFigure(gallery.findIndex(item=>item[0].split(".")[0] === button.dataset.openGallery)));
$("#previous").onclick = () => showFigure(selectedFigure - 1);
$("#next").onclick = () => showFigure(selectedFigure + 1);
dialog.addEventListener("keydown", event => {
  if (selectedFigure < 0 || canvas.classList.contains("zoomed")) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    showFigure(selectedFigure + (event.key === "ArrowLeft" ? -1 : 1));
  }
});

const menu = $(".burger"), nav = $("#nav");
function showMenu(show) {
  nav.classList.toggle("open", show);
  menu.setAttribute("aria-expanded", String(show));
  menu.querySelector("use").setAttribute("href", show ? "#close" : "#menu");
}
menu.onclick = () => showMenu(!nav.classList.contains("open"));
document.addEventListener("click", e => { if (!e.target.closest(".burger")) showMenu(false); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    showMenu(false);
    menu.focus();
  }
});
const navItems = all("#nav a");
const pageHeader = $(".header");
function markSection() {
  pageHeader.classList.toggle("scrolled", scrollY > 8);
  let current = navItems[0];
  for (const item of navItems) if ($(item.hash).getBoundingClientRect().top <= 120) current = item;
  if (Math.ceil(innerHeight + scrollY) >= document.documentElement.scrollHeight - 2) current = navItems.at(-1);
  for (const item of navItems) {
    if (item === current) item.setAttribute("aria-current","location");
    else item.removeAttribute("aria-current");
  }
}
addEventListener("scroll", markSection, {passive:true});
addEventListener("resize", markSection);
addEventListener("load", markSection);

// Table III, Ψ₀ on SIMPLE. Preserve reported precision for each task and
// use the paper's pooled values for families, layout levels and totals.
// Columns: clean state, clean vision, clean LPC, S2 state, S2 LPC.
const taskStudyRows = [
  [["Bimanual","双手协作"],57.78,41.11,62.22,43.78,49.56],
  [["Handover","双手交接"],50.7,38.7,58.7,38.0,47.3],
  [["Bend handover","弯腰交接"],68.7,54.7,77.3,54.0,62.0],
  [["Hug container","环抱容器"],54.0,30.0,50.7,39.3,39.3],
  [["Articulated","关节物体操作"],58.00,56.17,63.17,54.83,57.33],
  [["Close door","关门"],90.0,92.0,94.7,92.0,96.7],
  [["Open oven","打开烤箱"],64.0,50.7,58.0,53.3,49.3],
  [["Open trash can","打开垃圾桶"],50.7,48.0,52.7,48.0,57.3],
  [["Open faucet","打开水龙头"],27.3,34.0,47.3,26.0,26.0],
  [["Bending","弯腰操作"],71.67,71.67,70.67,61.33,64.33],
  [["Bend pick-and-place","弯腰抓放"],96.7,96.7,98.0,94.0,94.7],
  [["Bend pick","弯腰拾取"],46.7,46.7,43.3,28.7,34.0],
  [["Mobile","移动操作"],63.33,57.11,63.33,53.33,50.22],
  [["XMovePick","XMovePick"],84.0,70.0,79.3,62.0,48.7],
  [["Push office chair","推办公椅"],76.7,70.7,67.3,76.0,70.0],
  [["Pick between tables","桌间拾取"],29.3,30.7,43.3,22.0,32.0]
];
const taskStudyLevels = [
  [["L0","L0"],67.33,60.50,68.17,53.83,58.00],
  [["L1","L1"],67.83,59.67,66.67,59.00,56.67],
  [["L2","L2"],49.50,45.50,57.83,45.50,49.67]
];
const taskStudyTotal = [["Overall","总体"],61.56,55.22,64.22,52.78,54.78];
const taskStudyNotes = [
  ["On bimanual tasks, removing joint inputs alone cuts success from 57.78% to 41.11%. LPC brings it to 62.22%, with gains on both handovers but a drop on Hug container relative to explicit state.",
   "在双手协作任务中，直接去掉关节输入会使成功率从 57.78% 降至 41.11%。使用 LPC 后达到 62.22%，两种交接任务都优于显式状态基线，但环抱容器的成功率有所下降。"],
  ["With S2 noise, LPC matches or beats explicit state on 9 of 12 tasks. Bimanual success rises by 5.78 percentage points, but mobile tasks lose 3.11 points, with the largest drop on XMovePick.",
   "在 S2 复合噪声下，LPC 在 12 项任务中的 9 项达到或超过显式状态基线。双手协作成功率提高 5.78 个百分点，移动操作下降 3.11 个百分点，其中 XMovePick 降幅最大。"],
  ["Under the strongest layout randomization (L2), LPC reaches 57.83%, 8.33 percentage points above explicit state. The gap is smaller at L0 and reverses at L1.",
   "在布局随机化最强的 L2 场景下，LPC 的成功率达到 57.83%，比显式状态高 8.33 个百分点。在 L0 下优势较小，在 L1 下则略低于显式状态。"],
  ["With S2 joint noise, LPC gains 4.17 percentage points at both L0 and L2. At L1, explicit state leads by 2.33 points.",
   "叠加 S2 关节噪声后，LPC 在 L0 和 L2 下均比显式状态高 4.17 个百分点，L1 下则由显式状态领先 2.33 个百分点。"]
];
const taskConditionButtons = all("#task-condition button");
const taskGroupingButtons = all("#task-grouping button");
let taskNoise = 0, taskLayout = 0;
function renderTasks() {
  press(taskConditionButtons, taskNoise);
  press(taskGroupingButtons, taskLayout);
  const el = $("#tasks table");
  el.classList.toggle("task-s2", Boolean(taskNoise));
  writeText($("#task-finding"), local(taskStudyNotes[2 * taskLayout + taskNoise]));
  const conditionName = taskNoise ? ["S2 composite noise","S2 复合噪声"] : ["Clean","无噪声"];
  $("#task-summary").textContent = local(["Table III  ·  Success rate (%)","表 III  ·  任务成功率（%）"]) + "  ·  " + local(conditionName);
  const heading = local(taskLayout ? ["Layout","布局"] : ["Task","任务"]);
  const header = (long, short) => '<th scope="col"><span class="task-long">' + local(long) + '</span><span class="task-short">' + local(short) + '</span></th>';
  el.tHead.innerHTML = '<tr><th scope="col">' + heading + '</th>' +
    header(["Explicit state","显式状态"],["State","显式"]) +
    (taskNoise ? "" : header(["Vision-only","纯视觉"],["Vision","纯视觉"])) +
    '<th scope="col">LPC</th>' + header(["Δ vs. state (pp)","差值（百分点）"],["Δ (pp)","差值"]) + '</tr>';
  const makeRow = (data, type) => {
    const [name, state, vision, lpc, noisyState, noisyLpc] = data;
    const numbers = taskNoise ? [noisyState, noisyLpc] : [state, vision, lpc];
    const digits = type === "detail" ? 1 : 2;
    const difference = numbers[numbers.length - 1] - numbers[0];
    const sign = difference > 0 ? "+" : difference < 0 ? "−" : "";
    const delta = sign + Math.abs(difference).toFixed(digits);
    return '<tr class="task-' + type + '"><th scope="row">' + local(name) + '</th>' +
      numbers.map(value => '<td>' + value.toFixed(digits) + '</td>').join("") +
      '<td class="' + (difference > 0 ? 'task-gain' : difference < 0 ? 'task-loss' : 'task-even') + '">' + delta + '</td></tr>';
  };
  el.tBodies[0].innerHTML = taskLayout
    ? taskStudyLevels.map(row => makeRow(row, "level")).join("")
    : taskStudyRows.map((row,i) => makeRow(row, [0,4,9,12].includes(i) ? "family" : "detail")).join("");
  el.tFoot.innerHTML = makeRow(taskStudyTotal, "overall");
  const scale = taskLayout
    ? ["Each layout level pools 600 trials across 12 tasks.", "每个布局随机化等级汇总 12 项任务的 600 次试验。"]
    : ["Each task pools 150 trials across three layout levels. Bold rows pool trials by family.", "每项任务在三个布局随机化等级下共测试 150 次，粗体行汇总各类任务。"];
  $("#task-note").textContent = local(scale) + local([
    " Each policy runs 1,800 trials over five seeds. Δ is LPC minus explicit state in percentage points, using the rounded rates shown.",
    "每种策略使用 5 个随机种子，共测试 1,800 次。差值为 LPC 减去显式状态的成功率，按表中舍入值计算，单位为百分点。"
  ]);
}
taskConditionButtons.forEach((button,i) => button.onclick = () => { taskNoise = i; renderTasks(); });
taskGroupingButtons.forEach((button,i) => button.onclick = () => { taskLayout = i; renderTasks(); });

// Tables II and VIII. Settings and success rates follow S1 through S4.
const noiseSeries = [
  {name:["Zero-point offset","零点偏差"], levels:["±0.5°","±1°","±2.5°","±5°"], rates:[61.30,59.26,50.00,39.63]},
  {name:["Thermal drift","温漂上限"], levels:["±2.5°","±5°","±7.5°","±10°"], rates:[61.39,60.28,58.43,56.57]},
  {name:["Gaussian noise","高斯噪声"], levels:["σ = 0.01 rad","σ = 0.03 rad","σ = 0.09 rad","σ = 0.18 rad"], rates:[59.72,57.41,31.02,22.87]},
  {name:["Bus latency","通信延迟"], levels:["1 ms","5 ms","8 ms","10 ms"], rates:[61.30,61.39,61.67,61.76]},
  {name:["Packet loss","丢包"], levels:["p = 2%","p = 10%","p = 20%","p = 30%"], rates:[62.50,61.67,60.74,59.81]},
  {name:["Composite","复合噪声"], rates:[60.39,52.78,24.39,23.44]}
];
const noiseReadings = [
  ["Mild disturbances leave task success close to the clean baseline. Combining them lowers success by 1.17 percentage points.", "轻度扰动下，各项成功率仍接近无噪声基线。五项叠加后，成功率下降 1.17 个百分点。"],
  ["Gaussian noise alone costs 4.15 points. The combined loss is more than twice as large. We use S2 to compare backbones while the controller can still track motion.", "单独施加高斯噪声使成功率下降 4.15 个百分点。五项叠加后，降幅超过其两倍。此时底层控制器仍能跟踪动作，因此选用 S2 比较不同主干模型。"],
  ["As Gaussian noise rises from 0.03 to 0.09 rad, success under that disturbance alone falls from 57.41% to 31.02%. Fewer than one in four trials succeeds with all five disturbances.", "高斯噪声标准差从 0.03 rad 升至 0.09 rad 时，单项成功率从 57.41% 降至 31.02%。五项叠加后，成功的试验不足四分之一。"],
  ["Gaussian noise alone brings success down to 22.87%, close to the combined result. At this severity, high-frequency jitter also compromises low-level tracking.", "单独施加高斯噪声就使成功率降至 22.87%，接近复合噪声的结果。这一强度下，高频抖动也会影响底层跟踪。"]
];
const noiseChoices = all("#noise-study .noise-picker button");
let noiseIndex = 1;
function renderNoise() {
  press(noiseChoices, noiseIndex);
  const level = "S" + (noiseIndex + 1);
  const composite = noiseSeries[5].rates[noiseIndex];
  const drop = (61.56 - composite).toFixed(2);
  $("#noise-rows").innerHTML = noiseSeries.map(series => {
    const rate = series.rates[noiseIndex].toFixed(2) + "%";
    const setting = series.levels ? series.levels[noiseIndex] : local(["All five","五项叠加"]);
    return '<tr><th scope="row"><span>' +local(series.name)+ '</span><small>' +setting+
      '</small></th><td><div class="noise-track" aria-hidden="true"><i style="width:' +rate+
      '"></i></div></td><td>' +rate+ '</td></tr>';
  }).join("");
  $("#noise-condition").textContent = level + local([" composite noise"," 复合噪声"]);
  $("#noise-pct").textContent = composite.toFixed(2) + "%";
  $("#noise-drop").textContent = "−" + drop + local([" pp vs. clean"," 个百分点（相对无噪声）"]);
  writeText($("#noise-reading"), local(noiseReadings[noiseIndex]));
}
noiseChoices.forEach((button, index) => button.addEventListener("click", () => {
  noiseIndex = index;
  renderNoise();
}));

// Resource buttons stay inactive until an actual release URL is supplied.
const config = window.LPC_SETTINGS || {};
for (const [id, key] of [["paper-link","arxiv"], ["code-link","github"], ["hf-link","huggingFace"]]) {
  const link = $("#" + id);
  if (!config[key]) continue;
  try {
    const url = new URL(config[key]);
    if (url.protocol !== "https:") continue;
    link.href = url.href;
    link.rel = "noopener noreferrer";
    link.target = "_blank";
    link.hidden = false;
    link.removeAttribute("aria-disabled");
    link.querySelector("small")?.remove();
  } catch { /* Incomplete URL, leave resource in its original state. */ }
}
function setFilm(video, file, panel) {
  if (!/^media\/[\w .\-\u3400-\u9fff]+\.(mp4|webm|m4v)$/i.test(file)) return;
  video.addEventListener("loadedmetadata", () => { panel.hidden = false; }, {once:true});
  video.addEventListener("error", () => { panel.hidden = true; });
  panel.hidden = false;
  video.src = asset(file);
}
if (config.projectVideo) setFilm($("#film-player"), config.projectVideo, $("#film-block"));
for (const item of config.demos || []) {
  const panel = document.createElement("figure");
  panel.hidden = true;
  const video = document.createElement("video");
  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  const cap = document.createElement("figcaption");
  cap.textContent = item.en || item.zh || "";
  cap.dataset.zh = item.zh || item.en || "";
  panel.append(video, cap);
  $("#clips").append(panel);
  setFilm(video, item.file, panel);
}

const rolloutGroups = {
  SIMPLE: {
    context: ["Ψ₀ · LPC · SIMPLE simulation", "Ψ₀ · LPC · SIMPLE 仿真"],
    tasks: [
      ["Handover", "Handover", "双手交接"],
      ["BendHandover", "Bend handover", "弯腰交接"],
      ["HugContainer", "Hug container", "环抱容器"],
      ["CloseDoor", "Close door", "关门"],
      ["OpenOven", "Open oven", "打开烤箱"],
      ["OpenTrashCan", "Open trash can", "打开垃圾桶"],
      ["OpenFaucet", "Open faucet", "打开水龙头"],
      ["BendPickAndPlace", "Bend pick and place", "弯腰抓放"],
      ["BendPick", "Bend pick", "弯腰拾取"],
      ["XMovePick", "XMovePick", "XMovePick"],
      ["PushOfficeChair", "Push office chair", "推办公椅"],
      ["LocomotionPickBetweenTables", "Pick between tables", "桌间拾取"]
    ]
  },
  Arena: {
    context: ["Ψ₀ · LPC · SONIC · RTC 30/24", "Ψ₀ · LPC · SONIC · RTC 30/24"],
    tasks: [
      ["boxing", "Boxing", "拳击"],
      ["pp_box", "Box pick and place", "箱子抓放"],
      ["sit_sofa", "Sit on sofa", "坐沙发"],
      ["vision_navi", "Visual navigation", "视觉导航"]
    ]
  },
  Examples: {
    tasks: [
      ["Gaussian", "Gaussian noise · failure", "高斯噪声 · 失败", "failure",
        ["Open oven · Ψ₀ with explicit state · Gaussian joint noise (σ = 0.18 rad).", "打开烤箱 · Ψ₀ 显式状态模型 · 高斯关节噪声（σ = 0.18 rad）。"]],
      ["FixedBias", "Fixed joint bias · failure", "固定关节偏差 · 失败", "failure",
        ["Open oven · Ψ₀ with explicit state · Fixed joint bias sampled within ±15°.", "打开烤箱 · Ψ₀ 显式状态模型 · 固定关节偏差的采样范围为 ±15°。"]],
      ["Pi05_no_RTC_oscillation", "π₀.₅ · RTC off", "π₀.₅ · 关闭 RTC", "failure",
        ["Bend handover · π₀.₅ with LPC · The hand oscillates before grasping.", "弯腰交接 · π₀.₅ 使用 LPC · 手在抓取前来回摆动。"]],
      ["Pi05_RTC_success", "π₀.₅ · RTC recovery", "π₀.₅ · RTC 恢复", "success",
        ["Bend handover · π₀.₅ with LPC · RTC 30/24 restores a successful handover.", "弯腰交接 · π₀.₅ 使用 LPC · 开启 RTC 30/24 后完成交接。"]]
    ]
  }
};
const rolloutPlaybackLabels = [];
const rolloutPosterObserver = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    target.poster = asset(target.dataset.poster);
    rolloutPosterObserver.unobserve(target);
  }
}, {rootMargin:"500px"}) : null;

function setRolloutText(element, [en, zh]) {
  element.textContent = en;
  element.dataset.zh = zh;
}

function createRolloutCard(group, [task, en, zhTitle, outcome = "success", note]) {
  const card = $("#rollout-card").content.firstElementChild.cloneNode(true);
  const title = card.querySelector("h4");
  const context = card.querySelector(".rollout-context");
  const players = [...card.querySelectorAll("video")];
  const play = card.querySelector(".rollout-play");
  const error = card.querySelector(".rollout-error");

  card.id = "rollout-" + task;
  title.id = card.id + "-title";
  setRolloutText(title, [en, zhTitle]);
  if (note) setRolloutText(context, note);
  else context.hidden = true;

  function startVideo(video) {
    video.controls = true;
    video.nextElementSibling.hidden = true;
    return video.play();
  }

  function updatePlaybackLabel() {
    const playing = players.some(video => !video.paused && !video.ended);
    const label = local(playing ? ["Pause both", "暂停双视角"] : ["Play both", "播放双视角"]);
    writeText(play.querySelector("span"), label);
    play.setAttribute("aria-label", label + " · " + local([en, zhTitle]));
    players.forEach((video, index) => {
      const view = index ? ["Play third person", "播放第三视角"] : ["Play first person", "播放第一视角"];
      video.nextElementSibling.setAttribute("aria-label", local(view) + " · " + local([en, zhTitle]));
    });
  }

  players.forEach((video, index) => {
    const view = index ? "third" : "first";
    const label = video.closest("figure").querySelector("figcaption");
    label.id = card.id + "-" + view;
    video.setAttribute("aria-labelledby", title.id + " " + label.id);
    const path = group + "/" + task + "/" + view + "_person_" + outcome;
    video.src = asset("media/rollouts/" + path + ".mp4");
    video.dataset.poster = "assets/rollout-posters/" + path + ".jpg";
    if (rolloutPosterObserver) rolloutPosterObserver.observe(video);
    else video.poster = asset(video.dataset.poster);
    video.nextElementSibling.addEventListener("click", () => {
      startVideo(video).catch(() => { error.hidden = false; });
      video.focus({preventScroll:true});
    });
    for (const event of ["play", "pause", "ended"]) video.addEventListener(event, updatePlaybackLabel);
    video.addEventListener("error", () => { error.hidden = false; });
  });

  play.addEventListener("click", async () => {
    if (players.some(video => !video.paused && !video.ended)) {
      players.forEach(video => video.pause());
      return;
    }
    const time = players.every(video => !video.ended) ? players[0].currentTime : 0;
    const results = await Promise.allSettled(players.map(video => {
      video.currentTime = time;
      return startVideo(video);
    }));
    if (results.some(result => result.status === "rejected" && result.reason?.name !== "AbortError")) {
      error.hidden = false;
    }
  });
  rolloutPlaybackLabels.push(updatePlaybackLabel);
  return card;
}

for (const [name, group] of Object.entries(rolloutGroups)) {
  const section = document.createElement("section");
  section.className = "rollout-group";
  section.id = "rollouts-" + name;
  const heading = document.createElement("h3");
  heading.id = section.id + "-title";
  section.setAttribute("aria-labelledby", heading.id);
  setRolloutText(heading, name === "Examples" ? ["Examples", "诊断示例"] : [name, name]);
  section.append(heading);
  if (group.context) {
    const context = document.createElement("p");
    context.className = "rollout-group-context";
    setRolloutText(context, group.context);
    section.append(context);
  }
  const grid = document.createElement("div");
  grid.className = "rollout-grid";
  grid.append(...group.tasks.map(task => createRolloutCard(name, task)));
  section.append(grid);
  $("#rollout-groups").append(section);
}

$("#layout-link").addEventListener("click", () => {
  taskNoise = 0;
  taskLayout = 1;
  renderTasks();
});
$("#results-link").addEventListener("click", () => renderResults(0));

const translations = [
  ...all("[data-zh]").map(el => () => { const english = el.textContent; return () => writeText(el, zh ? el.dataset.zh : english); }),
  ...all("[data-label-zh]").map(el => () => { const english = el.getAttribute("aria-label"); return () => el.setAttribute("aria-label", zh ? el.dataset.labelZh : english); }),
  ...all("[data-alt-zh]").map(el => () => { const english = el.alt; return () => { el.alt = zh ? el.dataset.altZh : english; }; })
].map(setup => setup());
function setLanguage(useChinese) {
  zh = useChinese;
  document.documentElement.lang = zh ? "zh-CN" : "en";
  translations.forEach(update => update());
  setScene(scene);
  rolloutPlaybackLabels.forEach(update => update());
  renderNoise();
  renderTasks();
  renderResults(condition);
  setCollection(collection);
  markSection();
}
// Keep the same visible paragraph or table in view when line heights change.
$("#language").onclick = () => {
  const blocks = all("main section, .synopsis, .abstract-text, .highlights, .study-break, .steps, .plate, .task-study, #tasks table, .noise-study, .noise-grid, .study-split, .fold, .fold[open] table, .protocols, .limits, #conditions, .rollout-card, .gallery-grid");
  const top = $(".header").getBoundingClientRect().bottom;
  const target = top + Math.min(88, innerHeight * .13);
  const anchor = blocks.filter(el => el.getBoundingClientRect().top <= target).at(-1) || $("#overview");
  const offset = anchor.getBoundingClientRect().top;
  setLanguage(!zh);
  const restorePosition = () => {
    const change = anchor.getBoundingClientRect().top - offset;
    if (Math.abs(change) > 1) window.scrollTo({top:window.scrollY + change, behavior:"instant"});
    markSection();
  };
  restorePosition();
  requestAnimationFrame(restorePosition);
};
setLanguage(new URLSearchParams(location.search).get("lang") === "zh");
