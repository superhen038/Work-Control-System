/* ==========================================================================
   無人機工作派遣與休假管制系統 - 核心互動、行動版體驗與匯出邏輯 (app.js)
   針對 iPhone 15 Pro (iOS Safari / 主畫面 Standalone Web App) 與 GitHub Pages 優化
   ========================================================================== */

(function () {
  "use strict";

  let db = loadDatabase();
  let currentMonth = "2026-10"; // 預設顯示 115年10月 (可隨時切換 11月 或任意月份)
  let currentCategory = "teaching";
  let activeTab = "workbench";
  let mobileWbView = "form"; // 'form' | 'list'
  let reportZoomMode = "fit"; // 'fit' (適應手機螢幕全覽) | 'actual' (原尺寸滑動)
  let listFilter = "all";
  let searchKeyword = "";
  let copySourceTaskId = null;

  const WEEKDAY_NAMES = ["日", "一", "二", "三", "四", "五", "六"];

  // ================= 小工具函式 =================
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

  function formatDriveDuration(mins) {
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
    }, 2600);
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  // ================= 初始化、PWA Service Worker 與 iOS 主畫面偵測 =================
  function init() {
    registerServiceWorker();
    initIosInstallBanner();
    bindHeaderAndTabs();
    bindMobileWorkbenchAndZoom();
    bindFormEvents();
    bindSettingsEvents();
    bindExportEvents();
    bindCopyModalEvents();
    bindImagePreviewModal();

    setGlobalMonth(currentMonth, true);
    setCategory("teaching");
    resetDispatchForm(false);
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

  // 手機版工作台分段切換 (新增表單 vs 已登錄清單) & 報表自動適應螢幕縮放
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
      showToast("已切換至 115年10月 (可點選下方表2、表3檢視月曆範例)");
    });
    $("btnJumpNov").addEventListener("click", () => {
      setGlobalMonth("2026-11", true);
      switchTab("table1");
      showToast("已切換至 115年11月 (表1交通補助彙整範例)");
    });

    document.querySelectorAll(".nav-tab, .m-nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll("[data-goto-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.gotoTab));
    });

    // 備份下載與匯入
    $("btnQuickExportBackup").addEventListener("click", exportJsonBackup);
    $("btnSettingsBackup").addEventListener("click", exportJsonBackup);
    $("btnQuickImportBackup").addEventListener("click", () => $("fileImportBackup").click());
    $("fileImportBackup").addEventListener("change", handleImportJsonBackup);
  }

  // ================= 類別切換與動態表單 =================
  function setCategory(cat) {
    currentCategory = cat;
    document.querySelectorAll(".cat-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.cat === cat);
    });

    $("secAerial").style.display = cat === "aerial" ? "block" : "none";
    $("secTeaching").style.display = cat === "teaching" ? "block" : "none";
    $("secExam").style.display = cat === "exam" ? "block" : "none";
    $("secOther").style.display = cat === "other" ? "block" : "none";
    $("secLeave").style.display = cat === "leave" ? "block" : "none";
    $("secTraffic").style.display = cat === "leave" ? "none" : "block";

    const isLeave = cat === "leave";
    $("wrapStartTime").style.display = isLeave ? "none" : "block";
    $("wrapEndTime").style.display = isLeave ? "none" : "block";
    $("timeQuickChips").style.display = isLeave ? "none" : "flex";

    renderTimeQuickChips();

    if (!$("editTaskId").value) {
      if (cat === "teaching") {
        if (!$("inputStartTime").value) $("inputStartTime").value = "10:40";
        if (!$("inputEndTime").value) $("inputEndTime").value = "12:10";
        applyTeachingAreaPreset($("teachingAreaInput").value || "中彰");
      } else if (cat === "exam") {
        $("inputStartTime").value = "09:30";
        $("inputEndTime").value = "";
        $("examVenue").value = db.settings.defaultExamVenue || "弘光科技大學";
        $("examCoach").value = db.settings.defaultCoach || "C. Chen_";
        const hg = db.routes.find((r) => r.id === "rt-hg" || r.areaName.includes("弘光"));
        if (hg) applyRouteToForm(hg);
      } else if (cat === "aerial") {
        $("inputStartTime").value = "09:00";
        $("inputEndTime").value = "12:00";
        $("chkHasTraffic").checked = true;
        toggleTrafficBody();
      } else if (cat === "other") {
        $("inputStartTime").value = "09:00";
        $("inputEndTime").value = "";
      } else if (cat === "leave") {
        loadLeaveMetaForDate($("inputDate").value);
      }
    }
    checkSameDayTrafficHint();
  }

  function renderTimeQuickChips() {
    const wrap = $("timeQuickChips");
    if (!wrap) return;
    let html = "";
    TEACHING_TIME_SLOTS.forEach((slot) => {
      html += `<button type="button" class="chip-btn" data-start="${slot.start}" data-end="${slot.end}">${slot.label}</button>`;
    });
    html += `<button type="button" class="chip-btn" data-start="09:30" data-end="">09:30 (陪考)</button>`;
    html += `<button type="button" class="chip-btn" data-start="09:00" data-end="">09:00~</button>`;
    wrap.innerHTML = html;

    wrap.querySelectorAll(".chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("inputStartTime").value = btn.dataset.start;
        $("inputEndTime").value = btn.dataset.end;
      });
    });
  }

  function renderRouteQuickChips() {
    const wrap = $("routeQuickChips");
    if (!wrap) return;
    let html = "";
    db.routes.forEach((rt) => {
      const tag = rt.claimKm ? `${rt.kmTotal}km` : "不計里程";
      html += `<button type="button" class="chip-btn" data-route-id="${escapeHtml(rt.id)}">📍 ${escapeHtml(rt.areaName)} (${tag})</button>`;
    });
    wrap.innerHTML = html;

    wrap.querySelectorAll("[data-route-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rt = db.routes.find((r) => r.id === btn.dataset.routeId);
        if (rt) applyRouteToForm(rt);
      });
    });
  }

  function applyRouteToForm(rt) {
    $("chkHasTraffic").checked = true;
    toggleTrafficBody();
    $("trafficOrigin").value = rt.origin || db.settings.defaultOrigin || "鹿港";
    $("trafficDest").value = rt.destination || "";
    $("trafficKmOut").value = rt.kmOut ?? 0;
    $("trafficKmBack").value = rt.kmBack ?? 0;
    $("trafficKmTotal").value = rt.kmTotal ?? ((Number(rt.kmOut) || 0) + (Number(rt.kmBack) || 0));
    $("trafficDriveMin").value = rt.driveMinutes ?? 0;
    $("trafficEtag").value = rt.etag ?? 0;
    $("chkClaimKm").checked = Boolean(rt.claimKm);
    $("chkHideBracketKm").checked = Boolean(rt.hideBracketKm);
    updateDriveTimeHuman();
    checkSameDayTrafficHint();
  }

  function applyTeachingAreaPreset(areaText) {
    const val = (areaText || "").trim();
    $("teachingAreaInput").value = val;
    const matched = db.routes.find(
      (r) => r.areaName === val || r.table2Label === val || r.name.includes(val)
    );
    if (matched) {
      $("teachingTable2Region").value = matched.table2Label || val;
      if (matched.table3CardColor === "blue" || matched.table3CardColor === "yellow" || matched.table3CardColor === "pink") {
        $("teachingCardColor").value = matched.table3CardColor;
      }
      if (!$("editTaskId").value) {
        applyRouteToForm(matched);
      }
    } else if (val) {
      $("teachingTable2Region").value = val;
    }
  }

  function checkSameDayTrafficHint() {
    const hintBox = $("sameDayTrafficHint");
    if (!hintBox || currentCategory === "leave") {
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
      hintBox.textContent = `💡 貼心提醒：${dateVal} 當日已有前往「${destVal}」的交通往返紀錄，已自動關閉重複里程（若當天實際往返兩趟可手動勾回）。`;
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
    $("driveTimeHuman").textContent = formatDriveDuration($("trafficDriveMin").value);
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

  function resetDispatchForm(keepDate = true) {
    const prevDate = $("inputDate").value;
    $("editTaskId").value = "";
    $("formCardTitle").textContent = "➕ 新增工作派遣 / 休假登錄";
    $("btnSubmitForm").textContent = "✅ 儲存登錄";
    $("btnResetForm").style.display = "none";

    $("inputDate").value = keepDate && prevDate ? prevDate : `${currentMonth}-01`;
    updateDateWeekdayHint();

    $("aerialProjectName").value = "";
    $("aerialPilotMain").value = "";
    $("aerialPilotSub").value = "";
    $("aerialShortLoc").value = "";

    $("teachingStudentsContainer").innerHTML = "";
    addTeachingStudentRow({ name: "", classType: "1V1班", detail: "" });
    $("teachingExtraNote").value = "";

    $("examVenue").value = db.settings.defaultExamVenue || "弘光科技大學";
    $("examCoach").value = db.settings.defaultCoach || "C. Chen_";
    $("examStudentsContainer").innerHTML = "";
    addExamineeRow({ name: "", classType: "1V1班", examDetail: "" });

    $("otherTitle").value = "";
    $("otherCustomFieldsContainer").innerHTML = "";
    $("otherNotes").value = "";
    $("chkOtherShowT2").checked = false;
    $("otherT2Label").value = "";

    $("trafficNote").value = "";
    setCategory(currentCategory);
  }

  function bindFormEvents() {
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

    document.querySelectorAll("[data-teach-area]").forEach((btn) => {
      btn.addEventListener("click", () => applyTeachingAreaPreset(btn.dataset.teachArea));
    });
    $("teachingAreaInput").addEventListener("change", (e) => applyTeachingAreaPreset(e.target.value));

    $("btnAddTeachStudent").addEventListener("click", () => addTeachingStudentRow());
    $("btnAddExaminee").addEventListener("click", () => addExamineeRow());
    $("btnAddCustomField").addEventListener("click", () => addOtherCustomFieldRow());

    $("chkHasTraffic").addEventListener("change", toggleTrafficBody);
    $("trafficDest").addEventListener("change", checkSameDayTrafficHint);

    const recalcTotalKm = () => {
      const out = parseFloat($("trafficKmOut").value) || 0;
      const back = parseFloat($("trafficKmBack").value) || 0;
      $("trafficKmTotal").value = Math.round((out + back) * 100) / 100;
    };
    $("trafficKmOut").addEventListener("input", recalcTotalKm);
    $("trafficKmBack").addEventListener("input", recalcTotalKm);
    $("trafficDriveMin").addEventListener("input", updateDriveTimeHuman);

    $("btnBatchApplyLeaves").addEventListener("click", handleBatchApplyLeaves);
    $("btnResetForm").addEventListener("click", () => resetDispatchForm(true));
    $("btnClearForm").addEventListener("click", () => resetDispatchForm(true));

    $("dispatchForm").addEventListener("submit", handleSaveDispatchForm);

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
    showToast(`已自動標記本月 ${count} 天固定休假日（綠底）！`);
  }

  function handleSaveDispatchForm(e) {
    e.preventDefault();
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
      if (!dateVal.startsWith(currentMonth)) {
        setGlobalMonth(dateVal.slice(0, 7), false);
      } else {
        renderAll();
      }
      updateDateWeekdayHint();
      showToast(`✅ 已更新 ${dateVal} 休假與備註！`);
      return;
    }

    const editingId = $("editTaskId").value;
    const baseRecord = {
      id: editingId || uid("task"),
      date: dateVal,
      category: currentCategory,
      startTime: $("inputStartTime").value || "",
      endTime: $("inputEndTime").value || "",
      hasTraffic: $("chkHasTraffic").checked,
      origin: $("trafficOrigin").value.trim() || db.settings.defaultOrigin || "鹿港",
      destination: $("trafficDest").value.trim(),
      kmOut: parseFloat($("trafficKmOut").value) || 0,
      kmBack: parseFloat($("trafficKmBack").value) || 0,
      kmTotal: parseFloat($("trafficKmTotal").value) || 0,
      driveMinutes: parseInt($("trafficDriveMin").value, 10) || 0,
      etag: parseFloat($("trafficEtag").value) || 0,
      claimKm: $("chkClaimKm").checked,
      hideBracketKm: $("chkHideBracketKm").checked,
      trafficNote: $("trafficNote").value.trim()
    };

    if (currentCategory === "aerial") {
      const projectName = $("aerialProjectName").value.trim();
      if (!projectName) {
        showToast("請輸入航拍案名");
        $("aerialProjectName").focus();
        return;
      }
      baseRecord.projectName = projectName;
      baseRecord.pilotMain = $("aerialPilotMain").value.trim();
      baseRecord.pilotSub = $("aerialPilotSub").value.trim();
      baseRecord.shortLocation = $("aerialShortLoc").value.trim() || projectName.slice(0, 2);
    } else if (currentCategory === "teaching") {
      const area = $("teachingAreaInput").value.trim() || "中彰";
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
      baseRecord.table2Label = $("otherT2Label").value.trim() || title.slice(0, 2);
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
    resetDispatchForm(true);
    if (targetMonth !== currentMonth) {
      setGlobalMonth(targetMonth, false);
    } else {
      renderAll();
    }
    showToast(editingId ? "✅ 已儲存任務修改！" : "✅ 已新增工作派遣紀錄！");
  }

  function startEditTask(taskId) {
    const t = db.tasks.find((x) => x.id === taskId);
    if (!t) return;

    switchTab("workbench");
    setMobileWorkbenchView("form");

    $("editTaskId").value = t.id;
    $("formCardTitle").textContent = "✏️ 編輯已登錄任務";
    $("btnSubmitForm").textContent = "💾 儲存修改";
    $("btnResetForm").style.display = "inline-flex";

    setCategory(t.category);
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
    $("trafficOrigin").value = t.origin || "鹿港";
    $("trafficDest").value = t.destination || "";
    $("trafficKmOut").value = t.kmOut ?? 0;
    $("trafficKmBack").value = t.kmBack ?? 0;
    $("trafficKmTotal").value = t.kmTotal ?? 0;
    $("trafficDriveMin").value = t.driveMinutes ?? 0;
    $("trafficEtag").value = t.etag ?? 0;
    $("trafficNote").value = t.trafficNote || "";
    $("chkClaimKm").checked = Boolean(t.claimKm);
    $("chkHideBracketKm").checked = Boolean(t.hideBracketKm);
    updateDriveTimeHuman();
    checkSameDayTrafficHint();

    $("entryFormCard").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function deleteTask(taskId) {
    const t = db.tasks.find((x) => x.id === taskId);
    if (!t) return;
    if (!confirm(`確定要刪除 ${t.date} 的這筆任務紀錄嗎？`)) return;
    db.tasks = db.tasks.filter((x) => x.id !== taskId);
    if ($("editTaskId").value === taskId) {
      resetDispatchForm(true);
    }
    saveDatabase(db);
    renderAll();
    showToast("🗑️ 已刪除任務紀錄");
  }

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
    renderStudentDatalist();
    renderRouteQuickChips();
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
      if (t.claimKm) {
        totalKm += Number(t.kmTotal) || 0;
      }
      totalDriveMin += Number(t.driveMinutes) || 0;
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
        <div class="stat-sub">${formatNum(tSum.totalKm)} km ・ 開車${formatDriveDuration(tSum.totalDriveMin)}</div>
      </div>
    `;
  }

  function getTaskSummaryTitle(t) {
    if (t.category === "aerial") {
      return `${t.projectName} (主:${t.pilotMain || "—"} / 副:${t.pilotSub || "—"})`;
    }
    if (t.category === "teaching") {
      const names = (t.studentsList || []).map((s) => `${s.name}[${s.classType}] ${s.detail || ""}`.trim()).join("、");
      return `【${t.teachingArea}】${names}`;
    }
    if (t.category === "exam") {
      const names = (t.examinees || []).map((s) => `(${EXAM_CLASS_SHORT[s.classType] || s.classType})${s.name} ${s.examDetail || ""}`.trim()).join("、");
      return `【${t.examVenue}】${names}`;
    }
    return t.title || "其他事項";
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
            const kmText = t.claimKm ? `${formatNum(t.kmTotal)} km` : "不申報里程";
            const etagText = t.etag > 0 ? ` ・ eTag $${t.etag}` : "";
            const minText = t.driveMinutes > 0 ? ` ・ 開車${t.driveMinutes}分` : "";
            trafficBadge = `
              <div class="record-traffic-tag">
                🚗 ${escapeHtml(t.origin)}↔${escapeHtml(t.destination)} (${kmText}${etagText}${minText})
              </div>
            `;
          }

          html += `
            <div class="record-item">
              <div class="record-main">
                <div class="record-title-line">
                  <span class="cat-badge ${t.category}">${getCategoryLabel(t.category)}</span>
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
          本月尚無符合條件的紀錄，請點選「新增 / 編輯登錄」輸入任務或休假。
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
        resetDispatchForm(false);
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
  function getGroupedTrafficDays(ym) {
    const tSum = computeTrafficSummary(ym);
    const map = new Map();
    tSum.tasks.forEach((t) => {
      if (!map.has(t.date)) {
        map.set(t.date, { date: t.date, etagSum: 0, kmSum: 0, driveMinSum: 0, trips: [] });
      }
      const g = map.get(t.date);
      g.etagSum += Number(t.etag) || 0;
      if (t.claimKm) {
        g.kmSum += Number(t.kmTotal) || 0;
      }
      g.driveMinSum += Number(t.driveMinutes) || 0;
      g.trips.push(t);
    });
    return { groups: Array.from(map.values()), summary: tSum };
  }

  function renderTable1() {
    const paper = $("reportTable1Paper");
    if (!paper) return;

    const { rocYear, month } = parseYearMonth(currentMonth);
    const { groups, summary } = getGroupedTrafficDays(currentMonth);
    const kmUnit = db.settings.evKmPerUnit || 6;
    const priceUnit = db.settings.evPricePerUnit || 5;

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
        const etagCell = g.etagSum > 0 ? formatNum(g.etagSum) : "—";
        const kmCell = g.kmSum > 0 ? formatNum(Math.round(g.kmSum * 100) / 100) : "—";

        const tripsHtml = g.trips
          .map((t) => {
            const leftBr = t.hideBracketKm ? "(...)" : `(${formatNum(t.kmOut)})`;
            const rightBr = t.hideBracketKm ? "(...)" : `(${formatNum(t.kmBack)})`;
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
          })
          .join("");

        rowsHtml += `
          <tr>
            <td class="t1-col-date">${escapeHtml(formatDateSlashWithWeekday(g.date))}</td>
            <td class="t1-col-etag">${escapeHtml(etagCell)}</td>
            <td class="t1-col-km">${escapeHtml(kmCell)}</td>
            <td class="t1-col-desc">${tripsHtml}</td>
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

    paper.innerHTML = `
      <table class="t1-table">
        <thead>
          <tr>
            <th class="t1-col-date">${rocYear}年</th>
            <th class="t1-col-etag">eTag<br>(9折後)</th>
            <th class="t1-col-km">單日<br>公里數</th>
            <th class="t1-col-desc" style="text-align:center;">說明</th>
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

      <div class="t1-footer-notes">
        <div>本月申請之交通補助費為：</div>
        <div><strong>(eTag${formatNum(summary.totalEtag)})+(電車電費${summary.evCost})=${summary.trafficSubsidy}</strong></div>
        ${otherExpHtml}
        <div class="t1-grand-total">${month}月申請總費用為：$${summary.grandTotal}</div>
        <div class="no-print" style="margin-top:10px; font-size:0.84rem; color:#64748b; border-top:1px dashed #e2e8f0; padding-top:8px;">
          ⏱️ 統計參考：本月共 ${summary.tasks.length} 趟開車往返，累計預估開車時間共 <strong>${formatDriveDuration(summary.totalDriveMin)}</strong>（${summary.totalDriveMin} 分鐘）。
        </div>
      </div>
    `;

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
  // 月曆週網格產生器 (週一至週日)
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
          : t.table2Label || t.title || "其他";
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
  // 表2：簡明任務休假月曆
  // =========================================================================
  function renderTable2() {
    const paper = $("reportTable2Paper");
    if (!paper) return;

    const { year, rocYear, month } = parseYearMonth(currentMonth);
    const weeks = buildMondayFirstCalendarWeeks(currentMonth);
    const mTasks = getMonthTasks(currentMonth);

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
        const dayTasks = mTasks.filter((t) => t.date === cell.dateStr);
        const info = getTable2DayItems(dayTasks);
        const dateLabel = `${cell.month}/${cell.day}`;

        if (info.aerialList.length > 0 && info.examList.length === 0 && info.regions.length === 0) {
          const loc = info.aerialList[0].shortLocation || info.aerialList[0].projectName.slice(0, 2);
          tbodyHtml += `
            <td class="t2-cell-aerial-full" data-t2-date="${cell.dateStr}">
              <div class="t2-cell-inner">
                <div class="t2-top-date">${dateLabel}</div>
                <div class="t2-regions-stack">
                  <div class="t2-region-text white-text">${escapeHtml(loc)}</div>
                </div>
              </div>
            </td>
          `;
          return;
        }

        if (info.examList.length > 0 && info.regions.length === 0 && info.aerialList.length === 0) {
          tbodyHtml += `
            <td class="t2-cell-exam-full" data-t2-date="${cell.dateStr}">
              <div class="t2-cell-inner">
                <div class="t2-top-date">${dateLabel}</div>
                <div class="t2-regions-stack">
                  <div class="t2-region-text white-text">陪考</div>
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
          innerHtml += `
            <div class="t2-block-band purple">
              <div style="font-size:1.4rem; font-weight:600;">${dateLabel}</div>
              <div>陪考</div>
            </div>
          `;
        } else if (info.aerialList.length > 0) {
          const loc = info.aerialList[0].shortLocation || "航拍";
          innerHtml += `
            <div class="t2-block-band blue">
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

    const prefix = db.settings.table2Prefix || "無人機任務休假日";
    paper.innerHTML = `
      <div class="cal-report-title">
        <span>${escapeHtml(prefix)} ${year}_${rocYear}_${month}月</span>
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

    paper.querySelectorAll("[data-t2-date]").forEach((td) => {
      td.addEventListener("click", () => {
        const dStr = td.dataset.t2Date;
        const cur = db.dayMeta[dStr] || { isLeave: false, holidayName: "", leaveNotes: "" };
        cur.isLeave = !cur.isLeave;
        db.dayMeta[dStr] = cur;
        saveDatabase(db);
        renderAll();
        showToast(`${dStr} 已設為「${cur.isLeave ? "🌿 休假日(綠底)" : "一般/出勤日"}」`);
      });
    });
  }

  // =========================================================================
  // 表3：詳細任務管制月曆
  // =========================================================================
  function renderTable3() {
    const paper = $("reportTable3Paper");
    if (!paper) return;

    const { year, rocYear, month } = parseYearMonth(currentMonth);
    const weeks = buildMondayFirstCalendarWeeks(currentMonth);
    const mTasks = getMonthTasks(currentMonth);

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
              <div class="t3-event-block t3-event-teaching ${bgClass}" data-t3-task="${t.id}">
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
              <div class="t3-event-block t3-event-exam" data-t3-task="${t.id}">
                <div>${escapeHtml(t.startTime || "09:30")}</div>
                ${exLines}
                <div>${escapeHtml(t.examVenue || "弘光科技大學")}</div>
                <div>陪考教練_${escapeHtml(t.coachName || db.settings.defaultCoach)}</div>
              </div>
            `;
          } else if (t.category === "aerial") {
            const timeRange = `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`;
            eventsHtml += `
              <div class="t3-event-block t3-event-aerial" data-t3-task="${t.id}">
                <div>${escapeHtml(timeRange)}</div>
                <div style="font-size:0.83rem; margin:2px 0;">${escapeHtml(t.projectName)}</div>
                <div>主手:${escapeHtml(t.pilotMain || "—")} | 副手:${escapeHtml(t.pilotSub || "—")}</div>
              </div>
            `;
          } else {
            const timeRange = t.startTime ? `${t.startTime}${t.endTime ? "~" + t.endTime : "~"}` : "";
            eventsHtml += `
              <div class="t3-event-block t3-event-other" data-t3-task="${t.id}">
                ${timeRange ? `<div>${escapeHtml(timeRange)}</div>` : ""}
                <div>${escapeHtml(t.title)}</div>
              </div>
            `;
          }
        });

        tbodyHtml += `
          <td class="${tdClass}">
            <div class="t3-day-header" data-t3-date="${cell.dateStr}" style="cursor:pointer;">
              <span class="t3-day-num">${cell.month}/${cell.day}</span>
              <div class="t3-day-notes">${notesHtml}</div>
            </div>
            <div class="t3-events-list">${eventsHtml}</div>
          </td>
        `;
      });
      tbodyHtml += "</tr>";
    });

    const prefix = db.settings.table3Prefix || "無人機任務&采羽取毛";
    paper.innerHTML = `
      <div class="cal-report-title">
        <span>${escapeHtml(prefix)} ${year}_${rocYear}_${month}月</span>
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

    paper.querySelectorAll("[data-t3-task]").forEach((el) => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        startEditTask(el.dataset.t3Task);
      });
    });

    paper.querySelectorAll("[data-t3-date]").forEach((el) => {
      el.addEventListener("click", () => {
        const dStr = el.dataset.t3Date;
        switchTab("workbench");
        setMobileWorkbenchView("form");
        resetDispatchForm(false);
        $("inputDate").value = dStr;
        updateDateWeekdayHint();
        showToast(`已選取 ${dStr}，可直接在表單新增任務或休假備註`);
      });
    });
  }

  // =========================================================================
  // 設定頁：參數、常用路線庫、學員名冊管理
  // =========================================================================
  function renderSettingsTab() {
    $("setDefaultOrigin").value = db.settings.defaultOrigin || "鹿港";
    $("setMonthlyLeaveTarget").value = db.settings.monthlyLeaveTarget ?? 12;
    $("setDefaultExamVenue").value = db.settings.defaultExamVenue || "弘光科技大學";
    $("setDefaultCoach").value = db.settings.defaultCoach || "C. Chen_";
    $("setEvKm").value = db.settings.evKmPerUnit ?? 6;
    $("setEvPrice").value = db.settings.evPricePerUnit ?? 5;
    $("setT2Prefix").value = db.settings.table2Prefix || "無人機任務休假日";
    $("setT3Prefix").value = db.settings.table3Prefix || "無人機任務&采羽取毛";

    const rtTable = $("routesPresetTable");
    rtTable.innerHTML = `
      <thead>
        <tr>
          <th>簡稱(表2)</th>
          <th>目的地</th>
          <th>里程/時間</th>
          <th>eTag</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        ${db.routes
          .map(
            (r) => `
          <tr>
            <td><strong>${escapeHtml(r.areaName)}</strong> (${escapeHtml(r.table2Label || r.areaName)})</td>
            <td>${escapeHtml(r.destination)}</td>
            <td>${r.claimKm ? formatNum(r.kmTotal) + "km" : "不計"} / ${r.driveMinutes || 0}分</td>
            <td>$${r.etag || 0}</td>
            <td><button type="button" class="btn btn-sm btn-danger" data-del-rt="${r.id}">✕</button></td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    `;
    rtTable.querySelectorAll("[data-del-rt]").forEach((b) =>
      b.addEventListener("click", () => {
        db.routes = db.routes.filter((r) => r.id !== b.dataset.delRt);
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
      db.settings.table2Prefix = $("setT2Prefix").value.trim() || "無人機任務休假日";
      db.settings.table3Prefix = $("setT3Prefix").value.trim() || "無人機任務&采羽取毛";
      saveDatabase(db);
      renderAll();
      showToast("💾 已儲存公式與報表參數設定！");
    });

    $("btnAddRoutePreset").addEventListener("click", () => {
      const areaName = $("newRtArea").value.trim();
      const dest = $("newRtDest").value.trim();
      if (!areaName || !dest) {
        showToast("請輸入場地簡稱與目的地全稱");
        return;
      }
      const kmOne = parseFloat($("newRtKmOne").value) || 0;
      const claim = $("newRtClaim").checked;
      db.routes.push({
        id: uid("rt"),
        name: dest,
        areaName,
        table2Label: $("newRtT2").value.trim() || areaName,
        table2TextStyle: areaName === "中彰" ? "blue" : "dark",
        table3CardColor: areaName === "中彰" ? "blue" : "yellow",
        origin: db.settings.defaultOrigin || "鹿港",
        destination: dest,
        kmOut: kmOne,
        kmBack: kmOne,
        kmTotal: Math.round(kmOne * 2 * 100) / 100,
        driveMinutes: parseInt($("newRtMin").value, 10) || 0,
        etag: parseFloat($("newRtEtag").value) || 0,
        claimKm: claim,
        hideBracketKm: !claim && kmOne === 0
      });
      $("newRtArea").value = "";
      $("newRtT2").value = "";
      $("newRtDest").value = "";
      saveDatabase(db);
      renderAll();
      showToast("✅ 已新增常用路線！");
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
      if (!confirm("確定要還原為 115年10月~11月 完整範例資料嗎？（目前修改將被範例覆蓋）")) return;
      db = createSampleDatabase();
      saveDatabase(db);
      setGlobalMonth("2026-10", true);
      showToast("🔄 已還原 115年10~11月 完整範例資料！");
    });

    $("btnClearAllTasks").addEventListener("click", () => {
      if (!confirm("確定要清空所有範例任務與休假紀錄，開始正式登錄嗎？（常用路線庫與參數設定會保留）")) return;
      db.tasks = [];
      db.dayMeta = {};
      db.otherExpenses = [];
      saveDatabase(db);
      renderAll();
      showToast("✨ 已清空範例任務，可以開始正式登錄囉！");
    });
  }

  // =========================================================================
  // 匯出與分享功能：iOS 備份分享、彩色 Excel (.xls)、Retina PNG 傳 LINE / 存相簿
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

    // iPhone 支援直接透過分享選單傳到 LINE Keep 或「儲存到檔案 (iCloud)」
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
        db = {
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
          routes: Array.isArray(parsed.routes) ? parsed.routes : DEFAULT_ROUTES,
          students: Array.isArray(parsed.students) ? parsed.students : DEFAULT_STUDENTS,
          dayMeta: parsed.dayMeta || {},
          tasks: parsed.tasks,
          otherExpenses: Array.isArray(parsed.otherExpenses) ? parsed.otherExpenses : []
        };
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

    let trs = "";
    groups.forEach((g) => {
      const etagCell = g.etagSum > 0 ? formatNum(g.etagSum) : "—";
      const kmCell = g.kmSum > 0 ? formatNum(Math.round(g.kmSum * 100) / 100) : "—";
      const descLines = g.trips
        .map((t) => {
          const l = t.hideBracketKm ? "(...)" : `(${formatNum(t.kmOut)})`;
          const r = t.hideBracketKm ? "(...)" : `(${formatNum(t.kmBack)})`;
          const note = t.trafficNote ? `   ${escapeHtml(t.trafficNote)}   ` : "          ";
          return `${escapeHtml(t.origin)}——${escapeHtml(t.destination)}——${escapeHtml(t.origin)}<br style="mso-data-placement:same-cell;"/>    ${l}${note}${r}`;
        })
        .join('<br style="mso-data-placement:same-cell;"/>');

      trs += `
        <tr>
          <td style="border:1px solid #000; text-align:center; font-weight:bold; padding:6px;">${escapeHtml(formatDateSlashWithWeekday(g.date))}</td>
          <td style="border:1px solid #000; text-align:center; font-weight:bold; background:#b4c6e7;">${etagCell}</td>
          <td style="border:1px solid #000; text-align:center; font-weight:bold; background:#c5e0b4;">${kmCell}</td>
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

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8"></head>
      <body style="font-family:'Microsoft JhengHei',sans-serif;">
        <table style="border-collapse:collapse; border:2px solid #000;">
          <thead>
            <tr>
              <th style="border:2px solid #000; width:110px; padding:8px;">${rocYear}年</th>
              <th style="border:2px solid #000; width:90px; background:#b4c6e7; padding:8px;">eTag<br style="mso-data-placement:same-cell;"/>(9折後)</th>
              <th style="border:2px solid #000; width:90px; background:#c5e0b4; padding:8px;">單日<br style="mso-data-placement:same-cell;"/>公里數</th>
              <th style="border:2px solid #000; width:430px; padding:8px;">說明</th>
            </tr>
          </thead>
          <tbody>${trs}</tbody>
          <tfoot>
            <tr>
              <td></td>
              <td style="background:#b4c6e7; text-align:center; font-weight:bold; padding:8px;">${formatNum(summary.totalEtag)}<br style="mso-data-placement:same-cell;"/>$</td>
              <td style="background:#c5e0b4; text-align:center; font-weight:bold; padding:8px;">${formatNum(summary.totalKm)}<br style="mso-data-placement:same-cell;"/>km</td>
              <td style="padding:8px;">電車電費計算方式：<br style="mso-data-placement:same-cell;"/><b>(${formatNum(summary.totalKm)}/${formatNum(kmUnit)}km)*${formatNum(priceUnit)}元=${summary.evCost} (四捨五入)</b></td>
            </tr>
            <tr><td colspan="4">本月申請之交通補助費為：<b>(eTag${formatNum(summary.totalEtag)})+(電車電費${summary.evCost})=${summary.trafficSubsidy}</b></td></tr>
            ${summary.expenses.length > 0 ? `<tr><td colspan="4">本月申請之其他費用為：</td></tr>${expRows}` : ""}
            <tr><td colspan="4" style="color:#b45309; font-size:14pt; font-weight:bold;">${month}月申請總費用為：$${summary.grandTotal}</td></tr>
          </tfoot>
        </table>
      </body></html>
    `;

    downloadBlob(new Blob(["\ufeff" + html], { type: "application/vnd.ms-excel;charset=utf-8" }), `表1_交通補助彙整_${rocYear}年${month}月.xls`);
    showToast("📊 已匯出 表1 Excel 檔案！");
  }

  function exportCalendarExcel(isTable3) {
    const { year, rocYear, month } = parseYearMonth(currentMonth);
    const weeks = buildMondayFirstCalendarWeeks(currentMonth);
    const mTasks = getMonthTasks(currentMonth);
    const title = `${isTable3 ? db.settings.table3Prefix : db.settings.table2Prefix} ${year}_${rocYear}_${month}月`;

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
          let bg = "#ffffff";
          let fg = "#111111";
          let lines = [`<b>${cell.month}/${cell.day}</b>`];

          if (info.aerialList.length > 0 && info.examList.length === 0 && info.regions.length === 0) {
            bg = "#0070c0"; fg = "#ffffff";
            lines.push(escapeHtml(info.aerialList[0].shortLocation || "航拍"));
          } else if (info.examList.length > 0 && info.regions.length === 0) {
            bg = "#7030a0"; fg = "#ffffff";
            lines.push("陪考");
          } else {
            const hasWork = info.examList.length > 0 || info.aerialList.length > 0 || info.regions.length > 0;
            bg = hasWork ? "#f7d0b3" : meta.isLeave ? "#c6dfb8" : "#ffffff";
            if (info.examList.length > 0) lines.push("【陪考】");
            if (info.aerialList.length > 0) lines.push(`【${escapeHtml(info.aerialList[0].shortLocation || "航拍")}】`);
            info.regions.forEach((r) => lines.push(escapeHtml(r.label)));
          }

          rowsHtml += `<td style="border:1px solid #555; background:${bg}; color:${fg}; text-align:center; vertical-align:top; padding:6px; height:95px; width:115px; font-size:12pt;">${lines.join('<br style="mso-data-placement:same-cell;"/>')}</td>`;
        } else {
          const hasWork = dayTasks.some((t) => t.category !== "other" || t.showOnTable2);
          const bg = meta.isLeave && !hasWork ? "#c6dfb8" : hasWork ? "#f7d0b3" : "#ffffff";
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
              lines.push(`【航拍 ${t.startTime}~${t.endTime}】${escapeHtml(t.projectName)} (主:${escapeHtml(t.pilotMain)}/副:${escapeHtml(t.pilotSub)})`);
            } else {
              lines.push(`${t.startTime || ""} ${escapeHtml(t.title)}`);
            }
          });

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

    // 使用 iOS Safari 100% 穩定的原生 Canvas 2D 引擎產生圖片並呼叫分享選單
    $("btnExportT1Png").addEventListener("click", () => {
      const { rocYear, month } = parseYearMonth(currentMonth);
      const { groups, summary } = getGroupedTrafficDays(currentMonth);
      const canvas = window.ReportCanvasExporter.renderTable1Canvas({
        rocYear,
        month,
        groups,
        summary,
        settings: db.settings,
        formatDateLabel: formatDateSlashWithWeekday
      });
      window.ReportCanvasExporter.shareOrPreviewCanvas(
        canvas,
        `表1_交通資料彙整_${rocYear}年${month}月.png`,
        openImagePreviewModal
      );
    });

    $("btnExportT2Png").addEventListener("click", () => {
      const { year, rocYear, month } = parseYearMonth(currentMonth);
      const prefix = db.settings.table2Prefix || "無人機任務休假日";
      const canvas = window.ReportCanvasExporter.renderTable2Canvas({
        title: `${prefix} ${year}_${rocYear}_${month}月`,
        weeks: buildMondayFirstCalendarWeeks(currentMonth),
        dayMeta: db.dayMeta,
        monthTasks: getMonthTasks(currentMonth),
        getTable2DayItems
      });
      window.ReportCanvasExporter.shareOrPreviewCanvas(
        canvas,
        `表2_簡明任務休假月曆_${rocYear}年${month}月.png`,
        openImagePreviewModal
      );
    });

    $("btnExportT3Png").addEventListener("click", () => {
      const { year, rocYear, month } = parseYearMonth(currentMonth);
      const prefix = db.settings.table3Prefix || "無人機任務&采羽取毛";
      const canvas = window.ReportCanvasExporter.renderTable3Canvas({
        title: `${prefix} ${year}_${rocYear}_${month}月`,
        weeks: buildMondayFirstCalendarWeeks(currentMonth),
        dayMeta: db.dayMeta,
        monthTasks: getMonthTasks(currentMonth),
        examShortMap: EXAM_CLASS_SHORT,
        defaultCoach: db.settings.defaultCoach || "C. Chen_"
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
