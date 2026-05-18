import { useEffect, useRef } from "react";
import type { DailyLog, DutyStatus } from "@/lib/trip-planner";
import { downloadELDLog } from "@/lib/eld-pdf-generator";

const ROWS: { key: DutyStatus; label: string; color: string }[] = [
  { key: "off", label: "1. Off Duty", color: "#60a5fa" },
  { key: "sleeper", label: "2. Sleeper Berth", color: "#a78bfa" },
  { key: "driving", label: "3. Driving", color: "#34d399" },
  { key: "onDuty", label: "4. On Duty (not driving)", color: "#fbbf24" },
];

export default function ELDLogSheet({ 
  log, 
  tripData 
}: { 
  log: DailyLog;
  tripData?: {
    from?: string;
    to?: string;
    carrier?: string;
    truckNumber?: string;
    driverName?: string;
  };
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth;
    const H = 260;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, W, H);

    const padL = 180;
    const padR = 60;
    const padT = 40;
    const padB = 40;
    const gridW = W - padL - padR;
    const gridH = H - padT - padB;
    const rowH = gridH / 4;
    const colW = gridW / 24;

    // Background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    // Title area background
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, W, padT - 10);

    // Hour labels (top)
    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 11px ui-sans-serif, system-ui";
    ctx.textAlign = "center";
    for (let h = 0; h <= 24; h++) {
      const x = padL + h * colW;
      const label = h === 0 ? "Mid" : h === 12 ? "Noon" : h === 24 ? "Mid" : h > 12 ? `${h - 12}` : `${h}`;
      ctx.fillText(label, x, padT - 18);
      
      // AM/PM indicator
      if (h === 6) {
        ctx.font = "9px ui-sans-serif, system-ui";
        ctx.fillStyle = "#64748b";
        ctx.fillText("AM", x, padT - 6);
        ctx.font = "bold 11px ui-sans-serif, system-ui";
        ctx.fillStyle = "#1e293b";
      } else if (h === 18) {
        ctx.font = "9px ui-sans-serif, system-ui";
        ctx.fillStyle = "#64748b";
        ctx.fillText("PM", x, padT - 6);
        ctx.font = "bold 11px ui-sans-serif, system-ui";
        ctx.fillStyle = "#1e293b";
      }
    }

    // Grid - vertical lines
    for (let h = 0; h <= 24; h++) {
      const x = padL + h * colW;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + gridH);
      if (h % 6 === 0) {
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
      } else if (h % 3 === 0) {
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1.5;
      } else {
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1;
      }
      ctx.stroke();
    }

    // Quarter-hour ticks
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 1;
    for (let h = 0; h < 24; h++) {
      for (let q = 1; q < 4; q++) {
        const x = padL + (h + q / 4) * colW;
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + 8);
        ctx.moveTo(x, padT + gridH - 8);
        ctx.lineTo(x, padT + gridH);
        ctx.stroke();
      }
    }

    // Rows - horizontal lines with alternating background
    for (let r = 0; r < 4; r++) {
      const y = padT + r * rowH;
      
      // Alternating row background
      if (r % 2 === 0) {
        ctx.fillStyle = "#fafbfc";
        ctx.fillRect(padL, y, gridW, rowH);
      }
      
      // Row line
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + gridW, y);
      ctx.stroke();
    }
    
    // Bottom border
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, padT + gridH);
    ctx.lineTo(padL + gridW, padT + gridH);
    ctx.stroke();

    // Row labels with colored indicators
    ctx.textAlign = "left";
    ROWS.forEach((r, i) => {
      const y = padT + i * rowH + rowH / 2;
      
      // Colored indicator box
      ctx.fillStyle = r.color;
      ctx.fillRect(8, y - 8, 16, 16);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.strokeRect(8, y - 8, 16, 16);
      
      // Label text
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 12px ui-sans-serif, system-ui";
      ctx.fillText(r.label, 30, y + 4);
    });

    // Totals (right) with background
    ctx.textAlign = "right";
    ROWS.forEach((r, i) => {
      const y = padT + i * rowH + rowH / 2;
      const v = log.totals[r.key] || 0;
      
      // Background box for total
      const totalText = `${v.toFixed(1)}h`;
      ctx.font = "bold 13px ui-sans-serif, system-ui";
      const textWidth = ctx.measureText(totalText).width;
      
      ctx.fillStyle = r.color + "22";
      ctx.fillRect(padL + gridW + 4, y - 10, textWidth + 8, 20);
      
      // Total text
      ctx.fillStyle = "#0f172a";
      ctx.fillText(totalText, padL + gridW + textWidth + 8, y + 4);
    });

    // Draw the duty line with vibrant colored segments and filled areas
    const rowIndex = (s: DutyStatus) => ROWS.findIndex((r) => r.key === s);
    const yFor = (s: DutyStatus) => padT + rowIndex(s) * rowH + rowH / 2;
    const xFor = (h: number) => padL + h * colW;

    if (log.entries.length) {
      // FIRST: Draw filled colored rectangles for each segment
      for (let i = 0; i < log.entries.length; i++) {
        const e = log.entries[i];
        const color = ROWS.find(r => r.key === e.status)?.color || "#0f172a";
        const rowIdx = rowIndex(e.status);
        
        // Draw filled rectangle spanning the time period
        ctx.fillStyle = color + "33"; // 20% opacity
        ctx.fillRect(
          xFor(e.start),
          padT + rowIdx * rowH + 2,
          xFor(e.end) - xFor(e.start),
          rowH - 4
        );
        
        // Draw border around the filled area
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(
          xFor(e.start),
          padT + rowIdx * rowH + 2,
          xFor(e.end) - xFor(e.start),
          rowH - 4
        );
      }
      
      // SECOND: Draw thick colored duty line with shadow
      ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 3;
      
      for (let i = 0; i < log.entries.length; i++) {
        const e = log.entries[i];
        const color = ROWS.find(r => r.key === e.status)?.color || "#0f172a";
        
        // Horizontal segment (duty status line)
        ctx.beginPath();
        ctx.moveTo(xFor(e.start), yFor(e.status));
        ctx.lineTo(xFor(e.end), yFor(e.status));
        ctx.strokeStyle = color;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
        
        // Vertical transition to next status (if not last entry)
        if (i < log.entries.length - 1) {
          const nextEntry = log.entries[i + 1];
          ctx.beginPath();
          ctx.moveTo(xFor(e.end), yFor(e.status));
          ctx.lineTo(xFor(nextEntry.start), yFor(nextEntry.status));
          
          // Use gradient for transition
          const gradient = ctx.createLinearGradient(
            xFor(e.end), yFor(e.status),
            xFor(nextEntry.start), yFor(nextEntry.status)
          );
          gradient.addColorStop(0, color);
          gradient.addColorStop(1, ROWS.find(r => r.key === nextEntry.status)?.color || "#0f172a");
          
          ctx.strokeStyle = gradient;
          ctx.lineWidth = 5;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      }
      
      // Reset shadow
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
      // THIRD: Add white outline for better contrast
      for (let i = 0; i < log.entries.length; i++) {
        const e = log.entries[i];
        
        ctx.beginPath();
        ctx.moveTo(xFor(e.start), yFor(e.status));
        ctx.lineTo(xFor(e.end), yFor(e.status));
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.globalAlpha = 0.4;
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      }
      
      // FOURTH: Redraw colored segments on top (brighter)
      for (let i = 0; i < log.entries.length; i++) {
        const e = log.entries[i];
        const color = ROWS.find(r => r.key === e.status)?.color || "#0f172a";
        
        ctx.beginPath();
        ctx.moveTo(xFor(e.start), yFor(e.status));
        ctx.lineTo(xFor(e.end), yFor(e.status));
        ctx.strokeStyle = color;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
        
        // FIFTH: Add dots at segment endpoints for emphasis
        ctx.beginPath();
        ctx.arc(xFor(e.start), yFor(e.status), 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(xFor(e.end), yFor(e.status), 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Remarks under grid with better styling
    ctx.fillStyle = "#475569";
    ctx.font = "10px ui-sans-serif, system-ui";
    ctx.textAlign = "center";
    log.entries.forEach((e) => {
      if (e.note && e.note.length > 0) {
        const x = xFor((e.start + e.end) / 2);
        const noteText = e.note.slice(0, 15) + (e.note.length > 15 ? "..." : "");
        
        // Background for note
        const textWidth = ctx.measureText(noteText).width;
        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(x - textWidth / 2 - 4, padT + gridH + 8, textWidth + 8, 14);
        
        // Note text
        ctx.fillStyle = "#475569";
        ctx.fillText(noteText, x, padT + gridH + 18);
      }
    });
  }, [log]);

  return (
    <div style={{ 
      border: "2px solid #e2e8f0", 
      borderRadius: 12, 
      padding: 16, 
      background: "#ffffff",
      boxShadow: "0 1px 3px rgba(0,0,0,0.1)"
    }}>
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center", 
        marginBottom: 12,
        paddingBottom: 12,
        borderBottom: "2px solid #e2e8f0"
      }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 16, color: "#0f172a" }}>
            Day {log.dayIndex + 1} · {new Date(log.date).toLocaleDateString('en-US', { 
              weekday: 'short', 
              year: 'numeric', 
              month: 'short', 
              day: 'numeric' 
            })}
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
            {log.miles} miles · {log.remark}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>
              Total Hours
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: "#0f172a" }}>
              {Object.values(log.totals).reduce((a, b) => a + b, 0).toFixed(1)}h
            </div>
          </div>
          <button
            onClick={() => downloadELDLog(log, tripData)}
            style={{
              padding: "10px 16px",
              background: "#2563eb",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              transition: "background 0.2s",
              boxShadow: "0 2px 4px rgba(37, 99, 235, 0.2)"
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = "#1d4ed8"}
            onMouseLeave={(e) => e.currentTarget.style.background = "#2563eb"}
            title="Download official FMCSA-compliant log sheet"
          >
            📄 Download Official Log
          </button>
        </div>
      </div>
      <canvas ref={canvasRef} style={{ width: "100%", height: 260, display: "block" }} />
    </div>
  );
}