# B4 → A3 Manga Spread Layout for Illustrator (ibon-safe)

English | [繁體中文](README.zh-TW.md)

An Adobe Illustrator script that takes a folder of B4 manga manuscript images and lays them out as **right-to-left (Japanese-style) two-page spreads on landscape A3**. It is meant for printing a "dummy book" at a convenience-store printer such as ibon, so the layout keeps a safe margin from the paper edge.

## What it does

- Scales each B4 manuscript image so that its **trim line** becomes the finished page size (default: B5, 182 × 257 mm, about 83 %).
- Clips each page to the finished size (the bleed area is cut off) and adds a **1 pt black frame**.
- Builds one landscape A3 artboard per spread, **right page = earlier page, left page = later page**.
- Puts **page 1 alone on the left** of the first spread, with an **empty black frame** on the right.
- Centers every spread on its artboard and keeps it inside an **ibon safe margin** (default 10 mm on each side). If the finished size is too large, it is shrunk automatically and you are told.
- Arranges the artboards on the canvas **from the top-left, top to bottom, then left to right**, with equal spacing.

## Requirements

- Adobe Illustrator (tested on **Illustrator 2024 for macOS**). The script is plain ExtendScript (`.jsx`), so it should also work on Windows, but that is **not tested**.
- Your pages as image files in one folder (JPG, PNG, TIFF, PSD, BMP, PDF, AI, EPS).

## How to use

1. Put all page images in **one folder** and name them as described in [Naming your files](#naming-your-files).
2. Open Illustrator. You do not need to open any document.
3. Choose **File → Scripts → Other Script…** and select `manga_spread_a3.jsx`.
4. Check the settings dialog (see below) and click **Select image folder…**, then choose your folder.
5. Wait until the "Done" message appears. A new document is created with one artboard per spread.
6. Export: **File → Save a Copy… → Adobe PDF**, and under artboard options choose **All**.
7. Print the PDF at ibon (or any A3 printer).

> Tip: try 3–4 images first to confirm the scale and position, then run the full set.

### Settings

| Setting | Default | Meaning |
|---|---|---|
| Paper width / height | 257 × 364 mm | Size of your B4 manuscript paper (the whole image). |
| Trim width / height | 220 × 310 mm | Size of the trim line (the inner red line) on your manuscript paper. **Measure yours.** |
| Finished width / height | 182 × 257 mm | The book size to simulate. B5 = 182 × 257, A5 = 148 × 210, B6 = 128 × 182. |
| ibon safe margin | 10 mm | Distance kept free on all four sides of the A3 sheet. |
| Frame stroke | 1 pt | Thickness of the black frame around each page. |
| Artboard spacing | 20 mm | Gap between artboards on the canvas. |
| Add blank frame at the end | on | If the last spread has only one page, draw an empty frame on the other side. |
| Embed images | off | Off = images stay linked (keep the folder in place). On = embedded (bigger file). |

Scale = finished size ÷ trim size. With the defaults this is 182 ÷ 220 ≈ **82.7 %**. Common targets: B5 ≈ 83 %, A5 ≈ 67 %, B6 ≈ 58 %.

### Assumptions about your images

- Each image is the **whole B4 sheet**, scanned or exported without extra margins.
- The trim line is **centered** on the sheet.

If your files are cropped differently, the pages will not line up with the frame.

## Naming your files

The script sorts files by name and treats **digits as numbers**, so `2.png` comes before `10.png`. It does **not** understand words.

**Recommended**

- Use plain numbers, zero-padded: `01.png`, `02.png`, … `13.png`. (`1.png` … `13.png` works too.)
- One file per page, in page order. The first file is page 1.
- Keep the **same prefix** if you use one: `p01.png`, `p02.png`, …
- Put **only the pages** in the folder. Every supported image in the folder is used, including copies such as `10 copy.png`.

**Not recognized (will sort incorrectly)**

- Number words: `page one`, `page two`
- Chinese numerals: `頁面一`, `頁面二`, `第十頁`
- Sub-numbering such as `一之一`, `一之二`
- Names with no order information at all (random characters)

For those, rename the files to plain numbers first. A file that has no number is sorted by its characters, which is not a meaningful page order.

How ties are handled: names are compared case-insensitively, with each run of digits compared by value. So `10.png` < `10copy.png` < `11.png`.

## Limits and known issues

- Capacity: about 230 spreads (≈ 460 pages) on Illustrator's canvas with the default spacing. The script warns you before creating the document if there are too many pages.
- **Large batches are not verified.** In one test with 165 images on Illustrator 2024 (macOS), Illustrator stopped responding and the run did not finish. Until this is investigated, process large books in batches (for example 30–40 pages at a time).
- ibon's real unprintable margin can change; check the current value and adjust the safe margin if needed.
- The trim/finished sizes assume common manuscript paper. Measure your own paper.

## Developer notes

The script can run without dialogs. Set a global before running it:

```javascript
$.global.MANGA_AUTO = "/path/to/images";
$.evalFile("/path/to/manga_spread_a3.jsx");
// messages are collected in $.global.MANGA_LOG
```

On macOS this can be driven from a terminal with `osascript` and Illustrator's `do javascript` command. Auto mode uses the default settings.

Notes on Illustrator's canvas: the canvas is 16383 × 16383 pt and is centered on the artboard the document is created with. The script therefore creates the document with a single artboard, moves it to the top-left corner of the canvas, and then adds the remaining artboards.

## Files

- `manga_spread_a3.jsx` — the script.
- `README.md` / `README.zh-TW.md` — this guide in English and Traditional Chinese.
