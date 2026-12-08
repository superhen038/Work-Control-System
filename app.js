/* ==========================================================================
   無人機工作派遣與休假管制系統 - 核心互動、多點路線、自訂配色與表內編輯 (app.js v3)
   ========================================================================== */

(function () {
  "use strict";

  let db = loadDatabase();
  let currentMonth = "2026-10";
  let currentCategory = "teaching";
  let activeTab = "workbench";
  let mobileWbView = "form";
  let reportZoomMode = "fit";
  let trafficRouteMode = "roundtrip"; // 'roundtrip' | 'multistop'
  let presetRouteMode = "roundtrip";  // 'roundtrip' | 'multistop'
  let listFilter = "all";
  let searchKeyword = "";
  let copySourceTaskId = null;

  const WEEKDAY_NAMES = ["日", "一", "二", "三", "四", "五", "六"];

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
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const wd = WEEKDAY_NAMES[dt.getDay()];
    const mm = String(m).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    return `${mm}/${dd} (${wd})`;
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
  }

  // ================= 初始化 =================
  function init() {
    applyThemeColors();
    registerServiceWorker();
    initIosInstallBanner();
    bindHeaderAndTabs();
    bindMobileWorkbenchAndZoom();
    bindFormEvents();
    bindSettingsEvents();
    bindClearDemoModal();
    bindHeaderEditModal();
    bindColorCustomModal();
    bindCellCustomModal();
    bindExportEvents();
    bindCopyModalEvents();
    bindImagePreviewModal();

    // 若資料庫目前已無範例任務，預設跳至今日所在月份
    if (db.tasks.length === 0) {
      const now = new Date();
      currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    }

    setGlobalMonth(currentMonth, true);
    resetRoutePresetForm();
    clearAllFormInputsCleanly(false);
    renderAll();

    window.addEventListener("resize", () => requestAnimationFrame(applyMobileReportZoom));
    window.addEventListener("orientationchange", () => setTimeout(applyMobileReportZoom, 180));
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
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
      { tab: "table3", vpId: "viewportTable3", paperId: "reportTable3Paper", naturalW: 1220 }
    ];

    mapping.forEach(({ tab, vpId, paperId, naturalW }) => {
      if (activeTab !== tab) return;
      const vp = $(vpId);
      const paper = $(paperId);
      if (!vp || !paper) return;

      const availW = vp.clientWidth;
      if (reportZoomMode === "fit" && availW > 0 && availW < naturalW) {
        const ratio = availW / naturalW;
        paper.style.transform = `scale(${ratio})`;
        paper.style.margin = "0";
        vp.style.overflowX = "hidden";
        vp.style.height = `${Math.ceil(paper.offsetHeight * ratio) + 6}px`;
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
        $("inputDate").value = `${ym}-01`;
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

    $("btnJumpOct").addEventListener("click", () => {
      setGlobalMonth("2026-10", true);
      showToast("已切換至 115年10月");
    });
    $("btnJumpNov").addEventListener("click", () => {
      setGlobalMonth("2026-11", true);
      switchTab("table1");
      showToast("已切換至 115年11月");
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

  // ================= 一鍵清除範例 Modal =================
  function bindClearDemoModal() {
    const open = () => $("clearDemoModal").classList.add("open");
    const close = () => $("clearDemoModal").classList.remove("open");

    $("btnQuickClearDemo").addEventListener("click", open);
    $("btnOpenClearDemoFromSettings").addEventListener("click", open);
    $("btnCloseClearDemoModal").addEventListener("click", close);
    $("btnCancelClearDemo").addEventListener("click", close);

    $("btnConfirmClearTasksOnly").addEventListener("click", () => {
      db.tasks = [];
      db.dayMeta = {};
      db.otherExpenses = [];
      db.students = [];
      db.tableOverrides = { t1Rows: {}, t1Footers: {}, t2Cells: {}, t3Cells: {} };
      saveDatabase(db);
      close();
      clearAllFormInputsCleanly(false);
      renderAll();
      switchTab("workbench");
      showToast("✨ 已清除所有範例資料！保留常用路線與設定，可開始正式登錄。");
    });

    $("btnConfirmClearEverything").addEventListener("click", () => {
      db.tasks = [];
      db.dayMeta = {};
      db.otherExpenses = [];
      db.students = [];
      db.routes = [];
      db.tableOverrides = { t1Rows: {}, t1Footers: {}, t2Cells: {}, t3Cells: {} };
      saveDatabase(db);
      close();
      clearAllFormInputsCleanly(false);
      renderAll();
      switchTab("workbench");
      showToast("🗑️ 已完全清空所有範例與預設路線，可從零開始建立！");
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

  // 查詢兩點間已知單程公里數 (方便串接 A→B→C→A 時自動帶出已知段里程)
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

    // 當修改此段的「迄點 To」時，自動同步下一段的「起點 From」，並嘗試帶入已知里程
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

    // 若最後一段的 to 還是空的，直接填入最後一段的 to！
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
    $("chkClaimKm").checked = true;
    $("chkHideBracketKm").checked = false;
    $("sameDayTrafficHint").style.display = "none";
  }

  // 儲存後或點「清空欄位」時：徹底清空上一筆所有輸入資料！
  function clearAllFormInputsCleanly(keepDate = true) {
    const prevDate = $("inputDate").value;
    $("editTaskId").value = "";
    $("formCardTitle").textContent = "➕ 新增工作派遣 / 休假登錄";
    $("btnSubmitForm").textContent = "✅ 確定新增登錄";
    $("btnResetForm").style.display = "none";

    $("inputDate").value = keepDate && prevDate ? prevDate : `${currentMonth}-01`;
    updateDateWeekdayHint();

    $("inputStartTime").value = "";
    $("inputEndTime").value = "";

    // 1. 航拍欄位清空
    $("aerialProjectName").value = "";
    $("aerialPilotMain").value = "";
    $("aerialPilotSub").value = "";
    $("aerialShortLoc").value = "";

    // 2. 教學欄位清空
    $("teachingAreaInput").value = "";
    $("teachingTable2Region").value = "";
    $("teachingCardColor").value = "blue";
    $("teachingStudentsContainer").innerHTML = "";
    addTeachingStudentRow({ name: "", classType: "1V1班", detail: "" });
    $("teachingExtraNote").value = "";

    // 3. 陪考欄位清空
    $("examVenue").value = db.settings.defaultExamVenue || "弘光科技大學";
    $("examCoach").value = db.settings.defaultCoach || "C. Chen_";
    $("examStudentsContainer").innerHTML = "";
    addExamineeRow({ name: "", classType: "1V1班", examDetail: "" });

    // 4. 其他欄位清空
    $("otherTitle").value = "";
    $("otherCustomFieldsContainer").innerHTML = "";
    $("otherNotes").value = "";
    $("chkOtherShowT2").checked = false;
    $("otherT2Label").value = "";

    // 5. 自訂色塊重設
    $("chkUseCustomTaskColor").checked = false;
    $("customTaskColorWrap").style.display = "none";

    // 6. 交通欄位徹底清空
    clearTrafficInputsCleanly();

    // 更新顯示對應類別區塊 (不塞入上一筆殘留地點)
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

    // 若非編輯既有任務，切換類別時清空上一類別殘留的交通目的地，避免誤帶入
    if (!$("editTaskId").value) {
      clearTrafficInputsCleanly();
      if (cat === "exam") {
        $("inputStartTime").value = "09:30";
        $("inputEndTime").value = "";
        $("examVenue").value = db.settings.defaultExamVenue || "弘光科技大學";
        $("examCoach").value = db.settings.defaultCoach || "C. Chen_";
        const hg = db.routes.find((r) => r.id === "rt-hg" || r.areaName.includes("弘光"));
        if (hg) applyRouteToForm(hg);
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
    // 1. 交通區塊常用路線快選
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

    // 2. 教學區塊場地快選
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
            if (rt.table3CardColor === "blue" || rt.table3CardColor === "yellow" || rt.table3CardColor === "pink") {
              $("teachingCardColor").value = rt.table3CardColor;
            }
            applyRouteToForm(rt);
          }
        });
      });
    }

    // 3. 多點路線快速串接下一站按鈕 + 地點 Datalist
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
      if (matched.table3CardColor === "blue" || matched.table3CardColor === "yellow" || matched.table3CardColor === "pink") {
        $("teachingCardColor").value = matched.table3CardColor;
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

  function addTeachingStudentRow(data = { name: "", classType: "1V1班", detail: "" }) {
    const container = $("teachingStudentsContainer");
    const row = document.createElement("div");
    row.className = "sub-row-item teach-student-row";
    const optionsHtml = CLASS_TYPES.map(
      (c) => `<option value="${c}" ${c === data.classType ? "selected" : ""}>${c}</option>`
    ).join("");

    row.innerHTML = `
      <div class="sub-row-grid">
        <input type="text" class="form-control st-name-input" list="studentDatalist" placeholder="學員姓名 *" value="${escapeHtml(data.name)}" />
        <select class="form-control st-class-select">${optionsHtml}</select>
        <input type="text" class="form-control st-detail-input" placeholder="堂數進度 / 考核 (如 14-8 C.考核)" value="${escapeHtml(data.detail)}" />
        <button type="button" class="icon-remove-btn" title="移除此列">✕</button>
      </div>
    `;

    const nameInput = row.querySelector(".st-name-input");
    const classSelect = row.querySelector(".st-class-select");
    nameInput.addEventListener("change", () => {
      const found = db.students.find((s) => s.name === nameInput.value.trim());
      if (found) {
        classSelect.value = found.classType || "1V1班";
        if (found.details && !$("teachingExtraNote").value) {
          $("teachingExtraNote").value = found.details;
        }
      }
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

  function addExamineeRow(data = { name: "", classType: "1V1班", examDetail: "" }) {
    const container = $("examStudentsContainer");
    const row = document.createElement("div");
    row.className = "sub-row-item exam-student-row";
    const optionsHtml = CLASS_TYPES.map(
      (c) => `<option value="${c}" ${c === data.classType ? "selected" : ""}>${c}</option>`
    ).join("");

    row.innerHTML = `
      <div class="sub-row-grid">
        <input type="text" class="form-control ex-name-input" list="studentDatalist" placeholder="考生姓名 *" value="${escapeHtml(data.name)}" />
        <select class="form-control ex-class-select">${optionsHtml}</select>
        <input type="text" class="form-control ex-detail-input" placeholder="報考級別 (如 I (GPS) / Ia(姿態))" value="${escapeHtml((data.examDetail || "").replace(/\n/g, " "))}" />
        <button type="button" class="icon-remove-btn" title="移除此列">✕</button>
      </div>
    `;

    const nameInput = row.querySelector(".ex-name-input");
    const classSelect = row.querySelector(".ex-class-select");
    nameInput.addEventListener("change", () => {
      const found = db.students.find((s) => s.name === nameInput.value.trim());
      if (found && found.classType) {
        classSelect.value = found.classType;
      }
    });

    row.querySelector(".icon-remove-btn").addEventListener("click", () => {
      if (container.querySelectorAll(".exam-student-row").length > 1) {
        row.remove();
      } else {
        nameInput.value = "";
        row.querySelector(".ex-detail-input").value = "";
      }
    });

    container.appendChild(row);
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
    // 阻擋單行 input 按 Enter 自動送出，改為跳至下一個輸入欄位；Textarea 按 Enter 則正常換下一行！
    $("dispatchForm").addEventListener("submit", (e) => e.preventDefault());
    $("dispatchForm").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        const tag = (e.target.tagName || "").toUpperCase();
        if (tag === "TEXTAREA" || e.target.type === "button") {
          return; // Textarea 正常換行！
        }
        e.preventDefault();
        // 跳至表單內下一個可見且未停用的欄位
        const focusables = Array.from(
          $("dispatchForm").querySelectorAll("input:not([type='hidden']):not([type='checkbox']):not(:disabled), select:not(:disabled), textarea:not(:disabled)")
        ).filter((el) => el.offsetParent !== null);
        const idx = focusables.indexOf(e.target);
        if (idx >= 0 && idx + 1 < focusables.length) {
          focusables[idx + 1].focus();
        }
      }
    });

    // 明確點擊「確定新增登錄 / 儲存修改」按鈕才儲存！
    $("btnSubmitForm").addEventListener("click", handleSaveDispatchForm);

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

    $("btnAddTeachStudent").addEventListener("click", () => addTeachingStudentRow());
    $("btnAddExaminee").addEventListener("click", () => addExamineeRow());
    $("btnAddCustomField").addEventListener("click", () => addOtherCustomFieldRow());

    // 交通路線模式與「不計」切換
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

    // 單筆任務自訂底色
    $("chkUseCustomTaskColor").addEventListener("change", (e) => {
      $("customTaskColorWrap").style.display = e.target.checked ? "inline-flex" : "none";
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
      box.style.display = box.style.display === "none" ? "block" : "none";
    });
    $("btnAddOtherExpense").addEventListener("click", handleAddOtherExpense);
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
      customBg: $("chkUseCustomTaskColor").checked ? $("inputCustomTaskBg").value : "",
      customFg: $("chkUseCustomTaskColor").checked ? $("inputCustomTaskFg").value : ""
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
      const rows = Array.from(document.querySelectorAll("#examStudentsContainer .exam-student-row"));
      const examinees = rows
        .map((r) => ({
          name: r.querySelector(".ex-name-input").value.trim(),
          classType: r.querySelector(".ex-class-select").value,
          examDetail: r.querySelector(".ex-detail-input").value.trim()
        }))
        .filter((s) => s.name !== "");

      if (examinees.length === 0) {
        showToast("請至少輸入一位陪考學員姓名");
        return;
      }
      baseRecord.examVenue = $("examVenue").value.trim() || "弘光科技大學";
      baseRecord.coachName = $("examCoach").value.trim() || db.settings.defaultCoach || "C. Chen_";
      baseRecord.examinees = examinees;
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

    // 儲存登錄後，徹底清空上一筆所有輸入欄位！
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
        : [{ name: "", classType: "1V1班", detail: "" }]
      ).forEach((s) => addTeachingStudentRow(s));
      $("teachingExtraNote").value = t.studentExtraNote || "";
    } else if (t.category === "exam") {
      $("examVenue").value = t.examVenue || "弘光科技大學";
      $("examCoach").value = t.coachName || "";
      $("examStudentsContainer").innerHTML = "";
      (t.examinees && t.examinees.length > 0
        ? t.examinees
        : [{ name: "", classType: "1V1班", examDetail: "" }]
      ).forEach((s) => addExamineeRow(s));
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

    checkSameDayTrafficHint();
    $("entryFormCard").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function deleteTask(taskId) {
    const t = db.tasks.find((x) => x.id === taskId);
    if (!t) return;
    if (!confirm(`確定要刪除 ${t.date} 的這筆任務紀錄嗎？`)) return;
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

  // ================= 報表顏色自訂 Modal =================
  function bindColorCustomModal() {
    const modal = $("colorCustomModal");
    const close = () => {
      applyThemeColors();
      modal.classList.remove("open");
    };

    const open = () => {
      const colors = { ...DEFAULT_COLORS, ...(db.settings.colors || {}) };
      modal.querySelectorAll("[data-color-key]").forEach((inp) => {
        const k = inp.dataset.colorKey;
        inp.value = colors[k] || DEFAULT_COLORS[k];
      });
      modal.classList.add("open");
    };

    document.querySelectorAll("[data-open-color-modal]").forEach((btn) => {
      btn.addEventListener("click", open);
    });

    // 即時預覽顏色變化
    modal.querySelectorAll("[data-color-key]").forEach((inp) => {
      inp.addEventListener("input", () => {
        if (!db.settings.colors) db.settings.colors = { ...DEFAULT_COLORS };
        db.settings.colors[inp.dataset.colorKey] = inp.value;
        applyThemeColors();
      });
    });

    $("btnCloseColorModal").addEventListener("click", close);
    $("btnCancelColorModal").addEventListener("click", close);

    $("btnResetDefaultColors").addEventListener("click", () => {
      db.settings.colors = { ...DEFAULT_COLORS };
      modal.querySelectorAll("[data-color-key]").forEach((inp) => {
        inp.value = DEFAULT_COLORS[inp.dataset.colorKey];
      });
      saveDatabase(db);
      applyThemeColors();
      renderAll();
      showToast("↺ 已還原預設報表顏色！");
    });

    $("btnSaveColorModal").addEventListener("click", () => {
      if (!db.settings.colors) db.settings.colors = { ...DEFAULT_COLORS };
      modal.querySelectorAll("[data-color-key]").forEach((inp) => {
        db.settings.colors[inp.dataset.colorKey] = inp.value;
      });
      saveDatabase(db);
      applyThemeColors();
      renderAll();
      modal.classList.remove("open");
      showToast("🎨 已儲存自訂報表顏色！");
    });
  }

  // ================= 表1~表3 單格/單列文字與底色直接自訂 Modal =================
  function openCellCustomModal(tableKey, itemKey) {
    $("cellCustomTable").value = tableKey;
    $("cellCustomKey").value = itemKey;

    $("cellEditT1Box").style.display = tableKey === "t1" ? "block" : "none";
    $("cellEditT2Box").style.display = tableKey === "t2" ? "block" : "none";
    $("cellEditT3Box").style.display = tableKey === "t3" ? "block" : "none";

    if (!db.tableOverrides) {
      db.tableOverrides = { t1Rows: {}, t1Footers: {}, t2Cells: {}, t3Cells: {} };
    }

    if (tableKey === "t2") {
      const meta = db.dayMeta[itemKey] || {};
      const ov = db.tableOverrides.t2Cells[itemKey] || {};
      $("cellCustomModalTitle").textContent = `📅 表2：${itemKey} 單格內容與顏色`;
      $("btnT2QuickToggleLeave").textContent = meta.isLeave ? "🌿 取消此日休假 (目前為休假)" : "🌿 設為休假日";
      $("inputT2CellText").value = ov.customText || "";
      $("chkT2CellBg").checked = Boolean(ov.customBg);
      $("inputT2CellBg").value = ov.customBg || db.settings.colors.calLeaveBg || "#c6dfb8";
      $("chkT2CellFg").checked = Boolean(ov.customFg);
      $("inputT2CellFg").value = ov.customFg || "#111827";
    } else if (tableKey === "t3") {
      const meta = db.dayMeta[itemKey] || {};
      const ov = db.tableOverrides.t3Cells[itemKey] || {};
      $("cellCustomModalTitle").textContent = `🗓️ 表3：${itemKey} 單格備註、底色與操作`;
      $("btnT3QuickToggleLeave").textContent = meta.isLeave ? "🌿 取消休假 (目前休假)" : "🌿 設為休假日";
      $("inputT3Holiday").value = meta.holidayName || "";
      $("inputT3LeaveNotes").value = meta.leaveNotes || "";
      $("chkT3CellBg").checked = Boolean(ov.customBg);
      $("inputT3CellBg").value = ov.customBg || db.settings.colors.calWorkBg || "#f7d0b3";
      $("inputT3ExtraText").value = ov.extraCellText || "";
    } else if (tableKey === "t1") {
      const ov = db.tableOverrides.t1Rows[itemKey] || {};
      const fOv = db.tableOverrides.t1Footers[currentMonth] || {};
      $("cellCustomModalTitle").textContent = itemKey
        ? `🚗 表1：${itemKey} 單列內容自訂`
        : `🚗 表1：底部補充文字自訂`;
      $("inputT1RowEtag").value = ov.etagText || "";
      $("inputT1RowKm").value = ov.kmText || "";
      $("inputT1RowDesc").value = ov.descText || "";
      $("inputT1ExtraFooter").value = fOv.extraFooterNote || "";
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
      const tableKey = $("cellCustomTable").value;
      const itemKey = $("cellCustomKey").value;
      if (tableKey === "t2" && db.tableOverrides.t2Cells) {
        delete db.tableOverrides.t2Cells[itemKey];
      } else if (tableKey === "t3" && db.tableOverrides.t3Cells) {
        delete db.tableOverrides.t3Cells[itemKey];
      } else if (tableKey === "t1") {
        if (itemKey && db.tableOverrides.t1Rows) delete db.tableOverrides.t1Rows[itemKey];
        if (db.tableOverrides.t1Footers) delete db.tableOverrides.t1Footers[currentMonth];
      }
      saveDatabase(db);
      close();
      renderAll();
      showToast("↺ 已恢復系統自動產生的內容與顏色！");
    });

    $("btnSaveCellModal").addEventListener("click", () => {
      const tableKey = $("cellCustomTable").value;
      const itemKey = $("cellCustomKey").value;

      if (tableKey === "t2") {
        const customText = $("inputT2CellText").value.trim();
        const customBg = $("chkT2CellBg").checked ? $("inputT2CellBg").value : "";
        const customFg = $("chkT2CellFg").checked ? $("inputT2CellFg").value : "";
        if (!customText && !customBg && !customFg) {
          delete db.tableOverrides.t2Cells[itemKey];
        } else {
          db.tableOverrides.t2Cells[itemKey] = { customText, customBg, customFg };
        }
      } else if (tableKey === "t3") {
        const curMeta = db.dayMeta[itemKey] || { isLeave: false };
        curMeta.holidayName = $("inputT3Holiday").value.trim();
        curMeta.leaveNotes = $("inputT3LeaveNotes").value.trim();
        db.dayMeta[itemKey] = curMeta;

        const customBg = $("chkT3CellBg").checked ? $("inputT3CellBg").value : "";
        const extraCellText = $("inputT3ExtraText").value.trim();
        if (!customBg && !extraCellText) {
          delete db.tableOverrides.t3Cells[itemKey];
        } else {
          db.tableOverrides.t3Cells[itemKey] = { customBg, extraCellText };
        }
      } else if (tableKey === "t1") {
        if (itemKey) {
          const etagText = $("inputT1RowEtag").value.trim();
          const kmText = $("inputT1RowKm").value.trim();
          const descText = $("inputT1RowDesc").value.trim();
          if (!etagText && !kmText && !descText) {
            delete db.tableOverrides.t1Rows[itemKey];
          } else {
            db.tableOverrides.t1Rows[itemKey] = { etagText, kmText, descText };
          }
        }
        const extraFooterNote = $("inputT1ExtraFooter").value.trim();
        if (extraFooterNote) {
          db.tableOverrides.t1Footers[currentMonth] = { extraFooterNote };
        } else {
          delete db.tableOverrides.t1Footers[currentMonth];
        }
      }

      saveDatabase(db);
      close();
      renderAll();
      showToast("✅ 已套用自訂內容與顏色！");
    });
  }

  // ================= 複製與圖片預覽 Modal =================
  function bindCopyModalEvents() {
    const close = () => {
      $("copyModal").classList.remove("open");
      copySourceTaskId = null;
    };
    $("btnCloseCopyModal").addEventListener("click", close);
    $("btnCancelCopy").addEventListener("click", close);
    $("btnConfirmCopy").addEventListener("click", () => {
      if (!copySourceTaskId) return;
      const targetDate = $("copyTargetDate").value;
      if (!targetDate) {
        showToast("請選擇目標日期");
        return;
      }
      const src = db.tasks.find((t) => t.id === copySourceTaskId);
      if (!src) return;
      const cloned = JSON.parse(JSON.stringify(src));
      cloned.id = uid("task");
      cloned.date = targetDate;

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
    $("copyModalDesc").textContent = `來源：${src.date} ${getTaskSummaryTitle(src)}`;
    $("copyTargetDate").value = src.date;
    $("copyModal").classList.add("open");
  }

  function bindImagePreviewModal() {
    $("btnClosePreviewModal").addEventListener("click", () => {
      $("imagePreviewModal").classList.remove("open");
    });
    $("imagePreviewModal").addEventListener("click", (e) => {
      if (e.target === $("imagePreviewModal")) {
        $("imagePreviewModal").classList.remove("open");
      }
    });
  }

  function openImagePreviewModal(dataUrl, filename) {
    $("previewModalTitle").textContent = `🖼️ ${filename.replace(/\.png$/i, "")}`;
    $("previewModalImg").src = dataUrl;
    $("imagePreviewModal").classList.add("open");
  }

  // ================= 總渲染協調器 =================
  function renderAll() {
    applyThemeColors();
    renderStudentDatalist();
    renderRouteAndAreaQuickChips();
    renderStatsAndBadges();
    renderRecordsList();
    renderTable1();
    renderTable2();
    renderTable3();
    renderSettingsTab();
    requestAnimationFrame(applyMobileReportZoom);
  }

  function renderStudentDatalist() {
    const dl = $("studentDatalist");
    if (!dl) return;
    dl.innerHTML = db.students
      .map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.classType)} - ${escapeHtml(s.defaultArea || "")}</option>`)
      .join("");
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

  function computeTrafficSummary(ym) {
    const tasks = getMonthTasks(ym).filter((t) => t.hasTraffic);
    let totalEtag = 0;
    let totalKm = 0;
    let totalDriveMin = 0;

    tasks.forEach((t) => {
      totalEtag += Number(t.etag) || 0;
      if (t.claimKm && !t.kmNotCounted) {
        totalKm += Number(t.kmTotal) || 0;
      }
      if (!t.timeNotCounted) {
        totalDriveMin += Number(t.driveMinutes) || 0;
      }
    });

    totalKm = Math.round(totalKm * 100) / 100;
    const kmUnit = Number(db.settings.evKmPerUnit) || 6;
    const priceUnit = Number(db.settings.evPricePerUnit) || 5;
    const evCost = Math.round((totalKm / kmUnit) * priceUnit);
    const trafficSubsidy = totalEtag + evCost;

    const expenses = db.otherExpenses.filter((e) => e.yearMonth === ym);
    const otherSum = expenses.reduce((acc, cur) => acc + (Number(cur.amount) || 0), 0);
    const grandTotal = trafficSubsidy + otherSum;

    return {
      tasks,
      totalEtag,
      totalKm,
      totalDriveMin,
      evCost,
      trafficSubsidy,
      expenses,
      otherSum,
      grandTotal
    };
  }

  function renderStatsAndBadges() {
    const mTasks = getMonthTasks(currentMonth);
    const leaveDays = getMonthLeavesCount(currentMonth);
    const tSum = computeTrafficSummary(currentMonth);

    $("tabCountTasks").textContent = `${mTasks.length}筆`;
    $("tabSumTraffic").textContent = `$${tSum.grandTotal}`;
    $("tabCountLeaves").textContent = `休${leaveDays}天`;
    $("segBtnList").textContent = `📋 已登錄明細 (${mTasks.length}筆 / 休${leaveDays}天)`;

    const cAerial = mTasks.filter((t) => t.category === "aerial").length;
    const cTeach = mTasks.filter((t) => t.category === "teaching").length;
    const cExam = mTasks.filter((t) => t.category === "exam").length;
    const cOther = mTasks.filter((t) => t.category === "other").length;

    $("workbenchStats").innerHTML = `
      <div class="stat-card aerial">
        <div class="stat-label">🚁 航拍任務</div>
        <div class="stat-value">${cAerial} <span style="font-size:0.84rem;font-weight:600;">場</span></div>
        <div class="stat-sub">本月航拍案</div>
      </div>
      <div class="stat-card teaching">
        <div class="stat-label">🎓 教學課程</div>
        <div class="stat-value">${cTeach} <span style="font-size:0.84rem;font-weight:600;">堂</span></div>
        <div class="stat-sub">團班 / 1V1</div>
      </div>
      <div class="stat-card exam">
        <div class="stat-label">🏅 陪考場次</div>
        <div class="stat-value">${cExam} <span style="font-size:0.84rem;font-weight:600;">場</span></div>
        <div class="stat-sub">考照陪考</div>
      </div>
      <div class="stat-card leave">
        <div class="stat-label">🌿 排休天數</div>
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
      const names = (t.examinees || []).map((s) => `(${EXAM_CLASS_SHORT[s.classType] || s.classType})${s.name} ${s.examDetail || ""}`.trim()).join("、");
      return `【${t.examVenue}】${names}`;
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
      if (meta.isLeave) headerBadges.push(`<span class="cat-badge leave">🌿 休假</span>`);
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
          if (t.category === "teaching" && t.studentExtraNote) {
            extraSub = `學員備註：${escapeHtml(t.studentExtraNote)}`;
          } else if (t.category === "other") {
            const cf = (t.customFields || []).map((f) => `${f.label}:${f.value}`).join("｜");
            extraSub = [cf, t.notes].filter(Boolean).map(escapeHtml).join(" — ");
          }

          let trafficBadge = "";
          if (t.hasTraffic) {
            trafficBadge = `<div class="record-traffic-tag">${escapeHtml(formatTaskTrafficTagText(t))}</div>`;
          }

          html += `
            <div class="record-item">
              <div class="record-main">
                <div class="record-title-line">
                  <span class="cat-badge ${t.category}" ${t.customBg ? `style="background:${escapeHtml(t.customBg)};color:${escapeHtml(t.customFg || "#fff")};"` : ""}>${getCategoryLabel(t.category)}</span>
                  <span style="color:var(--primary); font-family:monospace; font-size:0.9rem;">${escapeHtml(timeStr)}</span>
                  <span>${escapeHtml(getTaskSummaryTitle(t))}</span>
                </div>
                ${extraSub ? `<div class="record-meta-line">${extraSub}</div>` : ""}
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
  // 表1：交通資料彙整表 (支援多點連續路線、自訂表頭與單列文字覆寫)
  // =========================================================================
  function getGroupedTrafficDays(ym) {
    const tSum = computeTrafficSummary(ym);
    const map = new Map();
    tSum.tasks.forEach((t) => {
      if (!map.has(t.date)) {
        map.set(t.date, { date: t.date, etagSum: 0, kmSum: 0, driveMinSum: 0, trips: [] });
      }
      const g = map.get(t.date);
      g.etagSum += Number(t.etag) || 0;
      if (t.claimKm && !t.kmNotCounted) {
        g.kmSum += Number(t.kmTotal) || 0;
      }
      if (!t.timeNotCounted) {
        g.driveMinSum += Number(t.driveMinutes) || 0;
      }
      g.trips.push(t);
    });
    return { groups: Array.from(map.values()), summary: tSum };
  }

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
          <div class="t1-sub-line" style="padding-left:16px; gap:8px; flex-wrap:wrap;">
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
        <div class="t1-route-line">${escapeHtml(t.origin)}——${escapeHtml(t.destination)}——${escapeHtml(t.origin)}</div>
        <div class="t1-sub-line">
          <span>${escapeHtml(leftBr)}</span>
          ${midNote}
          <span>${escapeHtml(rightBr)}</span>
        </div>
      </div>
    `;
  }

  function renderTable1() {
    const paper = $("reportTable1Paper");
    if (!paper) return;

    const { rocYear, month } = parseYearMonth(currentMonth);
    const { groups, summary } = getGroupedTrafficDays(currentMonth);
    const kmUnit = db.settings.evKmPerUnit || 6;
    const priceUnit = db.settings.evPricePerUnit || 5;
    const t1Headers = getEffectiveT1Headers(currentMonth);
    const rowOvs = (db.tableOverrides && db.tableOverrides.t1Rows) || {};
    const footerOv = (db.tableOverrides && db.tableOverrides.t1Footers && db.tableOverrides.t1Footers[currentMonth]) || {};

    let rowsHtml = "";
    if (groups.length === 0) {
      rowsHtml = `
        <tr>
          <td colspan="4" style="text-align:center; padding:28px; color:#64748b;">
            ${rocYear}年${month}月 尚無勾選「開車往返」之交通紀錄
          </td>
        </tr>
      `;
    } else {
      groups.forEach((g) => {
        const ov = rowOvs[g.date] || {};
        const etagCell = (ov.etagText !== undefined && ov.etagText !== "")
          ? ov.etagText
          : (g.etagSum > 0 ? formatNum(g.etagSum) : "—");
        const kmCell = (ov.kmText !== undefined && ov.kmText !== "")
          ? ov.kmText
          : (g.kmSum > 0 ? formatNum(Math.round(g.kmSum * 100) / 100) : "—");

        let descHtml = "";
        if (ov.descText && ov.descText.trim()) {
          descHtml = `<div style="font-weight:600; white-space:pre-line;">${escapeHtml(ov.descText.trim())}</div>`;
        } else {
          descHtml = g.trips.map((t) => renderTripHtmlForT1(t)).join("");
        }

        rowsHtml += `
          <tr class="t1-clickable-row" data-t1-row-date="${g.date}" title="點擊可自訂此列顯示文字">
            <td class="t1-col-date">${escapeHtml(formatDateSlashWithWeekday(g.date))}</td>
            <td class="t1-col-etag">${escapeHtml(etagCell)}</td>
            <td class="t1-col-km">${escapeHtml(kmCell)}</td>
            <td class="t1-col-desc">${descHtml}</td>
          </tr>
        `;
      });
    }

    let otherExpHtml = "";
    if (summary.expenses.length > 0) {
      const lines = summary.expenses
        .map((e) => `<div><strong>${escapeHtml(e.description)}$${formatNum(e.amount)}${e.note ? " (" + escapeHtml(e.note) + ")" : ""}</strong></div>`)
        .join("");
      otherExpHtml = `
        <div style="margin-top:8px;">
          <div>本月申請之其他費用為：</div>
          ${lines}
        </div>
      `;
    }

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

      <div class="t1-summary-grid">
        <div class="t1-sum-spacer"></div>
        <div class="t1-sum-etag">${formatNum(summary.totalEtag)}<br>$</div>
        <div class="t1-sum-km">${formatNum(summary.totalKm)}<br>km</div>
        <div class="t1-sum-formula">
          <div>電車電費計算方式：</div>
          <div><strong>(${formatNum(summary.totalKm)}/${formatNum(kmUnit)}km)*${formatNum(priceUnit)}元=${summary.evCost} (四捨五入)</strong></div>
        </div>
      </div>

      <div class="t1-footer-notes" data-t1-footer-edit="1" style="cursor:pointer;" title="點擊可新增或修改底部補充備註">
        <div>本月申請之交通補助費為：</div>
        <div><strong>(eTag${formatNum(summary.totalEtag)})+(電車電費${summary.evCost})=${summary.trafficSubsidy}</strong></div>
        ${otherExpHtml}
        <div class="t1-grand-total">${month}月申請總費用為：$${summary.grandTotal}</div>
        ${extraFooterHtml}
        <div class="no-print" style="margin-top:10px; font-size:0.82rem; color:#64748b; border-top:1px dashed #e2e8f0; padding-top:8px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
          <span>⏱️ 統計參考：本月共 ${summary.tasks.length} 趟交通紀錄，累計有計時開車時間共 <strong>${formatDriveDuration(summary.totalDriveMin, false)}</strong>。</span>
          <span class="edit-hint-pill">✏️ 點擊底部可加註文字</span>
        </div>
      </div>
    `;

    paper.querySelectorAll("[data-click-header='t1']").forEach((el) => {
      el.addEventListener("click", () => openHeaderEditModal("t1"));
    });
    paper.querySelectorAll("[data-t1-row-date]").forEach((tr) => {
      tr.addEventListener("click", () => openCellCustomModal("t1", tr.dataset.t1RowDate));
    });
    const footerEl = paper.querySelector("[data-t1-footer-edit]");
    if (footerEl) {
      footerEl.addEventListener("click", () => openCellCustomModal("t1", ""));
    }

    renderOtherExpensesManagerList(summary.expenses);
  }

  function handleAddOtherExpense() {
    const desc = $("expDesc").value.trim();
    const amount = parseFloat($("expAmount").value) || 0;
    const note = $("expNote").value.trim();
    if (!desc || amount <= 0) {
      showToast("請輸入其他費用說明與正確金額");
      return;
    }
    db.otherExpenses.push({
      id: uid("exp"),
      yearMonth: currentMonth,
      description: desc,
      amount,
      note
    });
    $("expDesc").value = "";
    $("expAmount").value = "";
    $("expNote").value = "";
    saveDatabase(db);
    renderAll();
    showToast("✅ 已新增本月其他申請費用！");
  }

  function renderOtherExpensesManagerList(expenses) {
    const box = $("otherExpensesList");
    if (!box) return;
    if (expenses.length === 0) {
      box.innerHTML = `<div style="font-size:0.83rem; color:var(--text-muted);">本月尚無其他代墊/運費申請項目。</div>`;
      return;
    }
    box.innerHTML = expenses
      .map(
        (e) => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 10px; background:#f8fafc; border-radius:6px; margin-bottom:6px; font-size:0.86rem;">
          <span><strong>${escapeHtml(e.description)}</strong> — $${formatNum(e.amount)} ${e.note ? "(" + escapeHtml(e.note) + ")" : ""}</span>
          <button type="button" class="btn btn-sm btn-danger" data-del-exp="${e.id}">刪除</button>
        </div>
      `
      )
      .join("");

    box.querySelectorAll("[data-del-exp]").forEach((b) =>
      b.addEventListener("click", () => {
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

  // =========================================================================
  // 表2：簡明任務休假月曆 (支援直接改表頭、單格自訂文字與底色)
  // =========================================================================
  function renderTable2() {
    const paper = $("reportTable2Paper");
    if (!paper) return;

    const title = getEffectiveReportTitle("t2", currentMonth);
    const weeks = buildMondayFirstCalendarWeeks(currentMonth);
    const mTasks = getMonthTasks(currentMonth);
    const cellOvs = (db.tableOverrides && db.tableOverrides.t2Cells) || {};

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
        const info = getTable2DayItems(dayTasks);
        const dateLabel = `${cell.month}/${cell.day}`;

        // 若有單格自訂文字或自訂底色覆寫
        if ((ov.customText && ov.customText.trim()) || ov.customBg || ov.customFg) {
          const hasAnyWork = info.examList.length > 0 || info.aerialList.length > 0 || info.regions.length > 0;
          const baseCls = hasAnyWork ? "t2-cell-work" : (meta.isLeave ? "t2-cell-leave" : "t2-cell-blank");
          const inlineStyle = [
            ov.customBg ? `background-color:${escapeHtml(ov.customBg)} !important;` : "",
            ov.customFg ? `color:${escapeHtml(ov.customFg)} !important;` : ""
          ].join("");

          let bodyContent = "";
          if (ov.customText && ov.customText.trim()) {
            bodyContent = ov.customText
              .trim()
              .split("\n")
              .map((ln) => `<div class="t2-region-text" ${ov.customFg ? `style="color:${escapeHtml(ov.customFg)};"` : ""}>${escapeHtml(ln)}</div>`)
              .join("");
          } else {
            bodyContent = info.regions
              .map((r) => `<div class="t2-region-text ${r.isBlueText ? "blue-text" : ""}" ${ov.customFg ? `style="color:${escapeHtml(ov.customFg)};"` : ""}>${escapeHtml(r.label)}</div>`)
              .join("");
          }

          tbodyHtml += `
            <td class="${baseCls}" style="${inlineStyle}" data-t2-date="${cell.dateStr}">
              <div class="t2-cell-inner">
                <div class="t2-top-date">${dateLabel}</div>
                <div class="t2-regions-stack">${bodyContent}</div>
              </div>
            </td>
          `;
          return;
        }

        if (info.aerialList.length > 0 && info.examList.length === 0 && info.regions.length === 0) {
          const t0 = info.aerialList[0];
          const firstLine = (t0.projectName || "").split("\n")[0];
          const loc = t0.shortLocation || firstLine.slice(0, 2);
          const customStyle = t0.customBg ? `style="background-color:${escapeHtml(t0.customBg)};color:${escapeHtml(t0.customFg || "#fff")};"` : "";
          tbodyHtml += `
            <td class="t2-cell-aerial-full" ${customStyle} data-t2-date="${cell.dateStr}">
              <div class="t2-cell-inner">
                <div class="t2-top-date">${dateLabel}</div>
                <div class="t2-regions-stack">
                  <div class="t2-region-text" style="color:inherit;">${escapeHtml(loc)}</div>
                </div>
              </div>
            </td>
          `;
          return;
        }

        if (info.examList.length > 0 && info.regions.length === 0 && info.aerialList.length === 0) {
          const t0 = info.examList[0];
          const customStyle = t0.customBg ? `style="background-color:${escapeHtml(t0.customBg)};color:${escapeHtml(t0.customFg || "#fff")};"` : "";
          tbodyHtml += `
            <td class="t2-cell-exam-full" ${customStyle} data-t2-date="${cell.dateStr}">
              <div class="t2-cell-inner">
                <div class="t2-top-date">${dateLabel}</div>
                <div class="t2-regions-stack">
                  <div class="t2-region-text" style="color:inherit;">陪考</div>
                </div>
              </div>
            </td>
          `;
          return;
        }

        const hasAnyDisplayWork =
          info.examList.length > 0 || info.aerialList.length > 0 || info.regions.length > 0;
        let tdClass = "t2-cell-blank";
        if (hasAnyDisplayWork) {
          tdClass = "t2-cell-work";
        } else if (meta.isLeave) {
          tdClass = "t2-cell-leave";
        }

        let innerHtml = "";
        if (info.examList.length > 0) {
          const t0 = info.examList[0];
          const cStyle = t0.customBg ? `style="background:${escapeHtml(t0.customBg)};color:${escapeHtml(t0.customFg || "#fff")};"` : "";
          innerHtml += `
            <div class="t2-block-band purple" ${cStyle}>
              <div style="font-size:1.4rem; font-weight:600;">${dateLabel}</div>
              <div>陪考</div>
            </div>
          `;
        } else if (info.aerialList.length > 0) {
          const t0 = info.aerialList[0];
          const loc = t0.shortLocation || "航拍";
          const cStyle = t0.customBg ? `style="background:${escapeHtml(t0.customBg)};color:${escapeHtml(t0.customFg || "#fff")};"` : "";
          innerHtml += `
            <div class="t2-block-band blue" ${cStyle}>
              <div style="font-size:1.4rem; font-weight:600;">${dateLabel}</div>
              <div>${escapeHtml(loc)}</div>
            </div>
          `;
        } else {
          innerHtml += `<div class="t2-top-date">${dateLabel}</div>`;
        }

        if (info.regions.length > 0) {
          const regHtml = info.regions
            .map(
              (r) =>
                `<div class="t2-region-text ${r.isBlueText ? "blue-text" : ""}">${escapeHtml(r.label)}</div>`
            )
            .join("");
          innerHtml += `<div class="t2-regions-stack">${regHtml}</div>`;
        }

        tbodyHtml += `
          <td class="${tdClass}" data-t2-date="${cell.dateStr}">
            <div class="t2-cell-inner">${innerHtml}</div>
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
  // 表3：詳細任務管制月曆 (支援直接改表頭、多行案名、自訂色塊與單格自訂)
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
          (t) => t.category === "aerial" || t.category === "teaching" || t.category === "exam" || (t.category === "other" && t.showOnTable2)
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
          const customBlockStyle = t.customBg
            ? `style="background-color:${escapeHtml(t.customBg)};color:${escapeHtml(t.customFg || "#fff")};"`
            : "";

          if (t.category === "teaching") {
            const bgClass =
              t.cardColor === "pink" ? "bg-pink" : t.cardColor === "yellow" ? "bg-yellow" : "bg-blue";
            const areaTag =
              t.teachingArea === "中彰" ? `🛩️${escapeHtml(t.teachingArea)}` : escapeHtml(t.teachingArea);
            const timeRange = `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`;
            const stLines = (t.studentsList || [])
              .map((s) => `<div>${escapeHtml(s.name)} ${escapeHtml(s.detail || "")}</div>`)
              .join("");

            eventsHtml += `
              <div class="t3-event-block t3-event-teaching ${bgClass}" ${customBlockStyle} data-t3-task="${t.id}">
                <div class="t3-teaching-head">
                  <span>${escapeHtml(timeRange)}</span>
                  <span>${areaTag}</span>
                </div>
                ${stLines}
              </div>
            `;
          } else if (t.category === "exam") {
            const exLines = (t.examinees || [])
              .map((ex) => {
                const shortCls = EXAM_CLASS_SHORT[ex.classType] || ex.classType;
                const detailHtml = escapeHtml(ex.examDetail || "").replace(/\n/g, "<br>");
                return `<div>(${escapeHtml(shortCls)})${escapeHtml(ex.name)} ${detailHtml}</div>`;
              })
              .join("");

            eventsHtml += `
              <div class="t3-event-block t3-event-exam" ${customBlockStyle} data-t3-task="${t.id}">
                <div>${escapeHtml(t.startTime || "09:30")}</div>
                ${exLines}
                <div>${escapeHtml(t.examVenue || "弘光科技大學")}</div>
                <div>陪考教練_${escapeHtml(t.coachName || db.settings.defaultCoach)}</div>
              </div>
            `;
          } else if (t.category === "aerial") {
            const timeRange = `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`;
            const projHtml = escapeHtml(t.projectName || "").replace(/\n/g, "<br>");
            const pilotLine = (t.pilotMain || t.pilotSub)
              ? `<div>主手:${escapeHtml(t.pilotMain || "—")} | 副手:${escapeHtml(t.pilotSub || "—")}</div>`
              : "";
            eventsHtml += `
              <div class="t3-event-block t3-event-aerial" ${customBlockStyle} data-t3-task="${t.id}">
                ${timeRange ? `<div>${escapeHtml(timeRange)}</div>` : ""}
                <div style="font-size:0.83rem; margin:2px 0;">${projHtml}</div>
                ${pilotLine}
              </div>
            `;
          } else {
            const timeRange = t.startTime ? `${t.startTime}${t.endTime ? "~" + t.endTime : "~"}` : "";
            const titleHtml = escapeHtml(t.title || "").replace(/\n/g, "<br>");
            eventsHtml += `
              <div class="t3-event-block t3-event-other" ${customBlockStyle} data-t3-task="${t.id}">
                ${timeRange ? `<div>${escapeHtml(timeRange)}</div>` : ""}
                <div>${titleHtml}</div>
              </div>
            `;
          }
        });

        if (ov.extraCellText && ov.extraCellText.trim()) {
          eventsHtml += `
            <div class="t3-event-block t3-event-other" data-t3-date-edit="${cell.dateStr}">
              <div style="white-space:pre-line;">${escapeHtml(ov.extraCellText.trim())}</div>
            </div>
          `;
        }

        tbodyHtml += `
          <td class="${tdClass}" ${tdStyle}>
            <div class="t3-day-header" data-t3-date-edit="${cell.dateStr}" style="cursor:pointer;" title="點擊可自訂此格底色、備註、補充文字或新增任務">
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

    paper.querySelectorAll("[data-t3-task]").forEach((el) => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        startEditTask(el.dataset.t3Task);
      });
    });

    paper.querySelectorAll("[data-t3-date-edit]").forEach((el) => {
      el.addEventListener("click", () => {
        openCellCustomModal("t3", el.dataset.t3DateEdit);
      });
    });
  }

  // =========================================================================
  // 設定頁：參數、常用路線庫 (支援「不計」、多點連續與編輯)、學員名冊管理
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
        db.routes = db.routes.filter((r) => r.id !== b.dataset.delRt);
        if ($("editRouteId").value === b.dataset.delRt) resetRoutePresetForm();
        saveDatabase(db);
        renderAll();
      })
    );

    const stTable = $("studentsDirTable");
    stTable.innerHTML = `
      <thead>
        <tr>
          <th>學員姓名</th>
          <th>班別</th>
          <th>區域</th>
          <th>詳細資料</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        ${db.students
          .map(
            (s) => `
          <tr>
            <td><strong>${escapeHtml(s.name)}</strong></td>
            <td>${escapeHtml(s.classType)}</td>
            <td>${escapeHtml(s.defaultArea || "—")}</td>
            <td>${escapeHtml(s.details || "—")}</td>
            <td><button type="button" class="btn btn-sm btn-danger" data-del-st="${s.id}">✕</button></td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    `;
    stTable.querySelectorAll("[data-del-st]").forEach((b) =>
      b.addEventListener("click", () => {
        db.students = db.students.filter((s) => s.id !== b.dataset.delSt);
        saveDatabase(db);
        renderAll();
      })
    );
  }

  function bindSettingsEvents() {
    $("settingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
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

    // 預設路線庫：模式切換與「不計」勾選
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
        const idx = db.routes.findIndex((r) => r.id === editingRtId);
        if (idx !== -1) db.routes[idx] = routeObj;
        else db.routes.push(routeObj);
      } else {
        db.routes.push(routeObj);
      }

      resetRoutePresetForm();
      saveDatabase(db);
      renderAll();
      showToast(editingRtId ? "✅ 已更新常用路線！" : "✅ 已新增常用路線！");
    });

    $("btnAddStudentDir").addEventListener("click", () => {
      const name = $("newStName").value.trim();
      if (!name) {
        showToast("請輸入學員姓名");
        return;
      }
      const existing = db.students.find((s) => s.name === name);
      if (existing) {
        existing.classType = $("newStClass").value;
        existing.defaultArea = $("newStArea").value.trim();
        existing.details = $("newStDetails").value.trim();
      } else {
        db.students.push({
          id: uid("st"),
          name,
          classType: $("newStClass").value,
          defaultArea: $("newStArea").value.trim(),
          phone: "",
          details: $("newStDetails").value.trim()
        });
      }
      $("newStName").value = "";
      $("newStDetails").value = "";
      saveDatabase(db);
      renderAll();
      showToast("✅ 已更新學員名冊！");
    });

    $("btnReloadDemoData").addEventListener("click", () => {
      if (!confirm("確定要重新載入 115年10月~11月 範例資料嗎？（目前資料將被範例覆蓋）")) return;
      db = createSampleDatabase();
      saveDatabase(db);
      setGlobalMonth("2026-10", true);
      showToast("🔄 已重新載入 115年10~11月 完整範例資料！");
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
    const filename = `無人機派遣管制備份_${currentMonth}.json`;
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
    const { groups, summary } = getGroupedTrafficDays(currentMonth);
    const kmUnit = db.settings.evKmPerUnit || 6;
    const priceUnit = db.settings.evPricePerUnit || 5;
    const colors = db.settings.colors || DEFAULT_COLORS;
    const t1Headers = getEffectiveT1Headers(currentMonth);
    const rowOvs = (db.tableOverrides && db.tableOverrides.t1Rows) || {};
    const footerOv = (db.tableOverrides && db.tableOverrides.t1Footers && db.tableOverrides.t1Footers[currentMonth]) || {};

    let trs = "";
    groups.forEach((g) => {
      const ov = rowOvs[g.date] || {};
      const etagCell = (ov.etagText !== undefined && ov.etagText !== "") ? ov.etagText : (g.etagSum > 0 ? formatNum(g.etagSum) : "—");
      const kmCell = (ov.kmText !== undefined && ov.kmText !== "") ? ov.kmText : (g.kmSum > 0 ? formatNum(Math.round(g.kmSum * 100) / 100) : "—");

      let descLines = "";
      if (ov.descText && ov.descText.trim()) {
        descLines = escapeHtml(ov.descText.trim()).replace(/\n/g, '<br style="mso-data-placement:same-cell;"/>');
      } else {
        descLines = g.trips
          .map((t) => {
            if (t.routeMode === "multistop" && Array.isArray(t.stops) && t.stops.length > 0) {
              const chain = [t.stops[0].from || t.origin, ...t.stops.map((s) => s.to)].filter(Boolean).join("——");
              const brs = t.stops.map((s) => (t.hideBracketKm || s.kmNotCounted || t.kmNotCounted) ? "(...)" : `(${formatNum(s.km)})`).join(" —— ");
              return `${escapeHtml(chain)}<br style="mso-data-placement:same-cell;"/>    ${escapeHtml(brs)}${t.trafficNote ? "   " + escapeHtml(t.trafficNote) : ""}`;
            }
            const l = (t.hideBracketKm || t.kmNotCounted) ? "(...)" : `(${formatNum(t.kmOut)})`;
            const r = (t.hideBracketKm || t.kmNotCounted) ? "(...)" : `(${formatNum(t.kmBack)})`;
            const note = t.trafficNote ? `   ${escapeHtml(t.trafficNote)}   ` : "          ";
            return `${escapeHtml(t.origin)}——${escapeHtml(t.destination)}——${escapeHtml(t.origin)}<br style="mso-data-placement:same-cell;"/>    ${l}${note}${r}`;
          })
          .join('<br style="mso-data-placement:same-cell;"/>');
      }

      trs += `
        <tr>
          <td style="border:1px solid #000; text-align:center; font-weight:bold; padding:6px;">${escapeHtml(formatDateSlashWithWeekday(g.date))}</td>
          <td style="border:1px solid #000; text-align:center; font-weight:bold; background:${colors.t1EtagBg};">${escapeHtml(etagCell)}</td>
          <td style="border:1px solid #000; text-align:center; font-weight:bold; background:${colors.t1KmBg};">${escapeHtml(kmCell)}</td>
          <td style="border:1px solid #000; padding:6px;">${descLines}</td>
        </tr>
      `;
    });

    const expRows = summary.expenses
      .map(
        (e) =>
          `<tr><td colspan="4" style="font-weight:bold;">${escapeHtml(e.description)}$${formatNum(e.amount)}${e.note ? " (" + escapeHtml(e.note) + ")" : ""}</td></tr>`
      )
      .join("");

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
              <td style="background:${colors.t1EtagBg}; text-align:center; font-weight:bold; padding:8px;">${formatNum(summary.totalEtag)}<br style="mso-data-placement:same-cell;"/>$</td>
              <td style="background:${colors.t1KmBg}; text-align:center; font-weight:bold; padding:8px;">${formatNum(summary.totalKm)}<br style="mso-data-placement:same-cell;"/>km</td>
              <td style="padding:8px;">電車電費計算方式：<br style="mso-data-placement:same-cell;"/><b>(${formatNum(summary.totalKm)}/${formatNum(kmUnit)}km)*${formatNum(priceUnit)}元=${summary.evCost} (四捨五入)</b></td>
            </tr>
            <tr><td colspan="4">本月申請之交通補助費為：<b>(eTag${formatNum(summary.totalEtag)})+(電車電費${summary.evCost})=${summary.trafficSubsidy}</b></td></tr>
            ${summary.expenses.length > 0 ? `<tr><td colspan="4">本月申請之其他費用為：</td></tr>${expRows}` : ""}
            <tr><td colspan="4" style="color:${colors.t1TotalText}; font-size:14pt; font-weight:bold;">${month}月申請總費用為：$${summary.grandTotal}</td></tr>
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
          let bg = "#ffffff";
          let fg = "#111111";
          const lines = [`<b>${cell.month}/${cell.day}</b>`];

          if ((ov.customText && ov.customText.trim()) || ov.customBg) {
            const hasWork = info.examList.length > 0 || info.aerialList.length > 0 || info.regions.length > 0;
            bg = ov.customBg || (hasWork ? colors.calWorkBg : meta.isLeave ? colors.calLeaveBg : "#ffffff");
            fg = ov.customFg || "#111111";
            if (ov.customText && ov.customText.trim()) {
              ov.customText.trim().split("\n").forEach((l) => lines.push(escapeHtml(l)));
            } else {
              info.regions.forEach((r) => lines.push(escapeHtml(r.label)));
            }
          } else if (info.aerialList.length > 0 && info.examList.length === 0 && info.regions.length === 0) {
            bg = info.aerialList[0].customBg || colors.calAerialBg;
            fg = info.aerialList[0].customFg || colors.calAerialText;
            lines.push(escapeHtml(info.aerialList[0].shortLocation || "航拍"));
          } else if (info.examList.length > 0 && info.regions.length === 0) {
            bg = info.examList[0].customBg || colors.calExamBg;
            fg = info.examList[0].customFg || colors.calExamText;
            lines.push("陪考");
          } else {
            const hasWork = info.examList.length > 0 || info.aerialList.length > 0 || info.regions.length > 0;
            bg = hasWork ? colors.calWorkBg : meta.isLeave ? colors.calLeaveBg : "#ffffff";
            if (info.examList.length > 0) lines.push("【陪考】");
            if (info.aerialList.length > 0) lines.push(`【${escapeHtml(info.aerialList[0].shortLocation || "航拍")}】`);
            info.regions.forEach((r) => lines.push(escapeHtml(r.label)));
          }

          rowsHtml += `<td style="border:1px solid #555; background:${bg}; color:${fg}; text-align:center; vertical-align:top; padding:6px; height:95px; width:115px; font-size:12pt;">${lines.join('<br style="mso-data-placement:same-cell;"/>')}</td>`;
        } else {
          const ov = t3Ovs[cell.dateStr] || {};
          const hasWork = dayTasks.some((t) => t.category !== "other" || t.showOnTable2);
          const bg = ov.customBg || (meta.isLeave && !hasWork ? colors.calLeaveBg : hasWork ? colors.calWorkBg : "#ffffff");
          const topTags = [meta.holidayName, (meta.leaveNotes || "").replace(/\n/g, " ")].filter(Boolean).join(" ");
          const lines = [`<b>${cell.month}/${cell.day}</b> ${topTags ? `<span style="color:#c00;">(${escapeHtml(topTags)})</span>` : ""}`];

          dayTasks.forEach((t) => {
            if (t.category === "teaching") {
              lines.push(`${t.startTime}~${t.endTime} [${escapeHtml(t.teachingArea)}]`);
              (t.studentsList || []).forEach((s) => lines.push(`  ${escapeHtml(s.name)} ${escapeHtml(s.detail || "")}`));
            } else if (t.category === "exam") {
              lines.push(`【陪考 ${t.startTime} ${escapeHtml(t.examVenue)}】`);
              (t.examinees || []).forEach((s) => lines.push(`  (${EXAM_CLASS_SHORT[s.classType] || s.classType})${escapeHtml(s.name)} ${escapeHtml((s.examDetail || "").replace(/\n/g, " "))}`));
            } else if (t.category === "aerial") {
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

    $("btnExportT1Png").addEventListener("click", () => {
      const { rocYear, month } = parseYearMonth(currentMonth);
      const { groups, summary } = getGroupedTrafficDays(currentMonth);
      const footerOv = (db.tableOverrides && db.tableOverrides.t1Footers && db.tableOverrides.t1Footers[currentMonth]) || {};
      const canvas = window.ReportCanvasExporter.renderTable1Canvas({
        rocYear,
        month,
        groups,
        summary,
        settings: db.settings,
        headers: getEffectiveT1Headers(currentMonth),
        rowOverrides: (db.tableOverrides && db.tableOverrides.t1Rows) || {},
        extraFooterNote: footerOv.extraFooterNote || "",
        formatDateLabel: formatDateSlashWithWeekday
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
        getTable2DayItems,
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
        examShortMap: EXAM_CLASS_SHORT,
        defaultCoach: db.settings.defaultCoach || "C. Chen_",
        colors: db.settings.colors || DEFAULT_COLORS,
        cellOverrides: (db.tableOverrides && db.tableOverrides.t3Cells) || {}
      });
      window.ReportCanvasExporter.shareOrPreviewCanvas(
        canvas,
        `表3_詳細任務管制月曆_${rocYear}年${month}月.png`,
        openImagePreviewModal
      );
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
