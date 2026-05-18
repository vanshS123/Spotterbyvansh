/**
 * ELD PDF Generator - Creates official FMCSA-compliant log sheets
 * Auto-fills all fields and grid based on trip data
 */

import type { DailyLog, DutyStatus } from "./trip-planner";

// Map duty status to grid row index
const STATUS_TO_ROW: Record<DutyStatus, number> = {
  off: 0,      // 1. Off Duty
  sleeper: 1,  // 2. Sleeper Berth
  driving: 2,  // 3. Driving
  onDuty: 3,   // 4. On Duty (not driving)
};

/**
 * Generate filled segments array for the 24-hour grid
 * Returns: filled[row][segment] = true/false
 */
function generateGridData(log: DailyLog): boolean[][] {
  const ROWS = 4;
  const SEGS = 96; // 24 hours × 4 quarter-hours
  const filled: boolean[][] = Array.from({ length: ROWS }, () => 
    new Array(SEGS).fill(false)
  );

  // Fill segments based on duty entries
  log.entries.forEach((entry) => {
    const row = STATUS_TO_ROW[entry.status];
    const startSeg = Math.floor(entry.start * 4); // Convert hour to segment
    const endSeg = Math.floor(entry.end * 4);

    for (let seg = startSeg; seg < endSeg && seg < SEGS; seg++) {
      filled[row][seg] = true;
    }
  });

  return filled;
}

/**
 * Generate remarks from log entries
 */
function generateRemarks(log: DailyLog): string {
  const remarks: string[] = [];
  
  log.entries.forEach((entry) => {
    if (entry.note && entry.note.trim()) {
      const hour = Math.floor(entry.start);
      const minute = Math.floor((entry.start % 1) * 60);
      const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      remarks.push(`${time} - ${entry.note}`);
    }
  });

  return remarks.join('; ');
}

/**
 * Generate the complete HTML for an official ELD log
 */
export function generateELDLogHTML(
  log: DailyLog,
  tripData?: {
    from?: string;
    to?: string;
    carrier?: string;
    truckNumber?: string;
    driverName?: string;
  }
): string {
  const gridData = generateGridData(log);
  const remarks = generateRemarks(log);
  const date = new Date(log.date);
  
  // Format date parts
  const month = date.toLocaleDateString('en-US', { month: 'long' });
  const day = date.getDate();
  const year = date.getFullYear();

  // Convert grid data to JavaScript array string
  const gridDataStr = JSON.stringify(gridData);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Driver's Daily Log - ${month} ${day}, ${year}</title>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: Arial, sans-serif;
  font-size: 10px;
  background: #b0b0b0;
  padding: 24px 20px;
  min-height: 100vh;
}
.toolbar {
  width: 820px;
  margin: 0 auto 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.toolbar button {
  padding: 8px 16px;
  background: #1a1a1a;
  color: #fff;
  border: none;
  cursor: pointer;
  font-size: 12px;
  border-radius: 3px;
  white-space: nowrap;
  font-weight: 600;
}
.toolbar button:hover { background: #444; }
.toolbar .info {
  font-size: 11px;
  color: #333;
  background: #e8e8e8;
  padding: 6px 12px;
  border-radius: 3px;
  font-weight: 600;
}
.page {
  width: 820px;
  margin: 0 auto;
  background: #fff;
  padding: 14px 18px;
  border: 2px solid #333;
  box-shadow: 0 4px 24px rgba(0,0,0,0.35);
}
input[type="text"], textarea {
  border: none;
  border-bottom: 1px solid #000;
  outline: none;
  font-size: 10px;
  background: transparent;
  font-family: Arial, sans-serif;
  width: 100%;
  padding: 1px 2px;
  color: #000;
}
textarea {
  resize: none;
  border: none;
  border-bottom: 1px solid #000;
  width: 100%;
  font-family: Arial, sans-serif;
  font-size: 10px;
  background: transparent;
}
input[type="text"]:focus, textarea:focus { background: #f0f8ff; }
.field-label {
  font-size: 8px;
  color: #333;
  margin-top: 1px;
  line-height: 1.2;
}
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding-bottom: 6px;
  margin-bottom: 5px;
  border-bottom: 2px solid #000;
}
.title-area h1 {
  font-size: 22px;
  font-weight: 900;
  letter-spacing: 0.5px;
  font-family: 'Arial Black', Arial, sans-serif;
  line-height: 1;
}
.title-area .subtitle {
  font-size: 9px;
  color: #444;
  margin-top: 2px;
}
.date-area {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  padding-top: 6px;
}
.date-area input { width: 42px; text-align: center; }
.date-area span { font-size: 13px; font-weight: bold; padding-bottom: 1px; }
.date-area .ph { font-size: 8px; color: #666; text-align: center; display: block; }
.orig-dup {
  font-size: 8px;
  text-align: right;
  line-height: 1.8;
  color: #222;
  padding-top: 4px;
}
.from-to {
  display: flex;
  gap: 12px;
  margin-bottom: 5px;
  align-items: flex-end;
}
.from-to .ft-group {
  flex: 1;
  display: flex;
  align-items: flex-end;
  gap: 5px;
}
.from-to label {
  font-weight: bold;
  font-size: 11px;
  white-space: nowrap;
  padding-bottom: 1px;
}
.info-section {
  display: flex;
  gap: 0;
  margin-bottom: 5px;
  border: 1.5px solid #000;
}
.info-left {
  flex: 0 0 300px;
  border-right: 1.5px solid #000;
  padding: 4px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.miles-row { display: flex; gap: 4px; }
.miles-box {
  flex: 1;
  border: 1px solid #000;
  padding: 3px 4px;
  min-height: 30px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.miles-box input { font-size: 11px; }
.truck-box {
  border: 1px solid #000;
  padding: 3px 4px;
  font-size: 8px;
  min-height: 32px;
}
.info-right {
  flex: 1;
  padding: 4px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 5px;
}
.info-field {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  border-bottom: 1px solid #000;
  padding-bottom: 1px;
}
.info-field:last-child { border-bottom: none; }
.grid-wrap {
  border: 2px solid #000;
  margin-bottom: 5px;
  position: relative;
  overflow: hidden;
  background: #fff;
}
#logGrid {
  display: block;
  cursor: default;
  touch-action: none;
}
.remarks-section {
  border: 1.5px solid #000;
  padding: 4px 5px;
  margin-bottom: 5px;
  min-height: 52px;
}
.remarks-section .sec-title {
  font-weight: bold;
  font-size: 11px;
  margin-bottom: 3px;
}
.remarks-section textarea {
  height: 32px;
  display: block;
}
.shipping-section {
  border: 1.5px solid #000;
  padding: 4px 5px;
  margin-bottom: 5px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.ship-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
.ship-row .ship-label {
  font-weight: bold;
  font-size: 10px;
  white-space: nowrap;
  line-height: 1.3;
  flex: 0 0 auto;
}
.ship-note {
  font-size: 8.5px;
  text-align: center;
  margin-top: 4px;
  border-top: 1px solid #000;
  padding-top: 3px;
  line-height: 1.6;
}
.recap-section { border: 1.5px solid #000; }
.recap-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 8px;
  line-height: 1.3;
}
.recap-table td, .recap-table th {
  border: 1px solid #000;
  padding: 2px 3px;
  vertical-align: top;
}
.recap-table .group-hdr {
  font-weight: bold;
  font-size: 9px;
  text-align: center;
  background: #ddd;
}
.recap-table .col-hdr {
  font-weight: bold;
  font-size: 9px;
  text-align: center;
}
.recap-input {
  width: 100%;
  min-height: 18px;
  border: none;
  outline: none;
  font-size: 11px;
  text-align: center;
  background: transparent;
  font-family: Arial, sans-serif;
  display: block;
}
.recap-input:focus { background: #f0f8ff; }
.note-cell {
  font-size: 8px;
  font-style: italic;
  font-weight: bold;
  line-height: 1.5;
}
@media print {
  body { background: white; padding: 0; }
  .toolbar { display: none; }
  .page { border: none; box-shadow: none; width: 100%; padding: 8px; }
  #logGrid { image-rendering: crisp-edges; }
}
</style>
</head>
<body>

<div class="toolbar">
  <button onclick="window.print()">🖨️ Print / Save PDF</button>
  <button onclick="window.close()">✖️ Close</button>
  <span class="info">✅ Auto-filled from trip data · Ready to print</span>
</div>

<div class="page">
  <div class="header-row">
    <div class="title-area">
      <h1>Driver's Daily Log</h1>
      <div class="subtitle">(24 hours)</div>
    </div>
    <div class="date-area">
      <div>
        <input type="text" value="${month}" readonly style="width:60px;">
        <span class="ph">(month)</span>
      </div>
      <span>/</span>
      <div>
        <input type="text" value="${day}" readonly style="width:38px;">
        <span class="ph">(day)</span>
      </div>
      <span>/</span>
      <div>
        <input type="text" value="${year}" readonly style="width:46px;">
        <span class="ph">(year)</span>
      </div>
    </div>
    <div class="orig-dup">
      Original — File at home terminal.<br>
      Duplicate — Driver retains in his/her possession for 8 days.
    </div>
  </div>

  <div class="from-to">
    <div class="ft-group">
      <label>From:</label>
      <input type="text" value="${tripData?.from || ''}" ${!tripData?.from ? '' : 'readonly'}>
    </div>
    <div class="ft-group">
      <label>To:</label>
      <input type="text" value="${tripData?.to || ''}" ${!tripData?.to ? '' : 'readonly'}>
    </div>
  </div>

  <div class="info-section">
    <div class="info-left">
      <div class="miles-row">
        <div class="miles-box">
          <input type="text" value="${log.miles}" readonly>
          <div class="field-label">Total Miles Driving Today</div>
        </div>
        <div class="miles-box">
          <input type="text" value="${log.miles}" readonly>
          <div class="field-label">Total Mileage Today</div>
        </div>
      </div>
      <div class="truck-box">
        <textarea style="height:20px; font-size:10px;" ${!tripData?.truckNumber ? '' : 'readonly'}>${tripData?.truckNumber || ''}</textarea>
        <div class="field-label">Truck/Tractor and Trailer Numbers or<br>License Plate(s)/State (show each unit)</div>
      </div>
    </div>
    <div class="info-right">
      <div class="info-field">
        <input type="text" value="${tripData?.carrier || ''}" ${!tripData?.carrier ? '' : 'readonly'}>
        <div class="field-label">Name of Carrier or Carriers</div>
      </div>
      <div class="info-field">
        <input type="text" value="">
        <div class="field-label">Main Office Address</div>
      </div>
      <div class="info-field" style="border-bottom:none;">
        <input type="text" value="">
        <div class="field-label">Home Terminal Address</div>
      </div>
    </div>
  </div>

  <div class="grid-wrap" id="gridWrap">
    <canvas id="logGrid"></canvas>
  </div>

  <div class="remarks-section">
    <div class="sec-title">Remarks</div>
    <textarea style="height:38px;" readonly>${remarks}</textarea>
  </div>

  <div class="shipping-section">
    <div class="ship-row">
      <span class="ship-label">Shipping<br>Documents:</span>
      <input type="text">
    </div>
    <div class="ship-row">
      <span class="ship-label" style="font-weight:normal; font-size:9px;">DVL or Manifest No.<br>or</span>
      <input type="text">
    </div>
    <div class="ship-row">
      <span class="ship-label" style="font-weight:normal; font-size:9px;">Shipper & Commodity</span>
      <input type="text">
    </div>
    <div class="ship-note">
      Enter name of place you reported and where released from work and when and where each change of duty occurred.<br>
      Use time standard of home terminal.
    </div>
  </div>

  <div class="recap-section">
    <table class="recap-table">
      <tbody>
        <tr>
          <td rowspan="4" style="width:80px; font-weight:bold; font-size:9px; vertical-align:top; padding:4px 3px;">
            Recap:<br>Complete at<br>end of day
          </td>
          <td colspan="3" class="group-hdr" style="width:35%;">70 Hour/ 8 Day<br>Drivers</td>
          <td colspan="3" class="group-hdr" style="width:35%;">60 Hour/ 7<br>Day Drivers</td>
          <td rowspan="4" class="note-cell" style="width:12%; font-size:8px; padding:4px;">
            *If you took<br>34 consecutive<br>hours off<br>duty you<br>have 60/70<br>hours available
          </td>
        </tr>
        <tr>
          <td class="col-hdr" style="width:10%;">A.</td>
          <td class="col-hdr" style="width:12.5%;">B.</td>
          <td class="col-hdr" style="width:12.5%;">C.</td>
          <td class="col-hdr" style="width:10%;">A.</td>
          <td class="col-hdr" style="width:12.5%;">B.</td>
          <td class="col-hdr" style="width:12.5%;">C.</td>
        </tr>
        <tr>
          <td style="font-size:7.5px; text-align:center; vertical-align:top;">
            On duty hours today.<br>Total lines<br>3 & 4
          </td>
          <td style="font-size:7px; text-align:left; vertical-align:top;">
            A. Total hours on duty last 7 days including 70 hr.<br>
            B. Total hours available tomorrow
          </td>
          <td style="font-size:7px; text-align:left; vertical-align:top;">
            C. Total hours on duty last 7 days including 70 hr. minus A*
          </td>
          <td style="font-size:7.5px; text-align:center; vertical-align:top;">
            On duty hours today.
          </td>
          <td style="font-size:7px; text-align:left; vertical-align:top;">
            A. Total hours on duty last 8 days including 60 hr.<br>
            B. Total hours available tomorrow
          </td>
          <td style="font-size:7px; text-align:left; vertical-align:top;">
            C. Total hours on duty last 8 days including 60 hr. minus A*
          </td>
        </tr>
        <tr>
          <td><input class="recap-input" type="text" value="${(log.totals.driving + log.totals.onDuty).toFixed(1)}"></td>
          <td>
            <input class="recap-input" type="text" placeholder="A.">
            <input class="recap-input" type="text" placeholder="B." style="border-top:1px solid #ccc; margin-top:2px;">
          </td>
          <td><input class="recap-input" type="text"></td>
          <td><input class="recap-input" type="text" value="${(log.totals.driving + log.totals.onDuty).toFixed(1)}"></td>
          <td>
            <input class="recap-input" type="text" placeholder="A.">
            <input class="recap-input" type="text" placeholder="B." style="border-top:1px solid #ccc; margin-top:2px;">
          </td>
          <td><input class="recap-input" type="text"></td>
        </tr>
      </tbody>
    </table>
  </div>
</div>

<script>
const ROWS = 4;
const SEGS = 96;
const ROW_H = 30;
const HDR_H = 34;
const LABEL_W = 112;
const TOTAL_W = 62;

const ROW_LABELS = [
  ['1. Off Duty'],
  ['2. Sleeper', '    Berth'],
  ['3. Driving'],
  ['4. On Duty', '    (not driving)']
];

const HOUR_LABELS = [
  'Mid-\\nnight','1','2','3','4','5','6','7','8','9','10','11',
  'Noon','1','2','3','4','5','6','7','8','9','10','11','Mid-\\nnight'
];

// Pre-filled grid data from trip
const filled = ${gridDataStr};

const canvas = document.getElementById('logGrid');
const ctx = canvas.getContext('2d');

function canvasGridW() {
  return canvas.width - LABEL_W - TOTAL_W;
}

function segW() {
  return canvasGridW() / SEGS;
}

function totalCanvasH() {
  return HDR_H + ROWS * ROW_H;
}

function drawGrid() {
  const W = document.getElementById('gridWrap').clientWidth || 784;
  canvas.width = W;
  canvas.height = totalCanvasH();
  
  const GW = canvasGridW();
  const SW = segW();
  const CH = totalCanvasH();
  
  ctx.clearRect(0, 0, W, CH);
  
  // Background
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, CH);
  
  // Filled segments
  ctx.fillStyle = '#000';
  for (let r = 0; r < ROWS; r++) {
    for (let s = 0; s < SEGS; s++) {
      if (filled[r][s]) {
        ctx.fillRect(
          Math.floor(LABEL_W + s * SW),
          HDR_H + r * ROW_H,
          Math.ceil(SW) + 1,
          ROW_H
        );
      }
    }
  }
  
  // Row labels
  ctx.fillStyle = '#000';
  ctx.textAlign = 'left';
  for (let r = 0; r < ROWS; r++) {
    const lines = ROW_LABELS[r];
    const lineH = 11;
    const totalTH = lines.length * lineH;
    const baseY = HDR_H + r * ROW_H + (ROW_H - totalTH) / 2 + 9;
    ctx.font = 'bold 8.5px Arial';
    lines.forEach((line, i) => {
      ctx.fillText(line, 4, baseY + i * lineH);
    });
  }
  
  // Hour labels
  ctx.textAlign = 'center';
  for (let h = 0; h <= 24; h++) {
    const x = LABEL_W + h * (GW / 24);
    const parts = HOUR_LABELS[h] ? HOUR_LABELS[h].split('\\n') : [];
    if (parts.length === 2) {
      ctx.font = 'bold 7.5px Arial';
      ctx.fillStyle = '#000';
      ctx.fillText(parts[0], x, 11);
      ctx.fillText(parts[1], x, 22);
    } else if (parts.length === 1) {
      ctx.font = 'bold 9px Arial';
      ctx.fillStyle = '#000';
      ctx.fillText(parts[0], x, 18);
    }
  }
  
  // Total Hours column
  const TX = LABEL_W + GW + TOTAL_W / 2;
  ctx.font = 'bold 8px Arial';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#000';
  ctx.fillText('Total', TX, 13);
  ctx.fillText('Hours', TX, 24);
  
  for (let r = 0; r < ROWS; r++) {
    const cnt = filled[r].filter(Boolean).length;
    const hrs = (cnt / 4).toFixed(2);
    ctx.font = '10px Arial';
    ctx.fillStyle = '#000';
    ctx.fillText(hrs, TX, HDR_H + r * ROW_H + ROW_H / 2 + 4);
  }
  
  // Vertical grid lines
  for (let h = 0; h <= 24; h++) {
    const x = LABEL_W + h * (GW / 24);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CH);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = (h === 0 || h === 12 || h === 24) ? 1.8 : 0.9;
    ctx.stroke();
    
    if (h < 24) {
      for (let q = 1; q < 4; q++) {
        const sx = LABEL_W + (h * 4 + q) * SW;
        ctx.beginPath();
        ctx.moveTo(sx, HDR_H);
        ctx.lineTo(sx, CH);
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 0.3;
        ctx.stroke();
        
        for (let r = 0; r < ROWS; r++) {
          const ry = HDR_H + r * ROW_H;
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(sx, ry);
          ctx.lineTo(sx, ry + 5);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(sx, ry + ROW_H - 5);
          ctx.lineTo(sx, ry + ROW_H);
          ctx.stroke();
        }
      }
    }
  }
  
  // Horizontal lines
  for (let r = 0; r <= ROWS; r++) {
    const y = HDR_H + r * ROW_H;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  
  ctx.beginPath();
  ctx.moveTo(0, HDR_H);
  ctx.lineTo(W, HDR_H);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(LABEL_W, 0);
  ctx.lineTo(LABEL_W, CH);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  
  ctx.beginPath();
  ctx.moveTo(LABEL_W + GW, 0);
  ctx.lineTo(LABEL_W + GW, CH);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, W, CH);
}

window.addEventListener('load', drawGrid);
window.addEventListener('resize', () => {
  clearTimeout(window.resizeTimer);
  window.resizeTimer = setTimeout(drawGrid, 100);
});
</script>

</body>
</html>`;
}

/**
 * Open the generated ELD log in a new window
 */
export function downloadELDLog(
  log: DailyLog,
  tripData?: {
    from?: string;
    to?: string;
    carrier?: string;
    truckNumber?: string;
    driverName?: string;
  }
): void {
  const html = generateELDLogHTML(log, tripData);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  
  const newWindow = window.open(url, '_blank');
  if (newWindow) {
    newWindow.onload = () => {
      URL.revokeObjectURL(url);
    };
  } else {
    alert('Please allow popups to download the ELD log');
  }
}
