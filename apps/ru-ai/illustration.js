const canvas = document.getElementById("signal");
const ctx = canvas.getContext("2d");
const width = 400;
const height = 265;

function drawPath(path, color, lineWidth = 1) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = color;
    ctx.stroke(new Path2D(path));
}

export function drawSignal(mode, service = false) {
    const cat = mode === "cat";
    const bright = cat ? "#ffda8b" : "#cde9a1";
    const muted = cat ? "#a88e5b" : "#8da575";
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const phosphor = ctx.createRadialGradient(200, 130, 10, 200, 130, 240);
    phosphor.addColorStop(0, cat ? "#382b18" : "#223420");
    phosphor.addColorStop(1, "#111913");
    ctx.fillStyle = phosphor;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = cat ? "#eac77e30" : "#c0dca230";
    ctx.lineWidth = .6;
    ctx.beginPath();
    for (let x = 24; x < width; x += 22) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
    }
    for (let y = 20; y < height; y += 22) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
    }
    ctx.stroke();
    drawPath("M23 51 V20 H55 M345 20 H377 V51 M23 210 V241 H55 M345 241 H377 V210", muted, 1.5);

    ctx.save();
    ctx.translate(200, 114);
    ctx.shadowColor = muted;
    ctx.shadowBlur = 8;
    if (service) {
        drawPath("M-64 44 L0 -58 L64 44 Z M0 -24 V12 M0 24 V29", bright, 3);
    } else if (cat) {
        drawPath("M-51 13 Q-57 -6 -50 -28 L-58 -64 Q-55 -73 -28 -53 L-17 -44 Q0 -49 17 -44 L28 -53 Q55 -73 58 -64 L50 -28 Q57 -6 51 13 Q42 39 0 40 Q-42 39 -51 13 Z", bright, 2);
        drawPath("M-40 3 Q-30 -11 -14 -2 Q-22 8 -40 3 Z M14 -2 Q30 -11 40 3 Q22 8 14 -2 Z M-4 10 L0 14 L4 10 Z M0 14 Q0 23 -9 21 M0 14 Q0 23 9 21", bright, 1.6);
        drawPath("M-28 -4 V3 M28 -4 V3 M-38 12 L-67 9 M-36 17 L-67 23 M38 12 L67 9 M36 17 L67 23", muted, 1.1);
    } else {
        drawPath("M-48 14 C-49 -27 -23 -61 1 -61 C29 -61 52 -30 50 0 C49 33 33 48 17 51 M-43 32 C-37 28 -35 18 -35 8 C-36 -20 -20 -50 1 -50 C21 -50 40 -25 39 0 C38 23 28 36 12 43 M-34 44 C-25 37 -23 23 -24 11 C-26 -14 -12 -39 1 -39 C17 -39 29 -20 28 0 C27 23 15 35 -2 38 M-22 49 C-14 43 -11 29 -13 13 C-15 -5 -8 -28 1 -28 C12 -28 19 -14 18 0 C17 18 9 28 -3 30 M-12 50 C-4 44 2 33 -1 13 C-4 -1 -3 -17 3 -17 C8 -17 9 -5 8 1 C7 12 5 17 1 22", bright, 2);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(26, 207);
    for (let x = 26; x < 375; x += 2) {
        const envelope = Math.exp(-Math.pow((x - 201) / 93, 2));
        const amplitude = service ? 24 : cat ? 8 : 15;
        const wave = Math.sin(x * (cat ? .28 : .16)) * Math.cos(x * .051);
        ctx.lineTo(x, 207 + wave * amplitude * envelope);
    }
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = bright;
    ctx.stroke();
    ctx.font = "9px monospace";
    ctx.fillStyle = muted;
    ctx.fillText(service ? "SERVICE LOOP" : cat ? "PURR BAND" : "CONTACT SCAN", 33, 233);
    ctx.fillText(service ? "BYPASS" : "SIMULATED", 307, 233);
}
