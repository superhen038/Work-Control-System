/* ==========================================================================
   C.執勤員的工作派遣與休假管制系統 - 核心互動引擎 (v2.0.5)
   由 宮驍衛 製作 ｜ All Rights Reserved.
   ========================================================================== */

(function () {
  "use strict";

  const APP_VERSION = "2.0.5";
  const WHATS_NEW_DISMISSED_KEY = "drone_dispatch_whats_new_dismissed_ver";

  const VERSION_CHANGELOG = [
    {
      version: "v2.0.5",
      date: "2026-12-26",
      items: [
        "表1 單列編輯視窗中的「eTag 欄內容」改為多行輸入框，支援按 Enter 換行輸入多筆金額或文字備註。",
        "同步升級表1 eTag 逐行智慧加總引擎（避免換行數字相連誤算，並自動忽略純文字備註行），以及表1網頁、存照片（PNG）與 Excel 的多行排版支援。"
      ]
    },
    {
      version: "v2.0.4",
      date: "2026-12-25",
      items: [
        "修復自訂班別顏色與班別篩選無法連動到舊名稱學員（如 1V1班 / 1V1eco班 / 團體班經濟班）的問題，現在全部學員皆會自動智慧對應連動。",
        "修正套用報表一鍵主題配色時不再洗掉已設定的五大分類按鈕顏色，並將修改分類按鈕顏色納入「↩ 回復上一步」。",
        "修正航拍取消勾選「顯示於表3」時，表3該日不再殘留橘色出勤底色（同步修正畫面、存照片與 Excel）。",
        "優化表1匯出 Excel 的加框金額改為獨立儲存格黑框、表4存照片摘要卡色條同步自訂分類色，並清理重複的內部事件賦值與補齊清除當月確認文案。"
      ]
    },
    {
      version: "v2.0.3",
      date: "2026-12-25",
      items: [
        "在「⚙️ 路線庫與設定 ➔ 🎓 自訂教學 / 陪考班別選項」新增各班別專屬顏色選色器，新增班別時也可直接指定顏色。",
        "修改班別顏色會即時連動至「👥 學員名冊」清單中對應學員的班別標籤底色、對比字色與卡片左側色條。"
      ]
    },
    {
      version: "v2.0.2",
      date: "2026-12-25",
      items: [
        "表1（交通資料彙整表）底部「本月申請之交通補助費為」與「本月申請之其他費用為」後方新增自動加總金額並加框顯示（同步支援存照片與 Excel 匯出）。",
        "學員名冊基本資料新增「居住/工作地」欄位，支援建檔、編輯、卡片顯示與關鍵字搜尋。"
      ]
    },
    {
      version: "v2.0.1",
      date: "2026-12-25",
      items: [
        "修改五大分類按鈕（1.航拍 / 2.教學 / 3.陪考 / 4.其他 / 5.休假）自訂顏色時，同步即時連動更新右側「📋 當月已登錄明細」的分類標籤、休假日標題列，以及上方統計摘要卡色條。"
      ]
    },
    {
      version: "v2.0.0",
      date: "2026-12-25",
      items: [
        "新增「1.航拍 / 2.教學 / 3.陪考 / 4.其他 / 5.休假」5 顆分類按鈕自訂顏色功能：點表單右上角「🎨 改顏色」即可即時選色並自動儲存。",
        "表4（工時統計表）的「執勤內容」支援直接點擊編輯並按 Enter 自由換行，同步套用於畫面、存照片與 Excel 匯出。"
      ]
    },
    {
      version: "v1.9.9",
      date: "2026-12-25",
      items: [
        "航拍與交通的「補充說明」欄位統一皆不會顯示於表1～表4報表中，僅保留於登錄表單與當月明細中備查與搜尋。",
        "「1.航拍」區塊「案名 / 任務內容」右側的「☑️ 顯示於表3」改為控制該筆航拍任務是否顯示於表3詳細月曆。"
      ]
    },
    {
      version: "v1.9.8",
      date: "2026-12-25",
      items: [
        "調整「1.航拍」區塊中的「☑️ 顯示於表3」勾選框位置至「案名 / 任務內容」右側。",
        "移除交通區塊的「顯示於表1」勾選框，交通補充說明僅保留於登錄表單與當月明細備查，維持表1版面簡潔。"
      ]
    },
    {
      version: "v1.9.7",
      date: "2026-12-25",
      items: [
        "新增「🎉 新版本修正重點」啟動提示視窗：每次系統更新版本後，開啟系統會自動先顯示該版本修正重點。",
        "勾選「已閱讀，本版本不再自動顯示」後關閉即可不再重複跳出，待下次推出新版本時會自動再次提示。"
      ]
    },
    {
      version: "v1.9.6",
      date: "2026-12-25",
      items: [
        "在「1.航拍」任務資訊區新增多行「補充說明」欄位（按 Enter 可換下一行），可自由選擇是否同步顯示於表3月曆色塊。",
        "在「🚗 開車路線與表1交通費」區塊新增多行「補充說明」欄位（按 Enter 可換下一行），可自由選擇是否同步顯示於表1說明欄、圖片與 Excel。"
      ]
    },
    {
      version: "v1.9.5",
      date: "2026-12-24",
      items: [
        "新增「📋 版本修正紀錄」視窗，點擊頂部版本標籤、設定頁或頁尾即可隨時查閱歷次更新項目。"
      ]
    },
    {
      version: "v1.9.4",
      date: "2026-12-22",
      items: [
        "修正「🗑️ 清除當月資料」時漏刪手動新增表1列（t1CustomRows）的問題。",
        "補齊表4（工時統計）的列印樣式，解決手機縮放狀態下列印可能維持縮小比例的問題。",
        "新增本機儲存（localStorage）空間不足或無痕模式寫入失敗時的畫面警告提示。",
        "優化 Service Worker 離線快取策略，加入 2.5 秒弱網逾時備援，飛場無訊號時開啟更流暢。"
      ]
    },
    {
      version: "v1.9.3",
      date: "2026-12-09",
      items: [
        "每次開啟系統自動跳至目前真實當月份，且當月新增登錄日期預設帶入今天。"
      ]
    },
    {
      version: "v1.9.2",
      date: "2026-12-09",
      items: [
        "表2（簡明任務休假月曆）單格「日期 / 上午 / 下午」三區塊皆支援各自獨立編輯底色與文字顏色，並同步至圖片匯出與 Excel。"
      ]
    },
    {
      version: "v1.9.1",
      date: "2026-12-09",
      items: [
        "表2「日期區塊（第1格）」新增獨立底色編輯功能；同步修正「清除當月資料」對其他費用 yearMonth 欄位的過濾。"
      ]
    },
    {
      version: "v1.9.0",
      date: "2026-12-09",
      items: [
        "表1～表4 全部支援 iPhone 15 Pro「📱 一頁全覽」自動等比例縮放與「📸 存照片 / 分享」高畫質圖片匯出。",
        "移除「10月範例 / 11月範例」按鈕，將「清除範例」改為「🗑️ 清除當月資料」並加入勾選＋輸入月份數字雙重防誤觸機制。"
      ]
    },
    {
      version: "v1.8.0",
      date: "2026-12-08",
      items: [
        "表4「交通往返」與「本月總工時」拆分為兩張獨立統計卡片（共 6 張），且圖示全部支援自訂（含手機內建符號）。",
        "表4「交通往返」整欄支援自訂底色；表頭連動系統自訂符號；月工時總計下方新增手機易讀欄位對照列。"
      ]
    },
    {
      version: "v1.7.0 ~ v1.7.2",
      date: "2026-12-08",
      items: [
        "新增「⏱️ 表4：工時統計表（週工時 & 月工時）」，依航拍、教學、陪考、其他與交通往返分開統計並支援 Excel 匯出。",
        "陪考模式精簡為「定位」與「姿態」；移除表3多餘小圖示，並支援點擊色塊直接修改顏色。"
      ]
    },
    {
      version: "v1.6.0 ~ v1.6.2",
      date: "2026-12-06 ~ 12-08",
      items: [
        "將「👥 學員名冊與詳細資料建檔」獨立拉出至頂部與手機底部主選單，支援完整欄位、Enter 換行/跳欄、姓名搜尋及連動陪考紀錄。",
        "修復跨類別編輯或複製任務時 customT3Text 殘留造成表3顯示不符的問題。"
      ]
    },
    {
      version: "v1.5.0 ~ v1.5.5",
      date: "2026-12-05",
      items: [
        "新增表1說明統一靠左對齊與往返公里數對齊底線下方；新增教學色塊快速選色與自由自訂各表表頭、底色。"
      ]
    }
  ];

  function getTodayYearMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }

  function getTodayDateStr() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  let db = loadDatabase();
  let currentMonth = getTodayYearMonth();
  let currentCategory = "teaching";
  let activeTab = "workbench";
  let mobileWbView = "form";
  let reportZoomMode = "fit";
  let trafficRouteMode = "roundtrip";
  let presetRouteMode = "roundtrip";
  let listFilter = "all";
  let searchKeyword = "";
  let studentSearchQuery = "";
  let studentFilterClassVal = "all";
  let selectedFormLicenses = new Set();
  let copySourceTaskId = null;
  let copySourceDate = null;

  // 回復上一步 (Undo) 歷史堆疊，最多保留 30 步
  const MAX_UNDO_STEPS = 30;
  let undoStack = [];

  // 單格/單列編輯視窗內部的即時顏色與預設文字狀態 (免打勾即選即生效)
  let modalState = {
    autoTextSnapshot: "",
    autoAmText: "",
    autoPmText: "",
    activeBg: "",
    activeFg: "",
    dateBg: "",
    dateFg: "",
    amBg: "",
    amFg: "",
    pmBg: "",
    pmFg: "",
    extraBg: ""
  };

  const WEEKDAY_NAMES = ["日", "一", "二", "三", "四", "五", "六"];

  const BG_SWATCH_PALETTE = [
    "#c6dfb8", // 休假草綠
    "#f7d0b3", // 出勤橘粉
    "#d9edf7", // 中彰淺藍
    "#ffe699", // 麻糍埔暖黃
    "#f4cccc", // 特殊粉紅
    "#0070c0", // 航拍寶藍
    "#7030a0", // 陪考深紫
    "#bbf7d0", // 薄荷亮綠
    "#bae6fd", // 天空淺藍
    "#ddd6fe", // 薰衣草紫
    "#fed7aa", // 暖橘色
    "#ffffff"  // 純白底
  ];

  const FG_SWATCH_PALETTE = [
    "#111827", // 深黑字
    "#ffffff", // 純白字
    "#2563eb", // 寶藍字
    "#dc2626", // 醒目紅字
    "#7e22ce", // 深紫字
    "#047857", // 深綠字
    "#b45309"  // 琥珀棕字
  ];

  const THEME_PRESETS = {
    default: { ...DEFAULT_COLORS },
    pastel: {
      t1EtagBg: "#dbeafe",
      t1KmBg: "#dcfce7",
      t1TotalText: "#9a3412",
      calLeaveBg: "#d9f99d",
      calWorkBg: "#ffedd5",
      calAerialBg: "#0284c7",
      calAerialText: "#ffffff",
      calExamBg: "#9333ea",
      calExamText: "#ffffff",
      t2BlueText: "#1d4ed8",
      t2NormalText: "#1e293b",
      t3TeachBlueBg: "#e0f2fe",
      t3TeachYellowBg: "#fef08a",
      t3TeachPinkBg: "#fce7f3",
      t3TeachGreenBg: "#dcfce7",
      t3TeachPurpleBg: "#f3e8ff",
      t4TrafficBg: "#e0f2fe"
    },
    ocean: {
      t1EtagBg: "#bae6fd",
      t1KmBg: "#a7f3d0",
      t1TotalText: "#0f766e",
      calLeaveBg: "#ccfbf1",
      calWorkBg: "#e0f2fe",
      calAerialBg: "#0369a1",
      calAerialText: "#ffffff",
      calExamBg: "#4338ca",
      calExamText: "#ffffff",
      t2BlueText: "#0369a1",
      t2NormalText: "#0f172a",
      t3TeachBlueBg: "#bae6fd",
      t3TeachYellowBg: "#fde68a",
      t3TeachPinkBg: "#ddd6fe",
      t3TeachGreenBg: "#a7f3d0",
      t3TeachPurpleBg: "#e0e7ff",
      t4TrafficBg: "#cffafe"
    },
    warm: {
      t1EtagBg: "#fed7aa",
      t1KmBg: "#d9f99d",
      t1TotalText: "#b45309",
      calLeaveBg: "#d9e8c4",
      calWorkBg: "#fde6c4",
      calAerialBg: "#1d4ed8",
      calAerialText: "#ffffff",
      calExamBg: "#7e22ce",
      calExamText: "#ffffff",
      t2BlueText: "#1e40af",
      t2NormalText: "#292524",
      t3TeachBlueBg: "#dbeafe",
      t3TeachYellowBg: "#fef3c7",
      t3TeachPinkBg: "#ffe4e6",
      t3TeachGreenBg: "#dcfce7",
      t3TeachPurpleBg: "#f3e8ff",
      t4TrafficBg: "#ffedd5"
    }
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatNum(num) {
    const n = Number(num) || 0;
    return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  }

  function formatDriveDuration(mins, notCounted) {
    if (notCounted) return "時間不計";
    const m = Number(mins) || 0;
    if (m <= 0) return "0 分鐘";
    if (m < 60) return `約 ${m} 分鐘`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem > 0 ? `約 ${h} 小時 ${rem} 分鐘` : `約 ${h} 小時`;
  }

  function parseYearMonth(ym) {
    const [y, m] = ym.split("-").map(Number);
    return { year: y, month: m, rocYear: y - 1911 };
  }

  function resolveTemplateText(tpl, ym) {
    const { year, month, rocYear } = parseYearMonth(ym);
    return String(tpl || "")
      .replace(/\{西元年\}/g, String(year))
      .replace(/\{民國年\}/g, String(rocYear))
      .replace(/\{月\}/g, String(month));
  }

  function getEffectiveReportTitle(which, ym) {
    const headers = db.settings.headers || DEFAULT_HEADERS;
    const mCustom = (headers.monthCustomTitles && headers.monthCustomTitles[ym]) || {};
    if (mCustom[which] && mCustom[which].trim()) {
      return resolveTemplateText(mCustom[which].trim(), ym);
    }
    const tpl = which === "t3"
      ? (headers.t3TitleTemplate || DEFAULT_HEADERS.t3TitleTemplate)
      : (headers.t2TitleTemplate || DEFAULT_HEADERS.t2TitleTemplate);
    return resolveTemplateText(tpl, ym);
  }

  function getEffectiveT1Headers(ym) {
    const headers = db.settings.headers || DEFAULT_HEADERS;
    const mCustom = (headers.monthCustomTitles && headers.monthCustomTitles[ym]) || {};
    const rawTop = (mCustom.t1 !== undefined && mCustom.t1 !== "") ? mCustom.t1 : (headers.t1TopTitle || "");
    return {
      topTitle: resolveTemplateText(rawTop, ym),
      colDate: resolveTemplateText(headers.t1ColDate || "{民國年}年", ym),
      colEtag: resolveTemplateText(headers.t1ColEtag || "eTag\n(9折後)", ym),
      colKm: resolveTemplateText(headers.t1ColKm || "單日\n公里數", ym),
      colDesc: resolveTemplateText(headers.t1ColDesc || "說明", ym)
    };
  }

  function formatDateSlashWithWeekday(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || "";
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const wd = WEEKDAY_NAMES[dt.getDay()];
    const mm = String(m).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    return `${mm}/${dd} (${wd})`;
  }

  // 依底色深淺自動判斷預設對比文字色 (#ffffff 或 #111827)
  function getContrastTextColor(hex) {
    if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return "#111827";
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    return yiq >= 150 ? "#111827" : "#ffffff";
  }

  function showToast(msg) {
    const box = $("toastBox");
    if (!box) return;
    box.textContent = msg;
    box.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      box.classList.remove("show");
    }, 2700);
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  // ================= 回復上一步 (Undo) 核心機制 =================
  function pushUndoSnapshot(actionLabel) {
    try {
      undoStack.push({
        label: actionLabel || "編輯動作",
        snapshot: JSON.stringify(db)
      });
      if (undoStack.length > MAX_UNDO_STEPS) {
        undoStack.shift();
      }
      updateUndoButtons();
    } catch (err) {
      console.warn("記錄回復點失敗：", err);
    }
  }

  function updateUndoButtons() {
    const count = undoStack.length;
    const lastLabel = count > 0 ? undoStack[count - 1].label : "";
    document.querySelectorAll("[data-undo-action]").forEach((btn) => {
      btn.disabled = count === 0;
      btn.title = count > 0 ? `回復上一步：${lastLabel} (Ctrl+Z)` : "目前沒有可回復的動作";
      if (btn.id === "btnUndoHeader") {
        btn.textContent = count > 0 ? `↩ 回復上一步 (${count})` : "↩ 回復上一步";
      } else {
        btn.textContent = count > 0 ? `↩ 回復 (${count})` : "↩ 回復";
      }
    });
  }

  function performUndo() {
    if (undoStack.length === 0) {
      showToast("目前沒有可回復的上一步動作");
      return;
    }
    const prev = undoStack.pop();
    try {
      db = normalizeLoadedDb(JSON.parse(prev.snapshot));
      saveDatabase(db);
      updateUndoButtons();
      renderAll();
      showToast(`↩ 已回復上一步（復原：${prev.label}）`);
    } catch (err) {
      console.error("回復失敗：", err);
      showToast("回復失敗，請重試");
    }
  }

  // ================= 自訂班別與陪考級別工具 =================
  function getClassTypesList() {
    return db.settings && Array.isArray(db.settings.classTypes) && db.settings.classTypes.length > 0
      ? db.settings.classTypes
      : CLASS_TYPES;
  }

  function resolveCanonicalClassType(classType) {
    const key = String(classType || "").trim();
    if (!key) return "";
    const activeList = getClassTypesList();
    if (activeList.includes(key)) return key;
    // 舊版班別名稱智慧對應到目前啟用的班別（如 1V1班 -> 1v1、1V1eco班 -> 1v1 (ECO)、團體班經濟班 -> 團體班 (經濟)）
    const lower = key.toLowerCase();
    if (lower.includes("eco")) {
      return activeList.find((c) => c.toLowerCase().includes("eco")) || key;
    }
    if (lower.includes("1v1")) {
      return activeList.find((c) => c.toLowerCase().includes("1v1") && !c.toLowerCase().includes("eco")) || key;
    }
    if (lower.includes("經濟")) {
      return activeList.find((c) => c.includes("經濟")) || key;
    }
    if (lower.includes("團")) {
      return activeList.find((c) => c.includes("團") && !c.includes("經濟")) || key;
    }
    return key;
  }

  function getClassTypeColor(classType) {
    const key = String(classType || "").trim();
    const canonical = resolveCanonicalClassType(key);
    const map = (db.settings && db.settings.classTypeColors) || {};
    if (canonical && map[canonical]) return map[canonical];
    if (key && map[key]) return map[key];
    if (canonical && DEFAULT_CLASS_TYPE_COLORS[canonical]) return DEFAULT_CLASS_TYPE_COLORS[canonical];
    if (key && DEFAULT_CLASS_TYPE_COLORS[key]) return DEFAULT_CLASS_TYPE_COLORS[key];
    const lower = key.toLowerCase();
    if (lower.includes("eco")) return "#10b981";
    if (lower.includes("1v1")) return "#0284c7";
    if (lower.includes("經濟")) return "#fb923c";
    return "#f59e0b";
  }

  function buildClassTypeOptionsHtml(selectedVal, allowLegacy = false) {
    const list = getClassTypesList();
    const sel = selectedVal && (allowLegacy || list.includes(selectedVal)) ? selectedVal : (list[0] || "1V1班");
    const hasSel = list.includes(sel);
    return [
      ...list.map((c) => `<option value="${escapeHtml(c)}" ${c === sel ? "selected" : ""}>${escapeHtml(c)}</option>`),
      allowLegacy && !hasSel ? `<option value="${escapeHtml(sel)}" selected>${escapeHtml(sel)}</option>` : ""
    ].join("");
  }

  function refreshClassTypeDropdowns(allowLegacy = false) {
    const isEditingTask = Boolean($("editTaskId") && $("editTaskId").value);
    const isEditingSt = Boolean($("editStudentId") && $("editStudentId").value);
    document.querySelectorAll(".st-class-select, .ex-class-select").forEach((sel) => {
      const prev = sel.value;
      sel.innerHTML = buildClassTypeOptionsHtml(prev, allowLegacy || isEditingTask);
    });
    const newStCls = $("newStClass");
    if (newStCls) {
      const prev = newStCls.value;
      newStCls.innerHTML = buildClassTypeOptionsHtml(prev, allowLegacy || isEditingSt);
    }
  }

  function getLicenseOptionsList() {
    return db.settings && Array.isArray(db.settings.licenseOptions) && db.settings.licenseOptions.length > 0
      ? db.settings.licenseOptions
      : DEFAULT_LICENSE_OPTIONS;
  }

  function getStudentLinkedHistory(studentName) {
    const target = (studentName || "").trim();
    if (!target) return { classRecords: [], examRecords: [] };
    const classRecords = [];
    const examRecords = [];

    const sortedTasks = [...db.tasks].sort((a, b) => {
      if (a.date !== b.date) return (a.date || "").localeCompare(b.date || "");
      return (a.startTime || "").localeCompare(b.startTime || "");
    });

    sortedTasks.forEach((t) => {
      const timeRange = t.startTime ? `${t.startTime}${t.endTime ? "~" + t.endTime : ""}` : "";
      if (t.category === "teaching" && Array.isArray(t.studentsList)) {
        t.studentsList.forEach((s) => {
          if ((s.name || "").trim() === target || (s.name || "").includes(target)) {
            classRecords.push({
              date: t.date,
              dateLabel: formatDateSlashWithWeekday(t.date),
              timeRange,
              area: t.teachingArea || "",
              classType: s.classType || "",
              detail: s.detail || ""
            });
          }
        });
      } else if (t.category === "exam" && Array.isArray(t.examinees)) {
        t.examinees.forEach((ex) => {
          if ((ex.name || "").trim() === target || (ex.name || "").includes(target)) {
            examRecords.push({
              date: t.date,
              dateLabel: formatDateSlashWithWeekday(t.date),
              timeRange,
              venue: t.examVenue || "",
              classType: ex.classType || "",
              detail: formatExamineeDetailText(ex)
            });
          }
        });
      }
    });

    return { classRecords, examRecords };
  }

  function getExamLevelsList() {
    const lv = db.settings && Array.isArray(db.settings.examLevels) && db.settings.examLevels.length > 0
      ? db.settings.examLevels
      : DEFAULT_EXAM_LEVELS;
    return lv;
  }

  function normalizeExamModeLabel(rawMode) {
    const m = (rawMode || "").trim();
    if (m === "定位模式") return "定位";
    if (m === "姿態模式") return "姿態";
    return m;
  }

  function formatExamineeDetailText(ex) {
    if (!ex) return "";
    const lvl = (ex.examLevel || "").trim();
    const mode = normalizeExamModeLabel(ex.examMode);
    let extra = (ex.examExtra || "").trim();
    if (lvl || mode || extra) {
      // 避免補充欄重複出現已經選取的級別與模式 (含全形羅馬數字 Ⅰ 與 I 正規化)
      if (extra && (lvl || mode)) {
        const norm = (s) => String(s || "").replace(/Ⅰ/g, "I").replace(/\s+/g, "").toLowerCase();
        const nExtra = norm(extra);
        const nLvl = norm(lvl);
        const modeShort = mode.replace("模式", "");
        if (
          nExtra === nLvl ||
          nExtra === norm(`${lvl}(${mode})`) ||
          nExtra === norm(`${lvl}(${modeShort})`) ||
          nExtra === norm(`${lvl}(${modeShort}模式)`) ||
          (nLvl && nExtra.includes(nLvl) && modeShort && nExtra.includes(norm(modeShort)) && extra.length <= lvl.length + mode.length + 7)
        ) {
          extra = "";
        }
      }
      const parts = [];
      if (lvl) parts.push(lvl);
      if (mode && mode !== "不指定") parts.push(`(${mode})`);
      if (extra) parts.push(extra);
      return parts.join(" ");
    }
    return (ex.examDetail || "").trim();
  }

  function formatExamClassLabel(classType) {
    const mode = (db.settings && db.settings.examClassDisplayMode) || "short";
    if (mode === "none") return "";
    if (mode === "full") return classType || "";
    const map = (db.settings && db.settings.examClassShortMap) || {};
    if (Object.prototype.hasOwnProperty.call(map, classType)) {
      return String(map[classType] || "").trim();
    }
    return EXAM_CLASS_SHORT[classType] || classType || "";
  }

  function formatExamLinesForT3(t) {
    const lines = [];
    const timeStr = t.startTime ? (t.endTime ? `${t.startTime}~${t.endTime}` : t.startTime) : "";
    if (timeStr) lines.push(timeStr);

    (t.examinees || []).forEach((ex) => {
      const clsLabel = formatExamClassLabel(ex.classType);
      const detail = formatExamineeDetailText(ex);
      const prefix = clsLabel ? `(${clsLabel})` : "";
      lines.push(`${prefix}${ex.name}${detail ? " " + detail : ""}`.trim());
    });

    const venue = t.examVenue !== undefined ? String(t.examVenue).trim() : (db.settings.defaultExamVenue || "弘光科技大學");
    if (venue) lines.push(venue);

    const coach = t.coachName !== undefined ? String(t.coachName).trim() : (db.settings.defaultCoach || "C. Chen_");
    if (coach) lines.push(`陪考教練_${coach}`);

    return lines;
  }

  // ================= 套用自訂配色至全域 CSS 變數 =================
  function applyThemeColors() {
    const c = { ...DEFAULT_COLORS, ...((db.settings && db.settings.colors) || {}) };
    const root = document.documentElement.style;
    root.setProperty("--t1-etag-bg", c.t1EtagBg);
    root.setProperty("--t1-km-bg", c.t1KmBg);
    root.setProperty("--t1-total-text", c.t1TotalText);
    root.setProperty("--cal-leave-bg", c.calLeaveBg);
    root.setProperty("--cal-work-bg", c.calWorkBg);
    root.setProperty("--cal-aerial-bg", c.calAerialBg);
    root.setProperty("--cal-aerial-text", c.calAerialText);
    root.setProperty("--cal-exam-bg", c.calExamBg);
    root.setProperty("--cal-exam-text", c.calExamText);
    root.setProperty("--t2-blue-text", c.t2BlueText);
    root.setProperty("--t2-normal-text", c.t2NormalText);
    root.setProperty("--cal-zz-bg", c.t3TeachBlueBg);
    root.setProperty("--cal-mzp-bg", c.t3TeachYellowBg);
    root.setProperty("--cal-pink-bg", c.t3TeachPinkBg);
    root.setProperty("--cal-green-bg", c.t3TeachGreenBg || "#d1fae5");
    root.setProperty("--cal-purple-bg", c.t3TeachPurpleBg || "#e9d5ff");
    root.setProperty("--t4-traffic-bg", c.t4TrafficBg || "#e0f2fe");
    if ($("inputT4TrafficBg")) {
      $("inputT4TrafficBg").value = c.t4TrafficBg || "#e0f2fe";
    }

    // 五大分類按鈕自訂底色與自動對比字色（同步連動已登錄明細標籤、休假標題列與摘要卡色條）
    const catBtnMap = [
      { key: "catBtnAerialBg", css: "aerial", defActiveBg: "#e0f2fe", defActiveFg: "#0284c7", defBadgeBg: "#0284c7" },
      { key: "catBtnTeachingBg", css: "teaching", defActiveBg: "#fef3c7", defActiveFg: "#b45309", defBadgeBg: "#f59e0b" },
      { key: "catBtnExamBg", css: "exam", defActiveBg: "#f3e8ff", defActiveFg: "#7c3aed", defBadgeBg: "#7c3aed" },
      { key: "catBtnOtherBg", css: "other", defActiveBg: "#f1f5f9", defActiveFg: "#1e293b", defBadgeBg: "#64748b" },
      { key: "catBtnLeaveBg", css: "leave", defActiveBg: "#ecfccb", defActiveFg: "#3f6212", defBadgeBg: "#65a30d" }
    ];
    catBtnMap.forEach(({ key, css, defActiveBg, defActiveFg, defBadgeBg }) => {
      const hex = c[key] || "#f8fafc";
      const isCustom = hex.toLowerCase() !== "#f8fafc";
      const contrastFg = getContrastTextColor(hex);
      root.setProperty(`--cat-btn-${css}-bg`, hex);
      root.setProperty(`--cat-btn-${css}-fg`, isCustom ? contrastFg : "#475569");
      root.setProperty(`--cat-btn-${css}-active-bg`, isCustom ? hex : defActiveBg);
      root.setProperty(`--cat-btn-${css}-active-fg`, isCustom ? contrastFg : defActiveFg);
      root.setProperty(`--cat-badge-${css}-bg`, isCustom ? hex : defBadgeBg);
      root.setProperty(`--cat-badge-${css}-fg`, isCustom ? contrastFg : "#ffffff");
      if (css === "leave") {
        root.setProperty("--cat-leave-header-bg", isCustom ? hex : "#ecfccb");
        root.setProperty("--cat-leave-header-fg", isCustom ? contrastFg : "#365314");
      }
    });
    document.querySelectorAll("[data-cat-btn-color]").forEach((inp) => {
      const k = inp.dataset.catBtnColor;
      if (k) inp.value = c[k] || "#f8fafc";
    });
    syncTeachingColorPickerUi();
  }

  // 同步教學「表3色塊底色」視覺色塊按鈕的即時顏色與選中狀態
  function syncTeachingColorPickerUi(forceColorKey, forceCustomHex) {
    const bar = $("teachingColorPickerBar");
    if (!bar) return;
    const c = { ...DEFAULT_COLORS, ...((db.settings && db.settings.colors) || {}) };
    const colorMap = {
      blue: c.t3TeachBlueBg || "#d9edf7",
      yellow: c.t3TeachYellowBg || "#ffe699",
      pink: c.t3TeachPinkBg || "#f4cccc",
      green: c.t3TeachGreenBg || "#d1fae5",
      purple: c.t3TeachPurpleBg || "#e9d5ff"
    };

    if (forceColorKey !== undefined) {
      $("teachingCardColor").value = forceColorKey || "blue";
    }
    const useCustom = forceCustomHex !== undefined
      ? Boolean(forceCustomHex)
      : ($("chkUseCustomTaskColor") && $("chkUseCustomTaskColor").checked);
    const activeKey = $("teachingCardColor") ? $("teachingCardColor").value : "blue";

    bar.querySelectorAll("[data-tcard-color]").forEach((btn) => {
      const k = btn.dataset.tcardColor;
      const hex = colorMap[k] || "#d9edf7";
      btn.style.backgroundColor = hex;
      btn.style.color = getContrastTextColor(hex);
      const inlineInp = btn.querySelector(".tc-inline-color");
      if (inlineInp) inlineInp.value = hex;
      btn.classList.toggle("active", !useCustom && k === activeKey);
    });

    const customLbl = $("teachCustomColorLabel");
    const customInp = $("teachingCustomColorPicker");
    if (customLbl && customInp) {
      if (forceCustomHex) {
        customInp.value = forceCustomHex;
      }
      customLbl.classList.toggle("active", useCustom);
      if (useCustom) {
        customLbl.style.backgroundColor = customInp.value;
        customLbl.style.color = getContrastTextColor(customInp.value);
      } else {
        customLbl.style.backgroundColor = "#ffffff";
        customLbl.style.color = "#334155";
      }
    }
  }

  // ================= 套用自訂五大分類符號 =================
  function getCategoryIcons() {
    return {
      ...DEFAULT_CATEGORY_ICONS,
      ...((db.settings && db.settings.categoryIcons) || {})
    };
  }

  function applyCategoryIcons() {
    const icons = getCategoryIcons();
    document.querySelectorAll("[data-cat-icon]").forEach((el) => {
      const k = el.dataset.catIcon;
      if (icons[k] !== undefined) {
        el.textContent = icons[k];
      }
    });
  }

  // ================= 強制清除舊快取並重新載入最新版 =================
  async function forceUpdateAndReload() {
    showToast("🔄 正在清除舊版快取並載入最新版本...");
    try {
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch (err) {
      console.warn("清除快取略過：", err);
    }
    const baseUrl = location.href.split("?")[0].split("#")[0];
    location.replace(`${baseUrl}?v=${APP_VERSION}_${Date.now()}`);
  }

  // ================= 初始化 =================
  function init() {
    window.onStorageSaveError = () => {
      showToast("⚠️ 本機儲存空間不足或處於無痕模式，請立即點「💾 備份」匯出資料！");
    };

    applyThemeColors();
    registerServiceWorker();
    initIosInstallBanner();
    bindHeaderAndTabs();
    bindMobileWorkbenchAndZoom();
    bindFormEvents();
    bindStudentsEvents();
    bindSettingsEvents();
    bindClearMonthModal();
    bindHeaderEditModal();
    bindColorCustomModal();
    bindCellCustomModal();
    bindExportEvents();
    bindCopyModalEvents();
    bindImagePreviewModal();
    bindChangelogModal();
    bindWhatsNewModal();

    $("btnForceRefreshApp").addEventListener("click", forceUpdateAndReload);
    $("btnFooterForceUpdate").addEventListener("click", forceUpdateAndReload);

    // 綁定所有「回復上一步」按鈕與 Ctrl+Z 快捷鍵
    document.querySelectorAll("[data-undo-action]").forEach((btn) => {
      btn.addEventListener("click", performUndo);
    });
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        const tag = (document.activeElement && document.activeElement.tagName || "").toUpperCase();
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (undoStack.length > 0) {
          e.preventDefault();
          performUndo();
        }
      }
    });
    updateUndoButtons();

    // 每次開啟系統自動跳至目前真實當月份
    currentMonth = getTodayYearMonth();

    setGlobalMonth(currentMonth, true);
    resetRoutePresetForm();
    resetStudentDirForm();
    clearAllFormInputsCleanly(false);
    renderAll();
    maybeShowWhatsNewOnStartup();

    window.addEventListener("resize", () => requestAnimationFrame(applyMobileReportZoom));
    window.addEventListener("orientationchange", () => setTimeout(applyMobileReportZoom, 180));
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
      navigator.serviceWorker
        .register(`./sw.js?v=${APP_VERSION}`, { updateViaCache: "none" })
        .then((reg) => {
          if (reg && reg.update) reg.update();
        })
        .catch((err) => {
          console.warn("Service Worker 註冊略過：", err);
        });
    }
  }

  function initIosInstallBanner() {
    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isStandalone =
      window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
    const dismissed = sessionStorage.getItem("hide_ios_banner") === "1";

    const banner = $("iosInstallBanner");
    if (banner && isIOS && !isStandalone && !dismissed) {
      banner.classList.add("show");
    }
    const closeBtn = $("btnDismissIosBanner");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        sessionStorage.setItem("hide_ios_banner", "1");
        banner.classList.remove("show");
      });
    }
  }

  function setMobileWorkbenchView(view) {
    mobileWbView = view;
    $("segBtnForm").classList.toggle("active", view === "form");
    $("segBtnList").classList.toggle("active", view === "list");
    $("entryFormCard").classList.toggle("workbench-col-hidden-mobile", view !== "form");
    $("recordsListCard").classList.toggle("workbench-col-hidden-mobile", view !== "list");
  }

  function bindMobileWorkbenchAndZoom() {
    $("segBtnForm").addEventListener("click", () => setMobileWorkbenchView("form"));
    $("segBtnList").addEventListener("click", () => setMobileWorkbenchView("list"));

    document.querySelectorAll(".zoom-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        reportZoomMode = btn.dataset.zoomMode;
        document.querySelectorAll(".zoom-mode-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.zoomMode === reportZoomMode);
        });
        applyMobileReportZoom();
      });
    });
  }

  function applyMobileReportZoom() {
    const mapping = [
      { tab: "table1", vpId: "viewportTable1", paperId: "reportTable1Paper", naturalW: 820 },
      { tab: "table2", vpId: "viewportTable2", paperId: "reportTable2Paper", naturalW: 960 },
      { tab: "table3", vpId: "viewportTable3", paperId: "reportTable3Paper", naturalW: 1220 },
      { tab: "table4", vpId: "viewportTable4", paperId: "reportTable4Paper", naturalW: 960 }
    ];

    mapping.forEach(({ tab, vpId, paperId, naturalW }) => {
      if (activeTab !== tab) return;
      const vp = $(vpId);
      const paper = $(paperId);
      if (!vp || !paper) return;

      const availW = vp.clientWidth;
      const isNarrowViewport = window.innerWidth <= 920;

      if (reportZoomMode === "fit" && availW > 0 && (availW < naturalW || isNarrowViewport)) {
        // 先量測原始尺寸，再同時考量寬度與可視高度（讓 iPhone 15 Pro 可整張一頁看完）
        paper.style.transform = "none";
        const naturalH = paper.offsetHeight || 600;
        const rect = vp.getBoundingClientRect();
        const bottomReserve = isNarrowViewport ? 88 : 28;
        const availH = Math.max(360, window.innerHeight - Math.max(rect.top, 80) - bottomReserve);

        const ratioW = availW / naturalW;
        const ratioH = availH / naturalH;
        const ratio = Math.min(1, ratioW, ratioH);
        const scaledW = naturalW * ratio;
        const leftOffset = Math.max(0, Math.floor((availW - scaledW) / 2));

        paper.style.transform = `translateX(${leftOffset}px) scale(${ratio})`;
        paper.style.margin = "0";
        vp.style.overflowX = "hidden";
        vp.style.height = `${Math.ceil(naturalH * ratio) + 6}px`;
      } else {
        paper.style.transform = "none";
        paper.style.margin = "0 auto";
        vp.style.overflowX = "auto";
        vp.style.height = "auto";
      }
    });
  }

  function setGlobalMonth(ym, resetDateInput) {
    if (!/^\d{4}-\d{2}$/.test(ym)) return;
    currentMonth = ym;
    $("globalMonthInput").value = ym;
    const { rocYear, month } = parseYearMonth(ym);
    $("rocYearBadge").textContent = `${rocYear}年${month}月`;

    if (resetDateInput && !$("editTaskId").value) {
      const curDateVal = $("inputDate").value;
      if (!curDateVal || !curDateVal.startsWith(ym)) {
        $("inputDate").value = ym === getTodayYearMonth() ? getTodayDateStr() : `${ym}-01`;
        updateDateWeekdayHint();
      }
    }
    renderAll();
  }

  function shiftMonth(delta) {
    const { year, month } = parseYearMonth(currentMonth);
    const d = new Date(year, month - 1 + delta, 1);
    const ny = d.getFullYear();
    const nm = String(d.getMonth() + 1).padStart(2, "0");
    setGlobalMonth(`${ny}-${nm}`, true);
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll(".nav-tab, .m-nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `panel-${tabName}`);
    });
    renderAll();
    requestAnimationFrame(applyMobileReportZoom);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bindHeaderAndTabs() {
    $("btnPrevMonth").addEventListener("click", () => shiftMonth(-1));
    $("btnNextMonth").addEventListener("click", () => shiftMonth(1));
    $("globalMonthInput").addEventListener("change", (e) => {
      if (e.target.value) setGlobalMonth(e.target.value, true);
    });

    document.querySelectorAll(".nav-tab, .m-nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll("[data-goto-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.gotoTab));
    });

    $("btnQuickExportBackup").addEventListener("click", exportJsonBackup);
    $("btnSettingsBackup").addEventListener("click", exportJsonBackup);
    $("btnQuickImportBackup").addEventListener("click", () => $("fileImportBackup").click());
    $("fileImportBackup").addEventListener("change", handleImportJsonBackup);
  }

  // ================= 清除當月資料 Modal（雙重防誤觸安全確認） =================
  function bindClearMonthModal() {
    const chk = $("chkConfirmClearMonth");
    const codeInput = $("inputConfirmClearMonthCode");
    const btnConfirm = $("btnConfirmClearCurrentMonth");

    const syncConfirmUnlock = () => {
      const { month } = parseYearMonth(currentMonth);
      const typedNum = parseInt((codeInput.value || "").trim(), 10);
      const isCodeMatch = !isNaN(typedNum) && typedNum === month;
      btnConfirm.disabled = !(chk.checked && isCodeMatch);
    };

    const open = () => {
      const ym = currentMonth;
      const { rocYear, month } = parseYearMonth(ym);
      const mTasksCount = (db.tasks || []).filter((t) => (t.date || "").startsWith(ym)).length;
      const mLeaveCount = Object.keys(db.dayMeta || {}).filter((k) => k.startsWith(ym)).length;
      const mExpCount = (db.otherExpenses || []).filter(
        (e) => e.yearMonth === ym || e.month === ym || (e.date || "").startsWith(ym)
      ).length;

      $("clearMonthSummaryBox").innerHTML = `
        <div style="font-size:0.98rem; font-weight:800; margin-bottom:4px;">
          即將清除月份：${rocYear}年${month}月（${ym}）
        </div>
        <div>• 當月任務紀錄：<strong>${mTasksCount}</strong> 筆</div>
        <div>• 當月休假 / 備註標記：<strong>${mLeaveCount}</strong> 筆</div>
        <div>• 當月其他費用申請：<strong>${mExpCount}</strong> 筆</div>
        <div>• 當月表1～表4 手動自訂覆寫紀錄</div>
      `;
      $("clearMonthCheckLabel").textContent = `我已確認要清除 ${rocYear}年${month}月 的所有當月資料`;
      $("clearMonthCodeLabel").textContent = `防誤觸驗證：請輸入當月月份數字「${month}」以解鎖清除鍵`;
      codeInput.placeholder = `請輸入 ${month}`;
      chk.checked = false;
      codeInput.value = "";
      btnConfirm.textContent = `🗑️ 確認清除 ${rocYear}年${month}月 資料`;
      btnConfirm.disabled = true;
      $("clearMonthModal").classList.add("open");
    };

    const close = () => {
      $("clearMonthModal").classList.remove("open");
    };

    $("btnClearCurrentMonth").addEventListener("click", open);
    if ($("btnOpenClearMonthFromSettings")) {
      $("btnOpenClearMonthFromSettings").addEventListener("click", open);
    }
    $("btnCloseClearMonthModal").addEventListener("click", close);
    $("btnCancelClearMonth").addEventListener("click", close);
    $("clearMonthModal").addEventListener("click", (e) => {
      if (e.target === $("clearMonthModal")) close();
    });

    chk.addEventListener("change", syncConfirmUnlock);
    codeInput.addEventListener("input", syncConfirmUnlock);

    btnConfirm.addEventListener("click", () => {
      const ym = currentMonth;
      const { rocYear, month } = parseYearMonth(ym);
      const typedNum = parseInt((codeInput.value || "").trim(), 10);
      if (!chk.checked || typedNum !== month) return;

      pushUndoSnapshot(`清除 ${rocYear}年${month}月 資料`);

      // 只清除當月任務、休假標記、其他費用與當月報表覆寫，不影響其他月份、學員名冊與路線庫
      db.tasks = (db.tasks || []).filter((t) => !(t.date || "").startsWith(ym));

      if (db.dayMeta) {
        Object.keys(db.dayMeta).forEach((k) => {
          if (k.startsWith(ym)) delete db.dayMeta[k];
        });
      }

      db.otherExpenses = (db.otherExpenses || []).filter(
        (e) => e.yearMonth !== ym && e.month !== ym && !(e.date || "").startsWith(ym)
      );

      if (db.tableOverrides) {
        if (db.tableOverrides.t1Rows) {
          Object.keys(db.tableOverrides.t1Rows).forEach((k) => {
            if (k.startsWith(ym)) delete db.tableOverrides.t1Rows[k];
          });
        }
        if (Array.isArray(db.tableOverrides.t1CustomRows)) {
          db.tableOverrides.t1CustomRows = db.tableOverrides.t1CustomRows.filter(
            (r) => r.yearMonth !== ym && r.month !== ym
          );
        }
        if (db.tableOverrides.t1Footers && db.tableOverrides.t1Footers[ym]) {
          delete db.tableOverrides.t1Footers[ym];
        }
        if (db.tableOverrides.t2Cells) {
          Object.keys(db.tableOverrides.t2Cells).forEach((k) => {
            if (k.startsWith(ym)) delete db.tableOverrides.t2Cells[k];
          });
        }
        if (db.tableOverrides.t3Cells) {
          Object.keys(db.tableOverrides.t3Cells).forEach((k) => {
            if (k.startsWith(ym)) delete db.tableOverrides.t3Cells[k];
          });
        }
        if (db.tableOverrides.t4Rows) {
          Object.keys(db.tableOverrides.t4Rows).forEach((k) => {
            if (k.startsWith(ym)) delete db.tableOverrides.t4Rows[k];
          });
        }
      }

      saveDatabase(db);
      close();
      clearAllFormInputsCleanly(false);
      renderAll();
      showToast(`🗑️ 已清除 ${rocYear}年${month}月 資料（若誤刪可按「↩ 回復上一步」復原）`);
    });
  }

  // ================= 多點連續路線 (A → B → C ...) 與「不計」工具 =================
  function setTrafficRouteMode(mode) {
    trafficRouteMode = mode === "multistop" ? "multistop" : "roundtrip";
    document.querySelectorAll("#trafficRouteModeSwitch .rmode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.rmode === trafficRouteMode);
    });
    $("trafficRoundtripBox").style.display = trafficRouteMode === "roundtrip" ? "block" : "none";
    $("trafficMultistopBox").style.display = trafficRouteMode === "multistop" ? "block" : "none";

    if (trafficRouteMode === "multistop" && $("trafficStopsContainer").children.length === 0) {
      const orig = $("trafficOrigin").value.trim() || db.settings.defaultOrigin || "鹿港";
      const firstDest = $("trafficDest").value.trim();
      const firstKm = parseFloat($("trafficKmOut").value) || "";
      addMultistopLegRow("trafficStopsContainer", { from: orig, to: firstDest, km: firstKm, kmNotCounted: false }, recalcTrafficMultistopTotal);
      addMultistopLegRow("trafficStopsContainer", { from: firstDest, to: "", km: "", kmNotCounted: false }, recalcTrafficMultistopTotal);
      recalcTrafficMultistopTotal();
    }
  }

  function setPresetRouteMode(mode) {
    presetRouteMode = mode === "multistop" ? "multistop" : "roundtrip";
    document.querySelectorAll("#presetRouteModeSwitch .rmode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.prmode === presetRouteMode);
    });
    $("presetRoundtripBox").style.display = presetRouteMode === "roundtrip" ? "block" : "none";
    $("presetMultistopBox").style.display = presetRouteMode === "multistop" ? "block" : "none";

    if (presetRouteMode === "multistop" && $("presetStopsContainer").children.length === 0) {
      const orig = $("newRtOrigin").value.trim() || db.settings.defaultOrigin || "鹿港";
      addMultistopLegRow("presetStopsContainer", { from: orig, to: "", km: "", kmNotCounted: false });
      addMultistopLegRow("presetStopsContainer", { from: "", to: "", km: "", kmNotCounted: false });
    }
  }

  function lookupKnownLegKm(fromPlace, toPlace) {
    const f = (fromPlace || "").trim();
    const t = (toPlace || "").trim();
    if (!f || !t) return null;
    for (const r of db.routes) {
      if (r.routeMode === "multistop" && Array.isArray(r.stops)) {
        const hit = r.stops.find((s) => (s.from === f && s.to === t) || (s.from === t && s.to === f));
        if (hit) return { km: hit.km, kmNotCounted: Boolean(hit.kmNotCounted) };
      } else {
        const orig = (r.origin || "").trim();
        const dest = (r.destination || "").trim();
        if ((orig === f && (dest === t || r.areaName === t)) || ((dest === f || r.areaName === f) && orig === t)) {
          return { km: r.kmOut, kmNotCounted: Boolean(r.kmNotCounted) };
        }
      }
    }
    return null;
  }

  function addMultistopLegRow(containerId, leg = { from: "", to: "", km: "", kmNotCounted: false }, onUpdateCallback) {
    const container = $(containerId);
    const row = document.createElement("div");
    row.className = "multistop-leg-row";
    const isNc = Boolean(leg.kmNotCounted);
    const kmVal = isNc ? "" : (leg.km !== undefined && leg.km !== null ? leg.km : "");

    row.innerHTML = `
      <div class="multistop-leg-grid">
        <input type="text" class="form-control leg-from" list="placeDatalist" placeholder="起點 (如:鹿港)" value="${escapeHtml(leg.from)}" />
        <span style="font-weight:800; color:var(--primary); text-align:center;">➔</span>
        <input type="text" class="form-control leg-to" list="placeDatalist" placeholder="下一站 (如:麻糍埔)" value="${escapeHtml(leg.to)}" />
        <div class="multistop-leg-km-wrap" style="display:contents;">
          <input type="number" inputmode="decimal" step="0.1" min="0" class="form-control leg-km" placeholder="${isNc ? "不計" : "km"}" value="${escapeHtml(kmVal)}" ${isNc ? "disabled" : ""} />
          <label class="not-counted-toggle" style="white-space:nowrap;">
            <input type="checkbox" class="leg-nc" ${isNc ? "checked" : ""} /> 不計
          </label>
          <button type="button" class="icon-remove-btn" title="刪除此段">✕</button>
        </div>
      </div>
    `;

    const fromInput = row.querySelector(".leg-from");
    const toInput = row.querySelector(".leg-to");
    const kmInput = row.querySelector(".leg-km");
    const ncInput = row.querySelector(".leg-nc");

    const tryAutoFillAndSyncNext = () => {
      const nextRow = row.nextElementSibling;
      if (nextRow && nextRow.classList.contains("multistop-leg-row")) {
        const nextFrom = nextRow.querySelector(".leg-from");
        if (nextFrom && (!nextFrom.value.trim() || nextFrom.dataset.autoLinked === "1")) {
          nextFrom.value = toInput.value.trim();
          nextFrom.dataset.autoLinked = "1";
        }
      }
      if (!ncInput.checked && kmInput.value === "") {
        const known = lookupKnownLegKm(fromInput.value, toInput.value);
        if (known) {
          if (known.kmNotCounted) {
            ncInput.checked = true;
            kmInput.value = "";
            kmInput.disabled = true;
            kmInput.placeholder = "不計";
          } else if (known.km > 0) {
            kmInput.value = known.km;
          }
        }
      }
      if (onUpdateCallback) onUpdateCallback();
    };

    toInput.addEventListener("change", tryAutoFillAndSyncNext);
    fromInput.addEventListener("input", () => {
      fromInput.dataset.autoLinked = "0";
    });
    kmInput.addEventListener("input", () => {
      if (onUpdateCallback) onUpdateCallback();
    });
    ncInput.addEventListener("change", () => {
      if (ncInput.checked) {
        kmInput.value = "";
        kmInput.disabled = true;
        kmInput.placeholder = "不計";
      } else {
        kmInput.disabled = false;
        kmInput.placeholder = "km";
      }
      if (onUpdateCallback) onUpdateCallback();
    });

    row.querySelector(".icon-remove-btn").addEventListener("click", () => {
      if (container.querySelectorAll(".multistop-leg-row").length > 1) {
        row.remove();
        if (onUpdateCallback) onUpdateCallback();
      } else {
        fromInput.value = "";
        toInput.value = "";
        kmInput.value = "";
        if (onUpdateCallback) onUpdateCallback();
      }
    });

    if (leg.autoLinked) {
      fromInput.dataset.autoLinked = "1";
    }

    container.appendChild(row);
  }

  function readMultistopLegs(containerId) {
    const rows = Array.from(document.querySelectorAll(`#${containerId} .multistop-leg-row`));
    return rows
      .map((r) => {
        const from = r.querySelector(".leg-from").value.trim();
        const to = r.querySelector(".leg-to").value.trim();
        const kmNotCounted = r.querySelector(".leg-nc").checked;
        const km = kmNotCounted ? 0 : (parseFloat(r.querySelector(".leg-km").value) || 0);
        return { from, to, km, kmNotCounted };
      })
      .filter((leg) => leg.from || leg.to);
  }

  function recalcTrafficMultistopTotal() {
    const legs = readMultistopLegs("trafficStopsContainer");
    const sum = legs.reduce((acc, l) => acc + (l.kmNotCounted ? 0 : l.km), 0);
    $("trafficMultiKmTotal").value = Math.round(sum * 100) / 100;
  }

  function appendNextStopToContainer(containerId, targetDestName, onUpdateCallback) {
    const container = $(containerId);
    const rows = Array.from(container.querySelectorAll(".multistop-leg-row"));
    const defaultOrig = db.settings.defaultOrigin || "鹿港";

    if (rows.length > 0) {
      const lastRow = rows[rows.length - 1];
      const lastFrom = lastRow.querySelector(".leg-from");
      const lastTo = lastRow.querySelector(".leg-to");
      if (!lastTo.value.trim()) {
        if (!lastFrom.value.trim()) lastFrom.value = defaultOrig;
        lastTo.value = targetDestName;
        lastTo.dispatchEvent(new Event("change"));
        return;
      }
      const prevDest = lastTo.value.trim();
      const known = lookupKnownLegKm(prevDest, targetDestName);
      addMultistopLegRow(
        containerId,
        {
          from: prevDest,
          to: targetDestName,
          km: known && !known.kmNotCounted ? known.km : "",
          kmNotCounted: known ? known.kmNotCounted : false,
          autoLinked: true
        },
        onUpdateCallback
      );
      if (onUpdateCallback) onUpdateCallback();
    } else {
      addMultistopLegRow(containerId, { from: defaultOrig, to: targetDestName, km: "", kmNotCounted: false }, onUpdateCallback);
      if (onUpdateCallback) onUpdateCallback();
    }
  }

  // ================= 類別切換與徹底清空表單 =================
  function clearTrafficInputsCleanly() {
    $("chkHasTraffic").checked = true;
    toggleTrafficBody();
    setTrafficRouteMode("roundtrip");
    $("trafficOrigin").value = db.settings.defaultOrigin || "鹿港";
    $("trafficDest").value = "";

    $("chkTrafficKmNotCounted").checked = false;
    $("trafficKmOut").disabled = false;
    $("trafficKmBack").disabled = false;
    $("trafficKmTotal").disabled = false;
    $("trafficKmOut").placeholder = "0";
    $("trafficKmBack").placeholder = "0";
    $("trafficKmTotal").placeholder = "0";
    $("trafficKmOut").value = "";
    $("trafficKmBack").value = "";
    $("trafficKmTotal").value = "";

    $("trafficStopsContainer").innerHTML = "";
    $("trafficMultiKmTotal").value = "";

    $("chkTrafficTimeNotCounted").checked = false;
    $("trafficDriveMin").disabled = false;
    $("trafficDriveMin").placeholder = "分鐘";
    $("trafficDriveMin").value = "";
    updateDriveTimeHuman();

    $("trafficEtag").value = "";
    $("trafficNote").value = "";
    if ($("trafficExtraNote")) $("trafficExtraNote").value = "";
    $("chkClaimKm").checked = true;
    $("chkHideBracketKm").checked = false;
    $("sameDayTrafficHint").style.display = "none";
  }

  function clearAllFormInputsCleanly(keepDate = true) {
    const prevDate = $("inputDate").value;
    $("editTaskId").value = "";
    $("formCardTitle").textContent = "➕ 新增工作派遣 / 休假登錄";
    $("btnSubmitForm").textContent = "✅ 確定新增登錄";
    $("btnResetForm").style.display = "none";

    const defaultDateForMonth = currentMonth === getTodayYearMonth() ? getTodayDateStr() : `${currentMonth}-01`;
    $("inputDate").value = keepDate && prevDate ? prevDate : defaultDateForMonth;
    updateDateWeekdayHint();

    $("inputStartTime").value = "";
    $("inputEndTime").value = "";

    $("aerialProjectName").value = "";
    if ($("aerialExtraNote")) $("aerialExtraNote").value = "";
    if ($("chkAerialNoteShowT3")) $("chkAerialNoteShowT3").checked = true;
    $("aerialPilotMain").value = "";
    $("aerialPilotSub").value = "";
    $("aerialShortLoc").value = "";

    $("teachingAreaInput").value = "";
    $("teachingTable2Region").value = "";
    $("teachingCardColor").value = "blue";
    $("teachingStudentsContainer").innerHTML = "";
    const defCls = getClassTypesList().includes("1V1班") ? "1V1班" : (getClassTypesList()[0] || "1V1班");
    addTeachingStudentRow({ name: "", classType: defCls, detail: "" });
    $("teachingExtraNote").value = "";

    $("examVenue").value = db.settings.defaultExamVenue || "弘光科技大學";
    $("examCoach").value = db.settings.defaultCoach || "C. Chen_";
    $("examStudentsContainer").innerHTML = "";
    addExamineeRow({ name: "", classType: defCls, examLevel: "", examMode: "定位", examExtra: "" });
    updateExamT3Preview();

    $("otherTitle").value = "";
    $("otherCustomFieldsContainer").innerHTML = "";
    $("otherNotes").value = "";
    $("chkOtherShowT2").checked = false;
    $("otherT2Label").value = "";

    $("chkUseCustomTaskColor").checked = false;
    $("customTaskColorWrap").style.display = "none";
    syncTeachingColorPickerUi("blue", "");

    clearTrafficInputsCleanly();

    syncCategorySectionVisibility(currentCategory);
    if (currentCategory === "leave") {
      loadLeaveMetaForDate($("inputDate").value);
    }
  }

  function syncCategorySectionVisibility(cat) {
    currentCategory = cat;
    document.querySelectorAll(".cat-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.cat === cat);
    });

    const isLeave = cat === "leave";
    $("secAerial").style.display = cat === "aerial" ? "block" : "none";
    $("secTeaching").style.display = cat === "teaching" ? "block" : "none";
    $("secExam").style.display = cat === "exam" ? "block" : "none";
    $("secOther").style.display = cat === "other" ? "block" : "none";
    $("secLeave").style.display = isLeave ? "block" : "none";
    $("secTraffic").style.display = isLeave ? "none" : "block";
    $("secCustomTaskStyle").style.display = isLeave ? "none" : "block";

    $("wrapStartTime").style.display = isLeave ? "none" : "block";
    $("wrapEndTime").style.display = isLeave ? "none" : "block";
    $("timeQuickChips").style.display = isLeave ? "none" : "flex";
    renderTimeQuickChips();
  }

  function setCategory(cat) {
    syncCategorySectionVisibility(cat);

    if (!$("editTaskId").value) {
      clearTrafficInputsCleanly();
      // 切換類別時清除上一筆可能勾選的自訂色塊底色，避免陪考誤套用到航拍藍！
      $("chkUseCustomTaskColor").checked = false;
      $("customTaskColorWrap").style.display = "none";
      if (cat === "exam") {
        $("inputStartTime").value = "09:30";
        $("inputEndTime").value = "";
        $("examVenue").value = db.settings.defaultExamVenue || "弘光科技大學";
        $("examCoach").value = db.settings.defaultCoach || "C. Chen_";
        const hg = db.routes.find((r) => r.id === "rt-hg" || r.areaName.includes("弘光"));
        if (hg) applyRouteToForm(hg);
        updateExamT3Preview();
      } else if (cat === "other") {
        $("chkHasTraffic").checked = false;
        toggleTrafficBody();
      } else if (cat === "leave") {
        loadLeaveMetaForDate($("inputDate").value);
      }
    }
  }

  function renderTimeQuickChips() {
    const wrap = $("timeQuickChips");
    if (!wrap) return;
    let html = "";
    TEACHING_TIME_SLOTS.forEach((slot) => {
      html += `<button type="button" class="chip-btn" data-start="${slot.start}" data-end="${slot.end}">${slot.label}</button>`;
    });
    html += `<button type="button" class="chip-btn" data-start="09:30" data-end="">09:30 (陪考)</button>`;
    html += `<button type="button" class="chip-btn" data-start="09:00" data-end="12:00">09:00~12:00</button>`;
    html += `<button type="button" class="chip-btn" data-start="09:00" data-end="">09:00~</button>`;
    wrap.innerHTML = html;

    wrap.querySelectorAll(".chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("inputStartTime").value = btn.dataset.start;
        $("inputEndTime").value = btn.dataset.end;
      });
    });
  }

  function renderRouteAndAreaQuickChips() {
    const wrap = $("routeQuickChips");
    if (wrap) {
      let html = "";
      db.routes.forEach((rt) => {
        const tag = rt.kmNotCounted ? "里程不計" : (rt.claimKm ? `${rt.kmTotal}km` : "不申報");
        const icon = rt.routeMode === "multistop" ? "⛓️" : "📍";
        html += `<button type="button" class="chip-btn" data-route-id="${escapeHtml(rt.id)}">${icon} ${escapeHtml(rt.areaName)} (${tag})</button>`;
      });
      wrap.innerHTML = html;
      wrap.querySelectorAll("[data-route-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const rt = db.routes.find((r) => r.id === btn.dataset.routeId);
          if (rt) applyRouteToForm(rt);
        });
      });
    }

    const teachWrap = $("teachAreaQuickChips");
    if (teachWrap) {
      const singleRoutes = db.routes.filter((r) => r.routeMode !== "multistop");
      teachWrap.innerHTML = singleRoutes
        .map((r) => `<button type="button" class="chip-btn" data-teach-rt="${escapeHtml(r.id)}">📍 ${escapeHtml(r.areaName)}</button>`)
        .join("");
      teachWrap.querySelectorAll("[data-teach-rt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const rt = db.routes.find((r) => r.id === btn.dataset.teachRt);
          if (rt) {
            $("teachingAreaInput").value = rt.areaName;
            $("teachingTable2Region").value = rt.table2Label || rt.areaName;
            if (["blue", "yellow", "pink", "green", "purple"].includes(rt.table3CardColor)) {
              $("teachingCardColor").value = rt.table3CardColor;
              $("chkUseCustomTaskColor").checked = false;
              $("customTaskColorWrap").style.display = "none";
              syncTeachingColorPickerUi(rt.table3CardColor, "");
            }
            applyRouteToForm(rt);
          }
        });
      });
    }

    const multiWrap = $("multistopAppendChips");
    const placeDl = $("placeDatalist");
    const placeSet = new Set([db.settings.defaultOrigin || "鹿港"]);
    db.routes.forEach((r) => {
      if (r.origin) placeSet.add(r.origin);
      if (r.routeMode !== "multistop" && r.destination) placeSet.add(r.destination);
      if (Array.isArray(r.stops)) {
        r.stops.forEach((s) => {
          if (s.from) placeSet.add(s.from);
          if (s.to) placeSet.add(s.to);
        });
      }
    });

    if (placeDl) {
      placeDl.innerHTML = Array.from(placeSet)
        .map((p) => `<option value="${escapeHtml(p)}"></option>`)
        .join("");
    }

    if (multiWrap) {
      let mHtml = `<span style="font-size:0.75rem; color:var(--text-muted); align-self:center;">點選串接下一站：</span>`;
      db.routes
        .filter((r) => r.routeMode !== "multistop" && r.destination)
        .forEach((r) => {
          mHtml += `<button type="button" class="chip-btn" data-append-dest="${escapeHtml(r.destination)}">+ ${escapeHtml(r.areaName)}</button>`;
        });
      multiWrap.innerHTML = mHtml;
      multiWrap.querySelectorAll("[data-append-dest]").forEach((btn) => {
        btn.addEventListener("click", () => {
          appendNextStopToContainer("trafficStopsContainer", btn.dataset.appendDest, recalcTrafficMultistopTotal);
        });
      });
    }
  }

  function applyRouteToForm(rt) {
    $("chkHasTraffic").checked = true;
    toggleTrafficBody();

    if (rt.routeMode === "multistop" && Array.isArray(rt.stops) && rt.stops.length > 0) {
      setTrafficRouteMode("multistop");
      $("trafficStopsContainer").innerHTML = "";
      rt.stops.forEach((leg) => {
        addMultistopLegRow("trafficStopsContainer", leg, recalcTrafficMultistopTotal);
      });
      $("trafficMultiKmTotal").value = rt.kmTotal ?? 0;
    } else {
      setTrafficRouteMode("roundtrip");
      $("trafficOrigin").value = rt.origin || db.settings.defaultOrigin || "鹿港";
      $("trafficDest").value = rt.destination || "";

      const kmNc = Boolean(rt.kmNotCounted);
      $("chkTrafficKmNotCounted").checked = kmNc;
      syncWorkKmNotCountedState(kmNc);
      if (!kmNc) {
        $("trafficKmOut").value = rt.kmOut ?? 0;
        $("trafficKmBack").value = rt.kmBack ?? 0;
        $("trafficKmTotal").value = rt.kmTotal ?? ((Number(rt.kmOut) || 0) + (Number(rt.kmBack) || 0));
      }
    }

    const timeNc = Boolean(rt.timeNotCounted);
    $("chkTrafficTimeNotCounted").checked = timeNc;
    syncWorkTimeNotCountedState(timeNc);
    if (!timeNc) {
      $("trafficDriveMin").value = rt.driveMinutes ?? 0;
    }

    $("trafficEtag").value = rt.etag ?? 0;
    $("chkClaimKm").checked = rt.kmNotCounted ? false : Boolean(rt.claimKm);
    $("chkHideBracketKm").checked = rt.kmNotCounted ? true : Boolean(rt.hideBracketKm);
    updateDriveTimeHuman();
    checkSameDayTrafficHint();
  }

  function syncWorkKmNotCountedState(isNc) {
    ["trafficKmOut", "trafficKmBack", "trafficKmTotal"].forEach((id) => {
      const el = $(id);
      if (isNc) {
        el.value = "";
        el.disabled = true;
        el.placeholder = "不計";
      } else {
        el.disabled = false;
        el.placeholder = "0";
      }
    });
    if (isNc) {
      $("chkClaimKm").checked = false;
      $("chkHideBracketKm").checked = true;
    }
  }

  function syncWorkTimeNotCountedState(isNc) {
    const el = $("trafficDriveMin");
    if (isNc) {
      el.value = "";
      el.disabled = true;
      el.placeholder = "不計";
    } else {
      el.disabled = false;
      el.placeholder = "分鐘";
    }
    updateDriveTimeHuman();
  }

  function applyTeachingAreaPreset(areaText) {
    const val = (areaText || "").trim();
    if (!val) return;
    const matched = db.routes.find(
      (r) => r.areaName === val || r.table2Label === val || r.name === val
    );
    if (matched) {
      $("teachingTable2Region").value = matched.table2Label || val;
      if (["blue", "yellow", "pink", "green", "purple"].includes(matched.table3CardColor)) {
        $("teachingCardColor").value = matched.table3CardColor;
        $("chkUseCustomTaskColor").checked = false;
        $("customTaskColorWrap").style.display = "none";
        syncTeachingColorPickerUi(matched.table3CardColor, "");
      }
      if (!$("editTaskId").value) {
        applyRouteToForm(matched);
      }
    } else if (!$("teachingTable2Region").value.trim()) {
      $("teachingTable2Region").value = val;
    }
  }

  function checkSameDayTrafficHint() {
    const hintBox = $("sameDayTrafficHint");
    if (!hintBox || currentCategory === "leave" || trafficRouteMode === "multistop") {
      if (hintBox) hintBox.style.display = "none";
      return;
    }
    const dateVal = $("inputDate").value;
    const destVal = ($("trafficDest").value || "").trim();
    const editingId = $("editTaskId").value;

    if (!dateVal || !destVal) {
      hintBox.style.display = "none";
      return;
    }

    const dup = db.tasks.find(
      (t) =>
        t.date === dateVal &&
        t.id !== editingId &&
        t.hasTraffic &&
        (t.destination || "").trim() === destVal
    );

    if (dup && !editingId) {
      $("chkHasTraffic").checked = false;
      toggleTrafficBody();
      hintBox.style.display = "block";
      hintBox.textContent = `💡 貼心提醒：${dateVal} 當日已有前往「${destVal}」的交通往返紀錄，已自動關閉重複里程（若當天實際往返兩趟或要改多點行程，可勾回上方開關）。`;
    } else if (dup) {
      hintBox.style.display = "block";
      hintBox.textContent = `💡 提醒：${dateVal} 當日另有前往「${destVal}」的任務，請確認是否只需其中一筆勾選交通往返。`;
    } else {
      hintBox.style.display = "none";
    }
  }

  function toggleTrafficBody() {
    $("trafficFieldsBody").style.display = $("chkHasTraffic").checked ? "block" : "none";
  }

  function updateDriveTimeHuman() {
    $("driveTimeHuman").textContent = formatDriveDuration(
      $("trafficDriveMin").value,
      $("chkTrafficTimeNotCounted").checked
    );
  }

  function updateDateWeekdayHint() {
    const val = $("inputDate").value;
    if (!val) {
      $("dateWeekdayHint").textContent = "";
      return;
    }
    const [y, m, d] = val.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const meta = db.dayMeta[val];
    const leaveTag = meta && meta.isLeave ? " [休假日]" : "";
    $("dateWeekdayHint").textContent = `${y - 1911}/${m}/${d} (週${WEEKDAY_NAMES[dt.getDay()]})${leaveTag}`;
  }

  // 學員姓名即時輸入篩選自動完成 (輸入第一個字即篩選出歷史學員，適用大量學員)
  function attachStudentAutocomplete(inputEl, menuEl, onSelectStudent) {
    let blurTimer = null;

    const renderSuggestions = () => {
      const q = (inputEl.value || "").trim().toLowerCase();
      const known = getKnownStudentsList();
      if (known.length === 0) {
        menuEl.classList.remove("open");
        return;
      }

      const matches = q
        ? known.filter(
            (s) =>
              s.name.toLowerCase().includes(q) ||
              (s.classType || "").toLowerCase().includes(q) ||
              (s.defaultArea || "").toLowerCase().includes(q)
          )
        : known.slice(0, 8);

      if (matches.length === 0) {
        menuEl.innerHTML = `<div class="st-ac-empty">無符合「${escapeHtml(inputEl.value.trim())}」的歷史學員（將建立新學員）</div>`;
        menuEl.classList.add("open");
        return;
      }

      menuEl.innerHTML = matches
        .slice(0, 12)
        .map(
          (s) => `
          <button type="button" class="st-ac-item" data-ac-name="${escapeHtml(s.name)}">
            <span class="st-ac-name">${escapeHtml(s.name)}</span>
            <span class="st-ac-meta">${escapeHtml(s.classType)}${s.defaultArea ? " ・ " + escapeHtml(s.defaultArea) : ""}</span>
          </button>
        `
        )
        .join("");

      menuEl.querySelectorAll(".st-ac-item").forEach((btn) => {
        const pick = (ev) => {
          ev.preventDefault();
          clearTimeout(blurTimer);
          const found = known.find((x) => x.name === btn.dataset.acName);
          if (found) {
            onSelectStudent(found);
          }
          menuEl.classList.remove("open");
        };
        btn.addEventListener("mousedown", pick);
        btn.addEventListener("touchstart", pick, { passive: false });
      });

      menuEl.classList.add("open");
    };

    inputEl.addEventListener("input", renderSuggestions);
    inputEl.addEventListener("focus", () => {
      clearTimeout(blurTimer);
      if ((inputEl.value || "").trim().length > 0 || getKnownStudentsList().length > 0) {
        renderSuggestions();
      }
    });
    inputEl.addEventListener("blur", () => {
      blurTimer = setTimeout(() => {
        menuEl.classList.remove("open");
      }, 180);
    });
  }

  function addTeachingStudentRow(data = { name: "", classType: "", detail: "" }, allowLegacy = false) {
    const container = $("teachingStudentsContainer");
    const row = document.createElement("div");
    row.className = "sub-row-item teach-student-row";
    const defaultCls = data.classType || (getClassTypesList().includes("1V1班") ? "1V1班" : getClassTypesList()[0]);
    const optionsHtml = buildClassTypeOptionsHtml(defaultCls, allowLegacy);

    row.innerHTML = `
      <div class="sub-row-grid">
        <div class="st-autocomplete-wrap">
          <input type="text" class="form-control st-name-input" autocomplete="off" placeholder="輸入姓名第一個字篩選 *" value="${escapeHtml(data.name)}" />
          <div class="st-autocomplete-menu"></div>
        </div>
        <select class="form-control st-class-select">${optionsHtml}</select>
        <input type="text" class="form-control st-detail-input" placeholder="堂數進度 / 考核 (如 14-8 C.考核)" value="${escapeHtml(data.detail)}" />
        <button type="button" class="icon-remove-btn" title="移除此列">✕</button>
      </div>
    `;

    const nameInput = row.querySelector(".st-name-input");
    const acMenu = row.querySelector(".st-autocomplete-menu");
    const classSelect = row.querySelector(".st-class-select");

    const applyFoundStudent = (found) => {
      nameInput.value = found.name;
      if (found.classType) {
        classSelect.innerHTML = buildClassTypeOptionsHtml(found.classType, true);
        classSelect.value = found.classType;
      }
      if (found.details && !$("teachingExtraNote").value.trim()) {
        $("teachingExtraNote").value = found.details;
      }
    };

    attachStudentAutocomplete(nameInput, acMenu, applyFoundStudent);

    nameInput.addEventListener("change", () => {
      const found = getKnownStudentsList().find((s) => s.name === nameInput.value.trim());
      if (found) applyFoundStudent(found);
    });

    row.querySelector(".icon-remove-btn").addEventListener("click", () => {
      if (container.querySelectorAll(".teach-student-row").length > 1) {
        row.remove();
      } else {
        nameInput.value = "";
        row.querySelector(".st-detail-input").value = "";
      }
    });

    container.appendChild(row);
  }

  function addExamineeRow(data = { name: "", classType: "", examLevel: "", examMode: "定位", examExtra: "", examDetail: "" }, allowLegacy = false) {
    const container = $("examStudentsContainer");
    const row = document.createElement("div");
    row.className = "sub-row-item exam-student-row";
    const defaultCls = data.classType || (getClassTypesList().includes("1V1班") ? "1V1班" : getClassTypesList()[0]);
    const optionsHtml = buildClassTypeOptionsHtml(defaultCls, allowLegacy);

    // 若為舊資料僅有 examDetail，嘗試保留顯示於補充/自訂欄位
    let initLevel = (data.examLevel || "").trim();
    let initMode = normalizeExamModeLabel(data.examMode);
    let initExtra = (data.examExtra || "").trim();
    if (!initLevel && !initMode && !initExtra && data.examDetail) {
      const raw = String(data.examDetail).replace(/\n/g, " ").trim();
      if (raw.includes("姿態")) initMode = "姿態";
      else if (raw.includes("GPS") || raw.includes("定位")) initMode = "定位";
      else initMode = "不指定";
      initExtra = raw;
    }
    if (!initMode) initMode = "定位";

    const levels = getExamLevelsList();
    const hasInitInList = !initLevel || levels.includes(initLevel);
    const levelOptions = [
      `<option value="">報考級別...</option>`,
      ...levels.map((lv) => `<option value="${escapeHtml(lv)}" ${lv === initLevel ? "selected" : ""}>${escapeHtml(lv)}</option>`),
      !hasInitInList ? `<option value="${escapeHtml(initLevel)}" selected>${escapeHtml(initLevel)}</option>` : ""
    ].join("");

    const modeList = ["定位", "姿態", "定位+姿態", "不指定"];
    const modeOptions = modeList
      .map((m) => `<option value="${m}" ${m === initMode ? "selected" : ""}>${m}</option>`)
      .join("");

    row.innerHTML = `
      <div class="exam-row-grid">
        <div class="st-autocomplete-wrap">
          <input type="text" class="form-control ex-name-input" autocomplete="off" placeholder="輸入姓名第一個字篩選 *" value="${escapeHtml(data.name)}" />
          <div class="st-autocomplete-menu"></div>
        </div>
        <select class="form-control ex-class-select">${optionsHtml}</select>
        <select class="form-control ex-level-select">${levelOptions}</select>
        <select class="form-control ex-mode-select">${modeOptions}</select>
        <button type="button" class="icon-remove-btn" title="移除此列">✕</button>
      </div>
      <div style="margin-top:6px;">
        <input type="text" class="form-control ex-extra-input" style="font-size:0.84rem; min-height:34px; padding:5px 9px;" placeholder="補充備註或自訂級別 (選填，例如：補考 / G1.2.3)" value="${escapeHtml(initExtra)}" />
      </div>
    `;

    const nameInput = row.querySelector(".ex-name-input");
    const acMenu = row.querySelector(".st-autocomplete-menu");
    const classSelect = row.querySelector(".ex-class-select");
    const levelSelect = row.querySelector(".ex-level-select");
    const modeSelect = row.querySelector(".ex-mode-select");
    const extraInput = row.querySelector(".ex-extra-input");

    const applyFoundExaminee = (found) => {
      nameInput.value = found.name;
      if (found.classType) {
        classSelect.innerHTML = buildClassTypeOptionsHtml(found.classType, true);
        classSelect.value = found.classType;
      }

      // 連動學員名冊裡的「報考資訊」(examInfoNote / examLevel / examMode / examExtra)
      let matchedLevel = (found.examLevel || "").trim();
      let matchedMode = normalizeExamModeLabel(found.examMode);
      let matchedExtra = (found.examExtra || "").trim();
      const rawNote = (found.examInfoNote || "").trim();

      if (rawNote) {
        let rest = rawNote.replace(/\n/g, " ").trim();
        if (!matchedLevel) {
          const sortedLevels = [...getExamLevelsList()].sort((a, b) => b.length - a.length);
          for (const lv of sortedLevels) {
            if (lv && rest.includes(lv)) {
              matchedLevel = lv;
              rest = rest.replace(lv, "").trim();
              break;
            }
          }
        }
        if (!matchedMode) {
          if (rest.includes("定位+姿態")) {
            matchedMode = "定位+姿態";
            rest = rest.replace(/\(?\s*定位\+姿態\s*\)?/g, "").trim();
          } else if (rest.includes("姿態模式") || rest.includes("姿態")) {
            matchedMode = "姿態";
            rest = rest.replace(/\(?\s*姿態模式\s*\)?/g, "").replace(/\(?\s*姿態\s*\)?/g, "").trim();
          } else if (rest.includes("定位模式") || rest.includes("定位") || rest.includes("GPS")) {
            matchedMode = "定位";
            rest = rest.replace(/\(?\s*定位模式\s*\)?/g, "").replace(/\(?\s*定位\s*\)?/g, "").replace(/\(?\s*GPS\s*\)?/g, "").trim();
          }
        }
        if (!matchedExtra && rest) {
          matchedExtra = rest;
        }
      }

      if (matchedLevel) {
        const curLevels = getExamLevelsList();
        if (!curLevels.includes(matchedLevel)) {
          const opt = document.createElement("option");
          opt.value = matchedLevel;
          opt.textContent = matchedLevel;
          levelSelect.appendChild(opt);
        }
        levelSelect.value = matchedLevel;
      }
      if (matchedMode && ["定位", "姿態", "定位+姿態", "不指定"].includes(matchedMode)) {
        modeSelect.value = matchedMode;
      }
      if (matchedExtra) {
        extraInput.value = matchedExtra;
      }

      updateExamT3Preview();
      if (rawNote || matchedLevel || matchedExtra) {
        showToast(`⚡ 已連動帶入「${found.name}」的報考資訊！`);
      }
    };

    attachStudentAutocomplete(nameInput, acMenu, applyFoundExaminee);

    nameInput.addEventListener("change", () => {
      const known = getKnownStudentsList().find((s) => s.name === nameInput.value.trim());
      if (known) applyFoundExaminee(known);
      else updateExamT3Preview();
    });

    [nameInput, extraInput].forEach((el) => el.addEventListener("input", updateExamT3Preview));
    [classSelect, levelSelect, modeSelect].forEach((el) => el.addEventListener("change", updateExamT3Preview));

    row.querySelector(".icon-remove-btn").addEventListener("click", () => {
      if (container.querySelectorAll(".exam-student-row").length > 1) {
        row.remove();
      } else {
        nameInput.value = "";
        levelSelect.value = "";
        modeSelect.value = "定位";
        extraInput.value = "";
      }
      updateExamT3Preview();
    });

    container.appendChild(row);
    updateExamT3Preview();
  }

  function readExamineesFromForm() {
    const rows = Array.from(document.querySelectorAll("#examStudentsContainer .exam-student-row"));
    return rows
      .map((r) => {
        const name = r.querySelector(".ex-name-input").value.trim();
        const classType = r.querySelector(".ex-class-select").value;
        const examLevel = r.querySelector(".ex-level-select").value.trim();
        const examMode = r.querySelector(".ex-mode-select").value.trim();
        const examExtra = r.querySelector(".ex-extra-input").value.trim();
        const examDetail = formatExamineeDetailText({ examLevel, examMode, examExtra });
        return { name, classType, examLevel, examMode, examExtra, examDetail };
      })
      .filter((s) => s.name !== "");
  }

  function updateExamT3Preview() {
    const box = $("examT3PreviewContent");
    if (!box) return;
    const examinees = readExamineesFromForm();
    const previewTask = {
      startTime: $("inputStartTime").value || "",
      endTime: $("inputEndTime").value || "",
      examVenue: $("examVenue").value.trim(),
      coachName: $("examCoach").value.trim(),
      examinees: examinees.length > 0
        ? examinees
        : [{ name: "(尚未輸入考生)", classType: "1V1班", examLevel: "", examMode: "定位", examExtra: "" }]
    };
    const lines = formatExamLinesForT3(previewTask);
    box.innerHTML = lines.map((ln) => `<div>${escapeHtml(ln)}</div>`).join("");
  }

  function addOtherCustomFieldRow(data = { label: "", value: "" }) {
    const container = $("otherCustomFieldsContainer");
    const row = document.createElement("div");
    row.className = "sub-row-item other-custom-row";
    row.innerHTML = `
      <div style="display:grid; grid-template-columns: 1fr 1.4fr auto; gap:6px; align-items:center;">
        <input type="text" class="form-control oc-label" placeholder="欄位名 (如:地點)" value="${escapeHtml(data.label)}" />
        <input type="text" class="form-control oc-value" placeholder="內容" value="${escapeHtml(data.value)}" />
        <button type="button" class="icon-remove-btn" title="移除欄位">✕</button>
      </div>
    `;
    row.querySelector(".icon-remove-btn").addEventListener("click", () => row.remove());
    container.appendChild(row);
  }

  function loadLeaveMetaForDate(dateStr) {
    if (!dateStr) return;
    const meta = db.dayMeta[dateStr] || { isLeave: true, holidayName: "", leaveNotes: "" };
    $("chkIsLeave").checked = meta.isLeave !== undefined ? Boolean(meta.isLeave) : true;
    $("leaveHolidayName").value = meta.holidayName || "";
    $("leaveMemo").value = meta.leaveNotes || "";
  }

  function bindFormEvents() {
    $("dispatchForm").addEventListener("submit", (e) => e.preventDefault());
    $("dispatchForm").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        const tag = (e.target.tagName || "").toUpperCase();
        if (tag === "TEXTAREA" || e.target.type === "button") {
          return;
        }
        e.preventDefault();
        const focusables = Array.from(
          $("dispatchForm").querySelectorAll("input:not([type='hidden']):not([type='checkbox']):not(:disabled), select:not(:disabled), textarea:not(:disabled)")
        ).filter((el) => el.offsetParent !== null);
        const idx = focusables.indexOf(e.target);
        if (idx >= 0 && idx + 1 < focusables.length) {
          focusables[idx + 1].focus();
        }
      }
    });

    $("btnSubmitForm").addEventListener("click", handleSaveDispatchForm);
    if ($("btnToggleCatBtnColors") && $("catBtnColorPanel")) {
      $("btnToggleCatBtnColors").addEventListener("click", () => {
        $("catBtnColorPanel").classList.toggle("open");
      });
    }
    document.querySelectorAll("[data-cat-btn-color]").forEach((inp) => {
      const colorKey = inp.dataset.catBtnColor;
      let undoArmed = true;
      inp.addEventListener("input", () => {
        if (undoArmed) {
          pushUndoSnapshot("修改分類按鈕顏色");
          undoArmed = false;
        }
        if (!db.settings.colors) db.settings.colors = { ...DEFAULT_COLORS };
        db.settings.colors[colorKey] = inp.value;
        saveDatabase(db);
        applyThemeColors();
      });
      inp.addEventListener("change", () => {
        undoArmed = true;
      });
    });
    if ($("btnResetCatBtnColors")) {
      $("btnResetCatBtnColors").addEventListener("click", () => {
        pushUndoSnapshot("還原分類按鈕預設顏色");
        if (!db.settings.colors) db.settings.colors = { ...DEFAULT_COLORS };
        ["catBtnAerialBg", "catBtnTeachingBg", "catBtnExamBg", "catBtnOtherBg", "catBtnLeaveBg"].forEach((k) => {
          db.settings.colors[k] = DEFAULT_COLORS[k];
        });
        saveDatabase(db);
        applyThemeColors();
        showToast("↺ 已還原五大分類按鈕預設顏色！");
      });
    }
    $("btnQuickEditCatIcons").addEventListener("click", () => {
      switchTab("settings");
      setTimeout(() => {
        const card = $("catIconsCard");
        if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    });

    document.querySelectorAll(".cat-btn").forEach((btn) => {
      btn.addEventListener("click", () => setCategory(btn.dataset.cat));
    });

    $("inputDate").addEventListener("change", () => {
      updateDateWeekdayHint();
      if (currentCategory === "leave") {
        loadLeaveMetaForDate($("inputDate").value);
      }
      checkSameDayTrafficHint();
    });

    $("teachingAreaInput").addEventListener("change", (e) => applyTeachingAreaPreset(e.target.value));

    $("btnQuickEditClassTypes").addEventListener("click", () => {
      switchTab("settings");
      setTimeout(() => {
        const card = $("classTypesCard");
        if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    });
    $("btnAddTeachStudent").addEventListener("click", () => addTeachingStudentRow());
    $("btnAddExaminee").addEventListener("click", () => addExamineeRow());
    $("btnAddCustomField").addEventListener("click", () => addOtherCustomFieldRow());

    // 陪考欄位變更即時同步「表3預覽」
    ["inputStartTime", "inputEndTime", "examVenue", "examCoach"].forEach((id) => {
      const el = $(id);
      if (el) {
        el.addEventListener("input", updateExamT3Preview);
        el.addEventListener("change", updateExamT3Preview);
      }
    });

    // 教學表3色塊底色 (色塊1~5 視覺按鈕 + 點左邊色格直接改色 + 自選顏色)
    const tcBar = $("teachingColorPickerBar");
    if (tcBar) {
      tcBar.querySelectorAll("[data-tcard-color]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          if (e.target && e.target.classList.contains("tc-inline-color")) return;
          $("teachingCardColor").value = btn.dataset.tcardColor;
          $("chkUseCustomTaskColor").checked = false;
          $("customTaskColorWrap").style.display = "none";
          syncTeachingColorPickerUi(btn.dataset.tcardColor, "");
        });
      });

      tcBar.querySelectorAll("[data-tcard-edit-color]").forEach((inp) => {
        const updateBlockColor = (hex) => {
          const colorKey = inp.dataset.tcardEditColor;
          const parentBtn = inp.closest("[data-tcard-color]");
          if (!db.settings.colors) db.settings.colors = { ...DEFAULT_COLORS };
          db.settings.colors[colorKey] = hex;
          if (parentBtn) {
            $("teachingCardColor").value = parentBtn.dataset.tcardColor;
            $("chkUseCustomTaskColor").checked = false;
            $("customTaskColorWrap").style.display = "none";
          }
          saveDatabase(db);
          applyThemeColors();
          renderTable3();
        };
        inp.addEventListener("input", (e) => updateBlockColor(e.target.value));
        inp.addEventListener("change", (e) => {
          updateBlockColor(e.target.value);
          showToast("🎨 已更新色塊顏色並同步至表3！");
        });
      });
    }
    const tcCustomInp = $("teachingCustomColorPicker");
    if (tcCustomInp) {
      const applyTeachCustomColor = (hex) => {
        $("chkUseCustomTaskColor").checked = true;
        $("customTaskColorWrap").style.display = "inline-flex";
        $("inputCustomTaskBg").value = hex;
        $("inputCustomTaskFg").value = getContrastTextColor(hex);
        syncTeachingColorPickerUi(undefined, hex);
      };
      tcCustomInp.addEventListener("input", (e) => applyTeachCustomColor(e.target.value));
      tcCustomInp.addEventListener("change", (e) => applyTeachCustomColor(e.target.value));
    }

    $("chkHasTraffic").addEventListener("change", toggleTrafficBody);
    $("trafficDest").addEventListener("change", checkSameDayTrafficHint);

    document.querySelectorAll("#trafficRouteModeSwitch .rmode-btn").forEach((btn) => {
      btn.addEventListener("click", () => setTrafficRouteMode(btn.dataset.rmode));
    });

    $("btnAddTrafficStop").addEventListener("click", () => {
      const legs = readMultistopLegs("trafficStopsContainer");
      const lastTo = legs.length > 0 ? legs[legs.length - 1].to : (db.settings.defaultOrigin || "鹿港");
      addMultistopLegRow("trafficStopsContainer", { from: lastTo, to: "", km: "", kmNotCounted: false, autoLinked: true }, recalcTrafficMultistopTotal);
    });

    $("btnAddReturnOriginStop").addEventListener("click", () => {
      const legs = readMultistopLegs("trafficStopsContainer");
      const firstFrom = (legs.length > 0 && legs[0].from) ? legs[0].from : (db.settings.defaultOrigin || "鹿港");
      appendNextStopToContainer("trafficStopsContainer", firstFrom, recalcTrafficMultistopTotal);
    });

    $("chkTrafficKmNotCounted").addEventListener("change", (e) => {
      syncWorkKmNotCountedState(e.target.checked);
    });

    $("chkTrafficTimeNotCounted").addEventListener("change", (e) => {
      syncWorkTimeNotCountedState(e.target.checked);
    });

    const recalcTotalKm = () => {
      if ($("chkTrafficKmNotCounted").checked) return;
      const out = parseFloat($("trafficKmOut").value) || 0;
      const back = parseFloat($("trafficKmBack").value) || 0;
      $("trafficKmTotal").value = Math.round((out + back) * 100) / 100;
    };
    $("trafficKmOut").addEventListener("input", recalcTotalKm);
    $("trafficKmBack").addEventListener("input", recalcTotalKm);
    $("trafficDriveMin").addEventListener("input", updateDriveTimeHuman);

    $("chkUseCustomTaskColor").addEventListener("change", (e) => {
      $("customTaskColorWrap").style.display = e.target.checked ? "inline-flex" : "none";
      syncTeachingColorPickerUi(undefined, e.target.checked ? $("inputCustomTaskBg").value : "");
    });
    $("inputCustomTaskBg").addEventListener("input", (e) => {
      if ($("chkUseCustomTaskColor").checked) {
        syncTeachingColorPickerUi(undefined, e.target.value);
      }
    });

    $("btnBatchApplyLeaves").addEventListener("click", handleBatchApplyLeaves);
    $("btnResetForm").addEventListener("click", () => clearAllFormInputsCleanly(true));
    $("btnClearForm").addEventListener("click", () => clearAllFormInputsCleanly(true));

    document.querySelectorAll("#listFilterPills .filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        listFilter = pill.dataset.filter;
        document.querySelectorAll("#listFilterPills .filter-pill").forEach((p) =>
          p.classList.toggle("active", p === pill)
        );
        renderRecordsList();
      });
    });

    $("searchKeyword").addEventListener("input", (e) => {
      searchKeyword = (e.target.value || "").trim().toLowerCase();
      renderRecordsList();
    });

    $("btnToggleExpenseBox").addEventListener("click", () => {
      const box = $("otherExpenseManager");
      if (box) {
        box.scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(() => {
          if ($("expAmount")) $("expAmount").focus();
        }, 250);
      }
    });
    $("btnAddOtherExpense").addEventListener("click", handleAddOtherExpense);

    $("btnAddT1CustomRow").addEventListener("click", () => {
      openCellCustomModal("t1_new_row", "");
    });
  }

  function handleBatchApplyLeaves() {
    const checkedDays = Array.from(
      document.querySelectorAll("#batchLeaveWeekdays input[type='checkbox']:checked")
    ).map((cb) => Number(cb.value));

    if (checkedDays.length === 0) {
      showToast("請先勾選至少一個固定排休的星期幾");
      return;
    }

    const { year, month } = parseYearMonth(currentMonth);
    const daysInMonth = new Date(year, month, 0).getDate();
    let count = 0;

    pushUndoSnapshot("批次套用固定休假");

    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month - 1, d);
      if (checkedDays.includes(dt.getDay())) {
        const dateStr = `${currentMonth}-${String(d).padStart(2, "0")}`;
        const hasFieldWork = db.tasks.some(
          (t) => t.date === dateStr && (t.category === "aerial" || t.category === "teaching" || t.category === "exam")
        );
        if (!hasFieldWork) {
          db.dayMeta[dateStr] = {
            ...(db.dayMeta[dateStr] || { holidayName: "", leaveNotes: "" }),
            isLeave: true
          };
          count++;
        }
      }
    }

    saveDatabase(db);
    renderAll();
    showToast(`已自動標記本月 ${count} 天固定休假日！`);
  }

  function handleSaveDispatchForm() {
    const dateVal = $("inputDate").value;
    if (!dateVal) {
      showToast("請選擇日期");
      return;
    }

    if (currentCategory === "leave") {
      pushUndoSnapshot(`修改 ${dateVal} 休假`);
      const isLeave = $("chkIsLeave").checked;
      const holidayName = $("leaveHolidayName").value.trim();
      const leaveNotes = $("leaveMemo").value.trim();

      if (!isLeave && !holidayName && !leaveNotes) {
        delete db.dayMeta[dateVal];
      } else {
        db.dayMeta[dateVal] = { isLeave, holidayName, leaveNotes };
      }
      saveDatabase(db);
      $("leaveHolidayName").value = "";
      $("leaveMemo").value = "";
      if (!dateVal.startsWith(currentMonth)) {
        setGlobalMonth(dateVal.slice(0, 7), false);
      } else {
        renderAll();
      }
      updateDateWeekdayHint();
      showToast(`✅ 已儲存 ${dateVal} 休假與備註！`);
      return;
    }

    const editingId = $("editTaskId").value;
    const prevExisting = editingId ? db.tasks.find((x) => x.id === editingId) : null;
    const hasTraffic = $("chkHasTraffic").checked;
    const timeNotCounted = $("chkTrafficTimeNotCounted").checked;

    let routeData = {
      routeMode: trafficRouteMode,
      origin: $("trafficOrigin").value.trim() || db.settings.defaultOrigin || "鹿港",
      destination: $("trafficDest").value.trim(),
      stops: [],
      kmNotCounted: $("chkTrafficKmNotCounted").checked,
      kmOut: 0,
      kmBack: 0,
      kmTotal: 0
    };

    if (hasTraffic) {
      if (trafficRouteMode === "multistop") {
        const legs = readMultistopLegs("trafficStopsContainer");
        if (legs.length === 0) {
          showToast("請輸入多點連續行程的起迄站點");
          return;
        }
        const allLegsNc = legs.every((l) => l.kmNotCounted);
        routeData.stops = legs;
        routeData.origin = legs[0].from || db.settings.defaultOrigin || "鹿港";
        routeData.destination = legs.map((l) => l.to).filter(Boolean).join(" → ");
        routeData.kmNotCounted = allLegsNc;
        routeData.kmTotal = allLegsNc ? 0 : (parseFloat($("trafficMultiKmTotal").value) || 0);
      } else {
        if (!routeData.kmNotCounted) {
          routeData.kmOut = parseFloat($("trafficKmOut").value) || 0;
          routeData.kmBack = parseFloat($("trafficKmBack").value) || 0;
          routeData.kmTotal = parseFloat($("trafficKmTotal").value) || 0;
        }
      }
    }

    const baseRecord = {
      id: editingId || uid("task"),
      date: dateVal,
      category: currentCategory,
      startTime: $("inputStartTime").value || "",
      endTime: $("inputEndTime").value || "",
      hasTraffic,
      ...routeData,
      timeNotCounted,
      driveMinutes: timeNotCounted ? 0 : (parseInt($("trafficDriveMin").value, 10) || 0),
      etag: parseFloat($("trafficEtag").value) || 0,
      claimKm: routeData.kmNotCounted ? false : $("chkClaimKm").checked,
      hideBracketKm: routeData.kmNotCounted ? true : $("chkHideBracketKm").checked,
      trafficNote: $("trafficNote").value.trim(),
      trafficExtraNote: $("trafficExtraNote") ? $("trafficExtraNote").value.trim() : "",
      trafficNoteShowT1: false,
      customBg: $("chkUseCustomTaskColor").checked ? $("inputCustomTaskBg").value : "",
      customFg: $("chkUseCustomTaskColor").checked ? $("inputCustomTaskFg").value : "",
      // 從完整表單儲存時清空舊的 customT3Text，確保表3 100% 依最新表單類別與內容顯示
      customT3Text: ""
    };

    if (currentCategory === "aerial") {
      const projectName = $("aerialProjectName").value.trim();
      if (!projectName) {
        showToast("請輸入航拍案名 / 任務內容");
        $("aerialProjectName").focus();
        return;
      }
      const firstLine = projectName.split("\n")[0].trim();
      baseRecord.projectName = projectName;
      baseRecord.aerialExtraNote = $("aerialExtraNote") ? $("aerialExtraNote").value.trim() : "";
      baseRecord.showOnTable3 = $("chkAerialNoteShowT3") ? $("chkAerialNoteShowT3").checked : true;
      baseRecord.pilotMain = $("aerialPilotMain").value.trim();
      baseRecord.pilotSub = $("aerialPilotSub").value.trim();
      baseRecord.shortLocation = $("aerialShortLoc").value.trim() || firstLine.slice(0, 2);
    } else if (currentCategory === "teaching") {
      const area = $("teachingAreaInput").value.trim();
      if (!area) {
        showToast("請選擇或輸入教學區域 / 場地");
        $("teachingAreaInput").focus();
        return;
      }
      const rows = Array.from(document.querySelectorAll("#teachingStudentsContainer .teach-student-row"));
      const studentsList = rows
        .map((r) => ({
          name: r.querySelector(".st-name-input").value.trim(),
          classType: r.querySelector(".st-class-select").value,
          detail: r.querySelector(".st-detail-input").value.trim()
        }))
        .filter((s) => s.name !== "");

      if (studentsList.length === 0) {
        showToast("請至少輸入一位教學學員姓名");
        return;
      }
      baseRecord.teachingArea = area;
      baseRecord.table2Region = $("teachingTable2Region").value.trim() || area;
      baseRecord.cardColor = $("teachingCardColor").value || "blue";
      baseRecord.studentsList = studentsList;
      baseRecord.studentExtraNote = $("teachingExtraNote").value.trim();

      if ($("chkSaveStudentToDir").checked) {
        studentsList.forEach((st) => {
          const existing = db.students.find((x) => x.name === st.name);
          if (existing) {
            existing.classType = st.classType;
            existing.defaultArea = area;
            if (baseRecord.studentExtraNote) {
              existing.details = baseRecord.studentExtraNote;
            }
          } else {
            db.students.push({
              id: uid("st"),
              name: st.name,
              classType: st.classType,
              defaultArea: area,
              phone: "",
              details: baseRecord.studentExtraNote || st.detail || ""
            });
          }
        });
      }
    } else if (currentCategory === "exam") {
      const examinees = readExamineesFromForm();
      if (examinees.length === 0) {
        showToast("請至少輸入一位陪考學員姓名");
        return;
      }
      // 完全忠實保留使用者輸入的考場與教練 (若刻意清空就不強制塞回預設值)
      baseRecord.examVenue = $("examVenue").value.trim();
      baseRecord.coachName = $("examCoach").value.trim();
      baseRecord.examinees = examinees;

      // 自動將陪考學員與報考資訊雙向同步至學員名冊
      examinees.forEach((ex) => {
        const existing = db.students.find((x) => x.name === ex.name);
        if (existing) {
          existing.classType = ex.classType || existing.classType;
          if (ex.examLevel) existing.examLevel = ex.examLevel;
          if (ex.examMode) existing.examMode = ex.examMode;
          if (ex.examExtra) existing.examExtra = ex.examExtra;
          if (ex.examDetail && !existing.examInfoNote) {
            existing.examInfoNote = ex.examDetail;
          }
        } else {
          db.students.push({
            id: uid("st"),
            name: ex.name,
            classType: ex.classType || "1V1班",
            defaultArea: baseRecord.examVenue || "",
            phone: "",
            examLevel: ex.examLevel || "",
            examMode: ex.examMode || "",
            examExtra: ex.examExtra || "",
            examInfoNote: ex.examDetail || "",
            details: ""
          });
        }
      });
    } else if (currentCategory === "other") {
      const title = $("otherTitle").value.trim();
      if (!title) {
        showToast("請輸入其他類項目名稱");
        $("otherTitle").focus();
        return;
      }
      const customFields = Array.from(document.querySelectorAll("#otherCustomFieldsContainer .other-custom-row"))
        .map((r) => ({
          label: r.querySelector(".oc-label").value.trim(),
          value: r.querySelector(".oc-value").value.trim()
        }))
        .filter((f) => f.label || f.value);

      baseRecord.title = title;
      baseRecord.customFields = customFields;
      baseRecord.notes = $("otherNotes").value.trim();
      baseRecord.showOnTable2 = $("chkOtherShowT2").checked;
      baseRecord.table2Label = $("otherT2Label").value.trim() || title.split("\n")[0].slice(0, 2);
    }

    pushUndoSnapshot(editingId ? `修改 ${dateVal} 任務` : `新增 ${dateVal} 任務`);

    if (editingId) {
      const idx = db.tasks.findIndex((t) => t.id === editingId);
      if (idx !== -1) {
        db.tasks[idx] = baseRecord;
      } else {
        db.tasks.push(baseRecord);
      }
    } else {
      db.tasks.push(baseRecord);
    }

    saveDatabase(db);
    const targetMonth = dateVal.slice(0, 7);
    clearAllFormInputsCleanly(true);

    if (targetMonth !== currentMonth) {
      setGlobalMonth(targetMonth, false);
    } else {
      renderAll();
    }
    showToast(editingId ? "✅ 已儲存修改並清空表單！" : "✅ 已新增工作派遣並清空上一筆輸入！");
  }

  function startEditTask(taskId) {
    const t = db.tasks.find((x) => x.id === taskId);
    if (!t) return;

    switchTab("workbench");
    setMobileWorkbenchView("form");

    $("editTaskId").value = t.id;
    $("formCardTitle").textContent = "✏️ 編輯已登錄任務";
    $("btnSubmitForm").textContent = "💾 確認儲存修改";
    $("btnResetForm").style.display = "inline-flex";

    syncCategorySectionVisibility(t.category);
    $("inputDate").value = t.date;
    updateDateWeekdayHint();
    $("inputStartTime").value = t.startTime || "";
    $("inputEndTime").value = t.endTime || "";

    if (t.category === "aerial") {
      $("aerialProjectName").value = t.projectName || "";
      if ($("aerialExtraNote")) $("aerialExtraNote").value = t.aerialExtraNote || "";
      if ($("chkAerialNoteShowT3")) $("chkAerialNoteShowT3").checked = t.showOnTable3 !== false;
      $("aerialPilotMain").value = t.pilotMain || "";
      $("aerialPilotSub").value = t.pilotSub || "";
      $("aerialShortLoc").value = t.shortLocation || "";
    } else if (t.category === "teaching") {
      $("teachingAreaInput").value = t.teachingArea || "";
      $("teachingTable2Region").value = t.table2Region || t.teachingArea || "";
      $("teachingCardColor").value = t.cardColor || "blue";
      $("teachingStudentsContainer").innerHTML = "";
      (t.studentsList && t.studentsList.length > 0
        ? t.studentsList
        : [{ name: "", classType: getClassTypesList()[0] || "1V1班", detail: "" }]
      ).forEach((s) => addTeachingStudentRow(s, true));
      $("teachingExtraNote").value = t.studentExtraNote || "";
    } else if (t.category === "exam") {
      $("examVenue").value = t.examVenue !== undefined ? t.examVenue : (db.settings.defaultExamVenue || "弘光科技大學");
      $("examCoach").value = t.coachName !== undefined ? t.coachName : "";
      $("examStudentsContainer").innerHTML = "";
      (t.examinees && t.examinees.length > 0
        ? t.examinees
        : [{ name: "", classType: getClassTypesList()[0] || "1V1班", examLevel: "", examMode: "定位模式", examExtra: "" }]
      ).forEach((s) => addExamineeRow(s, true));
      updateExamT3Preview();
    } else if (t.category === "other") {
      $("otherTitle").value = t.title || "";
      $("otherCustomFieldsContainer").innerHTML = "";
      (t.customFields || []).forEach((f) => addOtherCustomFieldRow(f));
      $("otherNotes").value = t.notes || "";
      $("chkOtherShowT2").checked = Boolean(t.showOnTable2);
      $("otherT2Label").value = t.table2Label || "";
    }

    $("chkHasTraffic").checked = Boolean(t.hasTraffic);
    toggleTrafficBody();

    if (t.routeMode === "multistop" && Array.isArray(t.stops) && t.stops.length > 0) {
      setTrafficRouteMode("multistop");
      $("trafficStopsContainer").innerHTML = "";
      t.stops.forEach((leg) => addMultistopLegRow("trafficStopsContainer", leg, recalcTrafficMultistopTotal));
      $("trafficMultiKmTotal").value = t.kmTotal ?? 0;
    } else {
      setTrafficRouteMode("roundtrip");
      $("trafficOrigin").value = t.origin || "鹿港";
      $("trafficDest").value = t.destination || "";
      const kmNc = Boolean(t.kmNotCounted);
      $("chkTrafficKmNotCounted").checked = kmNc;
      syncWorkKmNotCountedState(kmNc);
      if (!kmNc) {
        $("trafficKmOut").value = t.kmOut ?? 0;
        $("trafficKmBack").value = t.kmBack ?? 0;
        $("trafficKmTotal").value = t.kmTotal ?? 0;
      }
    }

    const timeNc = Boolean(t.timeNotCounted);
    $("chkTrafficTimeNotCounted").checked = timeNc;
    syncWorkTimeNotCountedState(timeNc);
    if (!timeNc) {
      $("trafficDriveMin").value = t.driveMinutes ?? 0;
    }

    $("trafficEtag").value = t.etag ?? 0;
    $("trafficNote").value = t.trafficNote || "";
    if ($("trafficExtraNote")) $("trafficExtraNote").value = t.trafficExtraNote || "";
    $("chkClaimKm").checked = Boolean(t.claimKm);
    $("chkHideBracketKm").checked = Boolean(t.hideBracketKm);
    updateDriveTimeHuman();

    const hasCustomColor = Boolean(t.customBg);
    $("chkUseCustomTaskColor").checked = hasCustomColor;
    $("customTaskColorWrap").style.display = hasCustomColor ? "inline-flex" : "none";
    if (hasCustomColor) {
      $("inputCustomTaskBg").value = t.customBg;
      $("inputCustomTaskFg").value = t.customFg || "#ffffff";
    }
    syncTeachingColorPickerUi(t.cardColor || "blue", hasCustomColor ? t.customBg : "");

    checkSameDayTrafficHint();
    $("entryFormCard").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function deleteTask(taskId) {
    const t = db.tasks.find((x) => x.id === taskId);
    if (!t) return;
    if (!confirm(`確定要刪除 ${t.date} 的這筆任務紀錄嗎？`)) return;
    pushUndoSnapshot(`刪除 ${t.date} 任務`);
    db.tasks = db.tasks.filter((x) => x.id !== taskId);
    if ($("editTaskId").value === taskId) {
      clearAllFormInputsCleanly(true);
    }
    saveDatabase(db);
    renderAll();
    showToast("🗑️ 已刪除任務紀錄");
  }

  // ================= 表頭自訂修改 Modal =================
  function openHeaderEditModal(target) {
    $("headerEditTarget").value = target;
    const headers = db.settings.headers || DEFAULT_HEADERS;
    const mCustom = (headers.monthCustomTitles && headers.monthCustomTitles[currentMonth]) || {};

    if (target === "t1") {
      $("headerEditModalTitle").textContent = "✏️ 修改 表1 表頭與欄位名稱";
      $("headerEditCalBox").style.display = "none";
      $("headerEditT1Box").style.display = "block";
      $("inputT1TopTitle").value = (mCustom.t1 !== undefined ? mCustom.t1 : headers.t1TopTitle) || "";
      $("inputT1ColDate").value = headers.t1ColDate || "{民國年}年";
      $("inputT1ColEtag").value = headers.t1ColEtag || "eTag\n(9折後)";
      $("inputT1ColKm").value = headers.t1ColKm || "單日\n公里數";
      $("inputT1ColDesc").value = headers.t1ColDesc || "說明";
    } else {
      const label = target === "t2" ? "表2（簡明任務休假月曆）" : "表3（詳細任務管制月曆）";
      $("headerEditModalTitle").textContent = `✏️ 修改 ${label} 表頭標題`;
      $("headerEditCalBox").style.display = "block";
      $("headerEditT1Box").style.display = "none";
      $("inputMonthSpecificTitle").value = mCustom[target] || "";
      $("inputTemplateTitle").value =
        target === "t2"
          ? (headers.t2TitleTemplate || DEFAULT_HEADERS.t2TitleTemplate)
          : (headers.t3TitleTemplate || DEFAULT_HEADERS.t3TitleTemplate);
    }
    $("headerEditModal").classList.add("open");
  }

  function bindHeaderEditModal() {
    const close = () => $("headerEditModal").classList.remove("open");
    $("btnCloseHeaderModal").addEventListener("click", close);
    $("btnCancelHeaderModal").addEventListener("click", close);

    document.querySelectorAll("[data-open-header-edit]").forEach((btn) => {
      btn.addEventListener("click", () => openHeaderEditModal(btn.dataset.openHeaderEdit));
    });

    $("btnResetHeaderDefault").addEventListener("click", () => {
      pushUndoSnapshot("恢復預設表頭");
      const target = $("headerEditTarget").value;
      if (!db.settings.headers.monthCustomTitles) db.settings.headers.monthCustomTitles = {};
      if (db.settings.headers.monthCustomTitles[currentMonth]) {
        delete db.settings.headers.monthCustomTitles[currentMonth][target];
      }
      if (target === "t1") {
        db.settings.headers.t1TopTitle = "";
        db.settings.headers.t1ColDate = DEFAULT_HEADERS.t1ColDate;
        db.settings.headers.t1ColEtag = DEFAULT_HEADERS.t1ColEtag;
        db.settings.headers.t1ColKm = DEFAULT_HEADERS.t1ColKm;
        db.settings.headers.t1ColDesc = DEFAULT_HEADERS.t1ColDesc;
      } else if (target === "t2") {
        db.settings.headers.t2TitleTemplate = DEFAULT_HEADERS.t2TitleTemplate;
      } else {
        db.settings.headers.t3TitleTemplate = DEFAULT_HEADERS.t3TitleTemplate;
      }
      saveDatabase(db);
      close();
      renderAll();
      showToast("↺ 已恢復預設表頭！");
    });

    $("btnSaveHeaderModal").addEventListener("click", () => {
      pushUndoSnapshot("修改報表表頭");
      const target = $("headerEditTarget").value;
      if (!db.settings.headers) db.settings.headers = JSON.parse(JSON.stringify(DEFAULT_HEADERS));
      if (!db.settings.headers.monthCustomTitles) db.settings.headers.monthCustomTitles = {};
      if (!db.settings.headers.monthCustomTitles[currentMonth]) {
        db.settings.headers.monthCustomTitles[currentMonth] = {};
      }

      if (target === "t1") {
        const topVal = $("inputT1TopTitle").value.trim();
        db.settings.headers.t1TopTitle = topVal;
        db.settings.headers.monthCustomTitles[currentMonth].t1 = topVal;
        db.settings.headers.t1ColDate = $("inputT1ColDate").value.trim() || "{民國年}年";
        db.settings.headers.t1ColEtag = $("inputT1ColEtag").value.trim() || "eTag\n(9折後)";
        db.settings.headers.t1ColKm = $("inputT1ColKm").value.trim() || "單日\n公里數";
        db.settings.headers.t1ColDesc = $("inputT1ColDesc").value.trim() || "說明";
      } else {
        const mSpec = $("inputMonthSpecificTitle").value.trim();
        const tpl = $("inputTemplateTitle").value.trim();
        if (mSpec) {
          db.settings.headers.monthCustomTitles[currentMonth][target] = mSpec;
        } else {
          delete db.settings.headers.monthCustomTitles[currentMonth][target];
        }
        if (target === "t2" && tpl) {
          db.settings.headers.t2TitleTemplate = tpl;
        } else if (target === "t3" && tpl) {
          db.settings.headers.t3TitleTemplate = tpl;
        }
      }

      saveDatabase(db);
      close();
      renderAll();
      showToast("✅ 已更新表頭！");
    });
  }

  // ================= 報表顏色自訂 Modal (即時套用並自動存檔) =================
  function bindColorCustomModal() {
    const modal = $("colorCustomModal");
    const syncPickersFromDb = () => {
      const colors = { ...DEFAULT_COLORS, ...(db.settings.colors || {}) };
      modal.querySelectorAll("[data-color-key]").forEach((inp) => {
        const k = inp.dataset.colorKey;
        inp.value = colors[k] || DEFAULT_COLORS[k];
      });
    };

    const open = () => {
      syncPickersFromDb();
      modal.classList.add("open");
    };

    const closeAndCommit = () => {
      saveDatabase(db);
      applyThemeColors();
      renderAll();
      modal.classList.remove("open");
    };

    document.querySelectorAll("[data-open-color-modal]").forEach((btn) => {
      btn.addEventListener("click", open);
    });

    // 一鍵套用主題配色（保留使用者已自訂的五大分類按鈕顏色）
    modal.querySelectorAll("[data-theme-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pushUndoSnapshot("套用主題配色");
        const preset = THEME_PRESETS[btn.dataset.themePreset] || DEFAULT_COLORS;
        const curColors = (db.settings && db.settings.colors) || {};
        db.settings.colors = {
          ...DEFAULT_COLORS,
          ...preset,
          catBtnAerialBg: curColors.catBtnAerialBg || DEFAULT_COLORS.catBtnAerialBg,
          catBtnTeachingBg: curColors.catBtnTeachingBg || DEFAULT_COLORS.catBtnTeachingBg,
          catBtnExamBg: curColors.catBtnExamBg || DEFAULT_COLORS.catBtnExamBg,
          catBtnOtherBg: curColors.catBtnOtherBg || DEFAULT_COLORS.catBtnOtherBg,
          catBtnLeaveBg: curColors.catBtnLeaveBg || DEFAULT_COLORS.catBtnLeaveBg
        };
        syncPickersFromDb();
        saveDatabase(db);
        applyThemeColors();
        renderAll();
        showToast("🎨 已立即套用主題配色！");
      });
    });

    // 同時監聽 input 與 change，即選即存、即時重繪三張報表！
    const handlePickerUpdate = (inp) => {
      if (!db.settings.colors) db.settings.colors = { ...DEFAULT_COLORS };
      db.settings.colors[inp.dataset.colorKey] = inp.value;
      saveDatabase(db);
      applyThemeColors();
      renderTable1();
      renderTable2();
      renderTable3();
    };

    modal.querySelectorAll("[data-color-key]").forEach((inp) => {
      inp.addEventListener("input", () => handlePickerUpdate(inp));
      inp.addEventListener("change", () => handlePickerUpdate(inp));
    });

    $("btnCloseColorModal").addEventListener("click", closeAndCommit);
    $("btnSaveColorModal").addEventListener("click", () => {
      closeAndCommit();
      showToast("🎨 已儲存自訂報表配色！");
    });

    $("btnResetDefaultColors").addEventListener("click", () => {
      pushUndoSnapshot("還原預設配色");
      db.settings.colors = { ...DEFAULT_COLORS };
      syncPickersFromDb();
      saveDatabase(db);
      applyThemeColors();
      renderAll();
      showToast("↺ 已還原預設報表顏色！");
    });
  }

  // ================= 免打勾色票盤渲染小工具 =================
  function renderSwatchDots(containerId, palette, selectedHex, onSelect) {
    const box = $(containerId);
    if (!box) return;
    const normSel = (selectedHex || "").toLowerCase();
    box.innerHTML = palette
      .map((hex) => {
        const isSel = normSel === hex.toLowerCase();
        return `<button type="button" class="swatch-dot ${isSel ? "selected" : ""}" style="background:${hex};" data-hex="${hex}" title="${hex}"></button>`;
      })
      .join("");
    box.querySelectorAll(".swatch-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        onSelect(dot.dataset.hex);
      });
    });
  }

  // 取得表2單日預設自動產生的純文字行 (供點開編輯視窗時預填！)
  function getAutoTextLinesForT2(info) {
    const lines = [];
    if (info.examList.length > 0) lines.push("陪考");
    if (info.aerialList.length > 0) {
      const t0 = info.aerialList[0];
      const firstLine = (t0.projectName || "").split("\n")[0];
      lines.push(t0.shortLocation || firstLine.slice(0, 2) || "航拍");
    }
    info.regions.forEach((r) => lines.push(r.label));
    return lines;
  }

  // 取得表3單筆任務色塊預設自動顯示的多行文字 (供點開色塊編輯時預填！)
  function getAutoTextForT3Task(t) {
    if (t.category === "teaching") {
      const areaTag = t.teachingArea || "";
      const timeRange = `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`;
      const stLines = (t.studentsList || []).map((s) => `${s.name} ${s.detail || ""}`.trim());
      return [`${timeRange} ${areaTag}`.trim(), ...stLines].join("\n");
    }
    if (t.category === "exam") {
      return formatExamLinesForT3(t).join("\n");
    }
    if (t.category === "aerial") {
      const timeRange = `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`;
      const arr = [];
      if (timeRange) arr.push(timeRange);
      if (t.projectName) arr.push(t.projectName);
      if (t.pilotMain || t.pilotSub) arr.push(`主手:${t.pilotMain || "—"} | 副手:${t.pilotSub || "—"}`);
      return arr.join("\n");
    }
    const timeRange = t.startTime ? `${t.startTime}${t.endTime ? "~" + t.endTime : "~"}` : "";
    return [timeRange, t.title || ""].filter(Boolean).join("\n");
  }

  // 取得表1單趟行程預設純文字說明 (供點開表1單列編輯時預填！)
  function getAutoTextForT1Trips(trips) {
    return (trips || [])
      .map((t) => {
        if (t.routeMode === "multistop" && Array.isArray(t.stops) && t.stops.length > 0) {
          const chain = [t.stops[0].from || t.origin || "起點", ...t.stops.map((s) => s.to || "下一站")].join("——");
          const brs = t.stops
            .map((leg) => (t.hideBracketKm || leg.kmNotCounted || t.kmNotCounted ? "(...)" : `(${formatNum(leg.km)})`))
            .join(" —— ");
          return `${chain}\n${brs}${t.trafficNote ? "   " + t.trafficNote : ""}`;
        }
        const leftBr = t.hideBracketKm || t.kmNotCounted ? "(...)" : `(${formatNum(t.kmOut)})`;
        const rightBr = t.hideBracketKm || t.kmNotCounted ? "(...)" : `(${formatNum(t.kmBack)})`;
        const mid = t.trafficNote ? `   ${t.trafficNote}   ` : "          ";
        return `${t.origin}——${t.destination}——${t.origin}\n${leftBr}${mid}${rightBr}`;
      })
      .join("\n");
  }

  // ================= 表1~表3 內容與顏色直覺編輯 Modal =================
  function openCellCustomModal(modeKey, itemKey) {
    $("cellCustomTable").value = modeKey;
    $("cellCustomKey").value = itemKey;

    $("cellEditT1Box").style.display = (modeKey === "t1_row" || modeKey === "t1_new_row") ? "block" : "none";
    $("cellEditT1FooterBox").style.display = modeKey === "t1_footer" ? "block" : "none";
    $("cellEditT2Box").style.display = modeKey === "t2" ? "block" : "none";
    $("cellEditT3Box").style.display = modeKey === "t3_cell" ? "block" : "none";
    $("cellEditT3TaskBox").style.display = modeKey === "t3_task" ? "block" : "none";
    if ($("cellEditT4Box")) $("cellEditT4Box").style.display = modeKey === "t4_row" ? "block" : "none";

    if (!db.tableOverrides) {
      db.tableOverrides = { t1Rows: {}, t1CustomRows: [], t1Footers: {}, t2Cells: {}, t3Cells: {}, t4Rows: {} };
    }
    if (!db.tableOverrides.t4Rows) db.tableOverrides.t4Rows = {};
    if (!Array.isArray(db.tableOverrides.t1CustomRows)) {
      db.tableOverrides.t1CustomRows = [];
    }

    modalState = {
      autoTextSnapshot: "",
      autoAmText: "",
      autoPmText: "",
      activeBg: "",
      activeFg: "",
      dateBg: "",
      dateFg: "",
      amBg: "",
      amFg: "",
      pmBg: "",
      pmFg: "",
      extraBg: "#ffffff"
    };

    // [A] 表2 單格三區塊（日期 / 上午 / 下午）編輯
    if (modeKey === "t2") {
      const meta = db.dayMeta[itemKey] || {};
      const ov = db.tableOverrides.t2Cells[itemKey] || {};
      const dayTasks = getMonthTasks(currentMonth).filter((t) => t.date === itemKey);
      const autoSlot = getTable2DaySlots(dayTasks, meta, {});

      modalState.autoAmText = autoSlot.amText || "";
      modalState.autoPmText = autoSlot.pmText || "";
      modalState.activeBg = ov.customBg || "";
      modalState.activeFg = ov.customFg || "";
      modalState.dateBg = ov.dateBg || "";
      modalState.dateFg = ov.dateFg || "";
      modalState.amBg = ov.amBg || "";
      modalState.amFg = ov.amFg || "";
      modalState.pmBg = ov.pmBg || "";
      modalState.pmFg = ov.pmFg || "";

      // 向下相容舊版 customText
      let curAmText = ov.hasCustomSlots ? (ov.amText || "") : autoSlot.amText;
      let curPmText = ov.hasCustomSlots ? (ov.pmText || "") : autoSlot.pmText;
      if (!ov.hasCustomSlots && (ov.hasCustomText || (ov.customText && ov.customText.trim()))) {
        const legacyLines = String(ov.customText || "").split("\n");
        curAmText = legacyLines[0] || "";
        curPmText = legacyLines.slice(1).join(" ") || "";
      }

      $("cellCustomModalTitle").textContent = `📅 表2：${itemKey} 日期/上午/下午區塊與顏色自訂`;
      $("btnT2QuickToggleLeave").textContent = meta.isLeave ? "🌿 取消休假 (目前為休假)" : "🌿 設為休假日";
      $("inputT2AmText").value = curAmText;
      $("inputT2PmText").value = curPmText;

      const syncT2ColorUi = () => {
        // 第1格：日期底色與字色
        $("inputT2DateBg").value = modalState.dateBg || db.settings.colors.calWorkBg || "#f7d0b3";
        $("badgeT2DateBgState").textContent = modalState.dateBg ? modalState.dateBg : "跟隨整格";
        $("badgeT2DateBgState").style.color = modalState.dateBg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT2DateBg", BG_SWATCH_PALETTE.slice(0, 8), modalState.dateBg, (hex) => {
          modalState.dateBg = hex;
          syncT2ColorUi();
        });
        $("inputT2DateFg").value = modalState.dateFg || "#111827";
        $("badgeT2DateFgState").textContent = modalState.dateFg ? modalState.dateFg : "自動";
        $("badgeT2DateFgState").style.color = modalState.dateFg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT2DateFg", FG_SWATCH_PALETTE, modalState.dateFg, (hex) => {
          modalState.dateFg = hex;
          syncT2ColorUi();
        });

        // 第2格：上午底色與字色
        $("inputT2AmBg").value = modalState.amBg || db.settings.colors.calExamBg || "#7030a0";
        $("badgeT2AmBgState").textContent = modalState.amBg ? modalState.amBg : "跟隨整格";
        $("badgeT2AmBgState").style.color = modalState.amBg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT2AmBg", BG_SWATCH_PALETTE.slice(0, 8), modalState.amBg, (hex) => {
          modalState.amBg = hex;
          syncT2ColorUi();
        });
        $("inputT2AmFg").value = modalState.amFg || "#111827";
        $("badgeT2AmFgState").textContent = modalState.amFg ? modalState.amFg : "自動";
        $("badgeT2AmFgState").style.color = modalState.amFg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT2AmFg", FG_SWATCH_PALETTE, modalState.amFg, (hex) => {
          modalState.amFg = hex;
          syncT2ColorUi();
        });

        // 第3格：下午底色與字色
        $("inputT2PmBg").value = modalState.pmBg || db.settings.colors.calWorkBg || "#f7d0b3";
        $("badgeT2PmBgState").textContent = modalState.pmBg ? modalState.pmBg : "跟隨整格";
        $("badgeT2PmBgState").style.color = modalState.pmBg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT2PmBg", BG_SWATCH_PALETTE.slice(0, 8), modalState.pmBg, (hex) => {
          modalState.pmBg = hex;
          syncT2ColorUi();
        });
        $("inputT2PmFg").value = modalState.pmFg || "#111827";
        $("badgeT2PmFgState").textContent = modalState.pmFg ? modalState.pmFg : "自動";
        $("badgeT2PmFgState").style.color = modalState.pmFg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT2PmFg", FG_SWATCH_PALETTE, modalState.pmFg, (hex) => {
          modalState.pmFg = hex;
          syncT2ColorUi();
        });

        // 整格基礎底色與預設字色
        $("inputT2CellBg").value = modalState.activeBg || db.settings.colors.calLeaveBg || "#c6dfb8";
        $("badgeT2BgState").textContent = modalState.activeBg ? modalState.activeBg : "系統預設";
        $("badgeT2BgState").style.color = modalState.activeBg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT2Bg", BG_SWATCH_PALETTE.slice(0, 8), modalState.activeBg, (hex) => {
          modalState.activeBg = hex;
          if (!modalState.activeFg) modalState.activeFg = getContrastTextColor(hex);
          syncT2ColorUi();
        });

        $("inputT2CellFg").value = modalState.activeFg || "#111827";
        $("badgeT2FgState").textContent = modalState.activeFg ? modalState.activeFg : "系統預設";
        $("badgeT2FgState").style.color = modalState.activeFg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT2Fg", FG_SWATCH_PALETTE, modalState.activeFg, (hex) => {
          modalState.activeFg = hex;
          syncT2ColorUi();
        });
      };
      syncT2ColorUi();
      $("inputT2DateBg").oninput = (e) => { modalState.dateBg = e.target.value; syncT2ColorUi(); };
      $("btnClearT2DateBg").onclick = () => { modalState.dateBg = ""; syncT2ColorUi(); };
      $("inputT2DateFg").oninput = (e) => { modalState.dateFg = e.target.value; syncT2ColorUi(); };
      $("btnClearT2DateFg").onclick = () => { modalState.dateFg = ""; syncT2ColorUi(); };
      $("inputT2AmBg").oninput = (e) => { modalState.amBg = e.target.value; syncT2ColorUi(); };
      $("btnClearT2AmBg").onclick = () => { modalState.amBg = ""; syncT2ColorUi(); };
      $("inputT2AmFg").oninput = (e) => { modalState.amFg = e.target.value; syncT2ColorUi(); };
      $("btnClearT2AmFg").onclick = () => { modalState.amFg = ""; syncT2ColorUi(); };
      $("inputT2PmBg").oninput = (e) => { modalState.pmBg = e.target.value; syncT2ColorUi(); };
      $("btnClearT2PmBg").onclick = () => { modalState.pmBg = ""; syncT2ColorUi(); };
      $("inputT2PmFg").oninput = (e) => { modalState.pmFg = e.target.value; syncT2ColorUi(); };
      $("btnClearT2PmFg").onclick = () => { modalState.pmFg = ""; syncT2ColorUi(); };
      $("inputT2CellBg").oninput = (e) => { modalState.activeBg = e.target.value; syncT2ColorUi(); };
      $("inputT2CellFg").oninput = (e) => { modalState.activeFg = e.target.value; syncT2ColorUi(); };
      $("btnClearT2Bg").onclick = () => { modalState.activeBg = ""; syncT2ColorUi(); };
      $("btnClearT2Fg").onclick = () => { modalState.activeFg = ""; syncT2ColorUi(); };
    }

    // [B] 表3 整日格子編輯
    else if (modeKey === "t3_cell") {
      const meta = db.dayMeta[itemKey] || {};
      const ov = db.tableOverrides.t3Cells[itemKey] || {};
      const dayTasksCount = db.tasks.filter((t) => t.date === itemKey).length;
      modalState.activeBg = ov.customBg || "";
      modalState.extraBg = ov.extraCellBg || "#ffffff";

      $("cellCustomModalTitle").textContent = `🗓️ 表3：${itemKey} 單格底色、複製與內容`;
      $("btnT3QuickToggleLeave").textContent = meta.isLeave ? "🌿 取消休假" : "🌿 設為休假";
      $("btnT3CellCopyDay").textContent = dayTasksCount > 0 ? `📋 複製整日 (${dayTasksCount}筆)` : "📋 複製整日 (無任務)";
      $("btnT3CellCopyDay").disabled = dayTasksCount === 0;
      $("btnT3CellCopyDay").onclick = () => {
        if (dayTasksCount === 0) return;
        $("cellCustomModal").classList.remove("open");
        openCopyDayModal(itemKey);
      };
      $("inputT3Holiday").value = meta.holidayName || "";
      $("inputT3LeaveNotes").value = meta.leaveNotes || "";
      $("inputT3ExtraText").value = ov.extraCellText || "";

      const syncT3CellUi = () => {
        $("inputT3CellBg").value = modalState.activeBg || db.settings.colors.calWorkBg || "#f7d0b3";
        $("badgeT3BgState").textContent = modalState.activeBg ? `已選底色 ${modalState.activeBg}` : "使用系統預設底色";
        $("badgeT3BgState").style.color = modalState.activeBg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT3Bg", BG_SWATCH_PALETTE, modalState.activeBg, (hex) => {
          modalState.activeBg = hex;
          syncT3CellUi();
        });

        $("inputT3ExtraBg").value = modalState.extraBg || "#ffffff";
        renderSwatchDots("swatchesT3ExtraBg", BG_SWATCH_PALETTE.slice(0, 8), modalState.extraBg, (hex) => {
          modalState.extraBg = hex;
          syncT3CellUi();
        });
      };
      syncT3CellUi();
      $("inputT3CellBg").oninput = (e) => { modalState.activeBg = e.target.value; syncT3CellUi(); };
      $("inputT3ExtraBg").oninput = (e) => { modalState.extraBg = e.target.value; syncT3CellUi(); };
      $("btnClearT3Bg").onclick = () => { modalState.activeBg = ""; syncT3CellUi(); };
    }

    // [C] 表3 單一任務色塊原地改字與改色
    else if (modeKey === "t3_task") {
      const t = db.tasks.find((x) => x.id === itemKey);
      if (!t) return;
      const autoText = getAutoTextForT3Task(t);
      modalState.autoTextSnapshot = autoText;
      modalState.activeBg = t.customBg || "";
      modalState.activeFg = t.customFg || "";

      $("cellCustomModalTitle").textContent = `🎨 表3 色塊內容與顏色：${t.date}`;
      $("inputT3TaskCustomText").value = (t.customT3Text !== undefined && t.customT3Text !== "") ? t.customT3Text : autoText;

      const syncT3TaskUi = () => {
        $("inputT3TaskBg").value = modalState.activeBg || "#d9edf7";
        $("badgeT3TaskBgState").textContent = modalState.activeBg ? `已選色塊底色 ${modalState.activeBg}` : "使用類別預設色";
        $("badgeT3TaskBgState").style.color = modalState.activeBg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT3TaskBg", BG_SWATCH_PALETTE, modalState.activeBg, (hex) => {
          modalState.activeBg = hex;
          modalState.activeFg = getContrastTextColor(hex);
          syncT3TaskUi();
        });

        $("inputT3TaskFg").value = modalState.activeFg || "#0f172a";
        renderSwatchDots("swatchesT3TaskFg", FG_SWATCH_PALETTE, modalState.activeFg, (hex) => {
          modalState.activeFg = hex;
          syncT3TaskUi();
        });
      };
      syncT3TaskUi();
      $("inputT3TaskBg").oninput = (e) => {
        modalState.activeBg = e.target.value;
        modalState.activeFg = getContrastTextColor(e.target.value);
        syncT3TaskUi();
      };
      $("inputT3TaskFg").oninput = (e) => { modalState.activeFg = e.target.value; syncT3TaskUi(); };
      $("btnClearT3TaskBg").onclick = () => { modalState.activeBg = ""; modalState.activeFg = ""; syncT3TaskUi(); };

      $("btnT3TaskCopy").onclick = () => {
        $("cellCustomModal").classList.remove("open");
        openCopyModal(t.id);
      };
      $("btnT3TaskOpenFullForm").onclick = () => {
        $("cellCustomModal").classList.remove("open");
        startEditTask(t.id);
      };
      $("btnT3TaskDelete").onclick = () => {
        $("cellCustomModal").classList.remove("open");
        deleteTask(t.id);
      };
    }

    // [D] 表1 單列編輯 或 手動新增列
    else if (modeKey === "t1_row" || modeKey === "t1_new_row") {
      if (modeKey === "t1_new_row") {
        $("cellCustomModalTitle").textContent = `➕ 手動新增 表1 交通資料列`;
        $("inputT1RowDateLabel").value = formatDateSlashWithWeekday(`${currentMonth}-01`);
        $("inputT1RowEtag").value = "—";
        $("inputT1RowKm").value = "60";
        $("inputT1RowDesc").value = `${db.settings.defaultOrigin || "鹿港"}——目的地——${db.settings.defaultOrigin || "鹿港"}\n(30)          (30)`;
        modalState.activeBg = "";
        $("wrapDeleteT1CustomRow").style.display = "none";
      } else {
        const { rowsData } = buildTable1RowsAndSummary(currentMonth);
        const targetRow = rowsData.find((r) => r.rowKey === itemKey);
        $("cellCustomModalTitle").textContent = `🚗 表1 單列內容與顏色自訂`;
        $("inputT1RowDateLabel").value = targetRow ? targetRow.dateLabel : formatDateSlashWithWeekday(itemKey);
        $("inputT1RowEtag").value = targetRow ? targetRow.etagDisplay : "—";
        $("inputT1RowKm").value = targetRow ? targetRow.kmDisplay : "—";
        const autoDesc = targetRow && !targetRow.isCustomRow ? getAutoTextForT1Trips(targetRow.trips) : "";
        modalState.autoTextSnapshot = autoDesc;
        $("inputT1RowDesc").value = targetRow ? (targetRow.customDescText || autoDesc) : "";
        modalState.activeBg = (targetRow && targetRow.rowBg) || "";

        const isCustom = Boolean(targetRow && targetRow.isCustomRow);
        $("wrapDeleteT1CustomRow").style.display = isCustom ? "block" : "none";
        $("btnDeleteT1CustomRow").onclick = () => {
          pushUndoSnapshot("刪除表1自訂列");
          db.tableOverrides.t1CustomRows = (db.tableOverrides.t1CustomRows || []).filter((x) => x.id !== itemKey);
          saveDatabase(db);
          $("cellCustomModal").classList.remove("open");
          renderAll();
          showToast("🗑️ 已刪除此筆自訂列");
        };
      }

      const syncT1RowUi = () => {
        $("inputT1RowBg").value = modalState.activeBg || "#ffffff";
        $("badgeT1RowBgState").textContent = modalState.activeBg ? `已選底色 ${modalState.activeBg}` : "預設白底";
        $("badgeT1RowBgState").style.color = modalState.activeBg ? "#0f62fe" : "#475569";
        renderSwatchDots("swatchesT1RowBg", BG_SWATCH_PALETTE, modalState.activeBg, (hex) => {
          modalState.activeBg = hex;
          syncT1RowUi();
        });
      };
      syncT1RowUi();
      $("inputT1RowBg").oninput = (e) => { modalState.activeBg = e.target.value; syncT1RowUi(); };
      $("btnClearT1RowBg").onclick = () => { modalState.activeBg = ""; syncT1RowUi(); };
    }

    // [E] 表1 底部結算文字與總額覆寫
    else if (modeKey === "t1_footer") {
      const fOv = (db.tableOverrides.t1Footers && db.tableOverrides.t1Footers[currentMonth]) || {};
      $("cellCustomModalTitle").textContent = `🚗 表1 底部結算數字與文字自訂`;
      $("inputT1SumEtagOverride").value = fOv.sumEtagOverride || "";
      $("inputT1SumKmOverride").value = fOv.sumKmOverride || "";
      $("inputT1GrandOverride").value = fOv.grandOverride || "";
      $("inputT1FormulaOverride").value = fOv.formulaOverride || "";
      $("inputT1ExtraFooter").value = fOv.extraFooterNote || "";
    }

    // [F] 表4 單日執勤內容編輯（按 Enter 換行）
    else if (modeKey === "t4_row") {
      const data = buildTable4Data(currentMonth);
      let foundRow = null;
      data.weekGroups.forEach((wg) => {
        wg.rows.forEach((r) => {
          if (r.dateStr === itemKey) foundRow = r;
        });
      });
      const autoText = foundRow ? foundRow.autoDescText : "";
      const curOverride = (db.tableOverrides && db.tableOverrides.t4Rows && db.tableOverrides.t4Rows[itemKey]) || "";
      modalState.autoTextSnapshot = autoText;
      $("cellCustomModalTitle").textContent = `⏱️ 表4：${formatDateSlashWithWeekday(itemKey)} 執勤內容編輯`;
      $("inputT4RowDesc").value = curOverride || autoText;
    }

    $("cellCustomModal").classList.add("open");
  }

  function bindCellCustomModal() {
    const close = () => $("cellCustomModal").classList.remove("open");
    $("btnCloseCellModal").addEventListener("click", close);
    $("btnCancelCellModal").addEventListener("click", close);

    const jumpToAddForDate = () => {
      const dStr = $("cellCustomKey").value;
      close();
      switchTab("workbench");
      setMobileWorkbenchView("form");
      clearAllFormInputsCleanly(false);
      $("inputDate").value = dStr;
      updateDateWeekdayHint();
      showToast(`已選取 ${dStr}，可直接在表單新增任務`);
    };

    $("btnT2JumpAddTask").addEventListener("click", jumpToAddForDate);
    $("btnT3JumpAddTask").addEventListener("click", jumpToAddForDate);

    const quickToggleLeave = () => {
      const dStr = $("cellCustomKey").value;
      pushUndoSnapshot(`切換 ${dStr} 休假狀態`);
      const cur = db.dayMeta[dStr] || { isLeave: false, holidayName: "", leaveNotes: "" };
      cur.isLeave = !cur.isLeave;
      db.dayMeta[dStr] = cur;
      saveDatabase(db);
      close();
      renderAll();
      showToast(`${dStr} 已切換為「${cur.isLeave ? "🌿 休假日" : "一般/出勤日"}」`);
    };

    $("btnT2QuickToggleLeave").addEventListener("click", quickToggleLeave);
    $("btnT3QuickToggleLeave").addEventListener("click", quickToggleLeave);

    $("btnResetCellOverride").addEventListener("click", () => {
      pushUndoSnapshot("恢復單格預設內容與顏色");
      const modeKey = $("cellCustomTable").value;
      const itemKey = $("cellCustomKey").value;
      if (modeKey === "t2" && db.tableOverrides.t2Cells) {
        delete db.tableOverrides.t2Cells[itemKey];
      } else if (modeKey === "t3_cell" && db.tableOverrides.t3Cells) {
        delete db.tableOverrides.t3Cells[itemKey];
      } else if (modeKey === "t3_task") {
        const t = db.tasks.find((x) => x.id === itemKey);
        if (t) {
          t.customT3Text = "";
          t.customBg = "";
          t.customFg = "";
        }
      } else if (modeKey === "t1_row" && db.tableOverrides.t1Rows) {
        delete db.tableOverrides.t1Rows[itemKey];
      } else if (modeKey === "t1_footer" && db.tableOverrides.t1Footers) {
        delete db.tableOverrides.t1Footers[currentMonth];
      } else if (modeKey === "t4_row" && db.tableOverrides.t4Rows) {
        delete db.tableOverrides.t4Rows[itemKey];
      }
      saveDatabase(db);
      close();
      renderAll();
      showToast("↺ 已恢復系統自動產生的內容與預設顏色！");
    });

    $("btnSaveCellModal").addEventListener("click", () => {
      pushUndoSnapshot("自訂表格內容與顏色");
      const modeKey = $("cellCustomTable").value;
      const itemKey = $("cellCustomKey").value;

      if (modeKey === "t2") {
        const amText = $("inputT2AmText").value.trim();
        const pmText = $("inputT2PmText").value.trim();
        const slotsChanged = amText !== modalState.autoAmText.trim() || pmText !== modalState.autoPmText.trim();
        const prevOv = db.tableOverrides.t2Cells[itemKey] || {};
        const keepCustomSlots = slotsChanged || Boolean(prevOv.hasCustomSlots);

        const hasAnyT2Override = keepCustomSlots || modalState.activeBg || modalState.activeFg
          || modalState.dateBg || modalState.dateFg
          || modalState.amBg || modalState.amFg
          || modalState.pmBg || modalState.pmFg;
        if (!hasAnyT2Override) {
          delete db.tableOverrides.t2Cells[itemKey];
        } else {
          db.tableOverrides.t2Cells[itemKey] = {
            hasCustomSlots: keepCustomSlots,
            amText: keepCustomSlots ? amText : "",
            pmText: keepCustomSlots ? pmText : "",
            dateBg: modalState.dateBg,
            dateFg: modalState.dateFg,
            amBg: modalState.amBg,
            amFg: modalState.amFg,
            pmBg: modalState.pmBg,
            pmFg: modalState.pmFg,
            customBg: modalState.activeBg,
            customFg: modalState.activeFg
          };
        }
      } else if (modeKey === "t3_cell") {
        const curMeta = db.dayMeta[itemKey] || { isLeave: false };
        curMeta.holidayName = $("inputT3Holiday").value.trim();
        curMeta.leaveNotes = $("inputT3LeaveNotes").value.trim();
        db.dayMeta[itemKey] = curMeta;

        const extraCellText = $("inputT3ExtraText").value.trim();
        if (!modalState.activeBg && !extraCellText) {
          delete db.tableOverrides.t3Cells[itemKey];
        } else {
          db.tableOverrides.t3Cells[itemKey] = {
            customBg: modalState.activeBg,
            extraCellText,
            extraCellBg: modalState.extraBg || "#ffffff"
          };
        }
      } else if (modeKey === "t3_task") {
        const t = db.tasks.find((x) => x.id === itemKey);
        if (t) {
          const textVal = $("inputT3TaskCustomText").value.trim();
          t.customT3Text = (textVal !== modalState.autoTextSnapshot.trim()) ? textVal : "";
          t.customBg = modalState.activeBg;
          t.customFg = modalState.activeFg;
        }
      } else if (modeKey === "t1_new_row") {
        db.tableOverrides.t1CustomRows.push({
          id: uid("t1row"),
          yearMonth: currentMonth,
          dateLabel: $("inputT1RowDateLabel").value.trim() || formatDateSlashWithWeekday(`${currentMonth}-01`),
          etagText: $("inputT1RowEtag").value.trim() || "—",
          kmText: $("inputT1RowKm").value.trim() || "—",
          descText: $("inputT1RowDesc").value.trim(),
          rowBg: modalState.activeBg
        });
      } else if (modeKey === "t1_row") {
        const customHit = (db.tableOverrides.t1CustomRows || []).find((x) => x.id === itemKey);
        if (customHit) {
          customHit.dateLabel = $("inputT1RowDateLabel").value.trim();
          customHit.etagText = $("inputT1RowEtag").value.trim();
          customHit.kmText = $("inputT1RowKm").value.trim();
          customHit.descText = $("inputT1RowDesc").value.trim();
          customHit.rowBg = modalState.activeBg;
        } else {
          const dateText = $("inputT1RowDateLabel").value.trim();
          const etagText = $("inputT1RowEtag").value.trim();
          const kmText = $("inputT1RowKm").value.trim();
          const descVal = $("inputT1RowDesc").value.trim();
          const descText = (descVal !== modalState.autoTextSnapshot.trim()) ? descVal : "";
          db.tableOverrides.t1Rows[itemKey] = {
            dateText,
            etagText,
            kmText,
            descText,
            rowBg: modalState.activeBg
          };
        }
      } else if (modeKey === "t1_footer") {
        db.tableOverrides.t1Footers[currentMonth] = {
          sumEtagOverride: $("inputT1SumEtagOverride").value.trim(),
          sumKmOverride: $("inputT1SumKmOverride").value.trim(),
          grandOverride: $("inputT1GrandOverride").value.trim(),
          formulaOverride: $("inputT1FormulaOverride").value.trim(),
          extraFooterNote: $("inputT1ExtraFooter").value.trim()
        };
      } else if (modeKey === "t4_row") {
        if (!db.tableOverrides.t4Rows) db.tableOverrides.t4Rows = {};
        const descVal = $("inputT4RowDesc").value.trim();
        if (!descVal || descVal === modalState.autoTextSnapshot.trim()) {
          delete db.tableOverrides.t4Rows[itemKey];
        } else {
          db.tableOverrides.t4Rows[itemKey] = descVal;
        }
      }

      saveDatabase(db);
      close();
      renderAll();
      showToast("✅ 已立即套用自訂內容與顏色！");
    });
  }

  // ================= 複製與圖片預覽 Modal (支援單筆任務複製 & 表3整日任務複製) =================
  function bindCopyModalEvents() {
    const close = () => {
      $("copyModal").classList.remove("open");
      copySourceTaskId = null;
      copySourceDate = null;
    };
    $("btnCloseCopyModal").addEventListener("click", close);
    $("btnCancelCopy").addEventListener("click", close);
    $("btnConfirmCopy").addEventListener("click", () => {
      const targetDate = $("copyTargetDate").value;
      if (!targetDate) {
        showToast("請選擇目標日期");
        return;
      }

      if (copySourceDate) {
        const dayTasks = db.tasks.filter((t) => t.date === copySourceDate);
        if (dayTasks.length === 0) {
          close();
          return;
        }
        pushUndoSnapshot(`複製 ${copySourceDate} 整日任務至 ${targetDate}`);
        dayTasks.forEach((src) => {
          const cloned = JSON.parse(JSON.stringify(src));
          cloned.id = uid("task");
          cloned.date = targetDate;
          cloned.customT3Text = "";
          if (
            cloned.hasTraffic &&
            cloned.routeMode !== "multistop" &&
            db.tasks.some((t) => t.date === targetDate && t.hasTraffic && t.destination === cloned.destination)
          ) {
            cloned.hasTraffic = false;
          }
          db.tasks.push(cloned);
        });
        saveDatabase(db);
        close();
        if (!targetDate.startsWith(currentMonth)) {
          setGlobalMonth(targetDate.slice(0, 7), false);
        } else {
          renderAll();
        }
        showToast(`📋 已複製 ${dayTasks.length} 筆任務至 ${targetDate}！`);
        return;
      }

      if (!copySourceTaskId) return;
      const src = db.tasks.find((t) => t.id === copySourceTaskId);
      if (!src) return;
      pushUndoSnapshot(`複製任務至 ${targetDate}`);
      const cloned = JSON.parse(JSON.stringify(src));
      cloned.id = uid("task");
      cloned.date = targetDate;
      cloned.customT3Text = "";

      if (
        cloned.hasTraffic &&
        cloned.routeMode !== "multistop" &&
        db.tasks.some((t) => t.date === targetDate && t.hasTraffic && t.destination === cloned.destination)
      ) {
        cloned.hasTraffic = false;
      }

      db.tasks.push(cloned);
      saveDatabase(db);
      close();
      if (!targetDate.startsWith(currentMonth)) {
        setGlobalMonth(targetDate.slice(0, 7), false);
      } else {
        renderAll();
      }
      showToast(`📋 已複製任務至 ${targetDate}！`);
    });
  }

  function openCopyModal(taskId) {
    const src = db.tasks.find((t) => t.id === taskId);
    if (!src) return;
    copySourceTaskId = taskId;
    copySourceDate = null;
    $("copyModalDesc").textContent = `單筆複製來源：${src.date} ${getTaskSummaryTitle(src)}`;
    $("copyTargetDate").value = src.date;
    $("copyModal").classList.add("open");
  }

  function openCopyDayModal(dateStr) {
    const count = db.tasks.filter((t) => t.date === dateStr).length;
    if (count === 0) {
      showToast(`${dateStr} 當日沒有任務可複製`);
      return;
    }
    copySourceTaskId = null;
    copySourceDate = dateStr;
    $("copyModalDesc").textContent = `整日複製來源：${dateStr} 的全部 ${count} 筆任務`;
    $("copyTargetDate").value = dateStr;
    $("copyModal").classList.add("open");
  }

  let currentPreviewDataUrl = "";
  let currentPreviewFilename = "報表圖片.png";

  function bindImagePreviewModal() {
    $("btnClosePreviewModal").addEventListener("click", () => {
      $("imagePreviewModal").classList.remove("open");
    });
    $("imagePreviewModal").addEventListener("click", (e) => {
      if (e.target === $("imagePreviewModal")) {
        $("imagePreviewModal").classList.remove("open");
      }
    });
    if ($("btnPreviewShareAgain")) {
      $("btnPreviewShareAgain").addEventListener("click", async () => {
        if (!currentPreviewDataUrl) return;
        try {
          const resp = await fetch(currentPreviewDataUrl);
          const blob = await resp.blob();
          if (navigator.canShare && typeof File === "function") {
            const file = new File([blob], currentPreviewFilename, { type: "image/png" });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                title: currentPreviewFilename.replace(/\.png$/i, "")
              });
              return;
            }
          }
          showToast("💡 請直接「長按下方圖片」➔ 選擇「儲存到照片」！");
        } catch (err) {
          if (!err || err.name !== "AbortError") {
            showToast("💡 請直接「長按下方圖片」➔ 選擇「儲存到照片」！");
          }
        }
      });
    }
    if ($("btnPreviewDownloadImg")) {
      $("btnPreviewDownloadImg").addEventListener("click", () => {
        if (!currentPreviewDataUrl) return;
        const a = document.createElement("a");
        a.href = currentPreviewDataUrl;
        a.download = currentPreviewFilename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => document.body.removeChild(a), 200);
        showToast("⬇️ 已開始下載高畫質圖片！");
      });
    }
  }

  function openChangelogModal() {
    const body = $("changelogListBody");
    if (body) {
      body.innerHTML = VERSION_CHANGELOG.map((entry, idx) => `
        <div style="background:${idx === 0 ? "#eff6ff" : "#f8fafc"}; border:1px solid ${idx === 0 ? "#bfdbfe" : "#e2e8f0"}; border-radius:10px; padding:11px 14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <strong style="font-size:0.95rem; color:${idx === 0 ? "#1d4ed8" : "#0f172a"};">${escapeHtml(entry.version)}${idx === 0 ? "（目前版本）" : ""}</strong>
            <span style="font-size:0.78rem; color:#64748b; font-weight:600;">${escapeHtml(entry.date)}</span>
          </div>
          <ul style="margin:0; padding-left:18px; font-size:0.84rem; color:#334155; line-height:1.55;">
            ${entry.items.map((it) => `<li>${escapeHtml(it)}</li>`).join("")}
          </ul>
        </div>
      `).join("");
    }
    $("changelogModal").classList.add("open");
  }

  function bindChangelogModal() {
    const close = () => $("changelogModal").classList.remove("open");
    if ($("btnHeaderVersionPill")) $("btnHeaderVersionPill").addEventListener("click", openChangelogModal);
    if ($("btnOpenChangelog")) $("btnOpenChangelog").addEventListener("click", openChangelogModal);
    if ($("btnFooterChangelog")) $("btnFooterChangelog").addEventListener("click", openChangelogModal);
    $("btnCloseChangelogModal").addEventListener("click", close);
    $("btnOkChangelogModal").addEventListener("click", close);
    $("changelogModal").addEventListener("click", (e) => {
      if (e.target === $("changelogModal")) close();
    });
  }

  function closeWhatsNewModal() {
    const chk = $("chkWhatsNewDismiss");
    if (chk && chk.checked) {
      try {
        localStorage.setItem(WHATS_NEW_DISMISSED_KEY, APP_VERSION);
      } catch (err) {}
    }
    $("whatsNewModal").classList.remove("open");
  }

  function bindWhatsNewModal() {
    const chk = $("chkWhatsNewDismiss");
    const btnClose = $("btnCloseWhatsNew");
    if (chk && btnClose) {
      chk.addEventListener("change", () => {
        btnClose.textContent = chk.checked ? "✅ 關閉（本版不再提醒）" : "關閉";
      });
    }
    $("btnCloseWhatsNew").addEventListener("click", closeWhatsNewModal);
    $("btnXWhatsNew").addEventListener("click", closeWhatsNewModal);
    $("whatsNewModal").addEventListener("click", (e) => {
      if (e.target === $("whatsNewModal")) closeWhatsNewModal();
    });
    $("btnWhatsNewViewAll").addEventListener("click", () => {
      closeWhatsNewModal();
      openChangelogModal();
    });
  }

  function maybeShowWhatsNewOnStartup() {
    let dismissedVer = "";
    try {
      dismissedVer = localStorage.getItem(WHATS_NEW_DISMISSED_KEY) || "";
    } catch (err) {}
    if (dismissedVer === APP_VERSION) return;

    const latest = VERSION_CHANGELOG[0];
    if (!latest) return;

    $("whatsNewTitle").textContent = `🎉 系統已更新至 ${latest.version}！本次修正重點`;
    $("whatsNewBody").innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <strong style="font-size:0.96rem; color:#1e40af;">${escapeHtml(latest.version)} 更新項目</strong>
        <span style="font-size:0.78rem; color:#475569; font-weight:600;">${escapeHtml(latest.date)}</span>
      </div>
      <ul style="margin:0; padding-left:18px; font-size:0.87rem; color:#1e293b; line-height:1.65;">
        ${latest.items.map((it) => `<li>${escapeHtml(it)}</li>`).join("")}
      </ul>
    `;
    if ($("chkWhatsNewDismiss")) $("chkWhatsNewDismiss").checked = false;
    if ($("btnCloseWhatsNew")) $("btnCloseWhatsNew").textContent = "關閉";
    $("whatsNewModal").classList.add("open");
  }

  function openImagePreviewModal(dataUrl, filename) {
    currentPreviewDataUrl = dataUrl;
    currentPreviewFilename = filename || "報表圖片.png";
    $("previewModalTitle").textContent = `🖼️ ${currentPreviewFilename.replace(/\.png$/i, "")}`;
    $("previewModalImg").src = dataUrl;
    $("imagePreviewModal").classList.add("open");
  }

  // ================= 總渲染協調器 =================
  function renderAll() {
    applyThemeColors();
    applyCategoryIcons();
    refreshClassTypeDropdowns(false);
    renderStudentDatalist();
    renderRouteAndAreaQuickChips();
    renderStatsAndBadges();
    renderRecordsList();
    renderTable1();
    renderTable2();
    renderTable3();
    renderTable4();
    renderStudentsTab();
    renderSettingsTab();
    requestAnimationFrame(applyMobileReportZoom);
  }

  // 彙整所有曾輸入過的學員（學員名冊 + 歷史教學/陪考任務），供一鍵預帶！
  function getKnownStudentsList() {
    const map = new Map();
    (db.students || []).forEach((s) => {
      const name = (s.name || "").trim();
      if (!name) return;
      map.set(name, {
        name,
        classType: s.classType || "1V1班",
        defaultArea: s.defaultArea || "",
        details: s.details || "",
        examInfoNote: s.examInfoNote || "",
        examLevel: s.examLevel || "",
        examMode: s.examMode || "",
        examExtra: s.examExtra || ""
      });
    });
    // 從最新任務往回掃描，補上未在名冊中但曾經輸入過的學員
    for (let i = db.tasks.length - 1; i >= 0; i--) {
      const t = db.tasks[i];
      if (t.category === "teaching" && Array.isArray(t.studentsList)) {
        t.studentsList.forEach((s) => {
          const name = (s.name || "").trim();
          if (name && !map.has(name)) {
            map.set(name, {
              name,
              classType: s.classType || "1V1班",
              defaultArea: t.teachingArea || "",
              details: t.studentExtraNote || s.detail || ""
            });
          }
        });
      } else if (t.category === "exam" && Array.isArray(t.examinees)) {
        t.examinees.forEach((ex) => {
          const name = (ex.name || "").trim();
          if (!name) return;
          if (!map.has(name)) {
            map.set(name, {
              name,
              classType: ex.classType || "1V1班",
              defaultArea: t.examVenue || "",
              details: "",
              examInfoNote: formatExamineeDetailText(ex),
              examLevel: ex.examLevel || "",
              examMode: ex.examMode || "",
              examExtra: ex.examExtra || ""
            });
          } else {
            const cur = map.get(name);
            if (!cur.examInfoNote && !cur.examLevel) {
              cur.examInfoNote = formatExamineeDetailText(ex);
              cur.examLevel = ex.examLevel || "";
              cur.examMode = ex.examMode || "";
              cur.examExtra = ex.examExtra || "";
            }
          }
        });
      }
    }
    return Array.from(map.values());
  }

  function renderStudentDatalist() {
    const known = getKnownStudentsList();
    const dl = $("studentDatalist");
    if (dl) {
      dl.innerHTML = known
        .map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.classType)} ${s.defaultArea ? "- " + escapeHtml(s.defaultArea) : ""}</option>`)
        .join("");
    }
  }

  function getMonthTasks(ym) {
    return db.tasks
      .filter((t) => t.date && t.date.startsWith(ym))
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (a.startTime || "").localeCompare(b.startTime || "");
      });
  }

  function getMonthLeavesCount(ym) {
    return Object.entries(db.dayMeta).filter(([d, m]) => d.startsWith(ym) && m && m.isLeave).length;
  }

  // 統一組裝 表1 顯示列 (合併派遣自動列 + 單列自訂覆寫 + 手動新增自訂列，並連動重算加總！)
  function buildTable1RowsAndSummary(ym) {
    const tasks = getMonthTasks(ym).filter((t) => t.hasTraffic);
    const map = new Map();
    let totalDriveMin = 0;

    tasks.forEach((t) => {
      if (!map.has(t.date)) {
        map.set(t.date, { date: t.date, etagSum: 0, kmSum: 0, trips: [] });
      }
      const g = map.get(t.date);
      g.etagSum += Number(t.etag) || 0;
      if (t.claimKm && !t.kmNotCounted) {
        g.kmSum += Number(t.kmTotal) || 0;
      }
      if (!t.timeNotCounted) {
        totalDriveMin += Number(t.driveMinutes) || 0;
      }
      g.trips.push(t);
    });

    const rowOvs = (db.tableOverrides && db.tableOverrides.t1Rows) || {};
    const rowsData = [];

    Array.from(map.values()).forEach((g) => {
      const ov = rowOvs[g.date] || {};
      const autoEtag = g.etagSum > 0 ? formatNum(g.etagSum) : "—";
      const autoKm = g.kmSum > 0 ? formatNum(Math.round(g.kmSum * 100) / 100) : "—";

      const etagDisplay = (ov.etagText !== undefined && ov.etagText !== "") ? ov.etagText : autoEtag;
      const kmDisplay = (ov.kmText !== undefined && ov.kmText !== "") ? ov.kmText : autoKm;
      const dateLabel = (ov.dateText !== undefined && ov.dateText !== "") ? ov.dateText : formatDateSlashWithWeekday(g.date);

      rowsData.push({
        rowKey: g.date,
        isCustomRow: false,
        dateLabel,
        etagDisplay,
        kmDisplay,
        customDescText: (ov.descText && ov.descText.trim()) ? ov.descText.trim() : "",
        rowBg: ov.rowBg || "",
        trips: g.trips
      });
    });

    // 加入該月份手動新增的表1自訂列
    const customRows = ((db.tableOverrides && db.tableOverrides.t1CustomRows) || []).filter(
      (r) => r.yearMonth === ym
    );
    customRows.forEach((cr) => {
      rowsData.push({
        rowKey: cr.id,
        isCustomRow: true,
        dateLabel: cr.dateLabel || "",
        etagDisplay: cr.etagText || "—",
        kmDisplay: cr.kmText || "—",
        customDescText: cr.descText || " ",
        rowBg: cr.rowBg || "",
        trips: []
      });
    });

    // 逐行擷取行首金額/公里數進行加總：支援多行輸入如 "182\n25" (=207)，並避免純註解行如 "(第2趟)" 被誤算或字串拼接
    const sumCellLinesNumeric = (val) => {
      let sum = 0;
      String(val || "").split("\n").forEach((rawLine) => {
        const ln = rawLine.trim();
        if (!ln || ln === "—" || ln === "-") return;
        const m = ln.match(/^[$￥＄+]?\s*(\d+(?:,\d{3})*(?:\.\d+)?)(?:\s*(?:元|塊|\$|km|公里))?(?:\s|$|[\(（])/i);
        if (m) {
          const n = parseFloat(m[1].replace(/,/g, ""));
          if (!Number.isNaN(n) && n > 0) sum += n;
        }
      });
      return Math.round(sum * 100) / 100;
    };

    // 依表上實際顯示之數值進行加總 (讓手動改數字、多行輸入或手動加列都能自動重算！)
    let totalEtag = 0;
    let totalKm = 0;
    rowsData.forEach((r) => {
      totalEtag += sumCellLinesNumeric(r.etagDisplay);
      totalKm += sumCellLinesNumeric(r.kmDisplay);
    });

    totalEtag = Math.round(totalEtag * 100) / 100;
    totalKm = Math.round(totalKm * 100) / 100;

    const kmUnit = Number(db.settings.evKmPerUnit) || 6;
    const priceUnit = Number(db.settings.evPricePerUnit) || 5;
    const evCost = Math.round((totalKm / kmUnit) * priceUnit);
    const trafficSubsidy = totalEtag + evCost;

    const expenses = db.otherExpenses.filter((e) => e.yearMonth === ym);
    const otherSum = expenses.reduce((acc, cur) => acc + (Number(cur.amount) || 0), 0);
    const grandTotal = trafficSubsidy + otherSum;

    return {
      rowsData,
      summary: {
        tasks,
        totalEtag,
        totalKm,
        totalDriveMin,
        evCost,
        trafficSubsidy,
        expenses,
        otherSum,
        grandTotal
      }
    };
  }

  function renderStatsAndBadges() {
    const mTasks = getMonthTasks(currentMonth);
    const leaveDays = getMonthLeavesCount(currentMonth);
    const { summary: tSum } = buildTable1RowsAndSummary(currentMonth);

    $("tabCountTasks").textContent = `${mTasks.length}筆`;
    $("tabSumTraffic").textContent = `$${tSum.grandTotal}`;
    $("tabCountLeaves").textContent = `休${leaveDays}天`;
    $("segBtnList").textContent = `📋 已登錄明細 (${mTasks.length}筆 / 休${leaveDays}天)`;

    const cAerial = mTasks.filter((t) => t.category === "aerial").length;
    const cTeach = mTasks.filter((t) => t.category === "teaching").length;
    const cExam = mTasks.filter((t) => t.category === "exam").length;
    const cOther = mTasks.filter((t) => t.category === "other").length;

    const icons = getCategoryIcons();
    $("workbenchStats").innerHTML = `
      <div class="stat-card aerial">
        <div class="stat-label">${escapeHtml(icons.aerial)} 航拍任務</div>
        <div class="stat-value">${cAerial} <span style="font-size:0.84rem;font-weight:600;">場</span></div>
        <div class="stat-sub">本月航拍案</div>
      </div>
      <div class="stat-card teaching">
        <div class="stat-label">${escapeHtml(icons.teaching)} 教學課程</div>
        <div class="stat-value">${cTeach} <span style="font-size:0.84rem;font-weight:600;">堂</span></div>
        <div class="stat-sub">團班 / 1V1</div>
      </div>
      <div class="stat-card exam">
        <div class="stat-label">${escapeHtml(icons.exam)} 陪考場次</div>
        <div class="stat-value">${cExam} <span style="font-size:0.84rem;font-weight:600;">場</span></div>
        <div class="stat-sub">考照陪考</div>
      </div>
      <div class="stat-card leave">
        <div class="stat-label">${escapeHtml(icons.leave)} 排休天數</div>
        <div class="stat-value">${leaveDays} <span style="font-size:0.84rem;font-weight:600;">天</span></div>
        <div class="stat-sub">參考 ${db.settings.monthlyLeaveTarget} 天 (其他 ${cOther} 筆)</div>
      </div>
      <div class="stat-card traffic">
        <div class="stat-label">🚗 補助里程 & 當月申請總額</div>
        <div class="stat-value">$${tSum.grandTotal.toLocaleString()}</div>
        <div class="stat-sub">${formatNum(tSum.totalKm)} km ・ 開車${formatDriveDuration(tSum.totalDriveMin, false)}</div>
      </div>
    `;
  }

  function getTaskSummaryTitle(t) {
    if (t.category === "aerial") {
      const pText = (t.projectName || "").replace(/\n/g, " / ");
      return `${pText} (主:${t.pilotMain || "—"} / 副:${t.pilotSub || "—"})`;
    }
    if (t.category === "teaching") {
      const names = (t.studentsList || []).map((s) => `${s.name}[${s.classType}] ${s.detail || ""}`.trim()).join("、");
      return `【${t.teachingArea}】${names}`;
    }
    if (t.category === "exam") {
      const names = (t.examinees || []).map((s) => `(${formatExamClassLabel(s.classType)})${s.name} ${formatExamineeDetailText(s)}`.trim()).join("、");
      return `${t.examVenue ? `【${t.examVenue}】` : "【陪考】"}${names}`;
    }
    return (t.title || "其他事項").replace(/\n/g, " / ");
  }

  function getCategoryLabel(cat) {
    const map = {
      aerial: "航拍類",
      teaching: "教學類",
      exam: "陪考類",
      other: "其他類",
      leave: "休假/備註"
    };
    return map[cat] || cat;
  }

  function formatTaskTrafficTagText(t) {
    const kmText = t.kmNotCounted ? "里程不計" : (t.claimKm ? `${formatNum(t.kmTotal)} km` : "不申報里程");
    const etagText = t.etag > 0 ? ` ・ eTag $${t.etag}` : "";
    const minText = t.timeNotCounted ? " ・ 時間不計" : (t.driveMinutes > 0 ? ` ・ 開車${t.driveMinutes}分` : "");

    if (t.routeMode === "multistop" && Array.isArray(t.stops) && t.stops.length > 0) {
      const chain = [t.stops[0].from || t.origin, ...t.stops.map((s) => s.to)].filter(Boolean).join(" → ");
      return `⛓️ ${chain} (${kmText}${etagText}${minText})`;
    }
    return `🚗 ${t.origin}↔${t.destination} (${kmText}${etagText}${minText})`;
  }

  // ================= 右側當月明細清單 =================
  function renderRecordsList() {
    const container = $("recordsListContainer");
    if (!container) return;

    const mTasks = getMonthTasks(currentMonth);
    const daySet = new Set();

    mTasks.forEach((t) => daySet.add(t.date));
    Object.entries(db.dayMeta).forEach(([d, meta]) => {
      if (d.startsWith(currentMonth) && meta && (meta.isLeave || meta.holidayName || meta.leaveNotes)) {
        daySet.add(d);
      }
    });

    const sortedDates = Array.from(daySet).sort();
    let html = "";

    sortedDates.forEach((dateStr) => {
      const meta = db.dayMeta[dateStr] || {};
      let dayTasks = mTasks.filter((t) => t.date === dateStr);

      if (listFilter !== "all" && listFilter !== "leave") {
        dayTasks = dayTasks.filter((t) => t.category === listFilter);
        if (dayTasks.length === 0) return;
      } else if (listFilter === "leave") {
        if (!meta.isLeave && !meta.holidayName && !meta.leaveNotes) return;
        dayTasks = [];
      }

      if (searchKeyword) {
        const metaText = `${dateStr} ${meta.holidayName || ""} ${meta.leaveNotes || ""}`.toLowerCase();
        const matchingTasks = dayTasks.filter((t) =>
          JSON.stringify(t).toLowerCase().includes(searchKeyword)
        );
        if (matchingTasks.length === 0 && !metaText.includes(searchKeyword)) return;
        dayTasks = matchingTasks;
      }

      const headerBadges = [];
      const icons = getCategoryIcons();
      if (meta.isLeave) headerBadges.push(`<span class="cat-badge leave">${escapeHtml(icons.leave)} 休假</span>`);
      if (meta.holidayName) headerBadges.push(`<span style="color:#dc2626;font-weight:800;">㊗️ ${escapeHtml(meta.holidayName)}</span>`);
      if (meta.leaveNotes) headerBadges.push(`<span style="color:#991b1b;font-size:0.8rem;">📌 ${escapeHtml(meta.leaveNotes.replace(/\n/g, " / "))}</span>`);

      html += `
        <div class="record-day-group">
          <div class="record-day-header ${meta.isLeave ? "is-leave" : ""}">
            <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
              <span>${formatDateSlashWithWeekday(dateStr)}</span>
              ${headerBadges.join(" ")}
            </div>
            <button type="button" class="btn btn-sm btn-secondary" data-edit-leave="${dateStr}" style="padding:3px 8px; font-size:0.75rem;">
              休假/備註
            </button>
          </div>
      `;

      if (dayTasks.length === 0) {
        html += `
          <div class="record-item" style="color:var(--text-muted); font-size:0.83rem;">
            當日無外派任務紀錄
          </div>
        `;
      } else {
        dayTasks.forEach((t) => {
          const timeStr = t.startTime ? `${t.startTime}${t.endTime ? "~" + t.endTime : "~"}` : "未定時段";
          let extraSub = "";
          if (t.category === "aerial" && t.aerialExtraNote) {
            extraSub = `📝 補充說明：${escapeHtml(t.aerialExtraNote)}`;
          } else if (t.category === "teaching" && t.studentExtraNote) {
            extraSub = `學員備註：${escapeHtml(t.studentExtraNote)}`;
          } else if (t.category === "other") {
            const cf = (t.customFields || []).map((f) => `${f.label}:${f.value}`).join("｜");
            extraSub = [cf, t.notes].filter(Boolean).map(escapeHtml).join(" — ");
          }

          let trafficBadge = "";
          if (t.hasTraffic) {
            trafficBadge = `<div class="record-traffic-tag">${escapeHtml(formatTaskTrafficTagText(t))}</div>`;
            if (t.trafficExtraNote) {
              trafficBadge += `<div class="record-meta-line record-extra-note-line">📝 交通補充：${escapeHtml(t.trafficExtraNote)}</div>`;
            }
          }

          html += `
            <div class="record-item">
              <div class="record-main">
                <div class="record-title-line">
                  <span class="cat-badge ${t.category}" ${t.customBg ? `style="background:${escapeHtml(t.customBg)};color:${escapeHtml(t.customFg || "#fff")};"` : ""}>${getCategoryLabel(t.category)}</span>
                  <span style="color:var(--primary); font-family:monospace; font-size:0.9rem;">${escapeHtml(timeStr)}</span>
                  <span>${escapeHtml(getTaskSummaryTitle(t))}</span>
                </div>
                ${extraSub ? `<div class="record-meta-line record-extra-note-line">${extraSub}</div>` : ""}
                ${trafficBadge}
              </div>
              <div class="record-actions">
                <button type="button" class="btn btn-sm btn-secondary" data-edit-id="${t.id}">編輯</button>
                <button type="button" class="btn btn-sm btn-secondary" data-copy-id="${t.id}">複製</button>
                <button type="button" class="btn btn-sm btn-danger" data-del-id="${t.id}">刪除</button>
              </div>
            </div>
          `;
        });
      }

      html += `</div>`;
    });

    if (!html) {
      html = `
        <div style="text-align:center; padding:34px 16px; color:var(--text-muted);">
          本月尚無符合條件的紀錄，請從表單新增派遣任務或休假。
        </div>
      `;
    }

    container.innerHTML = html;

    container.querySelectorAll("[data-edit-id]").forEach((b) =>
      b.addEventListener("click", () => startEditTask(b.dataset.editId))
    );
    container.querySelectorAll("[data-copy-id]").forEach((b) =>
      b.addEventListener("click", () => openCopyModal(b.dataset.copyId))
    );
    container.querySelectorAll("[data-del-id]").forEach((b) =>
      b.addEventListener("click", () => deleteTask(b.dataset.delId))
    );
    container.querySelectorAll("[data-edit-leave]").forEach((b) =>
      b.addEventListener("click", () => {
        setMobileWorkbenchView("form");
        clearAllFormInputsCleanly(false);
        $("inputDate").value = b.dataset.editLeave;
        updateDateWeekdayHint();
        setCategory("leave");
        loadLeaveMetaForDate(b.dataset.editLeave);
        $("entryFormCard").scrollIntoView({ behavior: "smooth" });
      })
    );
  }

  // =========================================================================
  // 表1：交通資料彙整表
  // =========================================================================
  function renderTripHtmlForT1(t) {
    if (t.routeMode === "multistop" && Array.isArray(t.stops) && t.stops.length > 0) {
      const chain = [t.stops[0].from || t.origin || "起點"];
      const brs = [];
      t.stops.forEach((leg) => {
        chain.push(leg.to || "下一站");
        if (t.hideBracketKm || leg.kmNotCounted || t.kmNotCounted) {
          brs.push("(...)");
        } else {
          brs.push(`(${formatNum(leg.km)})`);
        }
      });
      const noteHtml = t.trafficNote ? `<span style="margin-left:14px;">${escapeHtml(t.trafficNote)}</span>` : "";
      return `
        <div class="t1-trip-block">
          <div class="t1-route-line">${escapeHtml(chain.join("——"))}</div>
          <div class="t1-sub-line-multi">
            <span>${escapeHtml(brs.join(" —— "))}</span>
            ${noteHtml}
          </div>
        </div>
      `;
    }

    const leftBr = (t.hideBracketKm || t.kmNotCounted) ? "(...)" : `(${formatNum(t.kmOut)})`;
    const rightBr = (t.hideBracketKm || t.kmNotCounted) ? "(...)" : `(${formatNum(t.kmBack)})`;
    const midNote = t.trafficNote ? `<span class="t1-sub-note">${escapeHtml(t.trafficNote)}</span>` : `<span class="t1-sub-note"></span>`;
    return `
      <div class="t1-trip-block">
        <div class="t1-trip-grid">
          <span class="t1-pt-origin">${escapeHtml(t.origin)}</span>
          <span class="t1-pt-dash">——</span>
          <span class="t1-pt-mid">${escapeHtml(t.destination)}</span>
          <span class="t1-pt-dash">——</span>
          <span class="t1-pt-origin">${escapeHtml(t.origin)}</span>
          <span></span>
          <span class="t1-sub-km-l">${escapeHtml(leftBr)}</span>
          ${midNote}
          <span class="t1-sub-km-r">${escapeHtml(rightBr)}</span>
          <span></span>
        </div>
      </div>
    `;
  }

  function renderTable1() {
    const paper = $("reportTable1Paper");
    if (!paper) return;

    const { rocYear, month } = parseYearMonth(currentMonth);
    const { rowsData, summary } = buildTable1RowsAndSummary(currentMonth);
    const kmUnit = db.settings.evKmPerUnit || 6;
    const priceUnit = db.settings.evPricePerUnit || 5;
    const t1Headers = getEffectiveT1Headers(currentMonth);
    const footerOv = (db.tableOverrides && db.tableOverrides.t1Footers && db.tableOverrides.t1Footers[currentMonth]) || {};

    let rowsHtml = "";
    if (rowsData.length === 0) {
      rowsHtml = `
        <tr data-t1-add-empty="1" style="cursor:pointer;">
          <td colspan="4" style="text-align:center; padding:28px; color:#64748b;">
            ${rocYear}年${month}月 尚無勾選「開車往返」之交通紀錄（點此或點上方「➕ 新增表1列」可直接手動填列）
          </td>
        </tr>
      `;
    } else {
      rowsData.forEach((r) => {
        const bgStyle = r.rowBg ? `style="background-color:${escapeHtml(r.rowBg)};"` : "";
        let descHtml = "";
        if (r.customDescText) {
          descHtml = `<div style="font-weight:600; white-space:pre-line; text-align:left;">${escapeHtml(r.customDescText)}</div>`;
        } else {
          descHtml = (r.trips || []).map((t) => renderTripHtmlForT1(t)).join("");
        }

        rowsHtml += `
          <tr class="t1-clickable-row" data-t1-row-key="${escapeHtml(r.rowKey)}" title="點擊可直接修改此列文字與底色">
            <td class="t1-col-date" ${bgStyle}>${escapeHtml(r.dateLabel)}</td>
            <td class="t1-col-etag">${escapeHtml(r.etagDisplay)}</td>
            <td class="t1-col-km">${escapeHtml(r.kmDisplay)}</td>
            <td class="t1-col-desc" ${bgStyle}>${descHtml}</td>
          </tr>
        `;
      });
    }

    // 將相同項目名稱的其他費用合併於同一行以「、」串接，格式如：台中航拍停車費90(GS-16219170)、90(HQ-29313387)、240(HQ-)
    const otherExpTotal = (summary.expenses || []).reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
    let otherExpHtml = "";
    if (summary.expenses.length > 0) {
      const groupedLines = formatGroupedOtherExpensesLines(summary.expenses);
      const lines = groupedLines
        .map((ln) => `<div><strong>${escapeHtml(ln)}</strong></div>`)
        .join("");
      otherExpHtml = `
        <div style="margin-top:8px;">
          <div>本月申請之其他費用為：<span class="t1-amount-box">$${formatNum(otherExpTotal)}</span></div>
          ${lines}
        </div>
      `;
    }

    const dispSumEtag = footerOv.sumEtagOverride || formatNum(summary.totalEtag);
    const dispSumKm = footerOv.sumKmOverride || formatNum(summary.totalKm);
    const dispGrand = footerOv.grandOverride
      ? (footerOv.grandOverride.startsWith("$") ? footerOv.grandOverride : "$" + footerOv.grandOverride)
      : `$${summary.grandTotal}`;

    const formulaHtml = (footerOv.formulaOverride && footerOv.formulaOverride.trim())
      ? `<div style="white-space:pre-line; font-weight:700;">${escapeHtml(footerOv.formulaOverride.trim())}</div>`
      : `<div>電車電費計算方式：</div>
         <div><strong>(${formatNum(summary.totalKm)}/${formatNum(kmUnit)}km)*${formatNum(priceUnit)}元=${summary.evCost} (四捨五入)</strong></div>`;

    const extraFooterHtml = footerOv.extraFooterNote
      ? `<div style="margin-top:8px; font-weight:700; white-space:pre-line; color:#334155;">${escapeHtml(footerOv.extraFooterNote)}</div>`
      : "";

    const topTitleHtml = t1Headers.topTitle
      ? `<div class="cal-report-title" style="justify-content:center; margin-bottom:12px;">
           <span class="editable-report-header" data-click-header="t1">${escapeHtml(t1Headers.topTitle)} <span class="edit-hint-pill no-print">✏️ 改表頭</span></span>
         </div>`
      : "";

    paper.innerHTML = `
      ${topTitleHtml}
      <table class="t1-table">
        <thead data-click-header="t1" style="cursor:pointer;" title="點擊可自訂表1表頭文字">
          <tr>
            <th class="t1-col-date">${escapeHtml(t1Headers.colDate).replace(/\n/g, "<br>")}</th>
            <th class="t1-col-etag">${escapeHtml(t1Headers.colEtag).replace(/\n/g, "<br>")}</th>
            <th class="t1-col-km">${escapeHtml(t1Headers.colKm).replace(/\n/g, "<br>")}</th>
            <th class="t1-col-desc" style="text-align:center;">${escapeHtml(t1Headers.colDesc).replace(/\n/g, "<br>")}</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="t1-summary-grid" data-t1-footer-edit="1" style="cursor:pointer;" title="點擊可自訂總計數字或公式文字">
        <div class="t1-sum-spacer"></div>
        <div class="t1-sum-etag">${escapeHtml(dispSumEtag)}<br>$</div>
        <div class="t1-sum-km">${escapeHtml(dispSumKm)}<br>km</div>
        <div class="t1-sum-formula">${formulaHtml}</div>
      </div>

      <div class="t1-footer-notes" data-t1-footer-edit="1" style="cursor:pointer;" title="點擊可自訂底部結算與補充備註">
        <div>本月申請之交通補助費為：<span class="t1-amount-box">$${formatNum(summary.trafficSubsidy)}</span></div>
        <div><strong>(eTag${formatNum(summary.totalEtag)})+(電車電費${summary.evCost})=${summary.trafficSubsidy}</strong></div>
        ${otherExpHtml}
        <div class="t1-grand-total">${month}月申請總費用為：${escapeHtml(dispGrand)}</div>
        ${extraFooterHtml}
        <div class="no-print" style="margin-top:10px; font-size:0.82rem; color:#64748b; border-top:1px dashed #e2e8f0; padding-top:8px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
          <span>⏱️ 累計有計時開車時間共 <strong>${formatDriveDuration(summary.totalDriveMin, false)}</strong></span>
          <span class="edit-hint-pill">✏️ 點擊任意列或底部皆可自訂內容與顏色</span>
        </div>
      </div>
    `;

    paper.querySelectorAll("[data-click-header='t1']").forEach((el) => {
      el.addEventListener("click", () => openHeaderEditModal("t1"));
    });
    paper.querySelectorAll("[data-t1-row-key]").forEach((tr) => {
      tr.addEventListener("click", () => openCellCustomModal("t1_row", tr.dataset.t1RowKey));
    });
    const emptyRow = paper.querySelector("[data-t1-add-empty]");
    if (emptyRow) {
      emptyRow.addEventListener("click", () => openCellCustomModal("t1_new_row", ""));
    }
    paper.querySelectorAll("[data-t1-footer-edit]").forEach((el) => {
      el.addEventListener("click", () => openCellCustomModal("t1_footer", ""));
    });

    renderOtherExpensesManagerList(summary.expenses);
  }

  function handleAddOtherExpense() {
    const category = ($("expCategory") && $("expCategory").value) || "其他費用";
    const rawDesc = $("expDesc").value.trim();
    const desc = rawDesc || category;
    const amount = parseFloat($("expAmount").value) || 0;
    const note = $("expNote").value.trim();
    if (amount <= 0) {
      showToast("請輸入正確的費用金額");
      $("expAmount").focus();
      return;
    }
    pushUndoSnapshot(`新增其他費用 ${desc}`);
    db.otherExpenses.push({
      id: uid("exp"),
      yearMonth: currentMonth,
      category,
      description: desc,
      amount,
      note
    });
    $("expAmount").value = "";
    $("expNote").value = "";
    saveDatabase(db);
    renderAll();
    showToast(`✅ 已新增「${desc}」$${formatNum(amount)}！`);
  }

  function formatExpenseGroupLabel(e) {
    const cat = (e.category || "").trim();
    const desc = (e.description || "").trim();
    if (!desc) return cat || "其他費用";
    if (!cat || cat === "其他費用" || desc.includes(cat)) return desc;
    return `${cat}-${desc}`;
  }

  function formatGroupedOtherExpensesLines(expenses) {
    const groups = new Map();
    (expenses || []).forEach((e) => {
      const key = formatExpenseGroupLabel(e);
      if (!groups.has(key)) groups.set(key, []);
      const amt = formatNum(e.amount);
      const inv = (e.note || "").trim();
      groups.get(key).push(inv ? `${amt}(${inv})` : `${amt}`);
    });
    const result = [];
    groups.forEach((items, desc) => {
      result.push(`${desc}${items.join("、")}`);
    });
    return result;
  }

  function renderOtherExpensesManagerList(expenses) {
    const quickWrap = $("otherExpQuickNames");
    if (quickWrap) {
      const uniqueNames = Array.from(new Set(expenses.map((e) => (e.description || "").trim()).filter(Boolean)));
      if (uniqueNames.length > 0) {
        quickWrap.innerHTML = `<span style="font-size:0.75rem; color:var(--text-muted); align-self:center;">同項目快選：</span>` +
          uniqueNames.map((n) => `<button type="button" class="chip-btn" data-quick-exp-name="${escapeHtml(n)}">+ ${escapeHtml(n)}</button>`).join("");
        quickWrap.querySelectorAll("[data-quick-exp-name]").forEach((btn) => {
          btn.addEventListener("click", () => {
            $("expDesc").value = btn.dataset.quickExpName;
            $("expAmount").focus();
          });
        });
      } else {
        quickWrap.innerHTML = "";
      }
    }

    const box = $("otherExpensesList");
    if (!box) return;
    if (expenses.length === 0) {
      box.innerHTML = `<div style="font-size:0.83rem; color:var(--text-muted);">本月尚無其他費用申請項目（可於上方選取類別、填入金額與發票號碼新增）。</div>`;
      return;
    }
    box.innerHTML = expenses
      .map(
        (e) => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 10px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:6px; font-size:0.86rem; gap:8px;">
          <span>
            <span class="cat-badge other" style="margin-right:4px;">${escapeHtml(e.category || "其他費用")}</span>
            <strong>${escapeHtml(e.description)}</strong> — <strong>$${formatNum(e.amount)}</strong>${e.note ? " (" + escapeHtml(e.note) + ")" : ""}
          </span>
          <button type="button" class="btn btn-sm btn-danger" data-del-exp="${e.id}">刪除</button>
        </div>
      `
      )
      .join("");

    box.querySelectorAll("[data-del-exp]").forEach((b) =>
      b.addEventListener("click", () => {
        pushUndoSnapshot("刪除其他費用");
        db.otherExpenses = db.otherExpenses.filter((x) => x.id !== b.dataset.delExp);
        saveDatabase(db);
        renderAll();
      })
    );
  }

  // =========================================================================
  // 月曆週網格產生器
  // =========================================================================
  function buildMondayFirstCalendarWeeks(ym) {
    const { year, month } = parseYearMonth(ym);
    const firstDay = new Date(year, month - 1, 1);
    const daysInMonth = new Date(year, month, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const prevDt = new Date(year, month - 1, -i);
      cells.push({
        inMonth: false,
        year: prevDt.getFullYear(),
        month: prevDt.getMonth() + 1,
        day: prevDt.getDate(),
        dateStr: ""
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${ym}-${String(d).padStart(2, "0")}`;
      cells.push({
        inMonth: true,
        year,
        month,
        day: d,
        dateStr
      });
    }

    let nextDayCounter = 1;
    while (cells.length % 7 !== 0) {
      const nextDt = new Date(year, month, nextDayCounter++);
      cells.push({
        inMonth: false,
        year: nextDt.getFullYear(),
        month: nextDt.getMonth() + 1,
        day: nextDt.getDate(),
        dateStr: ""
      });
    }

    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return weeks;
  }

  function getTable2DayItems(dayTasks) {
    const hasAerial = dayTasks.filter((t) => t.category === "aerial");
    const hasExam = dayTasks.filter((t) => t.category === "exam");

    const regionTasks = dayTasks.filter(
      (t) => t.category === "teaching" || (t.category === "other" && t.showOnTable2)
    );

    const amRegions = [];
    const pmRegions = [];
    regionTasks.forEach((t) => {
      const label =
        t.category === "teaching"
          ? t.table2Region || t.teachingArea || "教學"
          : t.table2Label || (t.title || "").split("\n")[0] || "其他";
      const isBlueText = label === "中彰";
      const isPm = (t.startTime || "09:00") >= "12:30";
      const targetArr = isPm ? pmRegions : amRegions;
      if (!targetArr.some((x) => x.label === label)) {
        targetArr.push({ label, isBlueText });
      }
    });

    return {
      aerialList: hasAerial,
      examList: hasExam,
      regions: [...amRegions, ...pmRegions]
    };
  }

  // 計算表2單日固定「三區塊」（日期 / 上午 / 下午）的文字與配色，供 HTML、Canvas 與 Excel 共用！
  function getTable2DaySlots(dayTasks, meta, ov) {
    const c = { ...DEFAULT_COLORS, ...((db.settings && db.settings.colors) || {}) };
    const m = meta || {};
    const o = ov || {};

    const amTasks = [];
    const pmTasks = [];

    (dayTasks || []).forEach((t) => {
      if (t.category === "other" && !t.showOnTable2) return;
      const isPm = (t.startTime || "09:00") >= "12:30";
      if (isPm) pmTasks.push(t);
      else amTasks.push(t);
    });

    const summarizeHalf = (tasksArr) => {
      if (tasksArr.length === 0) return { text: "", kind: "empty", task: null, isBlue: false };
      const examT = tasksArr.find((t) => t.category === "exam");
      if (examT) return { text: "陪考", kind: "exam", task: examT, isBlue: false };
      const aerialT = tasksArr.find((t) => t.category === "aerial");
      if (aerialT) {
        const firstLine = (aerialT.projectName || "").split("\n")[0];
        return { text: aerialT.shortLocation || firstLine.slice(0, 2) || "航拍", kind: "aerial", task: aerialT, isBlue: false };
      }
      const labels = [];
      tasksArr.forEach((t) => {
        const lbl = t.category === "teaching"
          ? (t.table2Region || t.teachingArea || "教學")
          : (t.table2Label || (t.title || "").split("\n")[0] || "其他");
        if (lbl && !labels.includes(lbl)) labels.push(lbl);
      });
      const joined = labels.join("/");
      return { text: joined, kind: "work", task: tasksArr[0], isBlue: joined === "中彰" };
    };

    const amSum = summarizeHalf(amTasks);
    const pmSum = summarizeHalf(pmTasks);
    const hasAnyWork = amTasks.length > 0 || pmTasks.length > 0;

    let baseBg = "#ffffff";
    let dateFg = "#111111";
    let amBannerBg = "";
    let amBg = "";
    let pmBg = "";
    let amFg = "";
    let pmFg = "";

    const isFullAerial = amSum.kind === "aerial" && pmSum.kind === "empty";
    const isFullExam = amSum.kind === "exam" && pmSum.kind === "empty";

    if (isFullAerial) {
      baseBg = (amSum.task && amSum.task.customBg) || c.calAerialBg;
      dateFg = (amSum.task && amSum.task.customFg) || c.calAerialText;
      amFg = dateFg;
    } else if (isFullExam) {
      baseBg = (amSum.task && amSum.task.customBg) || c.calExamBg;
      dateFg = (amSum.task && amSum.task.customFg) || c.calExamText;
      amFg = dateFg;
    } else if (hasAnyWork) {
      baseBg = c.calWorkBg;
      if (amSum.kind === "exam") {
        amBannerBg = (amSum.task && amSum.task.customBg) || c.calExamBg;
        dateFg = (amSum.task && amSum.task.customFg) || c.calExamText;
        amFg = dateFg;
      } else if (amSum.kind === "aerial") {
        amBannerBg = (amSum.task && amSum.task.customBg) || c.calAerialBg;
        dateFg = (amSum.task && amSum.task.customFg) || c.calAerialText;
        amFg = dateFg;
      }
      if (pmSum.kind === "exam") {
        pmBg = (pmSum.task && pmSum.task.customBg) || c.calExamBg;
        pmFg = (pmSum.task && pmSum.task.customFg) || c.calExamText;
      } else if (pmSum.kind === "aerial") {
        pmBg = (pmSum.task && pmSum.task.customBg) || c.calAerialBg;
        pmFg = (pmSum.task && pmSum.task.customFg) || c.calAerialText;
      }
    } else if (m.isLeave) {
      baseBg = c.calLeaveBg;
    }

    let amText = amSum.text;
    let pmText = pmSum.text;
    let amIsBlue = amSum.isBlue;
    let pmIsBlue = pmSum.isBlue;

    // 套用使用者自訂覆寫
    if (o.hasCustomSlots) {
      amText = o.amText || "";
      pmText = o.pmText || "";
      amIsBlue = amText === "中彰";
      pmIsBlue = pmText === "中彰";
    } else if (o.hasCustomText || (o.customText !== undefined && o.customText !== "")) {
      const legacyLines = String(o.customText || "").split("\n");
      amText = legacyLines[0] || "";
      pmText = legacyLines.slice(1).join(" ") || "";
      amIsBlue = amText === "中彰";
      pmIsBlue = pmText === "中彰";
    }

    let dateBg = "";
    if (o.customBg) {
      baseBg = o.customBg;
      amBannerBg = "";
    }
    if (o.customFg) {
      dateFg = o.customFg;
      amFg = o.customFg;
      pmFg = o.customFg;
      amIsBlue = false;
      pmIsBlue = false;
    }
    if (o.dateBg) {
      dateBg = o.dateBg;
      dateFg = o.customFg || getContrastTextColor(o.dateBg);
    }
    if (o.amBg) {
      amBannerBg = "";
      amBg = o.amBg;
      amFg = o.customFg || getContrastTextColor(o.amBg);
    }
    if (o.pmBg) {
      pmBg = o.pmBg;
      pmFg = o.customFg || getContrastTextColor(o.pmBg);
    }
    // 三格獨立字色優先權最高，可各自覆寫日期 / 上午 / 下午的文字顏色
    if (o.dateFg) {
      dateFg = o.dateFg;
    }
    if (o.amFg) {
      amFg = o.amFg;
      amIsBlue = false;
    }
    if (o.pmFg) {
      pmFg = o.pmFg;
      pmIsBlue = false;
    }

    return {
      baseBg,
      dateBg,
      dateFg,
      amBannerBg,
      amBg,
      pmBg,
      amText,
      pmText,
      amFg,
      pmFg,
      amIsBlue,
      pmIsBlue
    };
  }

  // =========================================================================
  // 表2：簡明任務休假月曆 (固定三區塊：日期 / 上午 / 下午，完全對齊！)
  // =========================================================================
  function renderTable2() {
    const paper = $("reportTable2Paper");
    if (!paper) return;

    const title = getEffectiveReportTitle("t2", currentMonth);
    const weeks = buildMondayFirstCalendarWeeks(currentMonth);
    const mTasks = getMonthTasks(currentMonth);
    const cellOvs = (db.tableOverrides && db.tableOverrides.t2Cells) || {};
    const c = { ...DEFAULT_COLORS, ...((db.settings && db.settings.colors) || {}) };

    let tbodyHtml = "";
    weeks.forEach((week) => {
      tbodyHtml += "<tr>";
      week.forEach((cell) => {
        if (!cell.inMonth) {
          tbodyHtml += `
            <td class="other-month">
              <div class="t2-other-date">${cell.month}/<br>${cell.day}</div>
            </td>
          `;
          return;
        }

        const ov = cellOvs[cell.dateStr] || {};
        const meta = db.dayMeta[cell.dateStr] || {};
        const dayTasks = mTasks.filter((t) => t.date === cell.dateStr);
        const dateLabel = `${cell.month}/${cell.day}`;
        const slot = getTable2DaySlots(dayTasks, meta, ov);

        const dateSlotBg = slot.dateBg
          ? `background-color:${escapeHtml(slot.dateBg)};`
          : (slot.amBannerBg ? `background-color:${escapeHtml(slot.amBannerBg)};` : "");
        const amSlotBg = slot.amBannerBg
          ? `background-color:${escapeHtml(slot.amBannerBg)};`
          : (slot.amBg ? `background-color:${escapeHtml(slot.amBg)};` : "");
        const pmSlotBg = slot.pmBg ? `background-color:${escapeHtml(slot.pmBg)};` : "";

        const amColor = slot.amFg || (slot.amIsBlue ? c.t2BlueText : c.t2NormalText);
        const pmColor = slot.pmFg || (slot.pmIsBlue ? c.t2BlueText : c.t2NormalText);

        tbodyHtml += `
          <td style="background-color:${escapeHtml(slot.baseBg)};" data-t2-date="${cell.dateStr}" title="點擊可編輯上午/下午文字與底色">
            <div class="t2-cell-inner">
              <div class="t2-slot-date" style="${dateSlotBg} color:${escapeHtml(slot.dateFg)};">${dateLabel}</div>
              <div class="t2-slot-am" style="${amSlotBg} color:${escapeHtml(amColor)};">${escapeHtml(slot.amText)}</div>
              <div class="t2-slot-pm" style="${pmSlotBg} color:${escapeHtml(pmColor)};">${escapeHtml(slot.pmText)}</div>
            </div>
          </td>
        `;
      });
      tbodyHtml += "</tr>";
    });

    paper.innerHTML = `
      <div class="cal-report-title">
        <span class="editable-report-header" data-click-header="t2" title="點擊直接修改表2表頭標題">
          <span>${escapeHtml(title)}</span>
          <span class="edit-hint-pill no-print">✏️ 改表頭</span>
        </span>
        <span class="no-print" style="font-size:0.86rem; font-weight:600; color:#475569;">
          本月排休：${getMonthLeavesCount(currentMonth)} 天
        </span>
      </div>
      <table class="t2-calendar">
        <thead>
          <tr>
            <th>(一)</th><th>(二)</th><th>(三)</th><th>(四)</th><th>(五)</th><th>(六)</th><th>(日)</th>
          </tr>
        </thead>
        <tbody>
          ${tbodyHtml}
        </tbody>
      </table>
    `;

    paper.querySelector("[data-click-header='t2']").addEventListener("click", () => openHeaderEditModal("t2"));
    paper.querySelectorAll("[data-t2-date]").forEach((td) => {
      td.addEventListener("click", () => openCellCustomModal("t2", td.dataset.t2Date));
    });
  }

  // =========================================================================
  // 表3：詳細任務管制月曆 (整格可點、任務色塊可原地改字改色！)
  // =========================================================================
  function renderTable3() {
    const paper = $("reportTable3Paper");
    if (!paper) return;

    const title = getEffectiveReportTitle("t3", currentMonth);
    const weeks = buildMondayFirstCalendarWeeks(currentMonth);
    const mTasks = getMonthTasks(currentMonth);
    const cellOvs = (db.tableOverrides && db.tableOverrides.t3Cells) || {};

    let tbodyHtml = "";
    weeks.forEach((week) => {
      tbodyHtml += "<tr>";
      week.forEach((cell) => {
        if (!cell.inMonth) {
          tbodyHtml += `
            <td class="other-month">
              <div class="t2-other-date">${cell.month}/<br>${cell.day}</div>
            </td>
          `;
          return;
        }

        const meta = db.dayMeta[cell.dateStr] || {};
        const ov = cellOvs[cell.dateStr] || {};
        const dayTasks = mTasks.filter((t) => t.date === cell.dateStr);
        const hasFieldWork = dayTasks.some(
          (t) => (t.category === "aerial" && t.showOnTable3 !== false) || t.category === "teaching" || t.category === "exam" || (t.category === "other" && t.showOnTable2)
        );

        let tdClass = "t3-cell-blank";
        if (meta.isLeave && !hasFieldWork) {
          tdClass = "t3-cell-leave";
        } else if (hasFieldWork) {
          tdClass = "t3-cell-work";
        }
        const tdStyle = ov.customBg ? `style="background-color:${escapeHtml(ov.customBg)} !important;"` : "";

        let notesHtml = "";
        if (meta.holidayName) {
          notesHtml += `<span class="t3-holiday-tag">${escapeHtml(meta.holidayName)}</span>`;
        }
        if (meta.leaveNotes) {
          meta.leaveNotes
            .split("\n")
            .filter(Boolean)
            .forEach((line) => {
              notesHtml += `<span class="t3-memo-tag">${escapeHtml(line)}</span>`;
            });
        }

        let eventsHtml = "";
        dayTasks.forEach((t) => {
          const styleParts = [];
          if (t.customBg) styleParts.push(`background-color:${escapeHtml(t.customBg)} !important;`);
          if (t.customFg) styleParts.push(`color:${escapeHtml(t.customFg)} !important;`);
          const customBlockStyle = styleParts.length > 0 ? `style="${styleParts.join("")}"` : "";

          const hasCustomT3 = t.customT3Text !== undefined && t.customT3Text !== "";

          if (t.category === "teaching") {
            const bgClass =
              t.cardColor === "pink"
                ? "bg-pink"
                : t.cardColor === "yellow"
                  ? "bg-yellow"
                  : t.cardColor === "green"
                    ? "bg-green"
                    : t.cardColor === "purple"
                      ? "bg-purple"
                      : "bg-blue";
            if (hasCustomT3) {
              eventsHtml += `
                <div class="t3-event-block t3-event-teaching ${bgClass}" ${customBlockStyle} data-t3-task="${t.id}" title="點擊可修改此色塊文字與顏色">
                  <div style="white-space:pre-line;">${escapeHtml(t.customT3Text)}</div>
                </div>
              `;
            } else {
              const areaTag = escapeHtml(t.teachingArea || "");
              const timeRange = `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`;
              const stLines = (t.studentsList || [])
                .map((s) => `<div>${escapeHtml(s.name)} ${escapeHtml(s.detail || "")}</div>`)
                .join("");

              eventsHtml += `
                <div class="t3-event-block t3-event-teaching ${bgClass}" ${customBlockStyle} data-t3-task="${t.id}" title="點擊可修改此色塊文字與顏色">
                  <div class="t3-teaching-head">
                    <span>${escapeHtml(timeRange)}</span>
                    <span>${areaTag}</span>
                  </div>
                  ${stLines}
                </div>
              `;
            }
          } else if (t.category === "exam") {
            if (hasCustomT3) {
              eventsHtml += `
                <div class="t3-event-block t3-event-exam" ${customBlockStyle} data-t3-task="${t.id}" title="點擊可修改文字、顏色或複製到其他日期">
                  <div style="white-space:pre-line;">${escapeHtml(t.customT3Text)}</div>
                </div>
              `;
            } else {
              const examLinesHtml = formatExamLinesForT3(t)
                .map((ln) => `<div>${escapeHtml(ln)}</div>`)
                .join("");

              eventsHtml += `
                <div class="t3-event-block t3-event-exam" ${customBlockStyle} data-t3-task="${t.id}" title="點擊可修改文字、顏色或複製到其他日期">
                  ${examLinesHtml}
                </div>
              `;
            }
          } else if (t.category === "aerial") {
            if (t.showOnTable3 === false) return;
            if (hasCustomT3) {
              eventsHtml += `
                <div class="t3-event-block t3-event-aerial" ${customBlockStyle} data-t3-task="${t.id}" title="點擊可修改此色塊文字與顏色">
                  <div style="white-space:pre-line;">${escapeHtml(t.customT3Text)}</div>
                </div>
              `;
            } else {
              const timeRange = `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`;
              const projHtml = escapeHtml(t.projectName || "").replace(/\n/g, "<br>");
              const pilotLine = (t.pilotMain || t.pilotSub)
                ? `<div>主手:${escapeHtml(t.pilotMain || "—")} | 副手:${escapeHtml(t.pilotSub || "—")}</div>`
                : "";
              eventsHtml += `
                <div class="t3-event-block t3-event-aerial" ${customBlockStyle} data-t3-task="${t.id}" title="點擊可修改此色塊文字與顏色">
                  ${timeRange ? `<div>${escapeHtml(timeRange)}</div>` : ""}
                  <div style="font-size:0.83rem; margin:2px 0;">${projHtml}</div>
                  ${pilotLine}
                </div>
              `;
            }
          } else {
            if (hasCustomT3) {
              eventsHtml += `
                <div class="t3-event-block t3-event-other" ${customBlockStyle} data-t3-task="${t.id}" title="點擊可修改此色塊文字與顏色">
                  <div style="white-space:pre-line;">${escapeHtml(t.customT3Text)}</div>
                </div>
              `;
            } else {
              const timeRange = t.startTime ? `${t.startTime}${t.endTime ? "~" + t.endTime : "~"}` : "";
              const titleHtml = escapeHtml(t.title || "").replace(/\n/g, "<br>");
              eventsHtml += `
                <div class="t3-event-block t3-event-other" ${customBlockStyle} data-t3-task="${t.id}" title="點擊可修改此色塊文字與顏色">
                  ${timeRange ? `<div>${escapeHtml(timeRange)}</div>` : ""}
                  <div>${titleHtml}</div>
                </div>
              `;
            }
          }
        });

        if (ov.extraCellText && ov.extraCellText.trim()) {
          const exBg = ov.extraCellBg ? `style="background-color:${escapeHtml(ov.extraCellBg)};color:${getContrastTextColor(ov.extraCellBg)};"` : "";
          eventsHtml += `
            <div class="t3-event-block t3-event-other" ${exBg}>
              <div style="white-space:pre-line;">${escapeHtml(ov.extraCellText.trim())}</div>
            </div>
          `;
        }

        tbodyHtml += `
          <td class="${tdClass}" ${tdStyle} data-t3-cell-date="${cell.dateStr}" title="點擊此格任意處可自訂底色、備註或自由填字">
            <div class="t3-day-header">
              <span class="t3-day-num">${cell.month}/${cell.day}</span>
              <div class="t3-day-notes">${notesHtml}</div>
            </div>
            <div class="t3-events-list">${eventsHtml}</div>
          </td>
        `;
      });
      tbodyHtml += "</tr>";
    });

    paper.innerHTML = `
      <div class="cal-report-title">
        <span class="editable-report-header" data-click-header="t3" title="點擊直接修改表3表頭標題">
          <span>${escapeHtml(title)}</span>
          <span class="edit-hint-pill no-print">✏️ 改表頭</span>
        </span>
      </div>
      <table class="t3-calendar">
        <thead>
          <tr>
            <th>(一)</th><th>(二)</th><th>(三)</th><th>(四)</th><th>(五)</th><th>(六)</th><th>(日)</th>
          </tr>
        </thead>
        <tbody>
          ${tbodyHtml}
        </tbody>
      </table>
    `;

    paper.querySelector("[data-click-header='t3']").addEventListener("click", () => openHeaderEditModal("t3"));

    // 點擊任務色塊：原地彈出「表3 色塊內容與顏色編輯視窗」！
    paper.querySelectorAll("[data-t3-task]").forEach((el) => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        openCellCustomModal("t3_task", el.dataset.t3Task);
      });
    });

    // 點擊日期格任意區域：彈出「表3 單日整格底色與自由文字編輯視窗」！
    paper.querySelectorAll("[data-t3-cell-date]").forEach((td) => {
      td.addEventListener("click", () => {
        openCellCustomModal("t3_cell", td.dataset.t3CellDate);
      });
    });
  }

  // =========================================================================
  // 表4：工時統計（週工時 & 月工時，任務 / 教學 / 交通往返時間分開計算）
  // =========================================================================
  function round1(num) {
    return Math.round((Number(num) || 0) * 10) / 10;
  }

  function calcDurationHours(startTime, endTime) {
    if (!startTime || !endTime) return 0;
    const sp = String(startTime).split(":").map(Number);
    const ep = String(endTime).split(":").map(Number);
    if (sp.length < 2 || ep.length < 2 || sp.some(Number.isNaN) || ep.some(Number.isNaN)) return 0;
    const diffMins = (ep[0] * 60 + ep[1]) - (sp[0] * 60 + sp[1]);
    if (diffMins <= 0) return 0;
    return round1(diffMins / 60);
  }

  function formatTaskDescForT4(t) {
    const timeStr = t.startTime ? `${t.startTime}${t.endTime ? "~" + t.endTime : ""}` : "";
    const icons = getCategoryIcons();
    if (t.category === "teaching") {
      const area = t.teachingArea || "教學";
      const stParts = (t.studentsList || []).map((s) => {
        const cls = s.classType ? `(${s.classType})` : "";
        return `${cls}${s.name}${s.detail ? " " + s.detail : ""}`.trim();
      });
      return `${icons.teaching} 【${area}】${stParts.join("、")}${timeStr ? " [" + timeStr + "]" : ""}`;
    }
    if (t.category === "exam") {
      const venue = t.examVenue || "陪考";
      const exParts = (t.examinees || []).map((ex) => {
        const cls = formatExamClassLabel(ex.classType);
        return `${cls ? "(" + cls + ")" : ""}${ex.name}`;
      });
      return `${icons.exam} 陪考【${venue}】${exParts.join("、")}${timeStr ? " [" + timeStr + "]" : ""}`;
    }
    if (t.category === "aerial") {
      const proj = (t.projectName || "航拍任務").replace(/\n/g, " ");
      return `${icons.aerial} 航拍：${proj}${timeStr ? " [" + timeStr + "]" : ""}`;
    }
    return `${icons.other} ${(t.title || "其他事項").replace(/\n/g, " ")}${timeStr ? " [" + timeStr + "]" : ""}`;
  }

  function buildTable4Data(ym) {
    const weeks = buildMondayFirstCalendarWeeks(ym);
    const mTasks = getMonthTasks(ym);

    const weekGroups = [];
    let monthAerialHr = 0;
    let monthTeachHr = 0;
    let monthExamHr = 0;
    let monthOtherHr = 0;
    let monthTrafficHr = 0;
    let monthDriveMins = 0;
    let monthWorkDays = 0;

    weeks.forEach((week, wIdx) => {
      const inMonthCells = week.filter((c) => c.inMonth);
      if (inMonthCells.length === 0) return;

      const startLabel = `${inMonthCells[0].month}/${inMonthCells[0].day}`;
      const endLabel = `${inMonthCells[inMonthCells.length - 1].month}/${inMonthCells[inMonthCells.length - 1].day}`;
      const rows = [];
      let weekAerialHr = 0;
      let weekTeachHr = 0;
      let weekExamHr = 0;
      let weekOtherHr = 0;
      let weekTrafficHr = 0;

      inMonthCells.forEach((cell) => {
        const dayTasks = mTasks.filter((t) => t.date === cell.dateStr);
        if (dayTasks.length === 0) return;

        let dayAerialHr = 0;
        let dayTeachHr = 0;
        let dayExamHr = 0;
        let dayOtherHr = 0;
        let dayDriveMins = 0;
        const descLines = [];

        dayTasks.forEach((t) => {
          const hrs = calcDurationHours(t.startTime, t.endTime);
          if (t.category === "aerial") {
            dayAerialHr += hrs;
          } else if (t.category === "teaching") {
            dayTeachHr += hrs;
          } else if (t.category === "exam") {
            dayExamHr += hrs;
          } else {
            dayOtherHr += hrs;
          }
          if (t.hasTraffic && !t.timeNotCounted) {
            dayDriveMins += Number(t.driveMinutes) || 0;
          }
          descLines.push(formatTaskDescForT4(t));
        });

        dayAerialHr = round1(dayAerialHr);
        dayTeachHr = round1(dayTeachHr);
        dayExamHr = round1(dayExamHr);
        dayOtherHr = round1(dayOtherHr);
        // 交通往返時間 = 分鐘數 / 60，四捨五入至小數點1位
        const dayTrafficHr = dayDriveMins > 0 ? round1(dayDriveMins / 60) : 0;
        const dayTotalHr = round1(dayAerialHr + dayTeachHr + dayExamHr + dayOtherHr + dayTrafficHr);

        weekAerialHr = round1(weekAerialHr + dayAerialHr);
        weekTeachHr = round1(weekTeachHr + dayTeachHr);
        weekExamHr = round1(weekExamHr + dayExamHr);
        weekOtherHr = round1(weekOtherHr + dayOtherHr);
        weekTrafficHr = round1(weekTrafficHr + dayTrafficHr);

        monthDriveMins += dayDriveMins;
        monthWorkDays += 1;

        const autoDescText = descLines.join("\n");
        const t4CustomText = (db.tableOverrides && db.tableOverrides.t4Rows && db.tableOverrides.t4Rows[cell.dateStr]) || "";
        const finalDescLines = t4CustomText ? t4CustomText.split("\n") : descLines;

        rows.push({
          dateStr: cell.dateStr,
          dateLabel: formatDateSlashWithWeekday(cell.dateStr),
          descLines: finalDescLines,
          autoDescText,
          aerialHr: dayAerialHr,
          teachHr: dayTeachHr,
          examHr: dayExamHr,
          otherHr: dayOtherHr,
          driveMins: dayDriveMins,
          trafficHr: dayTrafficHr,
          totalHr: dayTotalHr
        });
      });

      if (rows.length > 0) {
        const weekDutyHr = round1(weekAerialHr + weekTeachHr + weekExamHr + weekOtherHr);
        const weekTotalHr = round1(weekDutyHr + weekTrafficHr);
        monthAerialHr = round1(monthAerialHr + weekAerialHr);
        monthTeachHr = round1(monthTeachHr + weekTeachHr);
        monthExamHr = round1(monthExamHr + weekExamHr);
        monthOtherHr = round1(monthOtherHr + weekOtherHr);
        monthTrafficHr = round1(monthTrafficHr + weekTrafficHr);

        weekGroups.push({
          weekNum: wIdx + 1,
          rangeLabel: `${startLabel} ~ ${endLabel}`,
          rows,
          weekAerialHr,
          weekTeachHr,
          weekExamHr,
          weekOtherHr,
          weekDutyHr,
          weekTrafficHr,
          weekTotalHr
        });
      }
    });

    const monthDutyHr = round1(monthAerialHr + monthTeachHr + monthExamHr + monthOtherHr);
    const monthTotalHr = round1(monthDutyHr + monthTrafficHr);
    return {
      weekGroups,
      monthAerialHr,
      monthTeachHr,
      monthExamHr,
      monthOtherHr,
      monthDutyHr,
      monthTrafficHr,
      monthTotalHr,
      monthDriveMins,
      monthWorkDays
    };
  }

  function fmtHr(n) {
    const v = round1(n);
    return v > 0 ? v.toFixed(1) : "—";
  }

  function renderTable4() {
    const paper = $("reportTable4Paper");
    const cardsBox = $("t4MonthSummaryCards");
    const { rocYear, month } = parseYearMonth(currentMonth);
    const data = buildTable4Data(currentMonth);
    const icons = getCategoryIcons();

    if ($("tabSumHours")) {
      $("tabSumHours").textContent = `${data.monthTotalHr.toFixed(1)}h`;
    }

    if (cardsBox) {
      cardsBox.innerHTML = `
        <div class="stat-card aerial" title="點上方「🎭 改符號」可自訂圖示">
          <div class="stat-label">${escapeHtml(icons.aerial)} 航拍時數</div>
          <div class="stat-value">${data.monthAerialHr.toFixed(1)} <span style="font-size:0.84rem;font-weight:600;">hr</span></div>
          <div class="stat-sub">本月航拍執勤</div>
        </div>
        <div class="stat-card teaching" title="點上方「🎭 改符號」可自訂圖示">
          <div class="stat-label">${escapeHtml(icons.teaching)} 教學時數</div>
          <div class="stat-value">${data.monthTeachHr.toFixed(1)} <span style="font-size:0.84rem;font-weight:600;">hr</span></div>
          <div class="stat-sub">本月場地教學</div>
        </div>
        <div class="stat-card exam" title="點上方「🎭 改符號」可自訂圖示">
          <div class="stat-label">${escapeHtml(icons.exam)} 陪考時數</div>
          <div class="stat-value">${data.monthExamHr.toFixed(1)} <span style="font-size:0.84rem;font-weight:600;">hr</span></div>
          <div class="stat-sub">本月考場陪考</div>
        </div>
        <div class="stat-card" title="點上方「🎭 改符號」可自訂圖示">
          <div class="stat-label">${escapeHtml(icons.other)} 其他時數</div>
          <div class="stat-value">${data.monthOtherHr.toFixed(1)} <span style="font-size:0.84rem;font-weight:600;">hr</span></div>
          <div class="stat-sub">會議 / 維修 / 其他</div>
        </div>
        <div class="stat-card traffic" title="點上方「🎭 改符號」可自訂圖示">
          <div class="stat-label">${escapeHtml(icons.traffic)} 交通往返</div>
          <div class="stat-value">${data.monthTrafficHr.toFixed(1)} <span style="font-size:0.84rem;font-weight:600;">hr</span></div>
          <div class="stat-sub">共 ${data.monthDriveMins} 分鐘</div>
        </div>
        <div class="stat-card" style="border-left-color:#2563eb;" title="點上方「🎭 改符號」可自訂圖示">
          <div class="stat-label">${escapeHtml(icons.total)} 本月總工時</div>
          <div class="stat-value">${data.monthTotalHr.toFixed(1)} <span style="font-size:0.84rem;font-weight:600;">hr</span></div>
          <div class="stat-sub">執勤 ${data.monthDutyHr.toFixed(1)}h ＋ 交通 ${data.monthTrafficHr.toFixed(1)}h</div>
        </div>
      `;
    }

    if (!paper) return;

    let tbodyHtml = "";
    if (data.weekGroups.length === 0) {
      tbodyHtml = `
        <tr>
          <td colspan="8" style="text-align:center; padding:30px; color:#64748b;">
            ${rocYear}年${month}月 尚無航拍、教學、陪考或其他紀錄，無法統計工時。
          </td>
        </tr>
      `;
    } else {
      data.weekGroups.forEach((wg) => {
        tbodyHtml += `
          <tr class="t4-week-header-row">
            <td colspan="8">📅 第 ${wg.weekNum} 週（${escapeHtml(wg.rangeLabel)}）</td>
          </tr>
        `;
        wg.rows.forEach((r) => {
          const linesHtml = r.descLines.map((ln) => `<div class="t4-item-line">${escapeHtml(ln)}</div>`).join("");
          const trafficCell = r.trafficHr > 0
            ? `${r.trafficHr.toFixed(1)}<div style="font-size:0.7rem; color:#475569; font-weight:600;">(${r.driveMins}分)</div>`
            : "—";
          tbodyHtml += `
            <tr>
              <td class="t4-col-date">${escapeHtml(r.dateLabel)}</td>
              <td class="t4-col-desc t4-editable" data-t4-date="${r.dateStr}" title="點擊可自由編輯執勤內容（按 Enter 可換行）">${linesHtml}</td>
              <td class="t4-col-num">${fmtHr(r.aerialHr)}</td>
              <td class="t4-col-num">${fmtHr(r.teachHr)}</td>
              <td class="t4-col-num">${fmtHr(r.examHr)}</td>
              <td class="t4-col-num">${fmtHr(r.otherHr)}</td>
              <td class="t4-col-num t4-col-traffic">${trafficCell}</td>
              <td class="t4-col-num">${r.totalHr.toFixed(1)}</td>
            </tr>
          `;
        });
        tbodyHtml += `
          <tr class="t4-week-subtotal-row">
            <td colspan="2" style="text-align:right;">第 ${wg.weekNum} 週工時小計（執勤 ${wg.weekDutyHr.toFixed(1)} hr）</td>
            <td class="t4-col-num">${wg.weekAerialHr.toFixed(1)}</td>
            <td class="t4-col-num">${wg.weekTeachHr.toFixed(1)}</td>
            <td class="t4-col-num">${wg.weekExamHr.toFixed(1)}</td>
            <td class="t4-col-num">${wg.weekOtherHr.toFixed(1)}</td>
            <td class="t4-col-num t4-col-traffic">${wg.weekTrafficHr.toFixed(1)}</td>
            <td class="t4-col-num">${wg.weekTotalHr.toFixed(1)}</td>
          </tr>
        `;
      });

      tbodyHtml += `
        <tr class="t4-month-total-row">
          <td colspan="2" style="text-align:right;">${rocYear}年${month}月 月工時總計（執勤 ${data.monthDutyHr.toFixed(1)} hr）</td>
          <td class="t4-col-num">${data.monthAerialHr.toFixed(1)}</td>
          <td class="t4-col-num">${data.monthTeachHr.toFixed(1)}</td>
          <td class="t4-col-num">${data.monthExamHr.toFixed(1)}</td>
          <td class="t4-col-num">${data.monthOtherHr.toFixed(1)}</td>
          <td class="t4-col-num t4-col-traffic">${data.monthTrafficHr.toFixed(1)}</td>
          <td class="t4-col-num">${data.monthTotalHr.toFixed(1)}</td>
        </tr>
        <tr class="t4-bottom-labels-row">
          <td colspan="2" style="text-align:right; color:#64748b;">欄位對照 ➔</td>
          <td class="t4-col-num">航拍</td>
          <td class="t4-col-num">教學</td>
          <td class="t4-col-num">陪考</td>
          <td class="t4-col-num">其他</td>
          <td class="t4-col-num t4-col-traffic">交通</td>
          <td class="t4-col-num">合計</td>
        </tr>
      `;
    }

    paper.innerHTML = `
      <div class="cal-report-title" style="justify-content:space-between; margin-bottom:12px;">
        <span style="font-size:1.35rem; font-weight:800;">${escapeHtml(icons.total)} ${rocYear}年${month}月 工時統計表（週工時 ＆ 月工時）</span>
        <span style="font-size:0.84rem; font-weight:600; color:#475569;">單位：小時 (hr) ・ 出勤 ${data.monthWorkDays} 天</span>
      </div>
      <table class="t4-table">
        <thead>
          <tr>
            <th class="t4-col-date">日期<br>(星期)</th>
            <th class="t4-col-desc" style="text-align:center;">執勤內容（含場地與班別）</th>
            <th class="t4-col-num">${escapeHtml(icons.aerial)} 航拍<br>(hr)</th>
            <th class="t4-col-num">${escapeHtml(icons.teaching)} 教學<br>(hr)</th>
            <th class="t4-col-num">${escapeHtml(icons.exam)} 陪考<br>(hr)</th>
            <th class="t4-col-num">${escapeHtml(icons.other)} 其他<br>(hr)</th>
            <th class="t4-col-num t4-col-traffic">${escapeHtml(icons.traffic)} 交通往返<br>(hr)</th>
            <th class="t4-col-num">${escapeHtml(icons.total)} 單日合計<br>(hr)</th>
          </tr>
        </thead>
        <tbody>
          ${tbodyHtml}
        </tbody>
      </table>
    `;

    paper.querySelectorAll("[data-t4-date]").forEach((td) => {
      td.addEventListener("click", () => openCellCustomModal("t4_row", td.dataset.t4Date));
    });
  }

  function exportTable4Excel() {
    const { rocYear, month } = parseYearMonth(currentMonth);
    const data = buildTable4Data(currentMonth);
    const icons = getCategoryIcons();
    const t4TrafficBg = (db.settings && db.settings.colors && db.settings.colors.t4TrafficBg) || DEFAULT_COLORS.t4TrafficBg || "#e0f2fe";

    let rowsHtml = "";
    data.weekGroups.forEach((wg) => {
      rowsHtml += `<tr><td colspan="8" style="background:#e2e8f0; font-weight:bold; border:1px solid #444; padding:6px;">第 ${wg.weekNum} 週（${escapeHtml(wg.rangeLabel)}）</td></tr>`;
      wg.rows.forEach((r) => {
        const desc = r.descLines.map(escapeHtml).join('<br style="mso-data-placement:same-cell;"/>');
        rowsHtml += `
          <tr>
            <td style="border:1px solid #444; text-align:center; font-weight:bold;">${escapeHtml(r.dateLabel)}</td>
            <td style="border:1px solid #444; padding:5px;">${desc}</td>
            <td style="border:1px solid #444; text-align:center;">${fmtHr(r.aerialHr)}</td>
            <td style="border:1px solid #444; text-align:center;">${fmtHr(r.teachHr)}</td>
            <td style="border:1px solid #444; text-align:center;">${fmtHr(r.examHr)}</td>
            <td style="border:1px solid #444; text-align:center;">${fmtHr(r.otherHr)}</td>
            <td style="border:1px solid #444; text-align:center; background:${t4TrafficBg};">${r.trafficHr > 0 ? r.trafficHr.toFixed(1) : "—"}</td>
            <td style="border:1px solid #444; text-align:center; font-weight:bold;">${r.totalHr.toFixed(1)}</td>
          </tr>
        `;
      });
      rowsHtml += `
        <tr style="background:#eff6ff; font-weight:bold;">
          <td colspan="2" style="border:1px solid #3b82f6; text-align:right; padding:6px;">第 ${wg.weekNum} 週工時小計（執勤 ${wg.weekDutyHr.toFixed(1)} hr）</td>
          <td style="border:1px solid #3b82f6; text-align:center;">${wg.weekAerialHr.toFixed(1)}</td>
          <td style="border:1px solid #3b82f6; text-align:center;">${wg.weekTeachHr.toFixed(1)}</td>
          <td style="border:1px solid #3b82f6; text-align:center;">${wg.weekExamHr.toFixed(1)}</td>
          <td style="border:1px solid #3b82f6; text-align:center;">${wg.weekOtherHr.toFixed(1)}</td>
          <td style="border:1px solid #3b82f6; text-align:center; background:${t4TrafficBg};">${wg.weekTrafficHr.toFixed(1)}</td>
          <td style="border:1px solid #3b82f6; text-align:center;">${wg.weekTotalHr.toFixed(1)}</td>
        </tr>
      `;
    });

    rowsHtml += `
      <tr style="background:#fef3c7; font-weight:bold; font-size:11pt;">
        <td colspan="2" style="border:2px solid #000; text-align:right; padding:8px;">${rocYear}年${month}月 月工時總計（執勤 ${data.monthDutyHr.toFixed(1)} hr）</td>
        <td style="border:2px solid #000; text-align:center;">${data.monthAerialHr.toFixed(1)}</td>
        <td style="border:2px solid #000; text-align:center;">${data.monthTeachHr.toFixed(1)}</td>
        <td style="border:2px solid #000; text-align:center;">${data.monthExamHr.toFixed(1)}</td>
        <td style="border:2px solid #000; text-align:center;">${data.monthOtherHr.toFixed(1)}</td>
        <td style="border:2px solid #000; text-align:center; background:${t4TrafficBg};">${data.monthTrafficHr.toFixed(1)}</td>
        <td style="border:2px solid #000; text-align:center;">${data.monthTotalHr.toFixed(1)}</td>
      </tr>
      <tr style="background:#f8fafc; font-weight:bold; font-size:9.5pt; color:#334155;">
        <td colspan="2" style="border:1px solid #94a3b8; text-align:right; padding:5px;">欄位對照 ➔</td>
        <td style="border:1px solid #94a3b8; text-align:center;">航拍</td>
        <td style="border:1px solid #94a3b8; text-align:center;">教學</td>
        <td style="border:1px solid #94a3b8; text-align:center;">陪考</td>
        <td style="border:1px solid #94a3b8; text-align:center;">其他</td>
        <td style="border:1px solid #94a3b8; text-align:center; background:${t4TrafficBg};">交通</td>
        <td style="border:1px solid #94a3b8; text-align:center;">合計</td>
      </tr>
    `;

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8"></head>
      <body style="font-family:'Microsoft JhengHei',sans-serif;">
        <h2>${rocYear}年${month}月 工時統計表（週工時 & 月工時）</h2>
        <table style="border-collapse:collapse; border:2px solid #000;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="border:2px solid #000; width:105px; padding:8px;">日期(星期)</th>
              <th style="border:2px solid #000; width:340px; padding:8px;">執勤內容（含場地與班別）</th>
              <th style="border:2px solid #000; width:75px; padding:8px;">${escapeHtml(icons.aerial)} 航拍(hr)</th>
              <th style="border:2px solid #000; width:75px; padding:8px;">${escapeHtml(icons.teaching)} 教學(hr)</th>
              <th style="border:2px solid #000; width:75px; padding:8px;">${escapeHtml(icons.exam)} 陪考(hr)</th>
              <th style="border:2px solid #000; width:75px; padding:8px;">${escapeHtml(icons.other)} 其他(hr)</th>
              <th style="border:2px solid #000; width:85px; padding:8px; background:${t4TrafficBg};">${escapeHtml(icons.traffic)} 交通往返(hr)</th>
              <th style="border:2px solid #000; width:85px; padding:8px;">${escapeHtml(icons.total)} 單日合計(hr)</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body></html>
    `;

    downloadBlob(new Blob(["\ufeff" + html], { type: "application/vnd.ms-excel;charset=utf-8" }), `表4_工時統計_${rocYear}年${month}月.xls`);
    showToast("📊 已匯出 表4 工時統計 Excel 檔案！");
  }

  // =========================================================================
  // 設定頁：參數、常用路線庫、學員名冊管理
  // =========================================================================
  function resetRoutePresetForm() {
    $("editRouteId").value = "";
    $("routeFormCardTitle").textContent = "🛣️ 常用路線與場地預設庫";
    $("btnSaveRoutePreset").textContent = "+ 新增常用路線";
    $("btnCancelEditRoute").style.display = "none";

    $("newRtArea").value = "";
    $("newRtT2").value = "";
    setPresetRouteMode("roundtrip");
    $("newRtOrigin").value = db.settings.defaultOrigin || "鹿港";
    $("newRtDest").value = "";

    $("chkNewRtKmNotCounted").checked = false;
    $("newRtKmOne").disabled = false;
    $("newRtKmOne").placeholder = "輸入單程公里數";
    $("newRtKmOne").value = "";

    $("presetStopsContainer").innerHTML = "";

    $("chkNewRtTimeNotCounted").checked = false;
    $("newRtMin").disabled = false;
    $("newRtMin").placeholder = "輸入分鐘";
    $("newRtMin").value = "";

    $("newRtEtag").value = "0";
    $("newRtClaim").checked = true;
  }

  function startEditRoutePreset(rtId) {
    const rt = db.routes.find((r) => r.id === rtId);
    if (!rt) return;

    $("editRouteId").value = rt.id;
    $("routeFormCardTitle").textContent = `✏️ 編輯路線：${rt.areaName}`;
    $("btnSaveRoutePreset").textContent = "💾 儲存路線修改";
    $("btnCancelEditRoute").style.display = "inline-flex";

    $("newRtArea").value = rt.areaName || "";
    $("newRtT2").value = rt.table2Label || "";

    if (rt.routeMode === "multistop" && Array.isArray(rt.stops) && rt.stops.length > 0) {
      setPresetRouteMode("multistop");
      $("presetStopsContainer").innerHTML = "";
      rt.stops.forEach((leg) => addMultistopLegRow("presetStopsContainer", leg));
    } else {
      setPresetRouteMode("roundtrip");
      $("newRtOrigin").value = rt.origin || db.settings.defaultOrigin || "鹿港";
      $("newRtDest").value = rt.destination || "";
      const kmNc = Boolean(rt.kmNotCounted);
      $("chkNewRtKmNotCounted").checked = kmNc;
      $("newRtKmOne").disabled = kmNc;
      $("newRtKmOne").placeholder = kmNc ? "不計" : "輸入單程公里數";
      $("newRtKmOne").value = kmNc ? "" : (rt.kmOut ?? 0);
    }

    const timeNc = Boolean(rt.timeNotCounted);
    $("chkNewRtTimeNotCounted").checked = timeNc;
    $("newRtMin").disabled = timeNc;
    $("newRtMin").placeholder = timeNc ? "不計" : "輸入分鐘";
    $("newRtMin").value = timeNc ? "" : (rt.driveMinutes ?? 0);

    $("newRtEtag").value = rt.etag ?? 0;
    $("newRtClaim").checked = rt.kmNotCounted ? false : Boolean(rt.claimKm);
    $("routePresetCard").scrollIntoView({ behavior: "smooth" });
  }

  function updateStudentLinkedPreview(studentName) {
    const classBox = $("stLinkedClassDatesPreview");
    const examBox = $("stLinkedExamInfoPreview");
    if (!classBox || !examBox) return;

    const name = (studentName || "").trim();
    if (!name) {
      classBox.textContent = "輸入或編輯學員後，會自動顯示系統中所有教學上課日期";
      examBox.textContent = "輸入或編輯學員後，會自動顯示系統中所有陪考與報考級別紀錄";
      return;
    }

    const { classRecords, examRecords } = getStudentLinkedHistory(name);
    if (classRecords.length > 0) {
      classBox.textContent =
        `🔗 系統自動連動上課紀錄（共 ${classRecords.length} 堂）：\n` +
        classRecords
          .map((r) => `・${r.dateLabel} ${r.timeRange} [${r.area}] ${r.classType} ${r.detail}`.trim())
          .join("\n");
    } else {
      classBox.textContent = "🔗 系統中目前尚無此學員的教學上課紀錄（於「任務登錄」新增後會自動連動顯示）";
    }

    if (examRecords.length > 0) {
      examBox.textContent =
        `🔗 系統自動連動陪考紀錄（共 ${examRecords.length} 場）：\n` +
        examRecords
          .map((r) => `・${r.dateLabel} ${r.timeRange} ${r.venue ? `[${r.venue}]` : ""} (${r.classType}) ${r.detail}`.trim())
          .join("\n");
    } else {
      examBox.textContent = "🔗 系統中目前尚無此學員的陪考紀錄（於「3.陪考」新增後會自動連動顯示）";
    }
  }

  function renderStudentLicensesPicker() {
    const wrap = $("stLicensesPicker");
    if (!wrap) return;
    const options = getLicenseOptionsList();
    wrap.innerHTML = options
      .map((lic, idx) => {
        const isSel = selectedFormLicenses.has(lic);
        return `
          <span class="license-pick-chip ${isSel ? "selected" : ""}" data-toggle-lic="${escapeHtml(lic)}">
            <span>${isSel ? "✓ " : ""}${escapeHtml(lic)}</span>
            <button type="button" class="license-del-x" data-del-lic-opt="${idx}" title="移除此證照選項">✕</button>
          </span>
        `;
      })
      .join("");

    wrap.querySelectorAll("[data-toggle-lic]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target && e.target.closest("[data-del-lic-opt]")) return;
        const val = el.dataset.toggleLic;
        if (selectedFormLicenses.has(val)) selectedFormLicenses.delete(val);
        else selectedFormLicenses.add(val);
        renderStudentLicensesPicker();
      });
    });

    wrap.querySelectorAll("[data-del-lic-opt]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const i = Number(btn.dataset.delLicOpt);
        const cur = [...getLicenseOptionsList()];
        if (cur.length <= 1) {
          showToast("至少需保留一個證照選項");
          return;
        }
        const removed = cur[i];
        pushUndoSnapshot(`移除證照選項 ${removed}`);
        cur.splice(i, 1);
        selectedFormLicenses.delete(removed);
        db.settings.licenseOptions = cur;
        saveDatabase(db);
        renderStudentLicensesPicker();
        showToast(`🗑️ 已移除證照選項「${removed}」`);
      });
    });
  }

  function resetStudentDirForm() {
    $("editStudentId").value = "";
    $("studentFormCardTitle").textContent = "👥 學員名冊與詳細資料建檔";
    $("btnAddStudentDir").textContent = "+ 新增學員資料";
    $("btnCancelEditStudent").style.display = "none";
    $("newStName").value = "";
    $("newStAge").value = "";
    $("newStOccupation").value = "";
    if ($("newStLocation")) $("newStLocation").value = "";
    $("newStClass").innerHTML = buildClassTypeOptionsHtml(getClassTypesList()[0] || "團體班", false);
    $("newStArea").value = "中彰";
    $("newStCourse").value = "";
    $("newStClassDatesNote").value = "";
    $("newStExamInfoNote").value = "";
    $("newStDetails").value = "";
    selectedFormLicenses = new Set();
    renderStudentLicensesPicker();
    updateStudentLinkedPreview("");
  }

  function startEditStudentDir(stId) {
    const st = db.students.find((s) => s.id === stId);
    if (!st) return;
    $("editStudentId").value = st.id;
    $("studentFormCardTitle").textContent = `✏️ 編輯學員：${st.name}`;
    $("btnAddStudentDir").textContent = "💾 儲存學員修改";
    $("btnCancelEditStudent").style.display = "inline-flex";
    $("newStName").value = st.name || "";
    $("newStAge").value = st.age || "";
    $("newStOccupation").value = st.occupation || "";
    if ($("newStLocation")) $("newStLocation").value = st.location || "";
    $("newStClass").innerHTML = buildClassTypeOptionsHtml(st.classType || getClassTypesList()[0], true);
    $("newStArea").value = st.defaultArea || "";
    $("newStCourse").value = st.course || "";
    $("newStClassDatesNote").value = st.classDatesNote || "";
    $("newStExamInfoNote").value = st.examInfoNote || "";
    $("newStDetails").value = st.details || "";
    selectedFormLicenses = new Set(Array.isArray(st.ownedLicenses) ? st.ownedLicenses : []);
    renderStudentLicensesPicker();
    updateStudentLinkedPreview(st.name || "");
    $("studentDirCard").scrollIntoView({ behavior: "smooth", block: "start" });
    $("newStName").focus();
  }

  function renderStudentsTab() {
    const totalCount = db.students.length;
    if ($("tabCountStudents")) $("tabCountStudents").textContent = `${totalCount}人`;

    // 同步篩選班別下拉選單
    const filterSel = $("studentFilterClass");
    if (filterSel) {
      const classes = getClassTypesList();
      const prev = studentFilterClassVal;
      filterSel.innerHTML =
        `<option value="all">全部班別</option>` +
        classes.map((c) => `<option value="${escapeHtml(c)}" ${c === prev ? "selected" : ""}>${escapeHtml(c)}</option>`).join("");
    }

    renderStudentLicensesPicker();

    const container = $("studentsDirCards");
    if (!container) return;

    const q = (studentSearchQuery || "").trim().toLowerCase();
    const filtered = db.students.filter((s) => {
      if (
        studentFilterClassVal !== "all" &&
        s.classType !== studentFilterClassVal &&
        resolveCanonicalClassType(s.classType) !== studentFilterClassVal
      ) {
        return false;
      }
      if (!q) return true;
      const hay = [
        s.name,
        s.age,
        s.occupation,
        s.location,
        s.classType,
        s.defaultArea,
        s.course,
        s.classDatesNote,
        s.examInfoNote,
        ...(Array.isArray(s.ownedLicenses) ? s.ownedLicenses : []),
        s.details
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    if ($("studentCountBadge")) {
      $("studentCountBadge").textContent = q || studentFilterClassVal !== "all"
        ? `符合 ${filtered.length} / ${totalCount} 人`
        : `共 ${totalCount} 人`;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="text-align:center; padding:32px 16px; color:var(--text-muted); font-size:0.9rem;">
          ${totalCount === 0 ? "目前名冊尚無學員資料，請於左側新增第一位學員。" : "找不到符合搜尋條件的學員，請嘗試其他關鍵字。"}
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((s) => {
        const { classRecords, examRecords } = getStudentLinkedHistory(s.name);
        const linkedClassText = classRecords.length > 0
          ? classRecords.map((r) => `${r.dateLabel.split(" ")[0]}${r.detail ? "(" + r.detail + ")" : ""}`).join("、")
          : "";
        const linkedExamText = examRecords.length > 0
          ? examRecords.map((r) => `${r.dateLabel.split(" ")[0]} ${r.detail || r.venue}`).join("；")
          : "";

        const licHtml = Array.isArray(s.ownedLicenses) && s.ownedLicenses.length > 0
          ? s.ownedLicenses.map((l) => `<span class="st-lic-badge">${escapeHtml(l)}</span>`).join("")
          : `<span style="color:#94a3b8;">未填寫</span>`;

        const clsBg = getClassTypeColor(s.classType);
        const clsFg = getContrastTextColor(clsBg);
        const metaTags = [
          s.classType ? `<span class="cat-badge" style="background:${escapeHtml(clsBg)}; color:${escapeHtml(clsFg)};">${escapeHtml(s.classType)}</span>` : "",
          s.defaultArea ? `<span>📍 ${escapeHtml(s.defaultArea)}</span>` : "",
          s.age ? `<span>🎂 ${escapeHtml(s.age)}歲</span>` : "",
          s.occupation ? `<span>💼 ${escapeHtml(s.occupation)}</span>` : "",
          s.location ? `<span>🏠 ${escapeHtml(s.location)}</span>` : ""
        ]
          .filter(Boolean)
          .join("");

        return `
          <div class="student-crm-card" style="border-left:4px solid ${escapeHtml(clsBg)};">
            <div class="student-crm-head">
              <div>
                <div class="student-crm-name">${escapeHtml(s.name)}</div>
                <div class="student-crm-meta">${metaTags}</div>
              </div>
              <div style="display:flex; gap:6px;">
                <button type="button" class="btn btn-sm btn-secondary" data-edit-st="${s.id}">✏️ 編輯</button>
                <button type="button" class="btn btn-sm btn-danger" data-del-st="${s.id}">🗑️ 刪除</button>
              </div>
            </div>
            <div class="student-crm-grid">
              <div class="student-crm-row-full">
                <span class="student-crm-label">📚 報名課程：</span>
                <span style="white-space:pre-line;">${escapeHtml(s.course || "—")}</span>
              </div>
              <div class="student-crm-row-full">
                <span class="student-crm-label">📅 上課日期：</span>
                ${linkedClassText ? `<span style="color:#1d4ed8; font-weight:700;">[系統連動 ${classRecords.length}堂] ${escapeHtml(linkedClassText)}</span>` : ""}
                ${s.classDatesNote ? `<div style="white-space:pre-line; margin-top:2px;">${escapeHtml(s.classDatesNote)}</div>` : (!linkedClassText ? "—" : "")}
              </div>
              <div class="student-crm-row-full">
                <span class="student-crm-label">🏅 報考資訊：</span>
                ${linkedExamText ? `<span style="color:#7e22ce; font-weight:700;">[系統連動] ${escapeHtml(linkedExamText)}</span>` : ""}
                ${s.examInfoNote ? `<div style="white-space:pre-line; margin-top:2px;">${escapeHtml(s.examInfoNote)}</div>` : (!linkedExamText ? "—" : "")}
              </div>
              <div class="student-crm-row-full">
                <span class="student-crm-label">🪪 擁有證照：</span>
                ${licHtml}
              </div>
              <div class="student-crm-row-full">
                <span class="student-crm-label">📝 備註：</span>
                <span style="white-space:pre-line;">${escapeHtml(s.details || "—")}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll("[data-edit-st]").forEach((b) =>
      b.addEventListener("click", () => startEditStudentDir(b.dataset.editSt))
    );
    container.querySelectorAll("[data-del-st]").forEach((b) =>
      b.addEventListener("click", () => {
        const st = db.students.find((x) => x.id === b.dataset.delSt);
        if (!st) return;
        if (!confirm(`確定要刪除學員「${st.name}」的名冊資料嗎？`)) return;
        pushUndoSnapshot(`刪除學員 ${st.name}`);
        db.students = db.students.filter((s) => s.id !== b.dataset.delSt);
        if ($("editStudentId").value === b.dataset.delSt) {
          resetStudentDirForm();
        }
        saveDatabase(db);
        renderAll();
        showToast(`🗑️ 已刪除學員「${st.name}」`);
      })
    );
  }

  function bindStudentsEvents() {
    // 表單內單行欄位按 Enter 跳下一欄；textarea 按 Enter 自然換行，絕不誤觸送出
    $("studentDirForm").addEventListener("submit", (e) => e.preventDefault());
    $("studentDirForm").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        const tag = (e.target.tagName || "").toUpperCase();
        if (tag === "TEXTAREA" || e.target.type === "button" || e.target.id === "newLicenseOptionInput") {
          return;
        }
        e.preventDefault();
        const focusables = Array.from(
          $("studentDirForm").querySelectorAll("input:not([type='hidden']):not(:disabled), select:not(:disabled), textarea:not(:disabled)")
        ).filter((el) => el.offsetParent !== null && el.id !== "newLicenseOptionInput");
        const idx = focusables.indexOf(e.target);
        if (idx >= 0 && idx + 1 < focusables.length) {
          focusables[idx + 1].focus();
        }
      }
    });

    $("newStName").addEventListener("input", (e) => {
      updateStudentLinkedPreview(e.target.value);
    });

    $("btnCancelEditStudent").addEventListener("click", resetStudentDirForm);
    $("btnClearStudentForm").addEventListener("click", resetStudentDirForm);

    $("btnAddLicenseOption").addEventListener("click", () => {
      const val = $("newLicenseOptionInput").value.trim();
      if (!val) {
        showToast("請輸入要新增的證照名稱");
        return;
      }
      const cur = [...getLicenseOptionsList()];
      if (!cur.includes(val)) {
        pushUndoSnapshot(`新增證照選項 ${val}`);
        cur.push(val);
        db.settings.licenseOptions = cur;
        saveDatabase(db);
      }
      selectedFormLicenses.add(val);
      $("newLicenseOptionInput").value = "";
      renderStudentLicensesPicker();
      showToast(`✅ 已新增並勾選證照「${val}」`);
    });

    $("newLicenseOptionInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        $("btnAddLicenseOption").click();
      }
    });

    $("btnResetLicenseOptions").addEventListener("click", () => {
      pushUndoSnapshot("恢復預設證照清單");
      db.settings.licenseOptions = [...DEFAULT_LICENSE_OPTIONS];
      saveDatabase(db);
      renderStudentLicensesPicker();
      showToast("↺ 已恢復預設證照選項清單");
    });

    $("btnAddStudentDir").addEventListener("click", () => {
      const name = $("newStName").value.trim();
      if (!name) {
        showToast("請輸入學員姓名");
        $("newStName").focus();
        return;
      }
      const editingStId = $("editStudentId").value;
      const payload = {
        name,
        age: $("newStAge").value.trim(),
        occupation: $("newStOccupation").value.trim(),
        location: $("newStLocation") ? $("newStLocation").value.trim() : "",
        classType: $("newStClass").value,
        defaultArea: $("newStArea").value.trim(),
        course: $("newStCourse").value.trim(),
        classDatesNote: $("newStClassDatesNote").value.trim(),
        examInfoNote: $("newStExamInfoNote").value.trim(),
        ownedLicenses: Array.from(selectedFormLicenses),
        details: $("newStDetails").value.trim()
      };

      pushUndoSnapshot(editingStId ? `編輯學員 ${name}` : `新增/更新學員 ${name}`);

      if (editingStId) {
        const target = db.students.find((s) => s.id === editingStId);
        if (target) {
          Object.assign(target, payload);
        } else {
          db.students.push({ id: editingStId, phone: "", ...payload });
        }
      } else {
        const existing = db.students.find((s) => s.name === name);
        if (existing) {
          Object.assign(existing, payload);
        } else {
          db.students.push({ id: uid("st"), phone: "", ...payload });
        }
      }

      resetStudentDirForm();
      saveDatabase(db);
      renderAll();
      showToast(editingStId ? `✅ 已儲存「${name}」的學員資料修改！` : `✅ 已儲存學員「${name}」至名冊！`);
    });

    $("studentSearchInput").addEventListener("input", (e) => {
      studentSearchQuery = e.target.value || "";
      renderStudentsTab();
    });

    $("studentFilterClass").addEventListener("change", (e) => {
      studentFilterClassVal = e.target.value || "all";
      renderStudentsTab();
    });
  }

  function renderSettingsTab() {
    $("setDefaultOrigin").value = db.settings.defaultOrigin || "鹿港";
    $("setMonthlyLeaveTarget").value = db.settings.monthlyLeaveTarget ?? 12;
    $("setDefaultExamVenue").value = db.settings.defaultExamVenue || "弘光科技大學";
    $("setDefaultCoach").value = db.settings.defaultCoach || "C. Chen_";
    $("setEvKm").value = db.settings.evKmPerUnit ?? 6;
    $("setEvPrice").value = db.settings.evPricePerUnit ?? 5;
    $("setT2Template").value =
      (db.settings.headers && db.settings.headers.t2TitleTemplate) || DEFAULT_HEADERS.t2TitleTemplate;
    $("setT3Template").value =
      (db.settings.headers && db.settings.headers.t3TitleTemplate) || DEFAULT_HEADERS.t3TitleTemplate;

    const rtTable = $("routesPresetTable");
    rtTable.innerHTML = `
      <thead>
        <tr>
          <th>簡稱(表2)</th>
          <th>路線內容</th>
          <th>里程 / 時間</th>
          <th>eTag</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        ${db.routes
          .map((r) => {
            const routeText =
              r.routeMode === "multistop" && Array.isArray(r.stops) && r.stops.length > 0
                ? "⛓️ " + [r.stops[0].from, ...r.stops.map((s) => s.to)].filter(Boolean).join("→")
                : `${r.origin || "鹿港"}↔${r.destination}`;
            const kmText = r.kmNotCounted ? "不計" : (r.claimKm ? `${formatNum(r.kmTotal)}km` : `${formatNum(r.kmTotal)}km(不計補助)`);
            const timeText = r.timeNotCounted ? "不計" : `${r.driveMinutes || 0}分`;
            return `
              <tr>
                <td><strong>${escapeHtml(r.areaName)}</strong> (${escapeHtml(r.table2Label || r.areaName)})</td>
                <td style="font-size:0.8rem;">${escapeHtml(routeText)}</td>
                <td>${escapeHtml(kmText)} / ${escapeHtml(timeText)}</td>
                <td>$${r.etag || 0}</td>
                <td style="white-space:nowrap;">
                  <button type="button" class="btn btn-sm btn-secondary" data-edit-rt="${r.id}" style="padding:3px 7px;">編輯</button>
                  <button type="button" class="btn btn-sm btn-danger" data-del-rt="${r.id}" style="padding:3px 7px;">✕</button>
                </td>
              </tr>
            `;
          })
          .join("")}
      </tbody>
    `;

    rtTable.querySelectorAll("[data-edit-rt]").forEach((b) =>
      b.addEventListener("click", () => startEditRoutePreset(b.dataset.editRt))
    );
    rtTable.querySelectorAll("[data-del-rt]").forEach((b) =>
      b.addEventListener("click", () => {
        pushUndoSnapshot("刪除常用路線");
        db.routes = db.routes.filter((r) => r.id !== b.dataset.delRt);
        if ($("editRouteId").value === b.dataset.delRt) resetRoutePresetForm();
        saveDatabase(db);
        renderAll();
      })
    );

    // 渲染客製化教學 / 陪考班別標籤（含自訂顏色，即時連動學員名冊）
    const classWrap = $("classTypesTags");
    if (classWrap) {
      const classes = getClassTypesList();
      classWrap.innerHTML = classes
        .map((cl, idx) => {
          const clColor = getClassTypeColor(cl);
          const clFg = getContrastTextColor(clColor);
          return `
          <span class="chip-btn" style="cursor:default; display:inline-flex; align-items:center; gap:6px; padding:4px 10px; background:${escapeHtml(clColor)}; color:${escapeHtml(clFg)}; border-color:${escapeHtml(clColor)};">
            <input type="color" data-class-color-idx="${idx}" value="${escapeHtml(clColor)}" title="點此修改「${escapeHtml(cl)}」班別顏色（同步連動學員名冊）" style="width:20px; height:20px; border:1.5px solid rgba(255,255,255,0.85); border-radius:4px; padding:0; background:transparent; cursor:pointer;" />
            <span style="font-weight:700;">${escapeHtml(cl)}</span>
            <button type="button" data-del-cltype="${idx}" style="border:none; background:rgba(255,255,255,0.82); color:#dc2626; font-weight:800; cursor:pointer; padding:0 4px; border-radius:4px; line-height:1.2;" title="移除此班別">✕</button>
          </span>
        `;
        })
        .join("");
      classWrap.querySelectorAll("[data-class-color-idx]").forEach((inp) => {
        const i = Number(inp.dataset.classColorIdx);
        const clName = classes[i];
        inp.addEventListener("input", () => {
          if (!db.settings.classTypeColors) db.settings.classTypeColors = { ...DEFAULT_CLASS_TYPE_COLORS };
          db.settings.classTypeColors[clName] = inp.value;
          const chip = inp.closest(".chip-btn");
          if (chip) {
            chip.style.background = inp.value;
            chip.style.borderColor = inp.value;
            chip.style.color = getContrastTextColor(inp.value);
          }
          saveDatabase(db);
          renderStudentsTab();
        });
        inp.addEventListener("change", () => {
          showToast(`🎨 已更新「${clName}」班別顏色並連動學員名冊！`);
        });
      });
      classWrap.querySelectorAll("[data-del-cltype]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.delCltype);
          const cur = [...getClassTypesList()];
          if (cur.length <= 1) {
            showToast("至少需保留一個班別選項");
            return;
          }
          pushUndoSnapshot(`移除班別 ${cur[i]}`);
          cur.splice(i, 1);
          db.settings.classTypes = cur;
          saveDatabase(db);
          refreshClassTypeDropdowns();
          renderSettingsTab();
          showToast("🗑️ 已移除班別選項");
        });
      });
    }
    refreshClassTypeDropdowns();

    // 渲染客製化陪考報考級別標籤
    const levelsWrap = $("examLevelsTags");
    if (levelsWrap) {
      const levels = getExamLevelsList();
      levelsWrap.innerHTML = levels
        .map(
          (lv, idx) => `
          <span class="chip-btn" style="cursor:default; display:inline-flex; align-items:center; gap:6px; padding:4px 10px;">
            <span>${escapeHtml(lv)}</span>
            <button type="button" data-del-exlv="${idx}" style="border:none; background:none; color:#dc2626; font-weight:800; cursor:pointer; padding:0 2px;" title="移除此級別">✕</button>
          </span>
        `
        )
        .join("");
      levelsWrap.querySelectorAll("[data-del-exlv]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.delExlv);
          const cur = [...getExamLevelsList()];
          if (cur.length <= 1) {
            showToast("至少需保留一個報考級別選項");
            return;
          }
          pushUndoSnapshot(`移除報考級別 ${cur[i]}`);
          cur.splice(i, 1);
          db.settings.examLevels = cur;
          saveDatabase(db);
          refreshExamLevelDropdownsInForm();
          renderSettingsTab();
          showToast("🗑️ 已移除報考級別");
        });
      });
    }

    const clsModeSel = $("setExamClassDisplayMode");
    const curExamClsMode = (db.settings && db.settings.examClassDisplayMode) || "short";
    if (clsModeSel) {
      clsModeSel.value = curExamClsMode;
    }

    // 渲染「表3陪考班別客製化對照文字」編輯器
    const shortMapWrap = $("examClassShortMapWrap");
    const shortMapEditor = $("examClassShortMapEditor");
    if (shortMapWrap && shortMapEditor) {
      shortMapWrap.style.display = curExamClsMode === "short" ? "block" : "none";
      const classes = getClassTypesList();
      const sMap = (db.settings && db.settings.examClassShortMap) || {};
      shortMapEditor.innerHTML = classes
        .map((cls) => {
          const val = Object.prototype.hasOwnProperty.call(sMap, cls)
            ? sMap[cls]
            : (EXAM_CLASS_SHORT[cls] !== undefined ? EXAM_CLASS_SHORT[cls] : cls);
          return `
            <div class="exam-class-map-row">
              <span>${escapeHtml(cls)} ➔</span>
              <input type="text" class="form-control" data-exam-cls-alias="${escapeHtml(cls)}" value="${escapeHtml(val)}" placeholder="表3顯示文字 (留空則隱藏)" />
            </div>
          `;
        })
        .join("");

      shortMapEditor.querySelectorAll("[data-exam-cls-alias]").forEach((inp) => {
        inp.addEventListener("input", () => {
          if (!db.settings.examClassShortMap) db.settings.examClassShortMap = { ...EXAM_CLASS_SHORT };
          db.settings.examClassShortMap[inp.dataset.examClsAlias] = inp.value.trim();
          saveDatabase(db);
          updateExamT3Preview();
          renderTable3();
        });
      });
    }

    // 同步全部自訂分類與表4符號輸入框
    const catIcons = getCategoryIcons();
    if ($("catIconAerial")) $("catIconAerial").value = catIcons.aerial;
    if ($("catIconTeaching")) $("catIconTeaching").value = catIcons.teaching;
    if ($("catIconExam")) $("catIconExam").value = catIcons.exam;
    if ($("catIconOther")) $("catIconOther").value = catIcons.other;
    if ($("catIconLeave")) $("catIconLeave").value = catIcons.leave;
    if ($("catIconTraffic")) $("catIconTraffic").value = catIcons.traffic;
    if ($("catIconTotal")) $("catIconTotal").value = catIcons.total;
  }

  function refreshExamLevelDropdownsInForm() {
    const levels = getExamLevelsList();
    document.querySelectorAll("#examStudentsContainer .ex-level-select").forEach((sel) => {
      const prev = sel.value;
      const hasPrev = !prev || levels.includes(prev);
      sel.innerHTML = [
        `<option value="">報考級別...</option>`,
        ...levels.map((lv) => `<option value="${escapeHtml(lv)}" ${lv === prev ? "selected" : ""}>${escapeHtml(lv)}</option>`),
        !hasPrev ? `<option value="${escapeHtml(prev)}" selected>${escapeHtml(prev)}</option>` : ""
      ].join("");
    });
  }

  function bindSettingsEvents() {
    $("settingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
      pushUndoSnapshot("儲存系統參數設定");
      db.settings.defaultOrigin = $("setDefaultOrigin").value.trim() || "鹿港";
      db.settings.monthlyLeaveTarget = parseInt($("setMonthlyLeaveTarget").value, 10) || 0;
      db.settings.defaultExamVenue = $("setDefaultExamVenue").value.trim() || "弘光科技大學";
      db.settings.defaultCoach = $("setDefaultCoach").value.trim() || "C. Chen_";
      db.settings.evKmPerUnit = parseFloat($("setEvKm").value) || 6;
      db.settings.evPricePerUnit = parseFloat($("setEvPrice").value) || 5;
      if (!db.settings.headers) db.settings.headers = JSON.parse(JSON.stringify(DEFAULT_HEADERS));
      db.settings.headers.t2TitleTemplate = $("setT2Template").value.trim() || DEFAULT_HEADERS.t2TitleTemplate;
      db.settings.headers.t3TitleTemplate = $("setT3Template").value.trim() || DEFAULT_HEADERS.t3TitleTemplate;
      saveDatabase(db);
      renderAll();
      showToast("💾 已儲存公式與報表表頭設定！");
    });

    document.querySelectorAll("#presetRouteModeSwitch .rmode-btn").forEach((btn) => {
      btn.addEventListener("click", () => setPresetRouteMode(btn.dataset.prmode));
    });

    $("chkNewRtKmNotCounted").addEventListener("change", (e) => {
      const nc = e.target.checked;
      $("newRtKmOne").disabled = nc;
      if (nc) {
        $("newRtKmOne").value = "";
        $("newRtKmOne").placeholder = "不計";
        $("newRtClaim").checked = false;
      } else {
        $("newRtKmOne").placeholder = "輸入單程公里數";
      }
    });

    $("chkNewRtTimeNotCounted").addEventListener("change", (e) => {
      const nc = e.target.checked;
      $("newRtMin").disabled = nc;
      if (nc) {
        $("newRtMin").value = "";
        $("newRtMin").placeholder = "不計";
      } else {
        $("newRtMin").placeholder = "輸入分鐘";
      }
    });

    $("btnAddPresetStop").addEventListener("click", () => {
      const legs = readMultistopLegs("presetStopsContainer");
      const lastTo = legs.length > 0 ? legs[legs.length - 1].to : (db.settings.defaultOrigin || "鹿港");
      addMultistopLegRow("presetStopsContainer", { from: lastTo, to: "", km: "", kmNotCounted: false, autoLinked: true });
    });

    $("btnAddPresetReturnStop").addEventListener("click", () => {
      const legs = readMultistopLegs("presetStopsContainer");
      const firstFrom = (legs.length > 0 && legs[0].from) ? legs[0].from : (db.settings.defaultOrigin || "鹿港");
      appendNextStopToContainer("presetStopsContainer", firstFrom);
    });

    $("btnCancelEditRoute").addEventListener("click", resetRoutePresetForm);

    $("btnSaveRoutePreset").addEventListener("click", () => {
      const areaName = $("newRtArea").value.trim();
      if (!areaName) {
        showToast("請輸入路線 / 場地簡稱");
        $("newRtArea").focus();
        return;
      }

      const editingRtId = $("editRouteId").value;
      const timeNotCounted = $("chkNewRtTimeNotCounted").checked;
      const driveMinutes = timeNotCounted ? 0 : (parseInt($("newRtMin").value, 10) || 0);
      const etag = parseFloat($("newRtEtag").value) || 0;

      let routeObj = {
        id: editingRtId || uid("rt"),
        areaName,
        table2Label: $("newRtT2").value.trim() || areaName,
        table2TextStyle: areaName === "中彰" ? "blue" : "dark",
        table3CardColor: areaName === "中彰" ? "blue" : "yellow",
        routeMode: presetRouteMode,
        timeNotCounted,
        driveMinutes,
        etag
      };

      if (presetRouteMode === "multistop") {
        const legs = readMultistopLegs("presetStopsContainer");
        if (legs.length === 0) {
          showToast("請至少輸入一段多點行程");
          return;
        }
        const allNc = legs.every((l) => l.kmNotCounted);
        const totalKm = Math.round(legs.reduce((acc, l) => acc + (l.kmNotCounted ? 0 : l.km), 0) * 100) / 100;
        routeObj = {
          ...routeObj,
          name: areaName,
          origin: legs[0].from || db.settings.defaultOrigin || "鹿港",
          destination: legs.map((l) => l.to).filter(Boolean).join(" → "),
          stops: legs,
          kmOut: legs[0].km || 0,
          kmBack: legs[legs.length - 1].km || 0,
          kmTotal: allNc ? 0 : totalKm,
          kmNotCounted: allNc,
          claimKm: allNc ? false : $("newRtClaim").checked,
          hideBracketKm: allNc
        };
      } else {
        const dest = $("newRtDest").value.trim();
        if (!dest) {
          showToast("請輸入往返目的地全稱");
          $("newRtDest").focus();
          return;
        }
        const kmNotCounted = $("chkNewRtKmNotCounted").checked;
        const kmOne = kmNotCounted ? 0 : (parseFloat($("newRtKmOne").value) || 0);
        const claim = kmNotCounted ? false : $("newRtClaim").checked;
        routeObj = {
          ...routeObj,
          name: dest,
          origin: $("newRtOrigin").value.trim() || db.settings.defaultOrigin || "鹿港",
          destination: dest,
          stops: [],
          kmOut: kmOne,
          kmBack: kmOne,
          kmTotal: Math.round(kmOne * 2 * 100) / 100,
          kmNotCounted,
          claimKm: claim,
          hideBracketKm: kmNotCounted || (!claim && kmOne === 0)
        };
      }

      if (editingRtId) {
        pushUndoSnapshot(`更新路線 ${areaName}`);
        const idx = db.routes.findIndex((r) => r.id === editingRtId);
        if (idx !== -1) db.routes[idx] = routeObj;
        else db.routes.push(routeObj);
      } else {
        pushUndoSnapshot(`新增路線 ${areaName}`);
        db.routes.push(routeObj);
      }

      resetRoutePresetForm();
      saveDatabase(db);
      renderAll();
      showToast(editingRtId ? "✅ 已更新常用路線！" : "✅ 已新增常用路線！");
    });

    $("btnAddClassType").addEventListener("click", () => {
      const val = $("newClassTypeInput").value.trim();
      if (!val) {
        showToast("請輸入要新增的班別名稱");
        return;
      }
      const cur = [...getClassTypesList()];
      if (cur.includes(val)) {
        showToast(`「${val}」已經在班別清單中囉`);
        return;
      }
      pushUndoSnapshot(`新增班別 ${val}`);
      cur.push(val);
      db.settings.classTypes = cur;
      if (!db.settings.classTypeColors) db.settings.classTypeColors = { ...DEFAULT_CLASS_TYPE_COLORS };
      db.settings.classTypeColors[val] = ($("newClassTypeColor") && $("newClassTypeColor").value) || "#0284c7";
      $("newClassTypeInput").value = "";
      saveDatabase(db);
      refreshClassTypeDropdowns();
      renderSettingsTab();
      renderStudentsTab();
      showToast(`✅ 已新增班別「${val}」`);
    });

    $("btnResetClassTypes").addEventListener("click", () => {
      pushUndoSnapshot("恢復預設班別");
      db.settings.classTypes = [...CLASS_TYPES];
      db.settings.classTypeColors = { ...DEFAULT_CLASS_TYPE_COLORS };
      saveDatabase(db);
      refreshClassTypeDropdowns(false);
      renderSettingsTab();
      renderStudentsTab();
      showToast("↺ 已恢復預設班別與顏色清單");
    });

    $("newClassTypeInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        $("btnAddClassType").click();
      }
    });
    $("newExamLevelInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        $("btnAddExamLevel").click();
      }
    });

    $("btnAddExamLevel").addEventListener("click", () => {
      const val = $("newExamLevelInput").value.trim();
      if (!val) {
        showToast("請輸入要新增的報考級別名稱");
        return;
      }
      const cur = [...getExamLevelsList()];
      if (cur.includes(val)) {
        showToast(`「${val}」已經在清單中囉`);
        return;
      }
      pushUndoSnapshot(`新增報考級別 ${val}`);
      cur.push(val);
      db.settings.examLevels = cur;
      $("newExamLevelInput").value = "";
      saveDatabase(db);
      refreshExamLevelDropdownsInForm();
      renderSettingsTab();
      showToast(`✅ 已新增報考級別「${val}」`);
    });

    $("btnResetExamLevels").addEventListener("click", () => {
      pushUndoSnapshot("恢復預設報考級別");
      db.settings.examLevels = [...DEFAULT_EXAM_LEVELS];
      saveDatabase(db);
      refreshExamLevelDropdownsInForm();
      renderSettingsTab();
      showToast("↺ 已恢復預設報考級別清單");
    });

    $("setExamClassDisplayMode").addEventListener("change", (e) => {
      pushUndoSnapshot("切換表3陪考班別顯示方式");
      db.settings.examClassDisplayMode = e.target.value;
      saveDatabase(db);
      updateExamT3Preview();
      renderAll();
      showToast("✅ 已套用表3陪考班別顯示格式！");
    });

    // 自訂分類與表4符號：點輸入框自動全選舊符號，方便直接用 iPhone 內建 😀 表情符號鍵盤替換並即時生效！
    const iconInputMap = {
      aerial: "catIconAerial",
      teaching: "catIconTeaching",
      exam: "catIconExam",
      other: "catIconOther",
      leave: "catIconLeave",
      traffic: "catIconTraffic",
      total: "catIconTotal"
    };
    document.querySelectorAll("[data-cat-icon-input]").forEach((inp) => {
      const catKey = inp.dataset.catIconInput;
      // iPhone 點一下自動全選舊符號，直接按鍵盤新符號即可覆蓋，免手動刪字
      inp.addEventListener("focus", () => {
        setTimeout(() => {
          try { inp.select(); } catch (err) {}
        }, 20);
      });
      // 手機鍵盤選完任意內建 Emoji 立即套用並自動存檔
      inp.addEventListener("input", () => {
        const val = inp.value.trim();
        if (!val) return;
        if (!db.settings.categoryIcons) db.settings.categoryIcons = { ...DEFAULT_CATEGORY_ICONS };
        db.settings.categoryIcons[catKey] = val;
        saveDatabase(db);
        applyCategoryIcons();
        renderStatsAndBadges();
        renderRecordsList();
        renderTable4();
      });
    });
    document.querySelectorAll("[data-icon-picks]").forEach((group) => {
      const catKey = group.dataset.iconPicks;
      group.querySelectorAll("[data-pick-icon]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const inp = $(iconInputMap[catKey]);
          if (inp) inp.value = btn.dataset.pickIcon;
          pushUndoSnapshot("更換分類符號");
          if (!db.settings.categoryIcons) db.settings.categoryIcons = { ...DEFAULT_CATEGORY_ICONS };
          db.settings.categoryIcons[catKey] = btn.dataset.pickIcon;
          saveDatabase(db);
          applyCategoryIcons();
          renderStatsAndBadges();
          renderRecordsList();
          renderTable4();
          showToast(`🎭 已更新分類符號為 ${btn.dataset.pickIcon}`);
        });
      });
    });

    $("btnSaveCatIcons").addEventListener("click", () => {
      pushUndoSnapshot("儲存自訂分類符號");
      db.settings.categoryIcons = {
        aerial: $("catIconAerial").value.trim() || DEFAULT_CATEGORY_ICONS.aerial,
        teaching: $("catIconTeaching").value.trim() || DEFAULT_CATEGORY_ICONS.teaching,
        exam: $("catIconExam").value.trim() || DEFAULT_CATEGORY_ICONS.exam,
        other: $("catIconOther").value.trim() || DEFAULT_CATEGORY_ICONS.other,
        leave: $("catIconLeave").value.trim() || DEFAULT_CATEGORY_ICONS.leave,
        traffic: ($("catIconTraffic") && $("catIconTraffic").value.trim()) || DEFAULT_CATEGORY_ICONS.traffic,
        total: ($("catIconTotal") && $("catIconTotal").value.trim()) || DEFAULT_CATEGORY_ICONS.total
      };
      saveDatabase(db);
      renderAll();
      showToast("✅ 已儲存並套用自訂分類符號！");
    });

    $("btnResetCatIcons").addEventListener("click", () => {
      pushUndoSnapshot("恢復預設分類符號");
      db.settings.categoryIcons = { ...DEFAULT_CATEGORY_ICONS };
      saveDatabase(db);
      renderAll();
      showToast("↺ 已恢復預設分類符號！");
    });
  }

  // =========================================================================
  // 匯出與分享功能：JSON 備份、自訂配色 Excel (.xls)、Retina PNG 傳 LINE / 存相簿
  // =========================================================================
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
  }

  async function exportJsonBackup() {
    const json = JSON.stringify(db, null, 2);
    const filename = `C.執勤員工作派遣管制備份_${currentMonth}.json`;
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });

    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isIOS && navigator.canShare && typeof File === "function") {
      try {
        const file = new File([blob], filename, { type: "application/json" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: filename });
          showToast("💾 已開啟備份檔分享選單！");
          return;
        }
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }

    downloadBlob(blob, filename);
    showToast("💾 已下載系統資料備份檔 (.json)");
  }

  function handleImportJsonBackup(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.tasks)) {
          alert("檔案格式不正確，請選擇本系統匯出的 .json 備份檔。");
          return;
        }
        pushUndoSnapshot("匯入 JSON 備份檔");
        db = normalizeLoadedDb(parsed);
        saveDatabase(db);
        renderAll();
        showToast("📂 已成功匯入備份資料！");
      } catch (err) {
        alert("讀取備份檔失敗：" + err.message);
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function exportTable1Excel() {
    const { rocYear, month } = parseYearMonth(currentMonth);
    const { rowsData, summary } = buildTable1RowsAndSummary(currentMonth);
    const kmUnit = db.settings.evKmPerUnit || 6;
    const priceUnit = db.settings.evPricePerUnit || 5;
    const colors = db.settings.colors || DEFAULT_COLORS;
    const t1Headers = getEffectiveT1Headers(currentMonth);
    const footerOv = (db.tableOverrides && db.tableOverrides.t1Footers && db.tableOverrides.t1Footers[currentMonth]) || {};

    let trs = "";
    rowsData.forEach((r) => {
      let descLines = "";
      if (r.customDescText) {
        descLines = escapeHtml(r.customDescText).replace(/\n/g, '<br style="mso-data-placement:same-cell;"/>');
      } else {
        descLines = (r.trips || [])
          .map((t) => {
            if (t.routeMode === "multistop" && Array.isArray(t.stops) && t.stops.length > 0) {
              const chain = [t.stops[0].from || t.origin, ...t.stops.map((s) => s.to)].filter(Boolean).join("——");
              const brs = t.stops.map((s) => (t.hideBracketKm || s.kmNotCounted || t.kmNotCounted) ? "(...)" : `(${formatNum(s.km)})`).join(" —— ");
              return `${escapeHtml(chain)}<br style="mso-data-placement:same-cell;"/>    ${escapeHtml(brs)}${t.trafficNote ? "   " + escapeHtml(t.trafficNote) : ""}`;
            }
            const l = (t.hideBracketKm || t.kmNotCounted) ? "(...)" : `(${formatNum(t.kmOut)})`;
            const rb = (t.hideBracketKm || t.kmNotCounted) ? "(...)" : `(${formatNum(t.kmBack)})`;
            const note = t.trafficNote ? `   ${escapeHtml(t.trafficNote)}   ` : "          ";
            return `${escapeHtml(t.origin)}——${escapeHtml(t.destination)}——${escapeHtml(t.origin)}<br style="mso-data-placement:same-cell;"/>    ${l}${note}${rb}`;
          })
          .join('<br style="mso-data-placement:same-cell;"/>');
      }

      const rowBgStyle = r.rowBg ? `background:${r.rowBg};` : "";
      trs += `
        <tr>
          <td style="border:1px solid #000; text-align:center; font-weight:bold; padding:6px; ${rowBgStyle}">${escapeHtml(r.dateLabel)}</td>
          <td style="border:1px solid #000; text-align:center; font-weight:bold; background:${colors.t1EtagBg};">${escapeHtml(r.etagDisplay).replace(/\n/g, '<br style="mso-data-placement:same-cell;"/>')}</td>
          <td style="border:1px solid #000; text-align:center; font-weight:bold; background:${colors.t1KmBg};">${escapeHtml(r.kmDisplay)}</td>
          <td style="border:1px solid #000; padding:6px; ${rowBgStyle}">${descLines}</td>
        </tr>
      `;
    });

    const expRows = formatGroupedOtherExpensesLines(summary.expenses)
      .map((ln) => `<tr><td colspan="4" style="font-weight:bold;">${escapeHtml(ln)}</td></tr>`)
      .join("");

    const dispSumEtag = footerOv.sumEtagOverride || formatNum(summary.totalEtag);
    const dispSumKm = footerOv.sumKmOverride || formatNum(summary.totalKm);
    const dispGrand = footerOv.grandOverride
      ? (footerOv.grandOverride.startsWith("$") ? footerOv.grandOverride : "$" + footerOv.grandOverride)
      : `$${summary.grandTotal}`;

    const formulaCell = (footerOv.formulaOverride && footerOv.formulaOverride.trim())
      ? escapeHtml(footerOv.formulaOverride.trim()).replace(/\n/g, '<br style="mso-data-placement:same-cell;"/>')
      : `電車電費計算方式：<br style="mso-data-placement:same-cell;"/><b>(${formatNum(summary.totalKm)}/${formatNum(kmUnit)}km)*${formatNum(priceUnit)}元=${summary.evCost} (四捨五入)</b>`;

    const extraFooterRow = footerOv.extraFooterNote
      ? `<tr><td colspan="4">${escapeHtml(footerOv.extraFooterNote).replace(/\n/g, '<br style="mso-data-placement:same-cell;"/>')}</td></tr>`
      : "";

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8"></head>
      <body style="font-family:'Microsoft JhengHei',sans-serif;">
        ${t1Headers.topTitle ? `<h2>${escapeHtml(t1Headers.topTitle)}</h2>` : ""}
        <table style="border-collapse:collapse; border:2px solid #000;">
          <thead>
            <tr>
              <th style="border:2px solid #000; width:110px; padding:8px;">${escapeHtml(t1Headers.colDate).replace(/\n/g, '<br style="mso-data-placement:same-cell;"/>')}</th>
              <th style="border:2px solid #000; width:90px; background:${colors.t1EtagBg}; padding:8px;">${escapeHtml(t1Headers.colEtag).replace(/\n/g, '<br style="mso-data-placement:same-cell;"/>')}</th>
              <th style="border:2px solid #000; width:90px; background:${colors.t1KmBg}; padding:8px;">${escapeHtml(t1Headers.colKm).replace(/\n/g, '<br style="mso-data-placement:same-cell;"/>')}</th>
              <th style="border:2px solid #000; width:430px; padding:8px;">${escapeHtml(t1Headers.colDesc).replace(/\n/g, '<br style="mso-data-placement:same-cell;"/>')}</th>
            </tr>
          </thead>
          <tbody>${trs}</tbody>
          <tfoot>
            <tr>
              <td></td>
              <td style="background:${colors.t1EtagBg}; text-align:center; font-weight:bold; padding:8px;">${escapeHtml(dispSumEtag)}<br style="mso-data-placement:same-cell;"/>$</td>
              <td style="background:${colors.t1KmBg}; text-align:center; font-weight:bold; padding:8px;">${escapeHtml(dispSumKm)}<br style="mso-data-placement:same-cell;"/>km</td>
              <td style="padding:8px;">${formulaCell}</td>
            </tr>
            <tr>
              <td colspan="2">本月申請之交通補助費為：</td>
              <td style="border:2px solid #000; text-align:center; font-weight:bold;">$${formatNum(summary.trafficSubsidy)}</td>
              <td></td>
            </tr>
            <tr><td colspan="4"><b>(eTag${formatNum(summary.totalEtag)})+(電車電費${summary.evCost})=${summary.trafficSubsidy}</b></td></tr>
            ${summary.expenses.length > 0 ? `<tr><td colspan="2">本月申請之其他費用為：</td><td style="border:2px solid #000; text-align:center; font-weight:bold;">$${formatNum((summary.expenses || []).reduce((acc, e) => acc + (Number(e.amount) || 0), 0))}</td><td></td></tr>${expRows}` : ""}
            <tr><td colspan="4" style="color:${colors.t1TotalText}; font-size:14pt; font-weight:bold;">${month}月申請總費用為：${escapeHtml(dispGrand)}</td></tr>
            ${extraFooterRow}
          </tfoot>
        </table>
      </body></html>
    `;

    downloadBlob(new Blob(["\ufeff" + html], { type: "application/vnd.ms-excel;charset=utf-8" }), `表1_交通補助彙整_${rocYear}年${month}月.xls`);
    showToast("📊 已匯出 表1 Excel 檔案！");
  }

  function exportCalendarExcel(isTable3) {
    const { rocYear, month } = parseYearMonth(currentMonth);
    const weeks = buildMondayFirstCalendarWeeks(currentMonth);
    const mTasks = getMonthTasks(currentMonth);
    const title = getEffectiveReportTitle(isTable3 ? "t3" : "t2", currentMonth);
    const colors = db.settings.colors || DEFAULT_COLORS;
    const t2Ovs = (db.tableOverrides && db.tableOverrides.t2Cells) || {};
    const t3Ovs = (db.tableOverrides && db.tableOverrides.t3Cells) || {};

    let rowsHtml = "";
    weeks.forEach((week) => {
      rowsHtml += "<tr>";
      week.forEach((cell) => {
        if (!cell.inMonth) {
          rowsHtml += `<td style="border:1px solid #555; color:#999; text-align:center; vertical-align:middle; height:95px;">${cell.month}/${cell.day}</td>`;
          return;
        }
        const meta = db.dayMeta[cell.dateStr] || {};
        const dayTasks = mTasks.filter((t) => t.date === cell.dateStr);
        const info = getTable2DayItems(dayTasks);

        if (!isTable3) {
          const ov = t2Ovs[cell.dateStr] || {};
          const slot = getTable2DaySlots(dayTasks, meta, ov);
          const amColor = slot.amFg || (slot.amIsBlue ? colors.t2BlueText : colors.t2NormalText);
          const pmColor = slot.pmFg || (slot.pmIsBlue ? colors.t2BlueText : colors.t2NormalText);
          const lines = [
            `<b style="color:${slot.dateFg || "#111111"};">${cell.month}/${cell.day}</b>`,
            slot.amText ? `<span style="color:${amColor};">${escapeHtml(slot.amText)}</span>` : "&nbsp;",
            slot.pmText ? `<span style="color:${pmColor};">${escapeHtml(slot.pmText)}</span>` : "&nbsp;"
          ];
          const bg = slot.dateBg || slot.amBannerBg || slot.baseBg || "#ffffff";
          const fg = slot.dateFg || "#111111";

          rowsHtml += `<td style="border:1px solid #555; background:${bg}; color:${fg}; text-align:center; vertical-align:top; padding:6px; height:95px; width:115px; font-size:12pt;">${lines.join('<br style="mso-data-placement:same-cell;"/>')}</td>`;
        } else {
          const ov = t3Ovs[cell.dateStr] || {};
          const hasWork = dayTasks.some((t) => (t.category === "aerial" && t.showOnTable3 !== false) || t.category === "teaching" || t.category === "exam" || (t.category === "other" && t.showOnTable2));
          const bg = ov.customBg || (meta.isLeave && !hasWork ? colors.calLeaveBg : hasWork ? colors.calWorkBg : "#ffffff");
          const topTags = [meta.holidayName, (meta.leaveNotes || "").replace(/\n/g, " ")].filter(Boolean).join(" ");
          const lines = [`<b>${cell.month}/${cell.day}</b> ${topTags ? `<span style="color:#c00;">(${escapeHtml(topTags)})</span>` : ""}`];

          dayTasks.forEach((t) => {
            if (t.customT3Text) {
              t.customT3Text.split("\n").forEach((l) => lines.push(escapeHtml(l)));
            } else if (t.category === "teaching") {
              lines.push(`${t.startTime}~${t.endTime} [${escapeHtml(t.teachingArea)}]`);
              (t.studentsList || []).forEach((s) => lines.push(`  ${escapeHtml(s.name)} ${escapeHtml(s.detail || "")}`));
            } else if (t.category === "exam") {
              formatExamLinesForT3(t).forEach((ln) => lines.push(escapeHtml(ln)));
            } else if (t.category === "aerial") {
              if (t.showOnTable3 === false) return;
              lines.push(`【航拍 ${t.startTime}~${t.endTime}】${escapeHtml((t.projectName || "").replace(/\n/g, " / "))} (主:${escapeHtml(t.pilotMain)}/副:${escapeHtml(t.pilotSub)})`);
            } else {
              lines.push(`${t.startTime || ""} ${escapeHtml((t.title || "").replace(/\n/g, " / "))}`);
            }
          });

          if (ov.extraCellText && ov.extraCellText.trim()) {
            ov.extraCellText.trim().split("\n").forEach((l) => lines.push(escapeHtml(l)));
          }

          rowsHtml += `<td style="border:1px solid #444; background:${bg}; vertical-align:top; padding:5px; height:135px; width:165px; font-size:9.5pt;">${lines.join('<br style="mso-data-placement:same-cell;"/>')}</td>`;
        }
      });
      rowsHtml += "</tr>";
    });

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8"></head>
      <body style="font-family:'Microsoft JhengHei',sans-serif;">
        <h2>${escapeHtml(title)}</h2>
        <table style="border-collapse:collapse; border:2px solid #444;">
          <thead>
            <tr>
              <th style="border:2px solid #444; padding:8px;">(一)</th>
              <th style="border:2px solid #444; padding:8px;">(二)</th>
              <th style="border:2px solid #444; padding:8px;">(三)</th>
              <th style="border:2px solid #444; padding:8px;">(四)</th>
              <th style="border:2px solid #444; padding:8px;">(五)</th>
              <th style="border:2px solid #444; padding:8px;">(六)</th>
              <th style="border:2px solid #444; padding:8px;">(日)</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body></html>
    `;

    const prefixName = isTable3 ? "表3_詳細任務月曆" : "表2_簡明任務休假月曆";
    downloadBlob(new Blob(["\ufeff" + html], { type: "application/vnd.ms-excel;charset=utf-8" }), `${prefixName}_${rocYear}年${month}月.xls`);
    showToast(`📊 已匯出 ${isTable3 ? "表3" : "表2"} Excel 檔案！`);
  }

  function bindExportEvents() {
    $("btnExportT1Excel").addEventListener("click", exportTable1Excel);
    $("btnExportT2Excel").addEventListener("click", () => exportCalendarExcel(false));
    $("btnExportT3Excel").addEventListener("click", () => exportCalendarExcel(true));
    $("btnExportT4Excel").addEventListener("click", exportTable4Excel);
    if ($("btnT4QuickEditIcons")) {
      $("btnT4QuickEditIcons").addEventListener("click", () => {
        switchTab("settings");
        setTimeout(() => {
          const card = $("catIconsCard");
          if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      });
    }
    if ($("inputT4TrafficBg")) {
      const handleT4TrafficColor = (e) => {
        if (!db.settings.colors) db.settings.colors = { ...DEFAULT_COLORS };
        db.settings.colors.t4TrafficBg = e.target.value || DEFAULT_COLORS.t4TrafficBg;
        saveDatabase(db);
        applyThemeColors();
      };
      $("inputT4TrafficBg").addEventListener("input", handleT4TrafficColor);
      $("inputT4TrafficBg").addEventListener("change", () => {
        showToast("🎨 已更新表4「交通往返」整欄底色！");
      });
    }

    $("btnExportT1Png").addEventListener("click", () => {
      const { rocYear, month } = parseYearMonth(currentMonth);
      const { rowsData, summary } = buildTable1RowsAndSummary(currentMonth);
      const footerOv = (db.tableOverrides && db.tableOverrides.t1Footers && db.tableOverrides.t1Footers[currentMonth]) || {};
      const canvas = window.ReportCanvasExporter.renderTable1Canvas({
        rocYear,
        month,
        rowsData,
        summary,
        settings: db.settings,
        headers: getEffectiveT1Headers(currentMonth),
        footerOv
      });
      window.ReportCanvasExporter.shareOrPreviewCanvas(
        canvas,
        `表1_交通資料彙整_${rocYear}年${month}月.png`,
        openImagePreviewModal
      );
    });

    $("btnExportT2Png").addEventListener("click", () => {
      const { rocYear, month } = parseYearMonth(currentMonth);
      const canvas = window.ReportCanvasExporter.renderTable2Canvas({
        title: getEffectiveReportTitle("t2", currentMonth),
        weeks: buildMondayFirstCalendarWeeks(currentMonth),
        dayMeta: db.dayMeta,
        monthTasks: getMonthTasks(currentMonth),
        getTable2DaySlots,
        colors: db.settings.colors || DEFAULT_COLORS,
        cellOverrides: (db.tableOverrides && db.tableOverrides.t2Cells) || {}
      });
      window.ReportCanvasExporter.shareOrPreviewCanvas(
        canvas,
        `表2_簡明任務休假月曆_${rocYear}年${month}月.png`,
        openImagePreviewModal
      );
    });

    $("btnExportT3Png").addEventListener("click", () => {
      const { rocYear, month } = parseYearMonth(currentMonth);
      const canvas = window.ReportCanvasExporter.renderTable3Canvas({
        title: getEffectiveReportTitle("t3", currentMonth),
        weeks: buildMondayFirstCalendarWeeks(currentMonth),
        dayMeta: db.dayMeta,
        monthTasks: getMonthTasks(currentMonth),
        formatExamLinesForT3,
        colors: db.settings.colors || DEFAULT_COLORS,
        cellOverrides: (db.tableOverrides && db.tableOverrides.t3Cells) || {}
      });
      window.ReportCanvasExporter.shareOrPreviewCanvas(
        canvas,
        `表3_詳細任務管制月曆_${rocYear}年${month}月.png`,
        openImagePreviewModal
      );
    });

    if ($("btnExportT4Png")) {
      $("btnExportT4Png").addEventListener("click", () => {
        const { rocYear, month } = parseYearMonth(currentMonth);
        const canvas = window.ReportCanvasExporter.renderTable4Canvas({
          rocYear,
          month,
          data: buildTable4Data(currentMonth),
          icons: getCategoryIcons(),
          colors: db.settings.colors || DEFAULT_COLORS
        });
        window.ReportCanvasExporter.shareOrPreviewCanvas(
          canvas,
          `表4_工時統計_${rocYear}年${month}月.png`,
          openImagePreviewModal
        );
      });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
