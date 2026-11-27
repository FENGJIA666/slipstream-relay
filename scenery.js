/* The circuit is drawn from original geometry and deterministic terrain. */
window.FlightScenery = function FlightScenery(canvas) {
    const ctx = canvas.getContext('2d');
    const skies = [
        ['#122a45', '#547789', '#eeaa8e', '#123750', '#53edda'],
        ['#192740', '#5a7494', '#caa4bd', '#23344d', '#a5ecff'],
        ['#142745', '#4d6b93', '#b6acc8', '#17344b', '#6de4f0'],
        ['#2b2b49', '#8c6e90', '#f9aa87', '#293849', '#79ffcb'],
        ['#122d49', '#45889b', '#e5c79c', '#174050', '#ffe197']
    ];
    const stars = Array.from({length: 123}, (_, i) => [noise(i, 3), noise(i, 11) * .54, noise(i, 63)]);
    let width = 1, height = 1, cache = null, cacheGate = -1;

    function noise(n, seed) {
        const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
        return x - Math.floor(x);
    }

    function polygon(points, fill, stroke) {
        ctx.beginPath();
        points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    function track(x1, y1, x2, y2, color, weight = 1) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = color;
        ctx.lineWidth = weight;
        ctx.stroke();
    }

    function ridge(seed, baseline, amplitude, color, facets, pitch) {
        const points = [];
        for (let i = -1; i <= pitch + 1; i++) {
            const x = i * width / pitch;
            const saddle = .26 + .74 * Math.abs(Math.sin(x / width * 4.1 + seed * .74));
            const y = height * (baseline - amplitude * (.23 + .77 * noise(i, seed)) * saddle);
            points.push([x, y]);
        }
        polygon([...points, [width + 32, height], [-32, height]], color);
        if (!facets) return;
        for (let i = 1; i < points.length - 1; i++) {
            const [x, y] = points[i], [nx, ny] = points[i + 1];
            const down = height * (.05 + .22 * noise(i, seed + 2));
            if (ny > y) {
                polygon([[x, y], [nx, ny], [nx - width * .02, ny + down], [x + width * .007, y + down * .32]], facets);
                if (noise(i, 10) > .55) track(x, y, x + width * .009, y + down * .36, '#91aaaa4b', 1);
            }
        }
    }

    function background(gate) {
        const p = skies[gate], w = width, h = height;
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, p[0]);
        g.addColorStop(.43, p[1]);
        g.addColorStop(.61, p[2]);
        g.addColorStop(.81, p[3]);
        g.addColorStop(1, '#06131f');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        for (const [x, y, lum] of stars) {
            ctx.fillStyle = 'rgba(225,247,255,' + (.12 + .59 * lum) + ')';
            const size = lum > .95 ? 1.5 : .8;
            ctx.fillRect(x * w, y * h, size, size);
        }
        const mx = w * .86, my = h * .20, rad = h * .068,
            glow = ctx.createRadialGradient(mx, my, rad / 3, mx, my, rad * 4);
        glow.addColorStop(0, '#ffdbb755');
        glow.addColorStop(1, '#ffd3c000');
        ctx.fillStyle = glow;
        ctx.fillRect(mx - 4 * rad, my - 4 * rad, rad * 8, rad * 8);
        ctx.beginPath();
        ctx.arc(mx, my, rad, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe6c5';
        ctx.fill();
        ctx.save();
        ctx.clip();
        for (let j = 0; j < 8; j++) {
            ctx.fillStyle = '#a59d9b44';
            ctx.fillRect(mx - rad, my + rad * .13 + j * rad * .18, 2 * rad, .8 + j * .2)
        }
        ctx.restore();
        for (let i = 0; i < 48; i++) {
            const y = (.28 + noise(i, 44) * .31) * h, x = noise(i, 26) * w;
            const length = (.035 + noise(i, 54) * .2) * w;
            const grad = ctx.createLinearGradient(x - length, y, x + length, y);
            grad.addColorStop(0, '#e9c8bd00');
            grad.addColorStop(.55, '#f5c9bb26');
            grad.addColorStop(1, '#f5c9bb00');
            ctx.fillStyle = grad;
            ctx.fillRect(x - length, y, 2 * length, .6 + noise(i, 36) * 3);
        }
        ridge(8 + gate * .45, .65, .13, '#687688', '#b5a2a733', 35);
        ridge(11 + gate * .4, .72, .19, '#435b72', '#ad8f965e', 31);
        ridge(4 + gate * .23, .85, .29, '#304960', '#8596a461', 33);
        ridge(18 + gate * .36, .92, .34, '#1c354a', '#516778a1', 28);
        const fx = w * .78, fy = h * .53;
        for (let i = 1; i <= 4; i++) {
            const y = fy + h * (.13 + i * .056);
            ctx.beginPath();
            ctx.moveTo(fx - (i + 1) * w * .055, y);
            ctx.bezierCurveTo(fx + w * .06, y + h * .032, fx - w * .16, y + h * .05, fx - w * .10, y + h * .11);
            ctx.strokeStyle = 'rgba(216,181,158,' + (.12 - i * .012) + ')';
            ctx.lineWidth = .8 + i * .6;
            ctx.stroke();
        }
        ridge(10 + gate * .2, 1.13, .36, '#112a3b', '#3c56666e', 23);
        for (let i = 0; i < 75; i++) {
            const x = noise(i, 53) * w, y = (.73 + noise(i, 91) * .23) * h;
            if (i % 4 === 0) ctx.fillStyle = '#ffc59499'; else ctx.fillStyle = '#7ed6d759';
            ctx.fillRect(x, y, 1.3 + noise(i, 28) * 2, .8);
        }
    }

    function gateRing(x, y, rx, ry, color, alpha, angle) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.globalAlpha = alpha;
        ctx.scale(rx, ry);
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.strokeStyle = '#102d3b';
        ctx.lineWidth = .13;
        ctx.stroke();
        for (let i = 0; i < 12; i++) {
            const start = Math.PI * 2 * i / 12;
            ctx.beginPath();
            ctx.arc(0, 0, 1, start + .027, start + Math.PI / 6 - .04);
            ctx.strokeStyle = i % 3 === 0 ? '#f6f7bd' : color;
            ctx.lineWidth = i % 3 === 0 ? .06 : .032;
            ctx.stroke();
            if (i % 3 === 0) {
                ctx.beginPath();
                ctx.moveTo(Math.cos(start) * .88, Math.sin(start) * .88);
                ctx.lineTo(Math.cos(start) * 1.15, Math.sin(start) * 1.15);
                ctx.lineWidth = .035;
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    function craft(x, y, size, bank, boost) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(bank);
        ctx.scale(size, size);
        const jet = ctx.createLinearGradient(-166, 0, -20, 0);
        jet.addColorStop(0, '#5afbda00');
        jet.addColorStop(.73, '#55ffe3aa');
        jet.addColorStop(1, '#e8fff2');
        const trail = boost * 37;
        polygon([[-36, -3], [-167 - trail, 9], [-44, 4]], jet);
        polygon([[-38, 8], [-134 - trail, 21], [-35, 17]], jet);
        polygon([[-40, -2], [-94 - trail, 3], [-37, 1]], '#e7fff6');
        // Each folded panel shares its edge with the adjacent wing surface.
        polygon([[62, -10], [15, 1], [-40, 43], [-27, 9], [-58, 8], [-39, -4], [-55, -29], [-5, -14]], '#061925', '#90e6e3');
        polygon([[62, -10], [6, -7], [-39, -4], [-53, -28], [-8, -15]], '#a8d0d5');
        polygon([[-53, -28], [-24, -17], [-6, -9], [-34, -9]], '#387481');
        polygon([[57, -9], [5, 2], [-39, 42], [-19, 10]], '#c7dede');
        polygon([[5, 2], [-19, 10], [-39, 42], [-27, 20]], '#4595a5');
        polygon([[35, -7], [1, 3], [-35, 11], [-46, 4], [-31, -2]], '#e4f2ec');
        polygon([[-33, -1], [-49, -17], [-52, -17], [-42, 2]], '#67e6d0');
        polygon([[35, -8], [9, -8], [-6, -2], [11, -3]], '#213d50');
        polygon([[17, -7], [8, -7], [1, -4], [9, -5]], '#7ef0db');
        polygon([[-32, 7], [-49, 12], [-36, 14], [-17, 9]], '#294e61');
        track(-22, 16, -33, 33, '#7bffe2', 2);
        track(-42, -19, -27, -13, '#f9c97b', 2);
        ctx.restore();
    }

    function resize() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
        if (canvas.width !== Math.round(rect.width * ratio) || canvas.height !== Math.round(rect.height * ratio)) {
            width = rect.width;
            height = rect.height;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            cache = null;
        }
    }

    return function draw(time, model) {
        resize();
        const w = width, h = height, gate = model.gate || 0;
        if (!cache || cacheGate !== gate) {
            background(gate);
            cache = document.createElement('canvas');
            cache.width = canvas.width;
            cache.height = canvas.height;
            cache.getContext('2d').drawImage(canvas, 0, 0);
            cacheGate = gate;
        } else ctx.drawImage(cache, 0, 0, w, h);
        const t = model.still ? 0 : time / 1000;
        const surge = model.boost || 0;
        const fx = .784 * w, fy = h * (.466 + Math.sin(t * .34) * .006);
        const near = 1 + surge * .40;
        gateRing(fx + w * .024, fy - h * .007, h * .024, h * .046, skies[gate][4], .63, -.12);
        gateRing(fx + w * .012, fy + h * .006, h * .053, h * .093, skies[gate][4], .78, -.12);
        gateRing(fx - w * .007, fy + h * .012, h * .116 * near, h * .20 * near, skies[gate][4], .99, -.13 + Math.sin(t * .4) * .014);
        // A broken contrail bends into the next beacon.
        ctx.save();
        ctx.setLineDash([5, 9]);
        ctx.lineDashOffset = -t * 12;
        ctx.strokeStyle = '#a6f6e88a';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(w * .43, h * .87);
        ctx.bezierCurveTo(w * .54, h * .71, w * .62, h * .55, fx, fy);
        ctx.stroke();
        ctx.restore();
        const px = w * (.635 + Math.sin(t * .42) * .008) + surge * w * .025;
        const py = h * (.663 + Math.sin(t * .83) * .014) - surge * h * .061;
        craft(px, py, Math.min(h / 197, w / 510), -.10 + Math.sin(t * .8) * .021, surge);
        if (surge > .03) {
            for (let i = 0; i < 21; i++) {
                const a = noise(i, 35) * Math.PI * 2, r = (1 - surge) * h * .32 + h * .08;
                const x = fx + Math.cos(a) * r, y = fy + Math.sin(a) * r * .75;
                track(x, y, x + Math.cos(a) * h * .024, y + Math.sin(a) * h * .019, 'rgba(159,255,215,' + surge * .84 + ')', 1.4);
            }
        }
    };
};
