(function () {
    'use strict';

    const prefersReducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    const lowHardware = Boolean(
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
        (navigator.deviceMemory && navigator.deviceMemory <= 2)
    );

    const TARGET_FPS = prefersReducedMotion ? 1 : (lowHardware ? 30 : 55);
    const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

    const CONTINENT_POLYGONS = [
        [[70, -162], [71, -135], [64, -110], [60, -82], [53, -60], [45, -64], [35, -76], [25, -80], [27, -83], [29, -94], [20, -97], [15, -85], [9, -79], [16, -94], [21, -105], [32, -117], [48, -125], [60, -144]],
        [[82, -42], [77, -20], [66, -36], [60, -45], [68, -54], [77, -66]],
        [[11, -74], [9, -61], [-2, -48], [-6, -35], [-18, -39], [-34, -54], [-53, -68], [-46, -75], [-24, -71], [-5, -81], [4, -77]],
        [[69, 18], [65, 30], [58, 28], [54, 18], [50, 26], [44, 28], [39, 23], [38, 16], [43, 12], [43, 4], [36, -6], [43, -9], [48, -4], [54, 8], [61, 5]],
        [[35, -6], [36, 10], [32, 22], [31, 32], [20, 38], [12, 44], [11, 51], [-2, 41], [-15, 40], [-26, 33], [-34, 20], [-28, 16], [-15, 12], [-4, 11], [5, -4], [14, -17], [26, -15]],
        [[68, 42], [73, 75], [75, 112], [68, 162], [60, 164], [52, 142], [42, 132], [35, 129], [38, 120], [30, 122], [22, 114], [10, 106], [14, 98], [22, 91], [21, 87], [9, 77], [23, 68], [25, 57], [30, 48], [21, 40], [14, 44], [28, 35], [36, 36], [41, 29], [46, 39], [57, 38]],
        [[-12, 131], [-15, 142], [-25, 153], [-37, 150], [-38, 141], [-34, 135], [-34, 115], [-21, 114], [-15, 125]]
    ];
    function pointInPoly(lat, lon, poly) {
        let inside = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const yi = poly[i][0], xi = poly[i][1];
            const yj = poly[j][0], xj = poly[j][1];
            const intersect = ((yi > lat) !== (yj > lat)) &&
                (lon < ((xj - xi) * (lat - yi)) / ((yj - yi) || 1e-6) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    const CONTINENT_SHAPES = CONTINENT_POLYGONS.map(function (poly) {
        return poly.map(function (pt) {
            return {
                latRad: (pt[0] * Math.PI) / 180,
                lonRad: (pt[1] * Math.PI) / 180
            };
        });
    });

    const LAND_DOTS = [];
    const step = lowHardware ? 5.5 : 3.6;
    for (let lat = -60; lat <= 78; lat += step) {
        for (let lon = -175; lon <= 178; lon += step) {
            for (let p = 0; p < CONTINENT_POLYGONS.length; p++) {
                if (pointInPoly(lat, lon, CONTINENT_POLYGONS[p])) {
                    LAND_DOTS.push({
                        latRad: (lat * Math.PI) / 180,
                        lonRad: (lon * Math.PI) / 180
                    });
                    break;
                }
            }
        }
    }

    const NETWORK_NODES = [
        { lat: 40, lon: -74, gold: true },
        { lat: 51, lon: 0, gold: false },
        { lat: 25, lon: 55, gold: true },
        { lat: 35, lon: 139, gold: false },
        { lat: 1, lon: 103, gold: true },
        { lat: -23, lon: -46, gold: false },
        { lat: 30, lon: 31, gold: false },
        { lat: -33, lon: 151, gold: true },
        { lat: 37, lon: -122, gold: false },
        { lat: 55, lon: 37, gold: true }
    ].map(function (n) {
        return {
            latRad: (n.lat * Math.PI) / 180,
            lonRad: (n.lon * Math.PI) / 180,
            gold: n.gold
        };
    });

    const NODE_LINKS = [
        [0, 1, 0.0],
        [1, 2, 1.3],
        [2, 4, 2.4],
        [4, 3, 3.8],
        [0, 5, 1.9],
        [1, 6, 4.5],
        [8, 0, 2.9],
        [3, 7, 5.1],
        [6, 2, 0.7]
    ];
    const WRAP_RINGS = [
        { tiltX: 0.38, tiltZ: -0.22, radiusMult: 1.07, speed: 0.58, gold: true, phase: 0.2 },
        { tiltX: -0.30, tiltZ: 0.25, radiusMult: 1.11, speed: -0.48, gold: false, phase: 1.7 },
        { tiltX: 0.16, tiltZ: 0.12, radiusMult: 1.04, speed: 0.66, gold: true, phase: 3.4 },
        { tiltX: -0.48, tiltZ: -0.15, radiusMult: 1.15, speed: -0.42, gold: false, phase: 4.9 }
    ];

    const GLOBE_LIGHTNING_ARCS = [
        { sx: 0.455, sy: 0.465, ex: 0.76, ey: 0.40, gold: true, seed: 11, disp: 20, fork: true },
        { sx: 0.455, sy: 0.465, ex: 0.66, ey: 0.66, gold: true, seed: 23, disp: 22, fork: true },
        { sx: 0.455, sy: 0.465, ex: 0.23, ey: 0.62, gold: true, seed: 37, disp: 18, fork: true },
        { sx: 0.50, sy: 0.28, ex: 0.78, ey: 0.52, gold: false, seed: 41, disp: 18, fork: true },
        { sx: 0.26, sy: 0.45, ex: 0.15, ey: 0.58, gold: true, seed: 53, disp: 14, fork: false },
        { sx: 0.75, sy: 0.46, ex: 0.87, ey: 0.56, gold: false, seed: 67, disp: 15, fork: false }
    ];

    const PEDESTAL_LIGHTNING_ROOTS = [
        { sx: 0.37, sy: 0.68, ex: 0.10, ey: 0.88, gold: true, seed: 101, disp: 20 },
        { sx: 0.41, sy: 0.70, ex: 0.26, ey: 0.94, gold: false, seed: 113, disp: 18 },
        { sx: 0.46, sy: 0.71, ex: 0.35, ey: 0.84, gold: true, seed: 127, disp: 14 },
        { sx: 0.54, sy: 0.71, ex: 0.65, ey: 0.84, gold: false, seed: 139, disp: 14 },
        { sx: 0.59, sy: 0.70, ex: 0.77, ey: 0.95, gold: true, seed: 149, disp: 19 },
        { sx: 0.63, sy: 0.68, ex: 0.92, ey: 0.88, gold: false, seed: 163, disp: 20 }
    ];

    const PARTICLE_COUNT = prefersReducedMotion ? 0 : (lowHardware ? 10 : 18);
    const PARTICLES = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        PARTICLES.push({
            angle: (i / Math.max(1, PARTICLE_COUNT)) * Math.PI * 2,
            orbitRx: 0.96 + (i % 4) * 0.08,
            orbitRy: 0.34 + (i % 4) * 0.07,
            tilt: ((i % 3) - 1) * 0.28,
            speed: (0.28 + (i % 5) * 0.06) * (i % 2 === 0 ? 1 : -1),
            size: 0.95 + (i % 3) * 0.35,
            gold: i % 2 === 0,
            phase: i * 0.8
        });
    }

    const AXIAL_TILT = (20 * Math.PI) / 180;
    const COS_TILT = Math.cos(AXIAL_TILT);
    const SIN_TILT = Math.sin(AXIAL_TILT);

    function pseudoRand(seed) {
        const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
        return x - Math.floor(x);
    }

    function buildLightningPoints(x1, y1, x2, y2, seed, displace, depth) {
        if (depth <= 0) {
            return [{ x: x1, y: y1 }, { x: x2, y: y2 }];
        }
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const jitter = (pseudoRand(seed + depth * 31) - 0.5) * 2 * displace;
        const mx = (x1 + x2) * 0.5 + nx * jitter;
        const my = (y1 + y2) * 0.5 + ny * jitter;

        const left = buildLightningPoints(x1, y1, mx, my, seed + 17, displace * 0.54, depth - 1);
        const right = buildLightningPoints(mx, my, x2, y2, seed + 43, displace * 0.54, depth - 1);
        return left.concat(right.slice(1));
    }

    function drawLightningPolyline(ctx, pts, gold, alpha, coreWidth, glowWidth, travelT) {
        if (!pts || pts.length < 2 || alpha <= 0.01) return;
        const outerColor = gold ? 'rgba(255, 200, 62, ' : 'rgba(56, 208, 255, ';
        const coreColor = gold ? 'rgba(255, 246, 198, ' : 'rgba(218, 250, 255, ';

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
        }

        ctx.strokeStyle = outerColor + (alpha * 0.42).toFixed(3) + ')';
        ctx.lineWidth = glowWidth;
        ctx.stroke();

        ctx.strokeStyle = coreColor + alpha.toFixed(3) + ')';
        ctx.lineWidth = coreWidth;
        ctx.stroke();

        if (!prefersReducedMotion && travelT !== null) {
            const idxF = Math.max(0, Math.min(pts.length - 1.001, travelT * (pts.length - 1)));
            const i0 = Math.floor(idxF);
            const frac = idxF - i0;
            const px = pts[i0].x + (pts[i0 + 1].x - pts[i0].x) * frac;
            const py = pts[i0].y + (pts[i0 + 1].y - pts[i0].y) * frac;

            const pulseGlow = ctx.createRadialGradient(px, py, 0.4, px, py, 6.5);
            pulseGlow.addColorStop(0, coreColor + Math.min(0.95, alpha * 1.15).toFixed(2) + ')');
            pulseGlow.addColorStop(1, outerColor + '0)');
            ctx.fillStyle = pulseGlow;
            ctx.beginPath();
            ctx.arc(px, py, 6.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function projectSpherePoint(latRad, lonRad, rotY, radius, cx, cy) {
        const cosLat = Math.cos(latRad);
        const sinLat = Math.sin(latRad);
        const lon = lonRad + rotY;
        const x0 = radius * cosLat * Math.sin(lon);
        const y0 = -radius * sinLat;
        const z0 = radius * cosLat * Math.cos(lon);

        const y1 = y0 * COS_TILT - z0 * SIN_TILT;
        const z1 = y0 * SIN_TILT + z0 * COS_TILT;

        return {
            x: cx + x0,
            y: cy + y1,
            z: z1,
            depth: z1 / radius
        };
    }

    function drawLuminousContinents(ctx, rotY, radius, cx, cy, blend) {
        if (blend <= 0.02) return;
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        for (let c = 0; c < CONTINENT_SHAPES.length; c++) {
            const shape = CONTINENT_SHAPES[c];
            const projected = [];
            let frontCount = 0;

            for (let i = 0; i < shape.length; i++) {
                const p = projectSpherePoint(shape[i].latRad, shape[i].lonRad, rotY, radius * 0.992, cx, cy);
                if (p.z > 0) {
                    frontCount++;
                    projected.push(p);
                } else {
                    const len2d = Math.hypot(p.x - cx, p.y - cy) || 1;
                    projected.push({
                        x: cx + ((p.x - cx) / len2d) * radius * 0.992,
                        y: cy + ((p.y - cy) / len2d) * radius * 0.992,
                        z: 0,
                        depth: 0
                    });
                }
            }

            if (frontCount < 2) continue;

            ctx.beginPath();
            ctx.moveTo(projected[0].x, projected[0].y);
            for (let i = 1; i < projected.length; i++) {
                ctx.lineTo(projected[i].x, projected[i].y);
            }
            ctx.closePath();

            const visibility = Math.min(1, frontCount / Math.max(3, shape.length * 0.55));
            ctx.fillStyle = 'rgba(72, 212, 255, ' + (0.28 * visibility * blend).toFixed(3) + ')';
            ctx.fill();

            ctx.strokeStyle = 'rgba(186, 246, 255, ' + (0.76 * visibility * blend).toFixed(3) + ')';
            ctx.lineWidth = 1.45;
            ctx.stroke();
        }
        ctx.restore();
    }
    function projectWrapRingPoint(theta, ring, cx, cy, radius) {
        const r = radius * ring.radiusMult;
        const x0 = r * Math.cos(theta);
        const z0 = r * Math.sin(theta);
        const y0 = Math.sin(theta * 2 + ring.phase) * (radius * 0.045);

        const cosX = Math.cos(ring.tiltX);
        const sinX = Math.sin(ring.tiltX);
        const y1 = y0 * cosX - z0 * sinX;
        const z1 = y0 * sinX + z0 * cosX;

        const cosZ = Math.cos(ring.tiltZ);
        const sinZ = Math.sin(ring.tiltZ);
        const x2 = x0 * cosZ - y1 * sinZ;
        const y2 = x0 * sinZ + y1 * cosZ;

        return { x: cx + x2, y: cy + y2, z: z1 };
    }

    function drawWrapRingPass(ctx, ring, cx, cy, radius, timeSec, blend, frontPass) {
        if (blend <= 0.02) return;
        const segments = 64;
        const baseAlpha = blend * (ring.gold ? 0.62 : 0.56);
        const glowColor = ring.gold ? 'rgba(255, 208, 76, ' : 'rgba(62, 218, 255, ';
        const coreColor = ring.gold ? 'rgba(255, 246, 198, ' : 'rgba(216, 250, 255, ';

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let pass = 0; pass < 2; pass++) {
            ctx.beginPath();
            let drawing = false;
            for (let s = 0; s <= segments; s++) {
                const theta = (s / segments) * Math.PI * 2;
                const pt = projectWrapRingPoint(theta, ring, cx, cy, radius);
                const isSide = frontPass ? (pt.z >= 0) : (pt.z < 0);
                if (isSide) {
                    if (!drawing) {
                        ctx.moveTo(pt.x, pt.y);
                        drawing = true;
                    } else {
                        ctx.lineTo(pt.x, pt.y);
                    }
                } else {
                    drawing = false;
                }
            }

            if (pass === 0) {
                ctx.strokeStyle = glowColor + (baseAlpha * (frontPass ? 0.36 : 0.14)).toFixed(3) + ')';
                ctx.lineWidth = frontPass ? 3.8 : 2.2;
            } else {
                ctx.strokeStyle = coreColor + (baseAlpha * (frontPass ? 0.92 : 0.36)).toFixed(3) + ')';
                ctx.lineWidth = frontPass ? 1.15 : 0.75;
            }
            ctx.stroke();
        }

        if (!prefersReducedMotion && blend > 0.12) {
            for (let k = 0; k < 2; k++) {
                const sparkTheta = (timeSec * ring.speed + ring.phase + k * Math.PI) % (Math.PI * 2);
                const sp = projectWrapRingPoint(sparkTheta, ring, cx, cy, radius);
                const onSide = frontPass ? (sp.z >= 0) : (sp.z < 0);
                if (onSide) {
                    const sparkAlpha = blend * (frontPass ? 0.92 : 0.42);
                    ctx.fillStyle = coreColor + sparkAlpha.toFixed(2) + ')';
                    ctx.beginPath();
                    ctx.arc(sp.x, sp.y, frontPass ? 1.85 : 1.15, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
        ctx.restore();
    }
    function isHomeStageVisible() {
        if (document.hidden) return false;
        const homeTab = document.getElementById('homeTab');
        return Boolean(homeTab && (homeTab.classList.contains('active') || homeTab.offsetParent !== null));
    }

    function isMiningLive() {
        const stage = document.getElementById('miningStageWrapper');
        return Boolean(
            document.body.classList.contains('mining-active') ||
            (stage && stage.classList.contains('mining-active'))
        );
    }

    function initMetaverseCanvas() {
        const canvas = document.getElementById('orxMetaverseCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const floorCanvas = document.getElementById('orxFloorReflectionCanvas');
        const floorCtx = floorCanvas ? floorCanvas.getContext('2d') : null;

        let width = 0;
        let height = 0;
        let dpr = 1;
        let fWidth = 0;
        let fHeight = 0;

        function resize() {
            const rect = canvas.getBoundingClientRect();
            dpr = Math.min(window.devicePixelRatio || 1, lowHardware ? 1.5 : 2);
            const nextW = rect.width || canvas.clientWidth || (canvas.parentElement && canvas.parentElement.clientWidth) || 0;
            const nextH = rect.height || canvas.clientHeight || (canvas.parentElement && canvas.parentElement.clientHeight) || 0;
            if (nextW > 0 && nextH > 0 && (nextW !== width || nextH !== height)) {
                width = nextW;
                height = nextH;
                canvas.width = Math.round(width * dpr);
                canvas.height = Math.round(height * dpr);
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            }
            if (floorCanvas && floorCtx) {
                const fRect = floorCanvas.getBoundingClientRect();
                const nextFW = fRect.width || floorCanvas.clientWidth || 0;
                const nextFH = fRect.height || floorCanvas.clientHeight || 0;
                if (nextFW > 0 && nextFH > 0 && (nextFW !== fWidth || nextFH !== fHeight)) {
                    fWidth = nextFW;
                    fHeight = nextFH;
                    floorCanvas.width = Math.round(fWidth * dpr);
                    floorCanvas.height = Math.round(fHeight * dpr);
                    floorCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                }
            }
        }

        resize();
        requestAnimationFrame(resize);
        window.addEventListener('resize', resize, { passive: true });
        window.addEventListener('orientationchange', resize, { passive: true });
        document.addEventListener('visibilitychange', function () {
            if (!document.hidden) resize();
        });
        if (typeof ResizeObserver === 'function') {
            const ro = new ResizeObserver(resize);
            ro.observe(canvas);
            if (floorCanvas) ro.observe(floorCanvas);
        }
        let rotY = 0.65;
        let liveBlend = isMiningLive() ? 1.0 : 0.0;
        let lastFrameMs = 0;
        let lastTickMs = performance.now();
        let staticRendered = false;

        // Royal black-and-gold marble floor tiles, golden veins & mirrored reflections
        function renderFloorReflection(timeSec, blend) {
            if (!floorCtx || !fWidth || !fHeight) return;
            floorCtx.clearRect(0, 0, fWidth, fHeight);
            if (blend <= 0.02) return;

            const cx = fWidth * 0.5;
            const pulse = prefersReducedMotion ? 0.85 : (0.78 + 0.22 * Math.sin(timeSec * 1.4));
            const horizonY = -fHeight * 0.28;

            // Perspective royal marble tile joints radiating cleanly downward from pedestal
            floorCtx.save();
            floorCtx.lineWidth = 1;
            const tileAngles = [-0.46, -0.28, -0.12, 0.12, 0.28, 0.46];
            for (let t = 0; t < tileAngles.length; t++) {
                const topX = cx + fWidth * tileAngles[t] * 0.65;
                const botX = cx + fWidth * tileAngles[t] * 1.45;
                const jGrad = floorCtx.createLinearGradient(topX, fHeight * 0.12, botX, fHeight * 0.88);
                jGrad.addColorStop(0, 'rgba(245, 195, 66, ' + (0.24 * blend).toFixed(3) + ')');
                jGrad.addColorStop(0.55, 'rgba(245, 195, 66, ' + (0.12 * blend).toFixed(3) + ')');
                jGrad.addColorStop(1, 'rgba(2, 5, 13, 0)');
                floorCtx.strokeStyle = jGrad;
                floorCtx.beginPath();
                floorCtx.moveTo(topX, Math.max(0, horizonY + fHeight * 0.40));
                floorCtx.lineTo(botX, fHeight * 0.90);
                floorCtx.stroke();
            }

            // Two subtle horizontal marble slab rows under pedestal
            const rowYs = [fHeight * 0.28, fHeight * 0.50];
            for (let r = 0; r < rowYs.length; r++) {
                const ry = rowYs[r];
                const hGrad = floorCtx.createLinearGradient(cx - fWidth * 0.45, ry, cx + fWidth * 0.45, ry);
                hGrad.addColorStop(0, 'rgba(245, 195, 66, 0)');
                hGrad.addColorStop(0.28, 'rgba(245, 195, 66, ' + (0.18 * blend * (r === 0 ? 1 : 0.7)).toFixed(3) + ')');
                hGrad.addColorStop(0.5, 'rgba(255, 224, 130, ' + (0.26 * blend * (r === 0 ? 1 : 0.7)).toFixed(3) + ')');
                hGrad.addColorStop(0.72, 'rgba(245, 195, 66, ' + (0.18 * blend * (r === 0 ? 1 : 0.7)).toFixed(3) + ')');
                hGrad.addColorStop(1, 'rgba(245, 195, 66, 0)');
                floorCtx.strokeStyle = hGrad;
                floorCtx.beginPath();
                floorCtx.moveTo(cx - fWidth * 0.46, ry);
                floorCtx.lineTo(cx + fWidth * 0.46, ry);
                floorCtx.stroke();
            }
            floorCtx.restore();

            // Mirrored cyan holographic Earth + warm 24k gold coin floor reflection beneath center pedestal
            const globeRef = floorCtx.createRadialGradient(cx, fHeight * 0.30, 8, cx, fHeight * 0.36, fWidth * 0.34);
            globeRef.addColorStop(0, 'rgba(56, 204, 255, ' + (0.22 * blend * pulse).toFixed(3) + ')');
            globeRef.addColorStop(0.45, 'rgba(245, 195, 66, ' + (0.16 * blend * pulse).toFixed(3) + ')');
            globeRef.addColorStop(1, 'rgba(2, 5, 13, 0)');
            floorCtx.fillStyle = globeRef;
            floorCtx.beginPath();
            floorCtx.ellipse(cx, fHeight * 0.32, fWidth * 0.34, fHeight * 0.24, 0, 0, Math.PI * 2);
            floorCtx.fill();

            const coinRef = floorCtx.createRadialGradient(cx - fWidth * 0.08, fHeight * 0.26, 4, cx - fWidth * 0.08, fHeight * 0.28, fWidth * 0.16);
            coinRef.addColorStop(0, 'rgba(255, 224, 112, ' + (0.24 * blend * pulse).toFixed(3) + ')');
            coinRef.addColorStop(1, 'rgba(245, 184, 46, 0)');
            floorCtx.fillStyle = coinRef;
            floorCtx.beginPath();
            floorCtx.ellipse(cx - fWidth * 0.08, fHeight * 0.27, fWidth * 0.16, fHeight * 0.12, 0, 0, Math.PI * 2);
            floorCtx.fill();

            // Soft mirrored pillar reflection streaks along dark marble floor tiles
            const pillarOffsets = [-0.39, -0.27, 0.27, 0.39];
            for (let i = 0; i < pillarOffsets.length; i++) {
                const px = cx + fWidth * pillarOffsets[i];
                const isOuter = Math.abs(pillarOffsets[i]) > 0.32;
                const pGrad = floorCtx.createLinearGradient(px, 0, px, fHeight * 0.85);
                pGrad.addColorStop(0, isOuter
                    ? 'rgba(255, 206, 76, ' + (0.26 * blend * pulse).toFixed(3) + ')'
                    : 'rgba(56, 204, 255, ' + (0.19 * blend * pulse).toFixed(3) + ')');
                pGrad.addColorStop(0.55, 'rgba(245, 184, 46, ' + (0.08 * blend).toFixed(3) + ')');
                pGrad.addColorStop(1, 'rgba(2, 5, 13, 0)');
                floorCtx.fillStyle = pGrad;
                floorCtx.fillRect(px - (isOuter ? 15 : 11), 0, isOuter ? 30 : 22, fHeight * 0.85);
            }
        }
        function renderFrame(nowMs) {
            requestAnimationFrame(renderFrame);

            if (!isHomeStageVisible()) {
                lastTickMs = nowMs;
                return;
            }
            if (prefersReducedMotion && staticRendered && liveBlend === (isMiningLive() ? 1 : 0)) {
                return;
            }
            if (!prefersReducedMotion && (nowMs - lastFrameMs) < FRAME_INTERVAL_MS) {
                return;
            }
            lastFrameMs = nowMs;

            if (!width || !height) resize();
            if (!width || !height) return;

            const dt = Math.min(0.1, (nowMs - lastTickMs) / 1000);
            lastTickMs = nowMs;

            const live = isMiningLive();
            if (live) {
                liveBlend = Math.min(1.0, liveBlend + dt * 1.35);
            } else {
                liveBlend = Math.max(0.0, liveBlend - dt * 1.45);
            }

            // Earth spins smoothly ONLY when mining is LIVE; halts cleanly when OFF
            if (!prefersReducedMotion && liveBlend > 0.005) {
                rotY += dt * 1.15 * liveBlend;
            }

            ctx.clearRect(0, 0, width, height);

            // Exact landmarks aligned to mining-stage.png (864x1152 / 3:4)
            const cx = width * 0.502;
            const cy = height * 0.490;
            const radius = width * 0.288;
            const timeSec = nowMs * 0.001;

            const coinCx = width * 0.382;
            const coinCy = height * 0.380;
            const coinRx = width * 0.152;
            const coinRy = width * 0.148;
            const coinRot = -0.08;

            // If totally OFF, keep canvas empty & silent over the darkened temple image
            if (liveBlend <= 0.015) {
                renderFloorReflection(timeSec, 0);
                staticRendered = true;
                return;
            }

            // 1. Back half of 3D orbital energy veins
            for (let r = 0; r < WRAP_RINGS.length; r++) {
                drawWrapRingPass(ctx, WRAP_RINGS[r], cx, cy, radius, timeSec, liveBlend, false);
            }

            // 2. Subtle outer golden sunburst rays behind ORX coin & Earth
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            const sunPulse = prefersReducedMotion ? 0.85 : (0.78 + 0.22 * Math.sin(timeSec * 1.35));
            const rearGlow = ctx.createRadialGradient(coinCx + coinRx * 0.22, coinCy + coinRy * 0.22, coinRx * 0.72, coinCx + coinRx * 0.22, coinCy + coinRy * 0.22, coinRx * 1.85);
            rearGlow.addColorStop(0, 'rgba(255, 212, 88, ' + (0.26 * sunPulse * liveBlend).toFixed(3) + ')');
            rearGlow.addColorStop(0.55, 'rgba(245, 178, 36, ' + (0.12 * sunPulse * liveBlend).toFixed(3) + ')');
            rearGlow.addColorStop(1, 'rgba(245, 178, 36, 0)');
            ctx.fillStyle = rearGlow;
            ctx.beginPath();
            ctx.arc(coinCx + coinRx * 0.22, coinCy + coinRy * 0.22, coinRx * 1.85, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // 3. Rotating Cyber Earth Core, Luminous Continents & Grid
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.clip();

            // Mask static background globe core with deep cosmic navy so rotating continents shine cleanly
            const coreShade = ctx.createRadialGradient(cx - radius * 0.18, cy - radius * 0.18, radius * 0.08, cx, cy, radius);
            coreShade.addColorStop(0, 'rgba(10, 42, 86, ' + (0.82 * liveBlend).toFixed(3) + ')');
            coreShade.addColorStop(0.65, 'rgba(5, 22, 52, ' + (0.88 * liveBlend).toFixed(3) + ')');
            coreShade.addColorStop(1, 'rgba(2, 10, 26, ' + (0.94 * liveBlend).toFixed(3) + ')');
            ctx.fillStyle = coreShade;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fill();

            // Luminous rotating 3D continent maps
            drawLuminousContinents(ctx, rotY, radius, cx, cy, liveBlend);
            ctx.lineWidth = 1.05;
            const gridAlpha = 0.44 * liveBlend;
            for (let m = 0; m < 12; m++) {
                const lon = (m / 12) * Math.PI * 2;
                ctx.beginPath();
                let started = false;
                for (let lat = -84; lat <= 84; lat += 10) {
                    const pt = projectSpherePoint((lat * Math.PI) / 180, lon, rotY, radius, cx, cy);
                    if (pt.z >= -radius * 0.05) {
                        if (!started) {
                            ctx.moveTo(pt.x, pt.y);
                            started = true;
                        } else {
                            ctx.lineTo(pt.x, pt.y);
                        }
                    } else {
                        started = false;
                    }
                }
                ctx.strokeStyle = 'rgba(116, 236, 255, ' + gridAlpha.toFixed(3) + ')';
                ctx.stroke();
            }

            for (let lat = -60; lat <= 60; lat += 30) {
                const latRad = (lat * Math.PI) / 180;
                ctx.beginPath();
                let started = false;
                for (let deg = 0; deg <= 360; deg += 12) {
                    const pt = projectSpherePoint(latRad, (deg * Math.PI) / 180, rotY, radius, cx, cy);
                    if (pt.z >= -radius * 0.05) {
                        if (!started) {
                            ctx.moveTo(pt.x, pt.y);
                            started = true;
                        } else {
                            ctx.lineTo(pt.x, pt.y);
                        }
                    } else {
                        started = false;
                    }
                }
                ctx.strokeStyle = lat === 0
                    ? 'rgba(255, 220, 108, ' + (0.50 * liveBlend).toFixed(3) + ')'
                    : 'rgba(116, 236, 255, ' + (gridAlpha * 0.90).toFixed(3) + ')';
                ctx.stroke();
            }

            // Razor-crisp rotating holographic land dots
            for (let i = 0; i < LAND_DOTS.length; i++) {
                const d = LAND_DOTS[i];
                const pt = projectSpherePoint(d.latRad, d.lonRad, rotY, radius * 0.992, cx, cy);
                if (pt.z > 0) {
                    const alpha = Math.min(0.92, (0.32 + pt.depth * 0.65)) * liveBlend;
                    ctx.fillStyle = 'rgba(196, 248, 255, ' + alpha.toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, 1.1 + pt.depth * 0.55, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Global cyber links & pulsing network nodes
            const projNodes = NETWORK_NODES.map(function (n) {
                return {
                    pt: projectSpherePoint(n.latRad, n.lonRad, rotY, radius * 1.005, cx, cy),
                    gold: n.gold
                };
            });

            for (let l = 0; l < NODE_LINKS.length; l++) {
                const link = NODE_LINKS[l];
                const a = projNodes[link[0]].pt;
                const b = projNodes[link[1]].pt;
                if (a.z > -radius * 0.12 && b.z > -radius * 0.12) {
                    const mx = (a.x + b.x) * 0.5;
                    const my = (a.y + b.y) * 0.5;
                    const lift = radius * 0.16;
                    const cpx = mx + ((mx - cx) / Math.max(1, radius)) * lift;
                    const cpy = my + ((my - cy) / Math.max(1, radius)) * lift;

                    const arcAlpha = Math.max(0.08, Math.min(0.52, ((a.depth + b.depth) * 0.5 + 0.35) * 0.48)) * liveBlend;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
                    ctx.strokeStyle = l % 2 === 0
                        ? 'rgba(92, 224, 255, ' + arcAlpha.toFixed(3) + ')'
                        : 'rgba(255, 214, 92, ' + (arcAlpha * 0.95).toFixed(3) + ')';
                    ctx.lineWidth = 1.1;
                    ctx.stroke();

                    if (!prefersReducedMotion) {
                        const t = (timeSec * 0.46 + link[2]) % 1;
                        const inv = 1 - t;
                        const px = inv * inv * a.x + 2 * inv * t * cpx + t * t * b.x;
                        const py = inv * inv * a.y + 2 * inv * t * cpy + t * t * b.y;
                        ctx.fillStyle = l % 2 === 0
                            ? 'rgba(216, 248, 255, ' + (0.95 * liveBlend).toFixed(2) + ')'
                            : 'rgba(255, 240, 174, ' + (0.95 * liveBlend).toFixed(2) + ')';
                        ctx.beginPath();
                        ctx.arc(px, py, 1.65, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
            for (let n = 0; n < projNodes.length; n++) {
                const node = projNodes[n];
                if (node.pt.z > 0) {
                    const pulse = prefersReducedMotion ? 0.8 : (0.55 + 0.45 * Math.sin(timeSec * 2.1 + n));
                    const alpha = Math.min(0.95, (0.30 + node.pt.depth * 0.68) * pulse) * liveBlend;
                    ctx.fillStyle = node.gold
                        ? 'rgba(255, 228, 130, ' + alpha.toFixed(3) + ')'
                        : 'rgba(156, 242, 255, ' + alpha.toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(node.pt.x, node.pt.y, 1.9 + pulse * 0.65, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.restore();

            // Crisp cyan outer rim glow on Earth sphere
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(126, 238, 255, ' + (0.48 * liveBlend).toFixed(3) + ')';
            ctx.lineWidth = 1.45;
            ctx.stroke();

            // Strictly carve rotating globe layer BEHIND the sculpted golden ORX coin so the coin face stays 100% razor sharp!
            ctx.save();
            ctx.translate(coinCx, coinCy);
            ctx.rotate(coinRot);
            ctx.scale(1, coinRy / Math.max(1, coinRx));
            const carveGrad = ctx.createRadialGradient(0, 0, coinRx * 0.82, 0, 0, coinRx * 1.03);
            carveGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
            carveGrad.addColorStop(0.9, 'rgba(0, 0, 0, 0.96)');
            carveGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = carveGrad;
            ctx.beginPath();
            ctx.arc(0, 0, coinRx * 1.03, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // 4. Front half of 3D wrapping energy veins
            for (let r = 0; r < WRAP_RINGS.length; r++) {
                drawWrapRingPass(ctx, WRAP_RINGS[r], cx, cy, radius, timeSec, liveBlend, true);
            }

            // 5. Crisp Fractal Lightning Veins Across Globe & Down Onto 3-Step Pedestal + Floor
            const boltStep = prefersReducedMotion ? 0 : Math.floor(timeSec * 3.5);
            for (let g = 0; g < GLOBE_LIGHTNING_ARCS.length; g++) {
                const arc = GLOBE_LIGHTNING_ARCS[g];
                const wave = prefersReducedMotion ? 0.82 : (0.58 + 0.42 * Math.sin(timeSec * 2.2 + arc.seed));
                const alpha = Math.min(0.9, wave * 0.85) * liveBlend;
                const pts = buildLightningPoints(
                    width * arc.sx, height * arc.sy,
                    width * arc.ex, height * arc.ey,
                    arc.seed + (boltStep % 3) * 0.08,
                    arc.disp, 4
                );
                const travelT = (timeSec * 0.65 + g * 0.23) % 1;
                drawLightningPolyline(ctx, pts, arc.gold, alpha, 1.3, 3.6, travelT);
                if (arc.fork && pts.length > 5) {
                    const forkPt = pts[Math.floor(pts.length * 0.48)];
                    const forkPts = buildLightningPoints(
                        forkPt.x, forkPt.y,
                        forkPt.x + (arc.ex > arc.sx ? 22 : -22),
                        forkPt.y + 26,
                        arc.seed + 9, 9, 3
                    );
                    drawLightningPolyline(ctx, forkPts, arc.gold, alpha * 0.65, 0.85, 2.4, null);
                }
            }
            for (let p = 0; p < PEDESTAL_LIGHTNING_ROOTS.length; p++) {
                const root = PEDESTAL_LIGHTNING_ROOTS[p];
                const wave = prefersReducedMotion ? 0.85 : (0.62 + 0.38 * Math.sin(timeSec * 1.9 + root.seed));
                const alpha = Math.min(0.92, wave * 0.88) * liveBlend;
                const pts = buildLightningPoints(
                    width * root.sx, height * root.sy,
                    width * root.ex, height * root.ey,
                    root.seed + (boltStep % 3) * 0.06,
                    root.disp, 4
                );
                const travelT = (timeSec * 0.72 + p * 0.19) % 1;
                drawLightningPolyline(ctx, pts, root.gold, alpha, 1.35, 3.8, travelT);

                if (pts.length > 6) {
                    const split = pts[Math.floor(pts.length * 0.55)];
                    const twig = buildLightningPoints(
                        split.x, split.y,
                        split.x + (root.ex < 0.5 ? -26 : 26),
                        split.y + 20,
                        root.seed + 21, 9, 3
                    );
                    drawLightningPolyline(ctx, twig, root.gold, alpha * 0.62, 0.85, 2.2, null);
                }
            }

            // 6. Crisp Sculpted 24K Gold Coin Sheen & Glowing Blue Crystal X (ZERO milky washout!)
            ctx.save();
            ctx.translate(coinCx, coinCy);
            ctx.rotate(coinRot);

            // Annular golden rim aura strictly around the perimeter (leaves coin center 100% crisp)
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(0, 0, coinRx * 1.24, coinRy * 1.24, 0, 0, Math.PI * 2);
            ctx.ellipse(0, 0, coinRx * 0.93, coinRy * 0.93, 0, 0, Math.PI * 2, true);
            ctx.clip('evenodd');
            const rimAura = ctx.createRadialGradient(0, 0, coinRx * 0.92, 0, 0, coinRx * 1.24);
            rimAura.addColorStop(0, 'rgba(255, 224, 112, ' + (0.48 * sunPulse * liveBlend).toFixed(3) + ')');
            rimAura.addColorStop(0.55, 'rgba(245, 184, 46, ' + (0.20 * liveBlend).toFixed(3) + ')');
            rimAura.addColorStop(1, 'rgba(245, 184, 46, 0)');
            ctx.fillStyle = rimAura;
            ctx.fillRect(-coinRx * 1.3, -coinRy * 1.3, coinRx * 2.6, coinRy * 2.6);
            ctx.restore();

            // Clean diagonal metallic sheen sweep in 'lighter' mode (highlights only gold ridges, keeps blacks deep)
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.beginPath();
            ctx.ellipse(0, 0, coinRx * 0.96, coinRy * 0.96, 0, 0, Math.PI * 2);
            ctx.clip();
            const sheenOffset = prefersReducedMotion ? -coinRx * 2 : (((timeSec * 0.34) % 3.2) - 1.4) * coinRx * 1.4;
            const sheenGrad = ctx.createLinearGradient(sheenOffset - coinRx * 0.32, -coinRy, sheenOffset + coinRx * 0.32, coinRy);
            sheenGrad.addColorStop(0, 'rgba(255, 232, 142, 0)');
            sheenGrad.addColorStop(0.5, 'rgba(255, 232, 142, ' + (0.22 * liveBlend).toFixed(3) + ')');
            sheenGrad.addColorStop(1, 'rgba(255, 232, 142, 0)');
            ctx.fillStyle = sheenGrad;
            ctx.fillRect(-coinRx, -coinRy, coinRx * 2, coinRy * 2);
            ctx.restore();

            // Crisp beveled gold rim edge + orbital sparkle
            ctx.beginPath();
            ctx.ellipse(0, 0, coinRx, coinRy, 0, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 236, 160, ' + (0.62 * sunPulse * liveBlend).toFixed(3) + ')';
            ctx.lineWidth = 1.65;
            ctx.stroke();

            // Focused sapphire crystal shimmer directly on the blue 'X' in ORX
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const xPulse = prefersReducedMotion ? 0.85 : (0.68 + 0.32 * Math.sin(timeSec * 2.1));
            const xGlow = ctx.createRadialGradient(coinRx * 0.30, coinRy * 0.42, 1, coinRx * 0.30, coinRy * 0.42, coinRx * 0.32);
            xGlow.addColorStop(0, 'rgba(130, 236, 255, ' + (0.45 * xPulse * liveBlend).toFixed(3) + ')');
            xGlow.addColorStop(0.55, 'rgba(56, 189, 248, ' + (0.18 * xPulse * liveBlend).toFixed(3) + ')');
            xGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = xGlow;
            ctx.beginPath();
            ctx.arc(coinRx * 0.30, coinRy * 0.42, coinRx * 0.32, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            if (!prefersReducedMotion) {
                const rimAngle = timeSec * 0.95;
                const gx = Math.cos(rimAngle) * coinRx;
                const gy = Math.sin(rimAngle) * coinRy;
                const glint = ctx.createRadialGradient(gx, gy, 0.4, gx, gy, 8);
                glint.addColorStop(0, 'rgba(255, 252, 232, ' + (0.9 * liveBlend).toFixed(2) + ')');
                glint.addColorStop(0.4, 'rgba(255, 214, 92, ' + (0.4 * liveBlend).toFixed(2) + ')');
                glint.addColorStop(1, 'rgba(255, 214, 92, 0)');
                ctx.fillStyle = glint;
                ctx.beginPath();
                ctx.arc(gx, gy, 8, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            // 7. Subtle Floating Orbital Sparks
            for (let p = 0; p < PARTICLES.length; p++) {
                const ptc = PARTICLES[p];
                const ang = ptc.angle + timeSec * ptc.speed;
                const lx = Math.cos(ang) * radius * ptc.orbitRx;
                const ly = Math.sin(ang) * radius * ptc.orbitRy;
                const rx = lx * Math.cos(ptc.tilt) - ly * Math.sin(ptc.tilt);
                const ry = lx * Math.sin(ptc.tilt) + ly * Math.cos(ptc.tilt);
                const twinkle = 0.4 + 0.6 * Math.sin(timeSec * 2.1 + ptc.phase);
                const pAlpha = twinkle * 0.65 * liveBlend;

                ctx.fillStyle = ptc.gold
                    ? 'rgba(255, 224, 120, ' + pAlpha.toFixed(3) + ')'
                    : 'rgba(130, 238, 255, ' + pAlpha.toFixed(3) + ')';
                ctx.beginPath();
                ctx.arc(cx + rx, cy + ry, ptc.size, 0, Math.PI * 2);
                ctx.fill();
            }

            renderFloorReflection(timeSec, liveBlend);
            staticRendered = true;
        }

        requestAnimationFrame(renderFrame);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMetaverseCanvas);
    } else {
        initMetaverseCanvas();
    }
})();
