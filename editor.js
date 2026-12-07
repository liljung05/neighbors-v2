/* Layout and timing edits live in this browser and can travel as a settings file. */
(() => {
  "use strict";
  const key = "neighbors-site:editor:2";
  const defaults = { hoverMs: 480, morphMs: 900, scrollMs: 650, motion: true };
  const actionFields = [
    ["hoverMs", "막대 확대 시간", "ms", 0, 4000],
    ["morphMs", "형태 변형 시간", "ms", 0, 6000],
    ["scrollMs", "장면 전환 시간", "ms", 0, 4000],
  ];
  const layoutFields = [
    ["x", "가로 이동", "px", -1600, 1600],
    ["y", "세로 이동", "px", -1200, 1200],
    ["scale", "크기", "%", 20, 300],
    ["opacity", "불투명도", "%", 0, 100],
  ];
  const typeFields = [
    ["fontSize", "글자 크기", "px", 8, 420],
    ["lineHeight", "행간", "%", 60, 300],
    ["tracking", "자간", "em", -0.25, 1],
  ];
  const allFields = [...layoutFields, ...typeFields];
  const textTags = "h1,h2,h3,h4,p,figcaption,blockquote,small,strong,span,em,b,li";
  const autoTargets = "[data-edit]"; // 이름 붙인 컴포넌트만 편집 대상으로 둔다
  const clean = () => ({version: 1, actions: {}, elements: {}, data: {}, grid: {}});
  const GRID_DEFAULTS = { margin: 64, gutter: 24, columns: 12, row: 24, apply: false };
  const gridFields = [["margin","마진 · 화면 가장자리 바깥 여백","px",0,240],["columns","컬럼 수","개",2,16],["gutter","거터 · 컬럼 사이 틈","px",0,120],["row","모듈 행 높이 · 기준선 간격","px",4,240]];
  const ORIGINAL = JSON.parse(JSON.stringify(window.NEIGHBORS_DATA || []));
  const dataFields = [["onset","첫 발병 나이","세",0,80],["delay","첫 도움까지","년",0,80],["sds0","SDS 일","점",0,10],["sds1","SDS 가정관리","점",0,10],["sds2","SDS 사회생활","점",0,10],["sds3","SDS 가까운 관계","점",0,10]];
  let prefs = clean();
  const entries = [];
  const targets = new Map();
  const sceneEntries = [];
  let selected, panelOpen = false, picking = false;
  const root = document.documentElement;

  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function button(label, handler) {
    const el = element("button", label);
    el.type = "button";
    el.addEventListener("click", handler);
    return el;
  }
  function getActions() { return { ...defaults, ...prefs.actions }; }
  function mergedData() {
    return ORIGINAL.map(d => {
      const patch = prefs.data[d.id];
      if (!patch) return d;
      const out = { ...d, ...patch };
      if (d.sds) out.sds = d.sds.map((v, k) => patch["sds" + k] ?? v);
      for (let k = 0; k < 4; k++) delete out["sds" + k];
      return out;
    });
  }
  window.getNeighborsData = mergedData;
  const dataModified = () => Object.keys(prefs.data).length > 0;
  function getGrid() { return { ...GRID_DEFAULTS, ...prefs.grid }; }
  // 그리드: 마진·컬럼·거터·모듈 행을 CSS 변수로 넘기고, '적용'을 켜면 본문·그래프 텍스트가 이 그리드에 맞춰 다시 앉는다.
  function applyGrid() {
    const g = getGrid();
    root.style.setProperty("--grid-margin", g.margin + "px");
    root.style.setProperty("--grid-gutter", g.gutter + "px");
    root.style.setProperty("--grid-cols", g.columns);
    root.style.setProperty("--grid-row", g.row + "px");
    root.classList.toggle("grid-on", !!g.apply);
    if (typeof drawGuide === "function") drawGuide();
  }
  function applyData() { window.dispatchEvent(new CustomEvent("neighborsdatachange")); }
  window.getStorySettings = getActions;
  function applyActions() {
    const values = getActions();
    for (const [key] of actionFields) {
      const cssKey = key.replace(/Ms$/, "-ms");
      root.style.setProperty("--story-" + cssKey, (values.motion ? values[key] : 0) + "ms");
    }
    root.dataset.storyMotion = String(values.motion);
    window.dispatchEvent(new CustomEvent("storysettingschange", { detail: values }));
  }
  const sceneNodes = Array.from(document.querySelectorAll(".scene[data-frame]"));
  if (!sceneNodes.length) return;
  for (const scene of sceneNodes) {
    const code = scene.dataset.frame;
    const list = [];
    const nodes = [scene, ...scene.querySelectorAll(autoTargets)];
    nodes.forEach((node, index) => {
      if (node.closest('[aria-hidden="true"]') && !node.hasAttribute("data-edit")) return;
      const textOK = node.matches(textTags) && !node.childElementCount && Boolean(node.textContent.trim());
      const preview = textOK ? node.textContent.trim().replace(/\s+/g, " ").slice(0, 30) : "";
      const label = index === 0 ? "장면 전체" : node.dataset.edit || preview || node.alt || node.getAttribute("aria-label") || ({IMG:"이미지",FIGURE:"그래픽"}[node.tagName]) || "구성 요소";
      const id = code + "/" + (node.dataset.edit || index);
      if (targets.has(id)) return;
      const entry = { id, node, label, code, textOK, originalText: textOK ? node.textContent : null };
      list.push(entry);
      entries.push(entry);
      targets.set(id, entry);
    });
    sceneEntries.push({ code, list, scene });
  }
  function safeNumber(value, min, max) { return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max; }
  function normalize(data) {
    if (!data || data.version !== 1 || !data.actions || !data.elements || Array.isArray(data.elements)) throw Error("설정 파일 형식을 확인해 주세요.");
    const result = clean();
    for (const [field, , , min, max] of actionFields) {
      if (safeNumber(data.actions[field], min, max)) result.actions[field] = data.actions[field];
    }
    if (typeof data.actions.motion === "boolean") result.actions.motion = data.actions.motion;
    for (const [f, , , min, max] of gridFields) if (safeNumber(data.grid?.[f], min, max)) result.grid[f] = data.grid[f];
    if (typeof data.grid?.apply === "boolean") result.grid.apply = data.grid.apply;
    if (typeof data.mdi === "boolean") result.mdi = data.mdi;
    for (const [id, raw] of Object.entries(data.data || {})) {
      const base = ORIGINAL.find(d => d.id === id);
      if (!base || !raw || typeof raw !== "object") continue;
      const patch = {};
      for (const [f, , , min, max] of dataFields) if (safeNumber(raw[f], min, max) && (f.startsWith("sds") ? base.sds : true)) patch[f] = raw[f];
      if (typeof raw.color === "string" && /^#[0-9a-f]{6}$/i.test(raw.color)) patch.color = raw.color;
      for (const t of ["name", "scene", "words"]) if (typeof raw[t] === "string" && raw[t].length <= 2000) patch[t] = raw[t];
      if (Object.keys(patch).length) result.data[id] = patch;
    }
    for (const [id, raw] of Object.entries(data.elements)) {
      const target = targets.get(id);
      if (!target || !raw || typeof raw !== "object") continue;
      const patch = {};
      for (const [field, , , min, max] of allFields) if (safeNumber(raw[field], min, max)) patch[field] = raw[field];
      if (target.textOK && typeof raw.text === "string" && raw.text.length <= 10000) patch.text = raw.text;
      if (Object.keys(patch).length) result.elements[id] = patch;
    }
    return result;
  }
  try {
    const saved = localStorage.getItem(key);
    if (saved) prefs = normalize(JSON.parse(saved));
  } catch { /* A stale or unavailable store leaves the default composition intact. */ }
  const props = { fontSize: ["font-size", "px"], lineHeight: ["line-height", "%"], tracking: ["letter-spacing", "em"], opacity: ["opacity", "%"] };
  function applyEntry(entry) {
    const values = prefs.elements[entry.id] || {};
    const el = entry.node;
    if (!entry.originalStyles) {
      entry.originalStyles = new Map();
      for (const prop of ["translate", "scale", ...Object.values(props).map(([name]) => name)]) {
        entry.originalStyles.set(prop, [el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)]);
      }
    }
    function set(prop, value) {
      if (value !== null) el.style.setProperty(prop, value);
      else {
        const [initial, priority] = entry.originalStyles.get(prop);
        if (initial) el.style.setProperty(prop, initial, priority);
        else el.style.removeProperty(prop);
      }
    }
    set("translate", values.x !== undefined || values.y !== undefined ? (values.x || 0) + "px " + (values.y || 0) + "px" : null);
    set("scale", values.scale !== undefined ? String(values.scale / 100) : null);
    for (const [field, [prop, unit]] of Object.entries(props)) set(prop, values[field] !== undefined ? values[field] + unit : null);
    if (entry.textOK && (values.text !== undefined || entry.wasTextEdited)) el.textContent = values.text ?? entry.originalText;
    entry.wasTextEdited = values.text !== undefined;
  }
  for (const entry of entries) if (prefs.elements[entry.id]) applyEntry(entry);
  applyActions();
  queueMicrotask(applyGrid);

  const panel = element("aside", undefined, "story-editor");
  panel.hidden = true;
  panel.id = "story-edit-panel";
  panel.setAttribute("aria-label", "사이트 수정모드");
  const toggle = button("수정", () => show(!panelOpen));
  toggle.className = "story-editor-toggle";
  toggle.setAttribute("aria-controls", panel.id);
  toggle.title = "수정모드 (O)";
  const header = element("header");
  const heading = element("strong", "수정모드");
  const close = button("닫기", () => show(false));
  // 미디모드: 미디어디자인Ⅰ 규칙(그리드 12/8/4·타입 스케일·행폭·대비·8배수 간격)을 한 번에 적용한다.
  const mdiBtn = button("미디모드", () => { prefs.mdi = !prefs.mdi; if (!prefs.mdi) delete prefs.mdi; applyMdi(); save(); });
  mdiBtn.className = "story-editor-mdi";
  function applyMdi() { root.classList.toggle("mdi-on", !!prefs.mdi); mdiBtn.setAttribute("aria-pressed", String(!!prefs.mdi)); mdiBtn.textContent = prefs.mdi ? "미디모드 켜짐" : "미디모드"; }
  header.append(heading, mdiBtn, close);
  applyMdi();
  const guide = element("input");
  guide.type = "checkbox";
  const guideLabel = element("label", undefined, "story-guide-switch");
  guideLabel.append(guide, document.createTextNode("레이아웃 가이드"));
  const overlay = element("div", undefined, "story-editor-guides");
  function drawGuide() {
    const g = getGrid();
    overlay.replaceChildren();
    const cols = element("div", undefined, "grid-guide-cols");
    for (let i = 0; i < g.columns; i++) { const c = element("i"); c.dataset.n = i + 1; cols.append(c); }
    overlay.append(element("div", "마진", "grid-guide-margin is-left"), element("div", "마진", "grid-guide-margin is-right"), cols, element("div", undefined, "grid-guide-rows"));
  }
  overlay.setAttribute("aria-hidden","true");
  overlay.hidden = true;
  guide.onchange = () => {overlay.hidden = !guide.checked;};
  const tabBar = element("div", undefined, "story-editor-tabs");
  const controls = element("div", undefined, "story-editor-controls");
  const status = element("output");
  status.setAttribute("aria-live","polite");
  let tab = "elements";
  const tabButtons = new Map();
  let dataId = ORIGINAL[0]?.id;
  for (const [value,label] of [["elements","요소"],["actions","인터랙션"],["data","데이터"],["grid","그리드"]]) {
    const b = button(label, () => {tab = value; render();});
    tabButtons.set(value,b); tabBar.append(b);
  }
  function save() {
    try {localStorage.setItem(key,JSON.stringify(prefs));} catch {status.textContent = "브라우저 저장 공간을 쓸 수 없습니다. 파일로 보관하세요.";}
  }
  function changeVal(group, field, value) {
    if (group === "grid") {
      if (value === undefined) delete prefs.grid[field]; else prefs.grid[field] = value;
      applyGrid(); save(); return;
    }
    if (group === "data") {
      const patch = (prefs.data[dataId] ||= {});
      if (value === undefined) delete patch[field]; else patch[field] = value;
      if (!Object.keys(patch).length) delete prefs.data[dataId];
      applyData(); save(); return;
    }
    const data = group === "actions" ? prefs.actions : (prefs.elements[selected.id] ||= {});
    if (value === undefined) delete data[field];
    else data[field] = value;
    if (group === "actions") applyActions();
    else {
      applyEntry(selected);
      if (!Object.keys(data).length) delete prefs.elements[selected.id];
    }
    save();
  }
  function row(label, control, onReset, disabled) {
    const line = element("div", undefined, "story-editor-row");
    const lbl = element("label", label);
    control.id = "story-control-" + lineCount++;
    lbl.htmlFor = control.id;
    const rst = button("↺", onReset);
    rst.disabled = disabled;
    rst.setAttribute("aria-label",label + " 초기화");
    line.append(lbl,control,rst);
    controls.append(line);
    return rst;
  }
  let lineCount = 0;
  function field(group, spec, base) {
    const [name,label,unit,min,max] = spec;
    const target = group === "grid" ? prefs.grid : group === "actions" ? prefs.actions : group === "data" ? prefs.data[dataId] || {} : prefs.elements[selected.id] || {};
    const input = element("input"); input.type = "number"; input.min = min; input.max = max;
    input.step = name === "tracking" || name.startsWith("sds") ? "0.1" : "1"; input.value = target[name] ?? base ?? "";
    const rst = row(label + " (" + unit + ")",input,() => {changeVal(group,name,undefined); render();},target[name] === undefined);
    input.oninput = () => {
      if (!input.value || !safeNumber(input.valueAsNumber,min,max)) return;
      changeVal(group,name,input.valueAsNumber); rst.disabled = false;
    };
  }
  function select(label, items, chosen, cb) {
    const wrap = element("label", label, "story-editor-select");
    const sel = element("select");
    items.forEach(([v,t]) => sel.add(new Option(t,v,false,v === chosen)));
    sel.onchange = () => cb(sel.value);
    wrap.append(sel); controls.append(wrap);
  }
  function currentScene() {
    const mid = innerHeight * 0.5;
    return sceneEntries.find(({scene}) => {const r=scene.getBoundingClientRect();return r.top <= mid && r.bottom > mid;}) || sceneEntries[0];
  }
  function clearOutline() {selected?.node.classList.remove("story-editor-selected");}
  function choose(entry) {clearOutline(); selected = entry; if (panelOpen) selected.node.classList.add("story-editor-selected");}
  function render() {
    controls.replaceChildren();
    for (const [value,b] of tabButtons) b.setAttribute("aria-pressed", String(tab === value));
    if (tab === "grid") {
      const g = getGrid();
      gridFields.forEach(spec => field("grid", spec, GRID_DEFAULTS[spec[0]]));
      const ap = element("input"); ap.type = "checkbox"; ap.checked = !!g.apply;
      const ra = row("이 그리드로 배치 적용", ap, () => { changeVal("grid","apply",undefined); render(); }, prefs.grid.apply === undefined);
      ap.onchange = () => { changeVal("grid","apply",ap.checked); ra.disabled = false; };
      controls.append(element("p", "적용을 켜면 본문 문단·그래프·결론이 마진 안쪽 컬럼에 맞춰 앉고, 컬럼 사이에는 거터만큼 띄운다. 10–24번 글은 3–10번째 컬럼(12열 기준)을 쓴다. 위의 '레이아웃 가이드'를 켜면 분홍 컬럼·마진·거터·모듈 행이 같은 값으로 그려진다.", "story-editor-note"));
      controls.append(button("그리드 초기화", () => { prefs.grid = {}; applyGrid(); save(); render(); }));
      return;
    }
    if (tab === "data") {
      const base = ORIGINAL.find(d => d.id === dataId), patch = prefs.data[dataId] || {};
      select("질환", ORIGINAL.map(d => [d.id, d.name]), dataId, id => { dataId = id; render(); });
      controls.append(button("이 질환 펼쳐 보기", () => { const i = ORIGINAL.findIndex(d => d.id === dataId); const life = document.querySelector("#life"); life?.scrollIntoView({block:"start",behavior:"instant"}); window.neighborsLife?.overview(); window.neighborsLife?.choose(i); }));
      dataFields.forEach(spec => {
        const k = spec[0].startsWith("sds") ? Number(spec[0].slice(3)) : -1;
        if (k >= 0 && !base.sds) return;
        field("data", spec, k >= 0 ? base.sds[k] : base[spec[0]]);
      });
      const color = element("input"); color.type = "color"; color.value = patch.color || base.color;
      const rc = row("질환 색", color, () => { changeVal("data","color",undefined); render(); }, patch.color === undefined);
      color.oninput = () => { changeVal("data","color",color.value); rc.disabled = false; };
      for (const [f, label] of [["words","단어 30개 (띄어쓰기 구분)"],["scene","장면 예시 문장"]]) {
        if (f === "scene" && !base.sds) continue;
        const ta = element("textarea"); ta.maxLength = 2000; ta.value = patch[f] ?? base[f] ?? "";
        const r = row(label, ta, () => { changeVal("data",f,undefined); render(); }, patch[f] === undefined);
        ta.oninput = () => { changeVal("data",f,ta.value); r.disabled = false; };
      }
      controls.append(button("이 질환 데이터 초기화", () => { delete prefs.data[dataId]; applyData(); save(); render(); }));
      controls.append(button("모든 질환 데이터 초기화", () => { prefs.data = {}; applyData(); save(); render(); }));
      controls.append(element("p", dataModified() ? "원본 연구 수치에서 수정된 값이 있습니다. 내보낸 파일에 dataModified: true로 기록됩니다." : "현재 원본 연구 수치 그대로입니다.", "story-editor-note"));
      return;
    }
    if (tab === "actions") {
      actionFields.forEach(spec => field("actions",spec,defaults[spec[0]]));
      const hit = element("input"); hit.type = "checkbox"; hit.checked = getActions().motion;
      const rst = row("모션 사용", hit, () => {changeVal("actions","motion",undefined);render();}, prefs.actions.motion === undefined);
      hit.onchange = () => {changeVal("actions","motion",hit.checked);rst.disabled = false;};
      controls.append(button("인터랙션 초기화",() => {prefs.actions = {};applyActions();save();render();}));
      return;
    }
    const scene = sceneEntries.find(e => e.code === selected.code);
    select("장면",sceneEntries.map(e => [e.code, e.code + "번"]),scene.code,code => {
      const next = sceneEntries.find(e => e.code === code);
      choose(next.list[0]);next.scene.scrollIntoView({block:"start",behavior:"instant"});render();
    });
    select("요소",scene.list.map((e,i) => [e.id,(i + 1) + ". " + e.label]),selected.id,id => {choose(targets.get(id));render();});
    controls.append(button(picking ? "화면 선택 취소" : "화면에서 요소 선택",() => {picking = !picking;document.body.classList.toggle("story-editor-picking",picking);render();}));
    const vals = prefs.elements[selected.id] || {};
    if (selected.textOK) {
      const input = element("textarea");
      input.maxLength = 10000;
      input.value = vals.text ?? selected.originalText;
      const rst = row("문장",input,() => {changeVal("elements","text",undefined);render();}, vals.text === undefined);
      input.oninput = () => {changeVal("elements","text",input.value); rst.disabled = false;};
    }
    controls.append(element("h4", "배치", "story-editor-group"));
    layoutFields.forEach(spec => field("elements",spec,["scale","opacity"].includes(spec[0]) ? 100 : 0));
    if (selected.textOK || selected.node.matches("h1,h2,h3,h4,p,figcaption,blockquote")) {
      const css = getComputedStyle(selected.node);
      const fs = parseFloat(css.fontSize) || 16;
      controls.append(element("h4", "글자", "story-editor-group"));
      typeFields.forEach(spec => field("elements",spec,({fontSize: Math.round(fs),lineHeight: Math.round((parseFloat(css.lineHeight)||fs*1.2)/fs*100),tracking: Number(((parseFloat(css.letterSpacing)||0)/fs).toFixed(2))})[spec[0]]));
    }
    controls.append(button("이 요소 초기화",() => {delete prefs.elements[selected.id];applyEntry(selected);save();render();}));
  }
  function show(open) {
    panelOpen = open;panel.hidden = !open;toggle.hidden = open;overlay.hidden = !open || !guide.checked;
    toggle.setAttribute("aria-expanded",String(open));
    if (open) {choose(currentScene().list[0]);render();close.focus({preventScroll:true});}
    else {clearOutline();picking = false;document.body.classList.remove("story-editor-picking");toggle.focus({preventScroll:true});}
  }
  const footer = element("footer");
  const file = element("input");file.type = "file";file.accept = ".json,application/json";file.hidden = true;
  file.onchange = async () => {
    if (!file.files.length) return;
    try {
      if (file.files[0].size > 2000000) throw Error();
      const next = normalize(JSON.parse(await file.files[0].text()));
      const previous = prefs;prefs = next;
      for (const entry of entries) if (previous.elements[entry.id] || next.elements[entry.id]) applyEntry(entry);
      applyActions();applyData();applyGrid();applyMdi();save();render();status.textContent = "설정을 불러왔습니다.";
    } catch {status.textContent = "이 사이트의 수정 설정 JSON 파일을 선택하세요.";}
    file.value = "";
  };
  const download = button("설정 저장", () => {
    const out = { ...prefs, dataModified: dataModified(), exportedAt: new Date().toISOString(), site: "neighbors-site",
      notes: "data는 원본(data.js) 대비 수정값만 담는다. actions는 인터랙션 시간, elements는 장면별 요소 배치·문장 수정값이다." };
    const href = URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:"application/json"}));
    const a = element("a");a.href = href;a.download = "neighbors-site-settings.json";a.click();setTimeout(() => URL.revokeObjectURL(href),1000);
  });
  const restore = button("전체 초기화", () => {
    if (!window.confirm("모든 장면의 편집 내용과 인터랙션 설정을 초기화할까요?")) return;
    const old = prefs; prefs = clean();
    for (const entry of entries) if (old.elements[entry.id]) applyEntry(entry);
    applyActions();applyData();applyGrid();applyMdi();save();render();status.textContent = "전체 설정을 초기화했습니다.";
  });
  footer.append(download,button("불러오기",() => file.click()),restore,file);
  panel.append(header,guideLabel,tabBar,controls,footer,status);
  document.body.append(panel,toggle,overlay);
  toggle.setAttribute("aria-expanded","false");
  toggle.hidden = true;
  if (dataModified()) applyData();
  document.addEventListener("keydown",e => {
    if (e.key === "Escape" && panelOpen) {e.stopImmediatePropagation();show(false);return;}
    if (e.ctrlKey || e.metaKey || e.altKey || !["KeyO","KeyM"].includes(e.code) || e.target.closest?.("input,textarea,select,[contenteditable=true]")) return;
    e.preventDefault();
    if (panelOpen) show(false);
    toggle.hidden = !toggle.hidden;
  },true);
  document.addEventListener("click",e => {
    if (!picking || panel.contains(e.target) || e.target === toggle) return;
    const match = entries.findLast(it => it.node === e.target || it.node.contains(e.target));
    if (!match) return;
    e.preventDefault();e.stopImmediatePropagation();picking = false;document.body.classList.remove("story-editor-picking");choose(match);render();
  },true);
})();
