/* ==========================================================================
   iOS Safari / iPhone 15 Pro 原生 Canvas 2D 高畫質報表繪圖與分享引擎 (v2.0.5)
   由 宮驍衛 製作
   ========================================================================== */

window.ReportCanvasExporter = (function () {
  "use strict";

  const FONT_FAMILY = '-apple-system, BlinkMacSystemFont, "PingFang TC", "Microsoft JhengHei", sans-serif';

  function fmtNum(num) {
    const n = Number(num) || 0;
    return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  }

  function wrapTextLines(ctx, text, maxWidth) {
    const rawLines = String(text || "").split("\n");
    const result = [];
    rawLines.forEach((line) => {
      if (!line) {
        result.push("");
        return;
      }
      let cur = "";
      for (const ch of line) {
        const test = cur + ch;
        if (ctx.measureText(test).width > maxWidth && cur.length > 0) {
          result.push(cur);
          cur = ch;
        } else {
          cur = test;
        }
      }
      if (cur) result.push(cur);
    });
    return result;
  }

  function formatTripLinesForCanvas(t) {
    if (t.routeMode === "multistop" && Array.isArray(t.stops) && t.stops.length > 0) {
      const chain = [t.stops[0].from || t.origin || "起點"];
      const brs = [];
      t.stops.forEach((leg) => {
        chain.push(leg.to || "下一站");
        if (t.hideBracketKm || leg.kmNotCounted || t.kmNotCounted) {
          brs.push("(...)");
        } else {
          brs.push(`(${fmtNum(leg.km)})`);
        }
      });
      const line1 = chain.join("——");
      const line2 = brs.join(" —— ") + (t.trafficNote ? `   ${t.trafficNote}` : "");
      return { line1, line2, isMulti: true };
    }

    const origin = t.origin || "鹿港";
    const destination = t.destination || "";
    const leftBr = (t.hideBracketKm || t.kmNotCounted) ? "(...)" : `(${fmtNum(t.kmOut)})`;
    const rightBr = (t.hideBracketKm || t.kmNotCounted) ? "(...)" : `(${fmtNum(t.kmBack)})`;
    return { origin, destination, leftBr, rightBr, note: t.trafficNote || "", isMulti: false };
  }

  function formatGroupedExpensesLines(expenses) {
    const groups = new Map();
    (expenses || []).forEach((e) => {
      const cat = (e.category || "").trim();
      const desc = (e.description || "").trim();
      const key = !desc ? (cat || "其他費用") : (!cat || cat === "其他費用" || desc.includes(cat) ? desc : `${cat}-${desc}`);
      if (!groups.has(key)) groups.set(key, []);
      const amt = fmtNum(e.amount);
      const inv = (e.note || "").trim();
      groups.get(key).push(inv ? `${amt}(${inv})` : `${amt}`);
    });
    const lines = [];
    groups.forEach((items, desc) => {
      lines.push(`${desc}${items.join("、")}`);
    });
    return lines;
  }

  // =========================================================================
  // 繪製 表1：交通資料彙整表
  // =========================================================================
  function renderTable1Canvas(payload) {
    const {
      rocYear,
      month,
      rowsData,
      summary,
      settings,
      headers,
      footerOv
    } = payload;

    const colors = (settings && settings.colors) || {};
    const cEtagBg = colors.t1EtagBg || "#b4c6e7";
    const cKmBg = colors.t1KmBg || "#c5e0b4";
    const cTotalText = colors.t1TotalText || "#b45309";
    const fOv = footerOv || {};

    const scale = 2;
    const W = 860;
    const padX = 32;
    const padY = 28;
    const tableW = W - padX * 2;
    const colDate = 116;
    const colEtag = 92;
    const colKm = 92;
    const colDesc = tableW - colDate - colEtag - colKm;

    const topTitleText = (headers && headers.topTitle) ? headers.topTitle.trim() : "";
    const topTitleH = topTitleText ? 42 : 0;

    const tmpCanvas = document.createElement("canvas");
    const tmpCtx = tmpCanvas.getContext("2d");
    tmpCtx.font = `600 14.5px ${FONT_FAMILY}`;

    const headerH = 56;
    const rowHeights = rowsData.length === 0
      ? [64]
      : rowsData.map((r) => {
          const etagLines = String(r.etagDisplay || "—").split("\n");
          const etagH = etagLines.length * 20 + 16;
          if (r.customDescText) {
            const lines = wrapTextLines(tmpCtx, r.customDescText, colDesc - 24);
            return Math.max(54, etagH, lines.length * 22 + 16);
          }
          return Math.max(54, etagH, (r.trips ? r.trips.length : 1) * 48 + 12);
        });

    const tableBodyH = rowHeights.reduce((a, b) => a + b, 0);
    const sumBoxH = 60;
    const groupedExpLines = formatGroupedExpensesLines(summary.expenses);
    const expCount = groupedExpLines.length;
    const extraNoteLines = fOv.extraFooterNote ? fOv.extraFooterNote.split("\n").filter(Boolean) : [];
    const footerH = 126 + (expCount > 0 ? 28 + expCount * 24 : 0) + (extraNoteLines.length > 0 ? 14 + extraNoteLines.length * 22 : 0);
    const H = padY + topTitleH + headerH + tableBodyH + sumBoxH + footerH + padY;

    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    if (topTitleText) {
      ctx.fillStyle = "#111111";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 22px ${FONT_FAMILY}`;
      ctx.fillText(topTitleText, W / 2, padY + 16);
    }

    const x0 = padX;
    const x1 = x0 + colDate;
    const x2 = x1 + colEtag;
    const x3 = x2 + colKm;
    const y0 = padY + topTitleH;

    ctx.fillStyle = cEtagBg;
    ctx.fillRect(x1, y0, colEtag, headerH);
    ctx.fillStyle = cKmBg;
    ctx.fillRect(x2, y0, colKm, headerH);

    ctx.fillStyle = "#111111";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 16.5px ${FONT_FAMILY}`;
    ctx.fillText((headers && headers.colDate) || `${rocYear}年`, x0 + colDate / 2, y0 + headerH / 2);

    const etagHeadLines = ((headers && headers.colEtag) || "eTag\n(9折後)").split("\n");
    ctx.font = `800 15px ${FONT_FAMILY}`;
    if (etagHeadLines.length === 1) {
      ctx.fillText(etagHeadLines[0], x1 + colEtag / 2, y0 + headerH / 2);
    } else {
      ctx.fillText(etagHeadLines[0], x1 + colEtag / 2, y0 + 19);
      ctx.fillText(etagHeadLines.slice(1).join(" "), x1 + colEtag / 2, y0 + 39);
    }

    const kmHeadLines = ((headers && headers.colKm) || "單日\n公里數").split("\n");
    if (kmHeadLines.length === 1) {
      ctx.fillText(kmHeadLines[0], x2 + colKm / 2, y0 + headerH / 2);
    } else {
      ctx.fillText(kmHeadLines[0], x2 + colKm / 2, y0 + 19);
      ctx.fillText(kmHeadLines.slice(1).join(" "), x2 + colKm / 2, y0 + 39);
    }

    ctx.font = `800 17px ${FONT_FAMILY}`;
    ctx.fillText((headers && headers.colDesc) || "說明", x3 + colDesc / 2, y0 + headerH / 2);

    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + headerH);
    ctx.lineTo(x0 + tableW, y0 + headerH);
    ctx.stroke();

    let curY = y0 + headerH;
    if (rowsData.length === 0) {
      ctx.fillStyle = "#64748b";
      ctx.font = `600 15px ${FONT_FAMILY}`;
      ctx.textAlign = "center";
      ctx.fillText(`${rocYear}年${month}月 尚無交通紀錄`, x0 + tableW / 2, curY + 32);
      curY += 64;
    } else {
      rowsData.forEach((r, idx) => {
        const rh = rowHeights[idx];

        if (r.rowBg) {
          ctx.fillStyle = r.rowBg;
          ctx.fillRect(x0, curY, colDate, rh);
          ctx.fillRect(x3, curY, colDesc, rh);
        }

        ctx.fillStyle = cEtagBg;
        ctx.fillRect(x1, curY, colEtag, rh);
        ctx.fillStyle = cKmBg;
        ctx.fillRect(x2, curY, colKm, rh);

        ctx.fillStyle = "#111111";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 15px ${FONT_FAMILY}`;
        ctx.fillText(r.dateLabel, x0 + colDate / 2, curY + rh / 2);

        const etagLines = String(r.etagDisplay || "—").split("\n");
        const etagLineH = 20;
        const etagStartY = curY + rh / 2 - ((etagLines.length - 1) * etagLineH) / 2;
        etagLines.forEach((el, ei) => {
          ctx.fillText(el, x1 + colEtag / 2, etagStartY + ei * etagLineH, colEtag - 10);
        });

        ctx.fillText(r.kmDisplay, x2 + colKm / 2, curY + rh / 2);

        ctx.textAlign = "left";
        if (r.customDescText) {
          ctx.font = `600 14.5px ${FONT_FAMILY}`;
          const lines = wrapTextLines(ctx, r.customDescText, colDesc - 24);
          lines.forEach((ln, li) => {
            ctx.fillText(ln, x3 + 14, curY + 18 + li * 22);
          });
        } else {
          let ty = curY + 18;
          const padL = x3 + 14;
          (r.trips || []).forEach((t) => {
            const info = formatTripLinesForCanvas(t);
            ctx.font = `600 14.5px ${FONT_FAMILY}`;
            ctx.fillStyle = "#111111";

            if (info.isMulti) {
              ctx.textAlign = "left";
              ctx.fillText(info.line1, padL, ty, colDesc - 24);
              ctx.fillStyle = "#1e293b";
              ctx.fillText(info.line2, padL + 16, ty + 20, colDesc - 36);
            } else {
              // 全部統一靠左對齊：上行「鹿港——目的地——鹿港」，下行 (30) 精準對齊左右「——」正下方
              const dashStr = "——";
              const wOrig = ctx.measureText(info.origin).width;
              const wDash = ctx.measureText(dashStr).width;
              const wDest = ctx.measureText(info.destination).width;
              const rawTotal = wOrig * 2 + wDash * 2 + wDest;
              const maxW = colDesc - 24;
              const ratio = rawTotal > maxW ? maxW / rawTotal : 1;

              const dOrig = wOrig * ratio;
              const dDash = wDash * ratio;
              const dDest = wDest * ratio;

              const leftDashCx = padL + dOrig + dDash / 2;
              const destCx = padL + dOrig + dDash + dDest / 2;
              const rightDashCx = padL + dOrig + dDash + dDest + dDash / 2;

              ctx.textAlign = "left";
              ctx.fillText(`${info.origin}${dashStr}${info.destination}${dashStr}${info.origin}`, padL, ty, maxW);

              ctx.fillStyle = "#1e293b";
              ctx.textAlign = "center";
              ctx.fillText(info.leftBr, leftDashCx, ty + 20);
              if (info.note) {
                ctx.fillText(info.note, destCx, ty + 20, Math.max(80, dDest));
              }
              ctx.fillText(info.rightBr, rightDashCx, ty + 20);
              ctx.textAlign = "left";
            }
            ty += 46;
          });
        }

        ctx.strokeStyle = "#222222";
        ctx.lineWidth = idx === rowsData.length - 1 ? 2.5 : 1.4;
        ctx.beginPath();
        ctx.moveTo(x0, curY + rh);
        ctx.lineTo(x0 + tableW, curY + rh);
        ctx.stroke();

        curY += rh;
      });
    }

    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x0, y0, tableW, headerH + tableBodyH);

    // 下方加總色塊
    const dispSumEtag = fOv.sumEtagOverride || fmtNum(summary.totalEtag);
    const dispSumKm = fOv.sumKmOverride || fmtNum(summary.totalKm);
    const dispGrand = fOv.grandOverride || `$${summary.grandTotal}`;

    ctx.fillStyle = cEtagBg;
    ctx.fillRect(x1, curY, colEtag, sumBoxH);
    ctx.fillStyle = cKmBg;
    ctx.fillRect(x2, curY, colKm, sumBoxH);

    ctx.fillStyle = "#111111";
    ctx.textAlign = "center";
    ctx.font = `900 17px ${FONT_FAMILY}`;
    ctx.fillText(dispSumEtag, x1 + colEtag / 2, curY + 21);
    ctx.fillText("$", x1 + colEtag / 2, curY + 43);
    ctx.fillText(dispSumKm, x2 + colKm / 2, curY + 21);
    ctx.fillText("km", x2 + colKm / 2, curY + 43);

    const kmUnit = settings.evKmPerUnit || 6;
    const priceUnit = settings.evPricePerUnit || 5;
    ctx.textAlign = "left";
    if (fOv.formulaOverride && fOv.formulaOverride.trim()) {
      const fLines = fOv.formulaOverride.trim().split("\n");
      ctx.font = `700 15px ${FONT_FAMILY}`;
      fLines.slice(0, 2).forEach((ln, i) => {
        ctx.fillText(ln, x3 + 14, curY + 20 + i * 22);
      });
    } else {
      ctx.font = `600 15px ${FONT_FAMILY}`;
      ctx.fillText("電車電費計算方式：", x3 + 14, curY + 20);
      ctx.font = `800 15.5px ${FONT_FAMILY}`;
      ctx.fillText(`(${fmtNum(summary.totalKm)}/${fmtNum(kmUnit)}km)*${fmtNum(priceUnit)}元=${summary.evCost} (四捨五入)`, x3 + 14, curY + 43);
    }

    function drawBoxedAmount(labelText, amountStr, yPos) {
      ctx.font = `600 15.5px ${FONT_FAMILY}`;
      ctx.fillStyle = "#111111";
      ctx.textAlign = "left";
      ctx.fillText(labelText, x0, yPos);
      const labelW = ctx.measureText(labelText).width;
      ctx.font = `800 15.5px ${FONT_FAMILY}`;
      const amtW = ctx.measureText(amountStr).width;
      const boxX = x0 + labelW + 6;
      const boxW = amtW + 16;
      const boxH = 24;
      const boxY = yPos - boxH / 2;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 1.8;
      ctx.strokeRect(boxX, boxY, boxW, boxH);
      ctx.fillStyle = "#111111";
      ctx.textAlign = "center";
      ctx.fillText(amountStr, boxX + boxW / 2, yPos);
      ctx.textAlign = "left";
    }

    let fy = curY + sumBoxH + 24;
    drawBoxedAmount("本月申請之交通補助費為：", `$${fmtNum(summary.trafficSubsidy)}`, fy);
    fy += 26;
    ctx.font = `800 16px ${FONT_FAMILY}`;
    ctx.fillText(`(eTag${fmtNum(summary.totalEtag)})+(電車電費${summary.evCost})=${summary.trafficSubsidy}`, x0, fy);

    if (expCount > 0) {
      const otherExpTotal = (summary.expenses || []).reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
      fy += 28;
      drawBoxedAmount("本月申請之其他費用為：", `$${fmtNum(otherExpTotal)}`, fy);
      groupedExpLines.forEach((lineStr) => {
        fy += 24;
        ctx.font = `800 15.5px ${FONT_FAMILY}`;
        ctx.fillText(lineStr, x0, fy, tableW);
      });
    }

    fy += 32;
    ctx.font = `900 19px ${FONT_FAMILY}`;
    ctx.fillStyle = cTotalText;
    ctx.fillText(`${month}月申請總費用為：${dispGrand.startsWith("$") ? dispGrand : "$" + dispGrand}`, x0, fy);

    if (extraNoteLines.length > 0) {
      fy += 10;
      ctx.fillStyle = "#334155";
      ctx.font = `600 14.5px ${FONT_FAMILY}`;
      extraNoteLines.forEach((ln) => {
        fy += 22;
        ctx.fillText(ln, x0, fy);
      });
    }

    return canvas;
  }

  // =========================================================================
  // 繪製 表2：簡明任務休假月曆 (固定三區塊：日期 / 上午 / 下午)
  // =========================================================================
  function renderTable2Canvas(payload) {
    const { title, weeks, dayMeta, monthTasks, getTable2DaySlots, colors, cellOverrides } = payload;
    const c = colors || {};
    const cBlueText = c.t2BlueText || "#3b6ea5";
    const cNormalText = c.t2NormalText || "#1f2937";

    const scale = 2;
    const W = 980;
    const pad = 28;
    const titleH = 44;
    const headH = 52;
    const cellH = 124; // 34 (日期) + 45 (上午) + 45 (下午)
    const slotDateH = 34;
    const slotHalfH = 45;
    const gridW = W - pad * 2;
    const colW = gridW / 7;
    const H = pad + titleH + headH + weeks.length * cellH + pad;

    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#111111";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `700 24px ${FONT_FAMILY}`;
    ctx.fillText(title, pad + 4, pad + 18);

    const gx = pad;
    const gy = pad + titleH;

    const wds = ["(一)", "(二)", "(三)", "(四)", "(五)", "(六)", "(日)"];
    wds.forEach((w, i) => {
      const cx = gx + i * colW;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx, gy, colW, headH);
      ctx.strokeStyle = "#595959";
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, gy, colW, headH);
      ctx.fillStyle = "#111111";
      ctx.textAlign = "center";
      ctx.font = `800 22px ${FONT_FAMILY}`;
      ctx.fillText(w, cx + colW / 2, gy + headH / 2);
    });

    weeks.forEach((week, rIdx) => {
      const ry = gy + headH + rIdx * cellH;
      week.forEach((cell, cIdx) => {
        const cx = gx + cIdx * colW;

        if (!cell.inMonth) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(cx, ry, colW, cellH);
          ctx.strokeStyle = "#595959";
          ctx.lineWidth = 2;
          ctx.strokeRect(cx, ry, colW, cellH);
          ctx.fillStyle = "#a3a3a3";
          ctx.textAlign = "center";
          ctx.font = `600 21px ${FONT_FAMILY}`;
          ctx.fillText(`${cell.month}/`, cx + colW / 2, ry + cellH / 2 - 12);
          ctx.fillText(`${cell.day}`, cx + colW / 2, ry + cellH / 2 + 14);
          return;
        }

        const ov = (cellOverrides && cellOverrides[cell.dateStr]) || {};
        const meta = dayMeta[cell.dateStr] || {};
        const dayTasks = monthTasks.filter((t) => t.date === cell.dateStr);
        const dateLabel = `${cell.month}/${cell.day}`;
        const slot = getTable2DaySlots(dayTasks, meta, ov);

        // 1. 畫整格基礎底色
        ctx.fillStyle = slot.baseBg;
        ctx.fillRect(cx, ry, colW, cellH);

        // 2. 若上午有獨立色塊底色 (如 10/13 上午陪考紫色 + 下午南屯橘色)
        if (slot.amBannerBg) {
          ctx.fillStyle = slot.amBannerBg;
          ctx.fillRect(cx, ry, colW, slotDateH + slotHalfH);
        } else if (slot.amBg) {
          ctx.fillStyle = slot.amBg;
          ctx.fillRect(cx, ry + slotDateH, colW, slotHalfH);
        }

        // 2.5 若日期區塊（第1格）有獨立自訂底色
        if (slot.dateBg) {
          ctx.fillStyle = slot.dateBg;
          ctx.fillRect(cx, ry, colW, slotDateH);
        }

        // 3. 若下午有獨立色塊底色
        if (slot.pmBg) {
          ctx.fillStyle = slot.pmBg;
          ctx.fillRect(cx, ry + slotDateH + slotHalfH, colW, slotHalfH);
        }

        // 區塊 1：日期
        ctx.textAlign = "center";
        ctx.fillStyle = slot.dateFg || "#111111";
        ctx.font = `600 23px ${FONT_FAMILY}`;
        ctx.fillText(dateLabel, cx + colW / 2, ry + slotDateH / 2 + 2);

        // 區塊 2：上午
        if (slot.amText) {
          ctx.fillStyle = slot.amFg || (slot.amIsBlue ? cBlueText : cNormalText);
          ctx.font = `600 21px ${FONT_FAMILY}`;
          ctx.fillText(slot.amText, cx + colW / 2, ry + slotDateH + slotHalfH / 2, colW - 10);
        }

        // 區塊 3：下午
        if (slot.pmText) {
          ctx.fillStyle = slot.pmFg || (slot.pmIsBlue ? cBlueText : cNormalText);
          ctx.font = `600 21px ${FONT_FAMILY}`;
          ctx.fillText(slot.pmText, cx + colW / 2, ry + slotDateH + slotHalfH + slotHalfH / 2, colW - 10);
        }
      });
    });

    ctx.strokeStyle = "#595959";
    ctx.lineWidth = 3.5;
    ctx.strokeRect(gx, gy, gridW, headH + weeks.length * cellH);
    ctx.beginPath();
    ctx.moveTo(gx, gy + headH);
    ctx.lineTo(gx + gridW, gy + headH);
    ctx.stroke();

    return canvas;
  }

  // =========================================================================
  // 繪製 表3：詳細任務管制月曆
  // =========================================================================
  function renderTable3Canvas(payload) {
    const { title, weeks, dayMeta, monthTasks, formatExamLinesForT3, colors, cellOverrides } = payload;
    const c = colors || {};
    const cLeave = c.calLeaveBg || "#c6dfb8";
    const cWork = c.calWorkBg || "#f7d0b3";
    const cAerialBg = c.calAerialBg || "#0070c0";
    const cAerialFg = c.calAerialText || "#ffffff";
    const cExamBg = c.calExamBg || "#7030a0";
    const cExamFg = c.calExamText || "#ffffff";
    const cTeachBlue = c.t3TeachBlueBg || "#d9edf7";
    const cTeachYellow = c.t3TeachYellowBg || "#ffe699";
    const cTeachPink = c.t3TeachPinkBg || "#f4cccc";
    const cTeachGreen = c.t3TeachGreenBg || "#d1fae5";
    const cTeachPurple = c.t3TeachPurpleBg || "#e9d5ff";

    const scale = 2;
    const W = 1360;
    const pad = 24;
    const titleH = 42;
    const headH = 46;
    const gridW = W - pad * 2;
    const colW = gridW / 7;

    const tmpCanvas = document.createElement("canvas");
    const tmpCtx = tmpCanvas.getContext("2d");
    tmpCtx.font = `700 12.5px ${FONT_FAMILY}`;

    function buildCellBlocks(dayTasks, ov) {
      const blocks = dayTasks
        .filter((t) => !(t.category === "aerial" && t.showOnTable3 === false))
        .map((t) => {
        const hasCustomT3Text = t.customT3Text !== undefined && t.customT3Text !== "";

        if (t.category === "teaching") {
          const defaultBg =
            t.cardColor === "pink"
              ? cTeachPink
              : t.cardColor === "yellow"
                ? cTeachYellow
                : t.cardColor === "green"
                  ? cTeachGreen
                  : t.cardColor === "purple"
                    ? cTeachPurple
                    : cTeachBlue;
          const bg = t.customBg || defaultBg;
          const fg = t.customFg || "#0f172a";
          if (hasCustomT3Text) {
            const lines = wrapTextLines(tmpCtx, t.customT3Text, colW - 14);
            return { type: "customLeft", bg, fg, lines, h: lines.length * 17 + 10 };
          }
          const areaStr = t.teachingArea || "";
          const headLeft = `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`;
          const lines = [];
          (t.studentsList || []).forEach((s) => {
            const wrapped = wrapTextLines(tmpCtx, `${s.name} ${s.detail || ""}`.trim(), colW - 14);
            lines.push(...wrapped);
          });
          return { type: "teaching", bg, fg, headLeft, headRight: areaStr, lines, h: 22 + lines.length * 17 + 6 };
        }

        if (t.category === "exam") {
          const bg = t.customBg || cExamBg;
          const fg = t.customFg || cExamFg;
          if (hasCustomT3Text) {
            const lines = wrapTextLines(tmpCtx, t.customT3Text, colW - 12);
            return { type: "centerBox", bg, fg, lines, h: lines.length * 17 + 12 };
          }
          const rawLines = formatExamLinesForT3 ? formatExamLinesForT3(t) : [];
          const lines = [];
          rawLines.forEach((ln) => {
            lines.push(...wrapTextLines(tmpCtx, ln, colW - 12));
          });
          return { type: "centerBox", bg, fg, lines, h: lines.length * 17 + 12 };
        }

        if (t.category === "aerial") {
          const bg = t.customBg || cAerialBg;
          const fg = t.customFg || cAerialFg;
          if (hasCustomT3Text) {
            const lines = wrapTextLines(tmpCtx, t.customT3Text, colW - 12);
            return { type: "centerBox", bg, fg, lines, h: lines.length * 18 + 14 };
          }
          const lines = [
            `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`,
            ...wrapTextLines(tmpCtx, t.projectName || "", colW - 12)
          ].filter(Boolean);
          if (t.pilotMain || t.pilotSub) {
            lines.push(`主手:${t.pilotMain || "—"} | 副手:${t.pilotSub || "—"}`);
          }
          return { type: "centerBox", bg, fg, lines, h: lines.length * 18 + 16 };
        }

        const bg = t.customBg || "rgba(255,255,255,0.7)";
        const fg = t.customFg || "#1e293b";
        const lines = [];
        if (hasCustomT3Text) {
          lines.push(...wrapTextLines(tmpCtx, t.customT3Text, colW - 14));
        } else {
          if (t.startTime) lines.push(`${t.startTime}${t.endTime ? "~" + t.endTime : "~"}`);
          lines.push(...wrapTextLines(tmpCtx, t.title || "", colW - 14));
        }
        return { type: "other", bg, fg, lines, h: lines.length * 17 + 8 };
      });

      if (ov && ov.extraCellText && ov.extraCellText.trim()) {
        const extraLines = wrapTextLines(tmpCtx, ov.extraCellText.trim(), colW - 14);
        blocks.push({
          type: "customLeft",
          bg: ov.extraCellBg || "rgba(255,255,255,0.85)",
          fg: "#0f172a",
          lines: extraLines,
          h: extraLines.length * 17 + 10
        });
      }

      return blocks;
    }

    const weekBlocksGrid = [];
    const weekHeights = weeks.map((week) => {
      let maxH = 166;
      const rowBlocks = week.map((cell) => {
        if (!cell.inMonth) return [];
        const meta = dayMeta[cell.dateStr] || {};
        const ov = (cellOverrides && cellOverrides[cell.dateStr]) || {};
        const memoLines = (meta.leaveNotes || "").split("\n").filter(Boolean);
        const topH = Math.max(30, 10 + (meta.holidayName ? 16 : 0) + memoLines.length * 15);
        const dTasks = monthTasks.filter((t) => t.date === cell.dateStr);
        const blocks = buildCellBlocks(dTasks, ov);
        const needed = topH + blocks.reduce((acc, b) => acc + b.h + 5, 0) + 10;
        if (needed > maxH) maxH = needed;
        return blocks;
      });
      weekBlocksGrid.push(rowBlocks);
      return maxH;
    });

    const totalBodyH = weekHeights.reduce((a, b) => a + b, 0);
    const H = pad + titleH + headH + totalBodyH + pad;

    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#111111";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `700 23px ${FONT_FAMILY}`;
    ctx.fillText(title, pad + 4, pad + 18);

    const gx = pad;
    const gy = pad + titleH;

    const wds = ["(一)", "(二)", "(三)", "(四)", "(五)", "(六)", "(日)"];
    wds.forEach((w, i) => {
      const cx = gx + i * colW;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx, gy, colW, headH);
      ctx.strokeStyle = "#404040";
      ctx.lineWidth = 1.8;
      ctx.strokeRect(cx, gy, colW, headH);
      ctx.fillStyle = "#111111";
      ctx.textAlign = "center";
      ctx.font = `800 20px ${FONT_FAMILY}`;
      ctx.fillText(w, cx + colW / 2, gy + headH / 2);
    });

    let curY = gy + headH;
    weeks.forEach((week, rIdx) => {
      const rh = weekHeights[rIdx];
      week.forEach((cell, cIdx) => {
        const cx = gx + cIdx * colW;

        if (!cell.inMonth) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(cx, curY, colW, rh);
          ctx.strokeStyle = "#404040";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cx, curY, colW, rh);
          ctx.fillStyle = "#a3a3a3";
          ctx.textAlign = "center";
          ctx.font = `600 20px ${FONT_FAMILY}`;
          ctx.fillText(`${cell.month}/`, cx + colW / 2, curY + rh / 2 - 11);
          ctx.fillText(`${cell.day}`, cx + colW / 2, curY + rh / 2 + 13);
          return;
        }

        const meta = dayMeta[cell.dateStr] || {};
        const ov = (cellOverrides && cellOverrides[cell.dateStr]) || {};
        const dTasks = monthTasks.filter((t) => t.date === cell.dateStr);
        const hasFieldWork = dTasks.some(
          (t) => (t.category === "aerial" && t.showOnTable3 !== false) || t.category === "teaching" || t.category === "exam" || (t.category === "other" && t.showOnTable2)
        );

        const defaultCellBg = meta.isLeave && !hasFieldWork ? cLeave : hasFieldWork ? cWork : "#ffffff";
        ctx.fillStyle = ov.customBg || defaultCellBg;
        ctx.fillRect(cx, curY, colW, rh);

        ctx.fillStyle = "#111111";
        ctx.textAlign = "left";
        ctx.font = `800 16px ${FONT_FAMILY}`;
        ctx.fillText(`${cell.month}/${cell.day}`, cx + 7, curY + 15);

        let ny = curY + 14;
        if (meta.holidayName) {
          ctx.fillStyle = "#dc2626";
          ctx.textAlign = "right";
          ctx.font = `800 13.5px ${FONT_FAMILY}`;
          ctx.fillText(meta.holidayName, cx + colW - 6, ny);
          ny += 16;
        }
        const memoLines = (meta.leaveNotes || "").split("\n").filter(Boolean);
        memoLines.forEach((mLine) => {
          ctx.font = `700 11.5px ${FONT_FAMILY}`;
          const tw = ctx.measureText(mLine).width;
          ctx.fillStyle = "rgba(255,255,255,0.78)";
          ctx.fillRect(cx + colW - tw - 12, ny - 8, tw + 8, 15);
          ctx.fillStyle = "#991b1b";
          ctx.textAlign = "right";
          ctx.fillText(mLine, cx + colW - 8, ny);
          ny += 16;
        });

        let ey = Math.max(curY + 30, ny + 4);
        const blocks = weekBlocksGrid[rIdx][cIdx];

        blocks.forEach((b) => {
          ctx.fillStyle = b.bg;
          ctx.fillRect(cx + 1, ey, colW - 2, b.h);

          if (b.type === "teaching") {
            ctx.fillStyle = b.fg;
            ctx.font = `700 12px ${FONT_FAMILY}`;
            ctx.textAlign = "left";
            ctx.fillText(b.headLeft, cx + 6, ey + 12);
            ctx.textAlign = "right";
            ctx.fillText(b.headRight, cx + colW - 6, ey + 12);

            ctx.textAlign = "left";
            ctx.font = `700 12.5px ${FONT_FAMILY}`;
            b.lines.forEach((ln, li) => {
              ctx.fillText(ln, cx + 6, ey + 29 + li * 17);
            });
          } else if (b.type === "centerBox") {
            ctx.fillStyle = b.fg;
            ctx.textAlign = "center";
            ctx.font = `700 12.5px ${FONT_FAMILY}`;
            const startOffset = b.lines.length <= 3 ? 16 : 14;
            b.lines.forEach((ln, li) => {
              ctx.fillText(ln, cx + colW / 2, ey + startOffset + li * 17);
            });
          } else if (b.type === "customLeft") {
            ctx.fillStyle = b.fg;
            ctx.textAlign = "left";
            ctx.font = `700 12.5px ${FONT_FAMILY}`;
            b.lines.forEach((ln, li) => {
              ctx.fillText(ln, cx + 6, ey + 14 + li * 17);
            });
          } else {
            ctx.fillStyle = "#475569";
            ctx.fillRect(cx + 1, ey, 3.5, b.h);
            ctx.fillStyle = b.fg;
            ctx.textAlign = "left";
            ctx.font = `700 12.5px ${FONT_FAMILY}`;
            b.lines.forEach((ln, li) => {
              ctx.fillText(ln, cx + 8, ey + 13 + li * 17);
            });
          }

          ey += b.h + 5;
        });

        ctx.strokeStyle = "#404040";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx, curY, colW, rh);
      });
      curY += rh;
    });

    ctx.strokeStyle = "#404040";
    ctx.lineWidth = 3;
    ctx.strokeRect(gx, gy, gridW, headH + totalBodyH);
    ctx.beginPath();
    ctx.moveTo(gx, gy + headH);
    ctx.lineTo(gx + gridW, gy + headH);
    ctx.stroke();

    return canvas;
  }

  // =========================================================================
  // 繪製 表4：工時統計表（週工時 & 月工時，含上方 6 張摘要卡與自訂交通欄底色）
  // =========================================================================
  function renderTable4Canvas(payload) {
    const { rocYear, month, data, icons, colors } = payload;
    const c = colors || {};
    const ic = icons || {};
    const t4TrafficBg = c.t4TrafficBg || "#e0f2fe";
    const fmtHr = (v) => (v > 0 ? v.toFixed(1) : "—");

    const scale = 2;
    const W = 1040;
    const padX = 28;
    const padY = 26;
    const contentW = W - padX * 2;

    // 欄位寬度
    const colDate = 104;
    const colNum = 76;
    const colTraffic = 88;
    const colTotal = 82;
    const colDesc = contentW - colDate - colNum * 4 - colTraffic - colTotal;

    const tmpCanvas = document.createElement("canvas");
    const tmpCtx = tmpCanvas.getContext("2d");
    tmpCtx.font = `500 12.5px ${FONT_FAMILY}`;

    // 預先計算所有表格列與高度
    const renderRows = [];
    if (!data.weekGroups || data.weekGroups.length === 0) {
      renderRows.push({ type: "empty", h: 64 });
    } else {
      data.weekGroups.forEach((wg) => {
        renderRows.push({
          type: "weekHead",
          label: `📅 第 ${wg.weekNum} 週（${wg.rangeLabel}）`,
          h: 32
        });
        wg.rows.forEach((r) => {
          const wrappedDesc = [];
          (r.descLines || []).forEach((ln) => {
            wrappedDesc.push(...wrapTextLines(tmpCtx, ln, colDesc - 16));
          });
          const lineCount = Math.max(1, wrappedDesc.length);
          const rowH = Math.max(42, lineCount * 18 + 14);
          renderRows.push({ type: "day", row: r, wrappedDesc, h: rowH });
        });
        renderRows.push({
          type: "weekSub",
          label: `第 ${wg.weekNum} 週工時小計（執勤 ${wg.weekDutyHr.toFixed(1)} hr）`,
          wg,
          h: 34
        });
      });

      renderRows.push({
        type: "monthTotal",
        label: `${rocYear}年${month}月 月工時總計（執勤 ${data.monthDutyHr.toFixed(1)} hr）`,
        h: 40
      });
      renderRows.push({ type: "bottomLabels", h: 30 });
    }

    const titleH = 40;
    const cardsH = 74;
    const cardsGap = 14;
    const theadH = 48;
    const tbodyH = renderRows.reduce((acc, r) => acc + r.h, 0);
    const footerBrandH = 26;
    const H = padY * 2 + titleH + cardsH + cardsGap + theadH + tbodyH + footerBrandH;

    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    // 白色紙張背景
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    // 標題列
    let curY = padY;
    ctx.fillStyle = "#0f172a";
    ctx.font = `800 21px ${FONT_FAMILY}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`${ic.total || "⏱️"} ${rocYear}年${month}月 工時統計表（週工時 ＆ 月工時）`, padX, curY + 18);

    ctx.fillStyle = "#475569";
    ctx.font = `600 13px ${FONT_FAMILY}`;
    ctx.textAlign = "right";
    ctx.fillText(`單位：小時 (hr) ・ 出勤 ${data.monthWorkDays} 天`, W - padX, curY + 18);
    curY += titleH;

    // 6 張摘要卡（左側色條同步連動五大分類自訂顏色）
    const pickAccent = (customHex, fallbackHex) =>
      customHex && customHex.toLowerCase() !== "#f8fafc" ? customHex : fallbackHex;
    const cards = [
      { label: `${ic.aerial || "🚁"} 航拍時數`, val: `${data.monthAerialHr.toFixed(1)} hr`, sub: "本月航拍執勤", accent: pickAccent(c.catBtnAerialBg, "#0284c7") },
      { label: `${ic.teaching || "🎓"} 教學時數`, val: `${data.monthTeachHr.toFixed(1)} hr`, sub: "本月場地教學", accent: pickAccent(c.catBtnTeachingBg, "#d97706") },
      { label: `${ic.exam || "🏅"} 陪考時數`, val: `${data.monthExamHr.toFixed(1)} hr`, sub: "本月考場陪考", accent: pickAccent(c.catBtnExamBg, "#7c3aed") },
      { label: `${ic.other || "💬"} 其他時數`, val: `${data.monthOtherHr.toFixed(1)} hr`, sub: "會議 / 維修 / 其他", accent: pickAccent(c.catBtnOtherBg, "#475569") },
      { label: `${ic.traffic || "🚗"} 交通往返`, val: `${data.monthTrafficHr.toFixed(1)} hr`, sub: `共 ${data.monthDriveMins} 分鐘`, accent: "#059669" },
      { label: `${ic.total || "⏱️"} 本月總工時`, val: `${data.monthTotalHr.toFixed(1)} hr`, sub: `執勤 ${data.monthDutyHr.toFixed(1)}h ＋ 交通 ${data.monthTrafficHr.toFixed(1)}h`, accent: "#2563eb" }
    ];
    const cardGap = 8;
    const cardW = (contentW - cardGap * 5) / 6;
    cards.forEach((cd, idx) => {
      const cx = padX + idx * (cardW + cardGap);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(cx, curY, cardW, cardsH);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1;
      ctx.strokeRect(cx, curY, cardW, cardsH);
      ctx.fillStyle = cd.accent;
      ctx.fillRect(cx, curY, 4, cardsH);

      ctx.textAlign = "left";
      ctx.fillStyle = "#475569";
      ctx.font = `700 11.5px ${FONT_FAMILY}`;
      ctx.fillText(cd.label, cx + 10, curY + 18);

      ctx.fillStyle = "#0f172a";
      ctx.font = `800 18px ${FONT_FAMILY}`;
      ctx.fillText(cd.val, cx + 10, curY + 42);

      ctx.fillStyle = "#64748b";
      ctx.font = `600 10px ${FONT_FAMILY}`;
      ctx.fillText(cd.sub, cx + 10, curY + 61);
    });
    curY += cardsH + cardsGap;

    // 表格座標
    const tx = padX;
    const tableTopY = curY;
    const colXs = [
      tx,
      tx + colDate,
      tx + colDate + colDesc,
      tx + colDate + colDesc + colNum,
      tx + colDate + colDesc + colNum * 2,
      tx + colDate + colDesc + colNum * 3,
      tx + colDate + colDesc + colNum * 4,
      tx + colDate + colDesc + colNum * 4 + colTraffic
    ];
    const colWs = [colDate, colDesc, colNum, colNum, colNum, colNum, colTraffic, colTotal];

    // 表頭
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(tx, curY, contentW, theadH);
    ctx.fillStyle = t4TrafficBg;
    ctx.fillRect(colXs[6], curY, colTraffic, theadH);

    const headTexts = [
      ["日期", "(星期)"],
      ["執勤內容（含場地與班別）"],
      [`${ic.aerial || "🚁"} 航拍`, "(hr)"],
      [`${ic.teaching || "🎓"} 教學`, "(hr)"],
      [`${ic.exam || "🏅"} 陪考`, "(hr)"],
      [`${ic.other || "💬"} 其他`, "(hr)"],
      [`${ic.traffic || "🚗"} 交通往返`, "(hr)"],
      [`${ic.total || "⏱️"} 單日合計`, "(hr)"]
    ];
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 12.5px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    headTexts.forEach((lines, i) => {
      const cx = colXs[i] + colWs[i] / 2;
      if (lines.length === 1) {
        ctx.fillText(lines[0], cx, curY + theadH / 2);
      } else {
        ctx.fillText(lines[0], cx, curY + theadH / 2 - 9);
        ctx.fillText(lines[1], cx, curY + theadH / 2 + 10);
      }
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1;
      ctx.strokeRect(colXs[i], curY, colWs[i], theadH);
    });
    curY += theadH;

    // 表格列
    renderRows.forEach((item) => {
      const rh = item.h;
      if (item.type === "empty") {
        ctx.fillStyle = "#64748b";
        ctx.font = `600 14px ${FONT_FAMILY}`;
        ctx.textAlign = "center";
        ctx.fillText(`${rocYear}年${month}月 尚無工時統計紀錄`, tx + contentW / 2, curY + rh / 2);
        ctx.strokeStyle = "#cbd5e1";
        ctx.strokeRect(tx, curY, contentW, rh);
      } else if (item.type === "weekHead") {
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(tx, curY, contentW, rh);
        ctx.fillStyle = "#1e293b";
        ctx.font = `800 12.5px ${FONT_FAMILY}`;
        ctx.textAlign = "left";
        ctx.fillText(item.label, tx + 10, curY + rh / 2);
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 1;
        ctx.strokeRect(tx, curY, contentW, rh);
      } else if (item.type === "day") {
        const r = item.row;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(tx, curY, contentW, rh);
        ctx.fillStyle = t4TrafficBg;
        ctx.fillRect(colXs[6], curY, colTraffic, rh);

        ctx.fillStyle = "#0f172a";
        ctx.font = `700 12.5px ${FONT_FAMILY}`;
        ctx.textAlign = "center";
        ctx.fillText(r.dateLabel, colXs[0] + colDate / 2, curY + rh / 2);

        ctx.font = `500 12.5px ${FONT_FAMILY}`;
        ctx.textAlign = "left";
        const startTextY = curY + (rh - item.wrappedDesc.length * 18) / 2 + 9;
        item.wrappedDesc.forEach((ln, li) => {
          ctx.fillText(ln, colXs[1] + 8, startTextY + li * 18);
        });

        ctx.textAlign = "center";
        ctx.font = `700 13px ${FONT_FAMILY}`;
        ctx.fillStyle = "#0f172a";
        ctx.fillText(fmtHr(r.aerialHr), colXs[2] + colNum / 2, curY + rh / 2);
        ctx.fillText(fmtHr(r.teachHr), colXs[3] + colNum / 2, curY + rh / 2);
        ctx.fillText(fmtHr(r.examHr), colXs[4] + colNum / 2, curY + rh / 2);
        ctx.fillText(fmtHr(r.otherHr), colXs[5] + colNum / 2, curY + rh / 2);

        if (r.trafficHr > 0) {
          ctx.fillText(r.trafficHr.toFixed(1), colXs[6] + colTraffic / 2, curY + rh / 2 - 7);
          ctx.fillStyle = "#475569";
          ctx.font = `600 10.5px ${FONT_FAMILY}`;
          ctx.fillText(`(${r.driveMins}分)`, colXs[6] + colTraffic / 2, curY + rh / 2 + 9);
        } else {
          ctx.fillText("—", colXs[6] + colTraffic / 2, curY + rh / 2);
        }

        ctx.fillStyle = "#0f172a";
        ctx.font = `800 13px ${FONT_FAMILY}`;
        ctx.fillText(r.totalHr.toFixed(1), colXs[7] + colTotal / 2, curY + rh / 2);

        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1;
        for (let i = 0; i < 8; i++) {
          ctx.strokeRect(colXs[i], curY, colWs[i], rh);
        }
      } else if (item.type === "weekSub") {
        const wg = item.wg;
        ctx.fillStyle = "#eff6ff";
        ctx.fillRect(tx, curY, contentW, rh);
        ctx.fillStyle = t4TrafficBg;
        ctx.fillRect(colXs[6], curY, colTraffic, rh);

        ctx.fillStyle = "#1d4ed8";
        ctx.font = `800 12.5px ${FONT_FAMILY}`;
        ctx.textAlign = "right";
        ctx.fillText(item.label, colXs[2] - 10, curY + rh / 2);

        ctx.textAlign = "center";
        ctx.fillText(wg.weekAerialHr.toFixed(1), colXs[2] + colNum / 2, curY + rh / 2);
        ctx.fillText(wg.weekTeachHr.toFixed(1), colXs[3] + colNum / 2, curY + rh / 2);
        ctx.fillText(wg.weekExamHr.toFixed(1), colXs[4] + colNum / 2, curY + rh / 2);
        ctx.fillText(wg.weekOtherHr.toFixed(1), colXs[5] + colNum / 2, curY + rh / 2);
        ctx.fillText(wg.weekTrafficHr.toFixed(1), colXs[6] + colTraffic / 2, curY + rh / 2);
        ctx.fillText(wg.weekTotalHr.toFixed(1), colXs[7] + colTotal / 2, curY + rh / 2);

        ctx.strokeStyle = "#60a5fa";
        ctx.lineWidth = 1;
        ctx.strokeRect(tx, curY, colDate + colDesc, rh);
        for (let i = 2; i < 8; i++) {
          ctx.strokeRect(colXs[i], curY, colWs[i], rh);
        }
      } else if (item.type === "monthTotal") {
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(tx, curY, contentW, rh);
        ctx.fillStyle = t4TrafficBg;
        ctx.fillRect(colXs[6], curY, colTraffic, rh);

        ctx.fillStyle = "#92400e";
        ctx.font = `800 14px ${FONT_FAMILY}`;
        ctx.textAlign = "right";
        ctx.fillText(item.label, colXs[2] - 10, curY + rh / 2);

        ctx.textAlign = "center";
        ctx.fillText(data.monthAerialHr.toFixed(1), colXs[2] + colNum / 2, curY + rh / 2);
        ctx.fillText(data.monthTeachHr.toFixed(1), colXs[3] + colNum / 2, curY + rh / 2);
        ctx.fillText(data.monthExamHr.toFixed(1), colXs[4] + colNum / 2, curY + rh / 2);
        ctx.fillText(data.monthOtherHr.toFixed(1), colXs[5] + colNum / 2, curY + rh / 2);
        ctx.fillStyle = "#0f172a";
        ctx.fillText(data.monthTrafficHr.toFixed(1), colXs[6] + colTraffic / 2, curY + rh / 2);
        ctx.fillStyle = "#92400e";
        ctx.fillText(data.monthTotalHr.toFixed(1), colXs[7] + colTotal / 2, curY + rh / 2);

        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(tx, curY, colDate + colDesc, rh);
        for (let i = 2; i < 8; i++) {
          ctx.strokeRect(colXs[i], curY, colWs[i], rh);
        }
      } else if (item.type === "bottomLabels") {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(tx, curY, contentW, rh);
        ctx.fillStyle = t4TrafficBg;
        ctx.fillRect(colXs[6], curY, colTraffic, rh);

        ctx.fillStyle = "#64748b";
        ctx.font = `700 11.5px ${FONT_FAMILY}`;
        ctx.textAlign = "right";
        ctx.fillText("欄位對照 ➔", colXs[2] - 10, curY + rh / 2);

        ctx.fillStyle = "#334155";
        ctx.textAlign = "center";
        const lbls = ["航拍", "教學", "陪考", "其他", "交通", "合計"];
        lbls.forEach((lb, idx) => {
          const ci = idx + 2;
          ctx.fillText(lb, colXs[ci] + colWs[ci] / 2, curY + rh / 2);
        });

        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1;
        ctx.strokeRect(tx, curY, colDate + colDesc, rh);
        for (let i = 2; i < 8; i++) {
          ctx.strokeRect(colXs[i], curY, colWs[i], rh);
        }
      }
      curY += rh;
    });

    // 外框粗線
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(tx, tableTopY, contentW, theadH + tbodyH);

    // 底部版權微浮水印
    ctx.fillStyle = "#94a3b8";
    ctx.font = `600 11px ${FONT_FAMILY}`;
    ctx.textAlign = "right";
    ctx.fillText("C.執勤員的工作派遣與休假管制系統 ｜ © 2026 由 宮驍衛 製作", W - padX, curY + 16);

    return canvas;
  }

  function shareOrPreviewCanvas(canvas, filename, onOpenPreviewModal) {
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const dataUrl = canvas.toDataURL("image/png");
      const isIOS =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

      if (isIOS && navigator.canShare && typeof File === "function") {
        try {
          const file = new File([blob], filename, { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: filename.replace(/\.png$/i, "")
            });
            return;
          }
        } catch (err) {
          if (err && err.name === "AbortError") {
            if (onOpenPreviewModal) onOpenPreviewModal(dataUrl, filename);
            return;
          }
        }
      }

      if (isIOS && onOpenPreviewModal) {
        onOpenPreviewModal(dataUrl, filename);
        return;
      }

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
    }, "image/png");
  }

  return {
    renderTable1Canvas,
    renderTable2Canvas,
    renderTable3Canvas,
    renderTable4Canvas,
    shareOrPreviewCanvas
  };
})();
