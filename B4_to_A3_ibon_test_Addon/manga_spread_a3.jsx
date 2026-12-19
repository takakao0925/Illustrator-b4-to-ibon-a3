// manga_spread_a3.jsx
// Illustrator script: lay out B4 manga manuscripts as right-to-left (Japanese) spreads on landscape A3.
// File > Scripts > Other Script...  (or put it in Illustrator's Presets/Scripts folder)

#target illustrator

(function () {
    // Auto mode (no dialogs): set $.global.MANGA_AUTO = "/path/to/images" before running this script.
    var AUTO = $.global.MANGA_AUTO || null;
    function note(m) { if (AUTO) { $.global.MANGA_LOG = ($.global.MANGA_LOG || "") + m + "\n"; } else { alert(m); } }
    var MM = 72 / 25.4;               // mm -> pt
    var A3_W = 420, A3_H = 297;       // landscape A3, mm

    // ---------- dialog ----------
    var dlg = new Window("dialog", "漫畫跨頁排版（A3 橫式／右翻）");
    dlg.orientation = "column";
    dlg.alignChildren = "fill";

    function row(parent, label, def) {
        var g = parent.add("group");
        var t = g.add("statictext", undefined, label);
        t.preferredSize.width = 190;
        var e = g.add("edittext", undefined, String(def));
        e.preferredSize.width = 70;
        return e;
    }

    var pnl1 = dlg.add("panel", undefined, "原稿紙（mm）");
    pnl1.alignChildren = "left";
    var ePaperW = row(pnl1, "原稿紙寬（B4 = 257）", 257);
    var ePaperH = row(pnl1, "原稿紙高（B4 = 364）", 364);
    var eTrimW  = row(pnl1, "裁切線寬（常見 220）", 220);
    var eTrimH  = row(pnl1, "裁切線高（常見 310）", 310);

    var pnl2 = dlg.add("panel", undefined, "模擬成品尺寸（mm）");
    pnl2.alignChildren = "left";
    var eFinW = row(pnl2, "成品寬（B5 = 182）", 182);
    var eFinH = row(pnl2, "成品高（B5 = 257）", 257);

    var pnl3 = dlg.add("panel", undefined, "輸出");
    pnl3.alignChildren = "left";
    var eSafe = row(pnl3, "ibon 安全邊距 mm（四邊）", 10);
    var eStroke = row(pnl3, "框線粗細 pt", 1);
    var eGap = row(pnl3, "畫板間距 mm", 20);
    var cbEnd = pnl3.add("checkbox", undefined, "最後若只剩單頁，另一側補空白黑框");
    cbEnd.value = true;
    var cbEmbed = pnl3.add("checkbox", undefined, "嵌入圖片（預設為連結）");
    cbEmbed.value = false;

    var btns = dlg.add("group");
    btns.alignment = "right";
    btns.add("button", undefined, "選擇圖片資料夾…", { name: "ok" });
    btns.add("button", undefined, "取消", { name: "cancel" });

    if (!AUTO && dlg.show() !== 1) return;

    var paperW = parseFloat(ePaperW.text), paperH = parseFloat(ePaperH.text);
    var trimW = parseFloat(eTrimW.text),  trimH = parseFloat(eTrimH.text);
    var finW = parseFloat(eFinW.text),    finH = parseFloat(eFinH.text);
    var safe = parseFloat(eSafe.text),    strokeW = parseFloat(eStroke.text);
    var gapMM = parseFloat(eGap.text);
    var vals = [paperW, paperH, trimW, trimH, finW, finH, safe, strokeW, gapMM];
    for (var v = 0; v < vals.length; v++) {
        if (isNaN(vals[v]) || vals[v] < 0) { note("數值有誤，請重新輸入。"); return; }
    }

    // ---------- scale ----------
    // Scale so the trim line becomes the finished size.
    var s = finW / trimW;
    var sH = finH / trimH;
    if (Math.abs(s - sH) > 0.01) {
        s = Math.min(s, sH); // keep aspect; use the smaller so the trim never exceeds the finished frame
    }
    // ibon safety: the two-page spread must fit inside A3 minus safe margins
    var maxW = A3_W - 2 * safe, maxH = A3_H - 2 * safe;
    var fW = finW, fH = finH;
    if (2 * fW > maxW || fH > maxH) {
        var k = Math.min(maxW / (2 * fW), maxH / fH);
        fW *= k; fH *= k; s *= k;
        note("成品尺寸超出 ibon 安全範圍，已自動縮小為 " + Math.round(k * 1000) / 10 + "%。\n實際單頁：" +
              Math.round(fW * 10) / 10 + " × " + Math.round(fH * 10) / 10 + " mm");
    }
    // Image is scaled as a whole paper: paper size * s. The trim rectangle is centered on the paper.
    var imgW = paperW * s * MM, imgH = paperH * s * MM;
    var pageW = fW * MM, pageH = fH * MM;
    // If trim*s differs from fW/fH (non-uniform case), the clip uses the finished frame anyway.

    // ---------- pick files ----------
    var folder = AUTO ? new Folder(AUTO) : Folder.selectDialog("選擇存放原稿圖片的資料夾（依檔名排序）");
    if (!folder) return;
    var files = folder.getFiles(function (f) {
        return f instanceof File && /\.(jpe?g|png|tiff?|psd|bmp|pdf|ai|eps)$/i.test(f.name);
    });
    if (!files.length) { note("資料夾內找不到圖片。"); return; }

    function natKey(name) {
        return name.toLowerCase().replace(/\d+/g, function (m) {
            var p = "0000000000" + m;
            return p.substr(p.length - 10);
        });
    }
    files.sort(function (a, b) {
        var ka = natKey(decodeURI(a.name)), kb = natKey(decodeURI(b.name));
        return ka < kb ? -1 : (ka > kb ? 1 : 0);
    });

    var N = files.length;
    var spreads = 1 + Math.ceil((N - 1) / 2);

    // ---------- document ----------
    var W = A3_W * MM, H = A3_H * MM, GAP = gapMM * MM;
    function originOf(i) {
        var col = Math.floor(i / rowsPerCol), r = i % rowsPerCol;
        return { x: x0 + col * (W + GAP), y: y0 - r * (H + GAP) };
    }
    // Illustrator canvas is 16383 x 16383 pt, centered on the initial artboard (a doc created with ONE artboard).
    // Fill it from the top-left corner: top-down, then left-to-right.
    var HALF = 16383 / 2, EDGE = 100;                      // EDGE: keep-away from the canvas edge (pt)
    var LEFT_MIN = W / 2 - HALF + EDGE, LEFT_MAX = W / 2 + HALF - W - EDGE;
    var TOP_MAX = H / 2 + HALF - EDGE,  TOP_MIN = H / 2 - HALF + H + EDGE;
    var rowsPerCol = Math.max(1, Math.floor((TOP_MAX - TOP_MIN) / (H + GAP)) + 1);
    var maxCols = Math.max(1, Math.floor((LEFT_MAX - LEFT_MIN) / (W + GAP)) + 1);
    if (spreads > rowsPerCol * maxCols || spreads > 1000) {
        note("頁數太多，超出 Illustrator 畫布容量（最多約 " + Math.min(1000, rowsPerCol * maxCols) +
              " 個跨頁）。請分批處理。");
        return;
    }
    var doc = app.documents.add(DocumentColorSpace.CMYK, W, H, 1);
    doc.rulerUnits = RulerUnits.Millimeters;
    var x0 = LEFT_MIN, y0 = TOP_MAX;
    for (var i = 0; i < spreads; i++) {
        var o = originOf(i);
        var rect = [o.x, o.y, o.x + W, o.y - H];
        if (i === 0) doc.artboards[0].artboardRect = rect; else doc.artboards.add(rect);
        doc.artboards[i].name = (i === 0) ? "p01" : ("p" + pad2(2 * i) + "-" + pad2(2 * i + 1));
    }
    var layer = doc.layers[0];
    layer.name = "spread";

    var black = new CMYKColor();
    black.cyan = 0; black.magenta = 0; black.yellow = 0; black.black = 100;

    function pad2(n) { return (n < 10 ? "0" : "") + n; }

    function frame(left, top) {
        var r = layer.pathItems.rectangle(top, left, pageW, pageH);
        r.filled = false;
        r.stroked = true;
        r.strokeColor = black;
        r.strokeWidth = strokeW;
        return r;
    }

    function placePage(file, left, top) {
        var item = layer.placedItems.add();
        item.file = file;
        if (cbEmbed.value) { try { item.embed(); } catch (e) {} }
        // scale to (paper size * s), keeping aspect via width
        var ratio = imgW / item.width;
        item.resize(ratio * 100, ratio * 100, true, true, true, true, ratio * 100, Transformation.CENTER);
        // center image on the page frame
        item.left = left + pageW / 2 - item.width / 2;
        item.top = top - pageH / 2 + item.height / 2;
        // clip to the page frame
        var g = layer.groupItems.add();
        item.move(g, ElementPlacement.PLACEATEND);
        var clip = g.pathItems.rectangle(top, left, pageW, pageH);
        clip.filled = false; clip.stroked = false;
        clip.clipping = true;
        g.clipped = true;
        g.name = decodeURI(file.name);
        frame(left, top);
    }

    // ---------- layout ----------
    for (var sp = 0; sp < spreads; sp++) {
        var o2 = originOf(sp);
        var cx = o2.x + W / 2;
        var top = o2.y - H / 2 + pageH / 2;
        var leftX = cx - pageW;   // left page
        var rightX = cx;          // right page

        if (sp === 0) {
            placePage(files[0], leftX, top);   // page 1: alone on the left
            frame(rightX, top);                // right side: empty frame
        } else {
            var rightIdx = 2 * sp - 1;         // earlier page -> right
            var leftIdx = 2 * sp;              // later page -> left
            if (rightIdx < N) placePage(files[rightIdx], rightX, top);
            if (leftIdx < N) placePage(files[leftIdx], leftX, top);
            else if (cbEnd.value) frame(leftX, top);
        }
    }

    try { doc.artboards.setActiveArtboardIndex(0); app.executeMenuCommand("fitall"); } catch (e) {}
    app.redraw();
    note("完成：共 " + N + " 頁，" + spreads + " 個跨頁畫板。\n匯出請用 File > Save a Copy… > PDF，並勾選「使用畫板」→ 全部。");
})();
