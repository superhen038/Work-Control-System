/* ==========================================================================
   iOS Safari / iPhone 15 Pro 原生 Canvas 2D 高畫質報表繪圖與分享引擎 (v2)
   全面支援：自訂表頭、自訂配色、多點連續路線 (A→B→C)、單格/單列文字與底色自訂覆寫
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

  // 將單趟交通紀錄轉為路線字串與括號里程字串 (支援一般往返與多點連續 A→B→C)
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

    const line1 = `${t.origin}——${t.destination}——${t.origin}`;
    const leftBr = (t.hideBracketKm || t.kmNotCounted) ? "(...)" : `(${fmtNum(t.kmOut)})`;
    const rightBr = (t.hideBracketKm || t.kmNotCounted) ? "(...)" : `(${fmtNum(t.kmBack)})`;
    return { line1, leftBr, rightBr, note: t.trafficNote || "", isMulti: false };
  }

  // =========================================================================
  // 繪製 表1：交通資料彙整表
  // =========================================================================
  function renderTable1Canvas(payload) {
    const {
      rocYear,
      month,
      groups,
      summary,
      settings,
      headers,
      rowOverrides,
      extraFooterNote,
      formatDateLabel
    } = payload;

    const colors = (settings && settings.colors) || {};
    const cEtagBg = colors.t1EtagBg || "#b4c6e7";
    const cKmBg = colors.t1KmBg || "#c5e0b4";
    const cTotalText = colors.t1TotalText || "#b45309";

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
    const rowHeights = groups.length === 0
      ? [64]
      : groups.map((g) => {
          const ov = (rowOverrides && rowOverrides[g.date]) || {};
          if (ov.descText && ov.descText.trim()) {
            const lines = wrapTextLines(tmpCtx, ov.descText.trim(), colDesc - 24);
            return Math.max(54, lines.length * 22 + 16);
          }
          return Math.max(54, g.trips.length * 48 + 12);
        });

    const tableBodyH = rowHeights.reduce((a, b) => a + b, 0);
    const sumBoxH = 60;
    const expCount = summary.expenses.length;
    const extraNoteLines = extraFooterNote ? extraFooterNote.split("\n").filter(Boolean) : [];
    const footerH = 124 + (expCount > 0 ? 28 + expCount * 24 : 0) + (extraNoteLines.length > 0 ? 14 + extraNoteLines.length * 22 : 0);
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

    // 標題列底色
    ctx.fillStyle = cEtagBg;
    ctx.fillRect(x1, y0, colEtag, headerH);
    ctx.fillStyle = cKmBg;
    ctx.fillRect(x2, y0, colKm, headerH);

    // 標題文字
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
    if (groups.length === 0) {
      ctx.fillStyle = "#64748b";
      ctx.font = `600 15px ${FONT_FAMILY}`;
      ctx.textAlign = "center";
      ctx.fillText(`${rocYear}年${month}月 尚無勾選「開車往返」之交通紀錄`, x0 + tableW / 2, curY + 32);
      curY += 64;
    } else {
      groups.forEach((g, idx) => {
        const rh = rowHeights[idx];
        const ov = (rowOverrides && rowOverrides[g.date]) || {};

        ctx.fillStyle = cEtagBg;
        ctx.fillRect(x1, curY, colEtag, rh);
        ctx.fillStyle = cKmBg;
        ctx.fillRect(x2, curY, colKm, rh);

        const dispEtag = (ov.etagText !== undefined && ov.etagText !== "") ? ov.etagText : (g.etagSum > 0 ? fmtNum(g.etagSum) : "—");
        const dispKm = (ov.kmText !== undefined && ov.kmText !== "") ? ov.kmText : (g.kmSum > 0 ? fmtNum(g.kmSum) : "—");

        ctx.fillStyle = "#111111";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 15px ${FONT_FAMILY}`;
        ctx.fillText(formatDateLabel(g.date), x0 + colDate / 2, curY + rh / 2);
        ctx.fillText(dispEtag, x1 + colEtag / 2, curY + rh / 2);
        ctx.fillText(dispKm, x2 + colKm / 2, curY + rh / 2);

        ctx.textAlign = "left";
        if (ov.descText && ov.descText.trim()) {
          ctx.font = `600 14.5px ${FONT_FAMILY}`;
          const lines = wrapTextLines(ctx, ov.descText.trim(), colDesc - 24);
          lines.forEach((ln, li) => {
            ctx.fillText(ln, x3 + 14, curY + 18 + li * 22);
          });
        } else {
          let ty = curY + 18;
          g.trips.forEach((t) => {
            const info = formatTripLinesForCanvas(t);
            ctx.font = `600 14.5px ${FONT_FAMILY}`;
            ctx.fillStyle = "#111111";
            ctx.fillText(info.line1, x3 + 14, ty);

            ctx.fillStyle = "#1e293b";
            if (info.isMulti) {
              ctx.fillText(info.line2, x3 + 32, ty + 20);
            } else {
              ctx.fillText(info.leftBr, x3 + 42, ty + 20);
              if (info.note) {
                ctx.textAlign = "center";
                ctx.fillText(info.note, x3 + 175, ty + 20);
                ctx.textAlign = "left";
              }
              ctx.fillText(info.rightBr, x3 + 265, ty + 20);
            }
            ty += 46;
          });
        }

        ctx.strokeStyle = "#222222";
        ctx.lineWidth = idx === groups.length - 1 ? 2.5 : 1.4;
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
    ctx.fillStyle = cEtagBg;
    ctx.fillRect(x1, curY, colEtag, sumBoxH);
    ctx.fillStyle = cKmBg;
    ctx.fillRect(x2, curY, colKm, sumBoxH);

    ctx.fillStyle = "#111111";
    ctx.textAlign = "center";
    ctx.font = `900 17px ${FONT_FAMILY}`;
    ctx.fillText(fmtNum(summary.totalEtag), x1 + colEtag / 2, curY + 21);
    ctx.fillText("$", x1 + colEtag / 2, curY + 43);
    ctx.fillText(fmtNum(summary.totalKm), x2 + colKm / 2, curY + 21);
    ctx.fillText("km", x2 + colKm / 2, curY + 43);

    const kmUnit = settings.evKmPerUnit || 6;
    const priceUnit = settings.evPricePerUnit || 5;
    ctx.textAlign = "left";
    ctx.font = `600 15px ${FONT_FAMILY}`;
    ctx.fillText("電車電費計算方式：", x3 + 14, curY + 20);
    ctx.font = `800 15.5px ${FONT_FAMILY}`;
    ctx.fillText(`(${fmtNum(summary.totalKm)}/${fmtNum(kmUnit)}km)*${fmtNum(priceUnit)}元=${summary.evCost} (四捨五入)`, x3 + 14, curY + 43);

    let fy = curY + sumBoxH + 24;
    ctx.font = `600 15.5px ${FONT_FAMILY}`;
    ctx.fillStyle = "#111111";
    ctx.fillText("本月申請之交通補助費為：", x0, fy);
    fy += 24;
    ctx.font = `800 16px ${FONT_FAMILY}`;
    ctx.fillText(`(eTag${fmtNum(summary.totalEtag)})+(電車電費${summary.evCost})=${summary.trafficSubsidy}`, x0, fy);

    if (expCount > 0) {
      fy += 28;
      ctx.font = `600 15.5px ${FONT_FAMILY}`;
      ctx.fillText("本月申請之其他費用為：", x0, fy);
      summary.expenses.forEach((e) => {
        fy += 24;
        ctx.font = `800 15.5px ${FONT_FAMILY}`;
        ctx.fillText(`${e.description}$${fmtNum(e.amount)}${e.note ? " (" + e.note + ")" : ""}`, x0, fy);
      });
    }

    fy += 32;
    ctx.font = `900 19px ${FONT_FAMILY}`;
    ctx.fillStyle = cTotalText;
    ctx.fillText(`${month}月申請總費用為：$${summary.grandTotal}`, x0, fy);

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
  // 繪製 表2：簡明任務休假月曆
  // =========================================================================
  function renderTable2Canvas(payload) {
    const { title, weeks, dayMeta, monthTasks, getTable2DayItems, colors, cellOverrides } = payload;
    const c = colors || {};
    const cLeave = c.calLeaveBg || "#c6dfb8";
    const cWork = c.calWorkBg || "#f7d0b3";
    const cAerialBg = c.calAerialBg || "#0070c0";
    const cAerialFg = c.calAerialText || "#ffffff";
    const cExamBg = c.calExamBg || "#7030a0";
    const cExamFg = c.calExamText || "#ffffff";
    const cBlueText = c.t2BlueText || "#3b6ea5";
    const cNormalText = c.t2NormalText || "#1f2937";

    const scale = 2;
    const W = 980;
    const pad = 28;
    const titleH = 44;
    const headH = 52;
    const cellH = 124;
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
        const info = getTable2DayItems(dayTasks);
        const dateLabel = `${cell.month}/${cell.day}`;

        // 若使用者對此格有「自訂文字或自訂底色」覆寫
        if ((ov.customText && ov.customText.trim()) || ov.customBg) {
          const hasWork = info.examList.length > 0 || info.aerialList.length > 0 || info.regions.length > 0;
          const fallbackBg = hasWork ? cWork : (meta.isLeave ? cLeave : "#ffffff");
          ctx.fillStyle = ov.customBg || fallbackBg;
          ctx.fillRect(cx, ry, colW, cellH);

          const fg = ov.customFg || "#111111";
          ctx.fillStyle = fg;
          ctx.textAlign = "center";
          ctx.font = `600 24px ${FONT_FAMILY}`;
          ctx.fillText(dateLabel, cx + colW / 2, ry + 24);

          if (ov.customText && ov.customText.trim()) {
            const cLines = ov.customText.trim().split("\n");
            const startY = cLines.length >= 2 ? ry + 58 : ry + 72;
            ctx.font = `600 21px ${FONT_FAMILY}`;
            cLines.forEach((ln, li) => {
              ctx.fillText(ln, cx + colW / 2, startY + li * 28);
            });
          } else {
            info.regions.forEach((r, idx) => {
              ctx.fillStyle = ov.customFg || (r.isBlueText ? cBlueText : cNormalText);
              ctx.font = `600 22px ${FONT_FAMILY}`;
              ctx.fillText(r.label, cx + colW / 2, ry + 66 + idx * 30);
            });
          }
          return;
        }

        // 整格純航拍
        if (info.aerialList.length > 0 && info.examList.length === 0 && info.regions.length === 0) {
          const t0 = info.aerialList[0];
          const firstLine = (t0.projectName || "").split("\n")[0];
          const loc = t0.shortLocation || firstLine.slice(0, 2);
          ctx.fillStyle = t0.customBg || cAerialBg;
          ctx.fillRect(cx, ry, colW, cellH);
          ctx.fillStyle = t0.customFg || cAerialFg;
          ctx.textAlign = "center";
          ctx.font = `600 24px ${FONT_FAMILY}`;
          ctx.fillText(dateLabel, cx + colW / 2, ry + 24);
          ctx.fillText(loc, cx + colW / 2, ry + 70);
          return;
        }

        // 整格純陪考
        if (info.examList.length > 0 && info.regions.length === 0 && info.aerialList.length === 0) {
          const t0 = info.examList[0];
          ctx.fillStyle = t0.customBg || cExamBg;
          ctx.fillRect(cx, ry, colW, cellH);
          ctx.fillStyle = t0.customFg || cExamFg;
          ctx.textAlign = "center";
          ctx.font = `600 24px ${FONT_FAMILY}`;
          ctx.fillText(dateLabel, cx + colW / 2, ry + 24);
          ctx.fillText("陪考", cx + colW / 2, ry + 70);
          return;
        }

        const hasWork = info.examList.length > 0 || info.aerialList.length > 0 || info.regions.length > 0;
        ctx.fillStyle = hasWork ? cWork : meta.isLeave ? cLeave : "#ffffff";
        ctx.fillRect(cx, ry, colW, cellH);

        let contentStartY = ry + 56;
        if (info.examList.length > 0) {
          const t0 = info.examList[0];
          ctx.fillStyle = t0.customBg || cExamBg;
          ctx.fillRect(cx, ry, colW, 74);
          ctx.fillStyle = t0.customFg || cExamFg;
          ctx.textAlign = "center";
          ctx.font = `600 23px ${FONT_FAMILY}`;
          ctx.fillText(dateLabel, cx + colW / 2, ry + 22);
          ctx.fillText("陪考", cx + colW / 2, ry + 52);
          contentStartY = ry + 98;
        } else if (info.aerialList.length > 0) {
          const t0 = info.aerialList[0];
          const loc = t0.shortLocation || "航拍";
          ctx.fillStyle = t0.customBg || cAerialBg;
          ctx.fillRect(cx, ry, colW, 74);
          ctx.fillStyle = t0.customFg || cAerialFg;
          ctx.textAlign = "center";
          ctx.font = `600 23px ${FONT_FAMILY}`;
          ctx.fillText(dateLabel, cx + colW / 2, ry + 22);
          ctx.fillText(loc, cx + colW / 2, ry + 52);
          contentStartY = ry + 98;
        } else {
          ctx.fillStyle = "#111111";
          ctx.textAlign = "center";
          ctx.font = `600 24px ${FONT_FAMILY}`;
          ctx.fillText(dateLabel, cx + colW / 2, ry + 24);
          contentStartY = info.regions.length >= 2 ? ry + 62 : ry + 76;
        }

        info.regions.forEach((r, idx) => {
          ctx.fillStyle = r.isBlueText ? cBlueText : cNormalText;
          ctx.textAlign = "center";
          ctx.font = `600 22px ${FONT_FAMILY}`;
          ctx.fillText(r.label, cx + colW / 2, contentStartY + idx * 30);
        });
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
    const { title, weeks, dayMeta, monthTasks, examShortMap, defaultCoach, colors, cellOverrides } = payload;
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

    function buildCellBlocks(dayTasks, extraText) {
      const blocks = dayTasks.map((t) => {
        if (t.category === "teaching") {
          const defaultBg = t.cardColor === "pink" ? cTeachPink : t.cardColor === "yellow" ? cTeachYellow : cTeachBlue;
          const bg = t.customBg || defaultBg;
          const fg = t.customBg ? (t.customFg || "#ffffff") : "#0f172a";
          const areaStr = t.teachingArea === "中彰" ? `🛩️${t.teachingArea}` : t.teachingArea;
          const headLeft = `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`;
          const lines = [];
          (t.studentsList || []).forEach((s) => {
            const wrapped = wrapTextLines(tmpCtx, `${s.name} ${s.detail || ""}`.trim(), colW - 14);
            lines.push(...wrapped);
          });
          return { type: "teaching", bg, fg, headLeft, headRight: areaStr, lines, h: 22 + lines.length * 17 + 6 };
        }
        if (t.category === "exam") {
          const lines = [t.startTime || "09:30"];
          (t.examinees || []).forEach((ex) => {
            const sc = examShortMap[ex.classType] || ex.classType;
            const raw = `(${sc})${ex.name} ${ex.examDetail || ""}`.trim();
            lines.push(...wrapTextLines(tmpCtx, raw, colW - 12));
          });
          lines.push(t.examVenue || "弘光科技大學");
          lines.push(`陪考教練_${t.coachName || defaultCoach}`);
          return {
            type: "centerBox",
            bg: t.customBg || cExamBg,
            fg: t.customFg || cExamFg,
            lines,
            h: lines.length * 17 + 12
          };
        }
        if (t.category === "aerial") {
          const lines = [
            `${t.startTime || ""}${t.endTime ? "~" + t.endTime : ""}`,
            ...wrapTextLines(tmpCtx, t.projectName || "", colW - 12)
          ];
          if (t.pilotMain || t.pilotSub) {
            lines.push(`主手:${t.pilotMain || "—"} | 副手:${t.pilotSub || "—"}`);
          }
          return {
            type: "centerBox",
            bg: t.customBg || cAerialBg,
            fg: t.customFg || cAerialFg,
            lines,
            h: lines.length * 18 + 16
          };
        }
        const lines = [];
        if (t.startTime) lines.push(`${t.startTime}${t.endTime ? "~" + t.endTime : "~"}`);
        lines.push(...wrapTextLines(tmpCtx, t.title || "", colW - 14));
        return {
          type: "other",
          bg: t.customBg || "rgba(255,255,255,0.65)",
          fg: t.customBg ? (t.customFg || "#ffffff") : "#1e293b",
          lines,
          h: lines.length * 17 + 8
        };
      });

      if (extraText && extraText.trim()) {
        const extraLines = wrapTextLines(tmpCtx, extraText.trim(), colW - 14);
        blocks.push({
          type: "other",
          bg: "rgba(255,255,255,0.8)",
          fg: "#0f172a",
          lines: extraLines,
          h: extraLines.length * 17 + 8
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
        const blocks = buildCellBlocks(dTasks, ov.extraCellText);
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
          (t) => t.category === "aerial" || t.category === "teaching" || t.category === "exam" || (t.category === "other" && t.showOnTable2)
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
    shareOrPreviewCanvas
  };
})();
