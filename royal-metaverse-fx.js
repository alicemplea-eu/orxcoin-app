// =========================================================================
// ORXcoin ($ORX) - 3D Metaverse Earth, Veins/Roots, Coin & Marble Reflections
// Dormant Quiet Temple when OFF -> Full Living Awakening when Mining LIVE (v5.9)
// =========================================================================

(function () {
    'use strict';

    const prefersReducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    const lowHardware = Boolean(
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
        (navigator.deviceMemory && navigator.deviceMemory <= 2)
    );

    const TARGET_FPS = prefersReducedMotion ? 1 : (lowHardware ? 28 : 55);
    const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

    const CONTINENT_POLYGONS = [
        // North America
        [[68, -162], [70, -135], [60, -110], [58, -78], [46, -64], [34, -77], [25, -81], [21, -97], [14, -87], [19, -104], [31, -116], [48, -125], [59, -142]],
        // South America
        [[11, -74], [8, -60], [-4, -36], [-18, -39], [-35, -56], [-53, -68], [-45, -74], [-18, -71], [-2, -80]],
        // Europe
        [[69, 18], [60, 30], [52, 22], [44, 28], [38, 16], [36, -6], [44, -9], [52, -4], [58, 6]],
        // Africa
        [[35, -6], [33, 11], [31, 32], [13, 44], [5, 49], [-12, 41], [-34, 20], [-20, 13], [4, 8], [14, -17], [26, -15]],
        // Asia
        [[68, 42], [72, 102], [65, 165], [52, 142], [38, 128], [23, 116], [10, 105], [14, 98], [22, 88], [8, 77], [24, 67], [30, 48], [42, 40], [54, 42]],
        // Australia
        [[-12, 131], [-18, 146], [-34, 151], [-38, 142], [-33, 115], [-21, 114]]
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

    const LAND_DOTS = [];
    const step = lowHardware ? 8 : 5.5;
    for (let lat = -60; lat <= 74; lat += step) {
        for (let lon = -170; lon <= 175; lon += step) {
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
        { tiltX: 0.42, tiltZ: -0.26, radiusMult: 1.12, speed: 0.56, gold: true, phase: 0.1 },
        { tiltX: -0.34, tiltZ: 0.28, radiusMult: 1.17, speed: -0.46, gold: false, phase: 1.9 },
        { tiltX: 0.18, tiltZ: 0.14, radiusMult: 1.07, speed: 0.64, gold: true, phase: 3.3 },
        { tiltX: -0.52, tiltZ: -0.18, radiusMult: 1.22, speed: -0.40, gold: false, phase: 4.8 },
        { tiltX: 0.62, tiltZ: 0.36, radiusMult: 1.14, speed: 0.49, gold: true, phase: 2.5 }
    ];

    const ROOT_VEINS = [
        { startX: -0.54, endX: -1.32, reachY: 1.38, curve: -0.28, speed: 0.82, phase: 0.1, gold: true },
        { startX: -0.38, endX: -1.04, reachY: 1.50, curve: -0.21, speed: 0.96, phase: 1.1, gold: false },
        { startX: -0.21, endX: -0.66, reachY: 1.59, curve: -0.14, speed: 1.08, phase: 2.1, gold: true },
        { startX: -0.07, endX: -0.25, reachY: 1.66, curve: -0.07, speed: 0.92, phase: 3.0, gold: false },
        { startX: 0.08, endX: 0.26, reachY: 1.66, curve: 0.08, speed: 0.98, phase: 3.8, gold: true },
        { startX: 0.22, endX: 0.68, reachY: 1.59, curve: 0.15, speed: 1.12, phase: 0.7, gold: false },
        { startX: 0.39, endX: 1.06, reachY: 1.50, curve: 0.22, speed: 0.90, phase: 4.5, gold: true },
        { startX: 0.54, endX: 1.32, reachY: 1.38, curve: 0.28, speed: 0.84, phase: 5.2, gold: false }
    ];

    const PARTICLE_COUNT = prefersReducedMotion ? 0 : (lowHardware ? 10 : 20);
    const PARTICLES = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        PARTICLES.push({
            angle: (i / Math.max(1, PARTICLE_COUNT)) * Math.PI * 2,
            orbitRx: 0.98 + (i % 5) * 0.1,
            orbitRy: 0.35 + (i % 4) * 0.08,
            tilt: ((i % 3) - 1) * 0.3,
            speed: (0.28 + (i % 6) * 0.07) * (i % 2 === 0 ? 1 : -1),
            size: 1.05 + (i % 3) * 0.45,
            gold: i % 2 === 0,
            phase: i * 0.7
        });
    }

    const AXIAL_TILT = (22 * Math.PI) / 180;
    const COS_TILT = Math.cos(AXIAL_TILT);
    const SIN_TILT = Math.sin(AXIAL_TILT);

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

    function projectWrapRingPoint(theta, ring, cx, cy, radius) {
        const r = radius * ring.radiusMult;
        const x0 = r * Math.cos(theta);
        const z0 = r * Math.sin(theta);
        const y0 = Math.sin(theta * 2 + ring.phase) * (radius * 0.06);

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
        const segments = 60;
        const breath = prefersReducedMotion ? 0.9 : (0.86 + 0.14 * Math.sin(timeSec * 1.4 + ring.phase));
        const baseAlpha = blend * breath * (ring.gold ? 0.74 : 0.66);
        const glowColor = ring.gold ? 'rgba(255, 214, 92, ' : 'rgba(72, 224, 255, ';
        const hotCoreColor = ring.gold ? 'rgba(255, 248, 212, ' : 'rgba(210, 248, 255, ';

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const passes = frontPass ? 3 : 2;
        for (let pass = 0; pass < passes; pass++) {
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
                ctx.strokeStyle = glowColor + (baseAlpha * (frontPass ? 0.28 : 0.13)).toFixed(3) + ')';
                ctx.lineWidth = frontPass ? 8.2 : 4.6;
            } else if (pass === 1) {
                ctx.strokeStyle = glowColor + (baseAlpha * (frontPass ? 0.92 : 0.42)).toFixed(3) + ')';
                ctx.lineWidth = frontPass ? 2.15 : 1.2;
            } else {
                ctx.strokeStyle = hotCoreColor + (blend * breath * 0.62).toFixed(3) + ')';
                ctx.lineWidth = 0.85;
            }
            ctx.stroke();
        }

        if (!prefersReducedMotion && blend > 0.12) {
            for (let k = 0; k < 2; k++) {
                const sparkTheta = (timeSec * ring.speed + ring.phase + k * Math.PI) % (Math.PI * 2);
                const sp = projectWrapRingPoint(sparkTheta, ring, cx, cy, radius);
                const onSide = frontPass ? (sp.z >= 0) : (sp.z < 0);
                if (onSide) {
                    const sparkAlpha = blend * (frontPass ? 0.95 : 0.46);
                    if (frontPass) {
                        const sGlow = ctx.createRadialGradient(sp.x, sp.y, 0.5, sp.x, sp.y, 7.5);
                        sGlow.addColorStop(0, ring.gold ? 'rgba(255, 240, 178, ' + (sparkAlpha * 0.68).toFixed(2) + ')' : 'rgba(186, 246, 255, ' + (sparkAlpha * 0.68).toFixed(2) + ')');
                        sGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
                        ctx.fillStyle = sGlow;
                        ctx.beginPath();
                        ctx.arc(sp.x, sp.y, 7.5, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.fillStyle = ring.gold
                        ? 'rgba(255, 246, 206, ' + sparkAlpha.toFixed(2) + ')'
                        : 'rgba(218, 250, 255, ' + sparkAlpha.toFixed(2) + ')';
                    ctx.beginPath();
                    ctx.arc(sp.x, sp.y, frontPass ? 2.4 : 1.45, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
        ctx.restore();
    }

    function isHomeStageVisible() {
        if (document.hidden) return false;
        const homeTab = document.getElementById('homeTab');
        return Boolean(homeTab && homeTab.classList.contains('active'));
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
            if (rect.width && rect.height) {
                width = rect.width;
                height = rect.height;
                canvas.width = Math.round(width * dpr);
                canvas.height = Math.round(height * dpr);
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            }
            if (floorCanvas && floorCtx) {
                const fRect = floorCanvas.getBoundingClientRect();
                if (fRect.width && fRect.height) {
                    fWidth = fRect.width;
                    fHeight = fRect.height;
                    floorCanvas.width = Math.round(fWidth * dpr);
                    floorCanvas.height = Math.round(fHeight * dpr);
                    floorCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                }
            }
        }

        resize();
        window.addEventListener('resize', resize, { passive: true });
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

        function renderFloorReflection(timeSec, blend, currentRotY) {
            if (!floorCtx || !fWidth || !fHeight) return;
            floorCtx.clearRect(0, 0, fWidth, fHeight);

            const cx = fWidth * 0.5;
            // Positioned visibly in the open marble belt right beneath the pedestal and above the glass deck
            const ry = fHeight * 0.19;
            const globeRx = Math.min(fWidth * 0.31, fHeight * 0.68);
            const globeRy = Math.min(fHeight * 0.24, globeRx * 0.46);

            // 1. Perspective Royal Marble Slab Grid & Golden Veining (always subtly visible, brighter when live)
            const tileAlpha = 0.09 + blend * 0.14;
            floorCtx.save();
            floorCtx.strokeStyle = 'rgba(245, 195, 66, ' + tileAlpha.toFixed(3) + ')';
            floorCtx.lineWidth = 0.9;
            for (let t = -3; t <= 3; t++) {
                floorCtx.beginPath();
                floorCtx.moveTo(cx + t * (fWidth * 0.11), 0);
                floorCtx.lineTo(cx + t * (fWidth * 0.30), fHeight);
                floorCtx.stroke();
            }
            for (let r = 1; r <= 4; r++) {
                const yRow = Math.pow(r / 4.2, 1.35) * fHeight;
                floorCtx.strokeStyle = r % 2 === 0
                    ? 'rgba(245, 195, 66, ' + (tileAlpha * 0.85).toFixed(3) + ')'
                    : 'rgba(56, 189, 248, ' + (tileAlpha * 0.75).toFixed(3) + ')';
                floorCtx.beginPath();
                floorCtx.moveTo(0, yRow);
                floorCtx.lineTo(fWidth, yRow);
                floorCtx.stroke();
            }
            floorCtx.restore();

            // When completely OFF/dormant, keep reflections minimal and calm
            if (blend <= 0.02) {
                return;
            }

            const sway = prefersReducedMotion ? 0 : Math.sin(timeSec * 0.65) * 2.5 * blend;

            // 2. Luminous Mirror Pool on Wet Dark Marble
            const floorGlow = floorCtx.createRadialGradient(cx, ry, 8, cx, ry + globeRy * 0.2, globeRx * 1.65);
            floorGlow.addColorStop(0, 'rgba(56, 189, 248, ' + (0.28 * blend).toFixed(3) + ')');
            floorGlow.addColorStop(0.45, 'rgba(245, 195, 66, ' + (0.16 * blend).toFixed(3) + ')');
            floorGlow.addColorStop(1, 'rgba(2, 6, 18, 0)');
            floorCtx.fillStyle = floorGlow;
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry + globeRy * 0.1, globeRx * 1.65, globeRy * 1.85, 0, 0, Math.PI * 2);
            floorCtx.fill();

            // 3. Inverted Mirrored Rotating Earth Globe on Polished Marble
            floorCtx.save();
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry, globeRx, globeRy, 0, 0, Math.PI * 2);
            floorCtx.clip();

            const globeMirror = floorCtx.createRadialGradient(
                cx + globeRx * 0.14, ry - globeRy * 0.16, globeRx * 0.06,
                cx, ry, globeRx
            );
            globeMirror.addColorStop(0, 'rgba(98, 226, 255, ' + (0.42 * blend).toFixed(3) + ')');
            globeMirror.addColorStop(0.6, 'rgba(14, 116, 144, ' + (0.22 * blend).toFixed(3) + ')');
            globeMirror.addColorStop(1, 'rgba(3, 10, 24, 0)');
            floorCtx.fillStyle = globeMirror;
            floorCtx.fillRect(cx - globeRx, ry - globeRy, globeRx * 2, globeRy * 2);

            // Live Rotating Meridians Reflected on Marble
            floorCtx.lineWidth = 1.15;
            for (let ring = 0; ring < 4; ring++) {
                const phase = (currentRotY + ring * (Math.PI / 2)) % (Math.PI * 2);
                const rx = Math.max(8, Math.abs(Math.cos(phase)) * globeRx * 0.9);
                floorCtx.strokeStyle = ring === 1
                    ? 'rgba(255, 220, 116, ' + (0.30 * blend).toFixed(3) + ')'
                    : 'rgba(120, 234, 255, ' + (0.34 * blend).toFixed(3) + ')';
                floorCtx.beginPath();
                floorCtx.ellipse(cx + sway * 0.4, ry, rx, globeRy * 0.88, 0, 0, Math.PI * 2);
                floorCtx.stroke();
            }

            // Shimmering Inverted Continents Moving Synced to currentRotY
            for (let d = 0; d < 20; d++) {
                const lon = ((d * 18) * Math.PI) / 180 + currentRotY;
                const vis = Math.cos(lon);
                if (vis > 0) {
                    const mx = cx + Math.sin(lon) * globeRx * 0.78;
                    const my = ry + Math.sin(d * 2.1) * globeRy * 0.56;
                    floorCtx.fillStyle = 'rgba(136, 236, 255, ' + (0.28 * vis * blend).toFixed(3) + ')';
                    floorCtx.beginPath();
                    floorCtx.ellipse(mx, my, 11, 4.2, 0, 0, Math.PI * 2);
                    floorCtx.fill();
                }
            }
            floorCtx.restore();

            // Globe reflection horizon ring
            floorCtx.strokeStyle = 'rgba(72, 212, 255, ' + (0.32 * blend).toFixed(3) + ')';
            floorCtx.lineWidth = 1.2;
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry, globeRx, globeRy, 0, 0, Math.PI * 2);
            floorCtx.stroke();

            // 4. Clear Glowing Golden ORX Coin Mirror Reflection Beneath Coin
            const coinReflectX = cx - globeRx * 0.42;
            const coinReflectY = ry - globeRy * 0.14;
            const coinReflect = floorCtx.createRadialGradient(
                coinReflectX, coinReflectY, 3,
                coinReflectX, coinReflectY + 4, globeRx * 0.62
            );
            coinReflect.addColorStop(0, 'rgba(255, 234, 152, ' + (0.48 * blend).toFixed(3) + ')');
            coinReflect.addColorStop(0.45, 'rgba(245, 184, 46, ' + (0.24 * blend).toFixed(3) + ')');
            coinReflect.addColorStop(1, 'rgba(2, 6, 18, 0)');
            floorCtx.fillStyle = coinReflect;
            floorCtx.beginPath();
            floorCtx.ellipse(coinReflectX, coinReflectY + 4, globeRx * 0.62, globeRy * 0.72, -0.06, 0, Math.PI * 2);
            floorCtx.fill();

            floorCtx.strokeStyle = 'rgba(255, 224, 128, ' + (0.36 * blend).toFixed(3) + ')';
            floorCtx.lineWidth = 1.25;
            floorCtx.beginPath();
            floorCtx.ellipse(coinReflectX, coinReflectY, globeRx * 0.34, globeRy * 0.40, -0.06, 0, Math.PI * 2);
            floorCtx.stroke();

            // 5. Perspective Pillar Light Reflections Aligned to Columns [-0.39, -0.27, 0.27, 0.39]
            const pillarOffsets = [-0.39, -0.27, 0.27, 0.39];
            for (let i = 0; i < pillarOffsets.length; i++) {
                const px = cx + fWidth * pillarOffsets[i];
                const isOuter = Math.abs(pillarOffsets[i]) > 0.32;
                const pGrad = floorCtx.createLinearGradient(px, 0, px, fHeight * 0.92);
                pGrad.addColorStop(0, isOuter
                    ? 'rgba(255, 214, 102, ' + (0.28 * blend).toFixed(3) + ')'
                    : 'rgba(56, 189, 248, ' + (0.20 * blend).toFixed(3) + ')');
                pGrad.addColorStop(0.5, 'rgba(245, 195, 66, ' + (0.09 * blend).toFixed(3) + ')');
                pGrad.addColorStop(1, 'rgba(2, 5, 13, 0)');
                floorCtx.fillStyle = pGrad;
                floorCtx.fillRect(px - (isOuter ? 16 : 11), 0, isOuter ? 32 : 22, fHeight * 0.92);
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
                liveBlend = Math.min(1.0, liveBlend + dt * 0.95);
            } else {
                liveBlend = Math.max(0.0, liveBlend - dt * 1.15);
            }

            // Earth spins smoothly ONLY when mining is alive; pauses cleanly when dormant/OFF
            if (!prefersReducedMotion && liveBlend > 0.01) {
                rotY += dt * 0.44 * liveBlend;
            }

            ctx.clearRect(0, 0, width, height);

            const cx = width * 0.5;
            const cy = height * 0.475;
            const radius = width * 0.268;
            const timeSec = nowMs * 0.001;

            const coinCx = width * 0.39;
            const coinCy = height * 0.378;
            const coinRx = width * 0.138;
            const coinRy = width * 0.107;

            // 1. Back half of 3D wrapping energy veins (only when LIVE)
            for (let r = 0; r < WRAP_RINGS.length; r++) {
                drawWrapRingPass(ctx, WRAP_RINGS[r], cx, cy, radius, timeSec, liveBlend, false);
            }

            // 2. Atmospheric Rim Halo
            if (liveBlend > 0.02) {
                const haloGrad = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius * 1.24);
                haloGrad.addColorStop(0, 'rgba(56, 189, 248, 0.02)');
                haloGrad.addColorStop(0.68, 'rgba(56, 189, 248, ' + (0.22 * liveBlend).toFixed(3) + ')');
                haloGrad.addColorStop(0.88, 'rgba(56, 189, 248, ' + (0.10 * liveBlend).toFixed(3) + ')');
                haloGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
                ctx.fillStyle = haloGrad;
                ctx.beginPath();
                ctx.arc(cx, cy, radius * 1.24, 0, Math.PI * 2);
                ctx.fill();
            }

            // Inner Earth Globe (frozen calm silhouette when OFF, alive glowing rotating globe when LIVE)
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.clip();

            const sphereTint = ctx.createRadialGradient(
                cx + radius * 0.28,
                cy - radius * 0.24,
                radius * 0.08,
                cx - radius * 0.12,
                cy + radius * 0.12,
                radius * 1.05
            );
            sphereTint.addColorStop(0, 'rgba(92, 218, 255, ' + (0.04 + 0.14 * liveBlend).toFixed(3) + ')');
            sphereTint.addColorStop(0.58, 'rgba(14, 116, 144, ' + (0.04 + 0.10 * liveBlend).toFixed(3) + ')');
            sphereTint.addColorStop(1, 'rgba(2, 8, 20, 0.42)');
            ctx.fillStyle = sphereTint;
            ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

            // Rotating Meridians & Parallels
            ctx.lineWidth = 0.72;
            const gridAlpha = 0.07 + 0.24 * liveBlend;
            for (let m = 0; m < 12; m++) {
                const lon = (m / 12) * Math.PI * 2;
                ctx.beginPath();
                let started = false;
                for (let lat = -84; lat <= 84; lat += 10) {
                    const pt = projectSpherePoint((lat * Math.PI) / 180, lon, rotY, radius, cx, cy);
                    if (pt.z >= -radius * 0.08) {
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
                ctx.strokeStyle = 'rgba(74, 212, 255, ' + gridAlpha.toFixed(3) + ')';
                ctx.stroke();
            }

            for (let lat = -60; lat <= 60; lat += 30) {
                const latRad = (lat * Math.PI) / 180;
                ctx.beginPath();
                let started = false;
                for (let deg = 0; deg <= 360; deg += 12) {
                    const pt = projectSpherePoint(latRad, (deg * Math.PI) / 180, rotY, radius, cx, cy);
                    if (pt.z >= -radius * 0.08) {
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
                ctx.strokeStyle = (lat === 0 && liveBlend > 0.1)
                    ? 'rgba(255, 210, 92, ' + (0.34 * liveBlend).toFixed(3) + ')'
                    : 'rgba(74, 212, 255, ' + (gridAlpha * 0.85).toFixed(3) + ')';
                ctx.stroke();
            }

            // Continental Dots
            const landScale = 0.15 + 0.65 * liveBlend;
            for (let i = 0; i < LAND_DOTS.length; i++) {
                const d = LAND_DOTS[i];
                const pt = projectSpherePoint(d.latRad, d.lonRad, rotY, radius * 0.985, cx, cy);
                if (pt.z > 0) {
                    const alpha = Math.min(0.78, pt.depth * landScale);
                    ctx.fillStyle = 'rgba(138, 232, 255, ' + alpha.toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, 1.0 + pt.depth * 0.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Data Links & Pulsing Nodes (LIVE only)
            if (liveBlend > 0.03) {
                const projNodes = NETWORK_NODES.map(function (n) {
                    return {
                        pt: projectSpherePoint(n.latRad, n.lonRad, rotY, radius * 1.01, cx, cy),
                        gold: n.gold
                    };
                });

                for (let l = 0; l < NODE_LINKS.length; l++) {
                    const link = NODE_LINKS[l];
                    const a = projNodes[link[0]].pt;
                    const b = projNodes[link[1]].pt;
                    if (a.z > -radius * 0.15 && b.z > -radius * 0.15) {
                        const mx = (a.x + b.x) * 0.5;
                        const my = (a.y + b.y) * 0.5;
                        const lift = radius * 0.18;
                        const cpx = mx + ((mx - cx) / Math.max(1, radius)) * lift;
                        const cpy = my + ((my - cy) / Math.max(1, radius)) * lift;

                        const arcAlpha = Math.max(0.04, Math.min(0.45, ((a.depth + b.depth) * 0.5 + 0.3) * 0.45)) * liveBlend;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
                        ctx.strokeStyle = l % 2 === 0
                            ? 'rgba(56, 189, 248, ' + arcAlpha.toFixed(3) + ')'
                            : 'rgba(245, 195, 66, ' + (arcAlpha * 0.92).toFixed(3) + ')';
                        ctx.lineWidth = 1.0;
                        ctx.stroke();

                        if (!prefersReducedMotion) {
                            const t = (timeSec * 0.44 + link[2]) % 1;
                            const inv = 1 - t;
                            const px = inv * inv * a.x + 2 * inv * t * cpx + t * t * b.x;
                            const py = inv * inv * a.y + 2 * inv * t * cpy + t * t * b.y;
                            ctx.fillStyle = l % 2 === 0
                                ? 'rgba(186, 242, 255, ' + (0.88 * liveBlend).toFixed(2) + ')'
                                : 'rgba(255, 226, 138, ' + (0.88 * liveBlend).toFixed(2) + ')';
                            ctx.beginPath();
                            ctx.arc(px, py, 1.55, 0, Math.PI * 2);
                            ctx.fill();
                        }
                    }
                }

                for (let n = 0; n < projNodes.length; n++) {
                    const node = projNodes[n];
                    if (node.pt.z > 0) {
                        const pulse = prefersReducedMotion ? 0.75 : (0.55 + 0.45 * Math.sin(timeSec * 2.2 + n));
                        const alpha = Math.min(0.88, node.pt.depth * pulse * 0.9) * liveBlend;
                        ctx.fillStyle = node.gold
                            ? 'rgba(255, 217, 112, ' + alpha.toFixed(3) + ')'
                            : 'rgba(125, 232, 255, ' + alpha.toFixed(3) + ')';
                        ctx.beginPath();
                        ctx.arc(node.pt.x, node.pt.y, 1.9 + pulse * 0.7, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }

            ctx.restore();

            // Outer Earth Rim
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(74, 212, 255, ' + (0.14 + 0.34 * liveBlend).toFixed(3) + ')';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Carve out globe behind tilted ORX coin
            ctx.save();
            ctx.translate(coinCx, coinCy);
            ctx.rotate(-0.14);
            ctx.scale(1, coinRy / Math.max(1, coinRx));
            const eraseGrad = ctx.createRadialGradient(0, 0, coinRx * 0.72, 0, 0, coinRx * 1.06);
            eraseGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
            eraseGrad.addColorStop(0.84, 'rgba(0, 0, 0, 0.96)');
            eraseGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = eraseGrad;
            ctx.beginPath();
            ctx.arc(0, 0, coinRx * 1.06, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // 3. Front half of 3D wrapping energy veins (LIVE only)
            for (let r = 0; r < WRAP_RINGS.length; r++) {
                drawWrapRingPass(ctx, WRAP_RINGS[r], cx, cy, radius, timeSec, liveBlend, true);
            }

            // 4. Prominent Warm Glowing Golden ORX Coin (dormant when OFF, richly radiant when LIVE)
            if (liveBlend > 0.02) {
                const coinPulse = prefersReducedMotion ? 0.85 : (0.76 + 0.24 * Math.sin(timeSec * 1.55));
                ctx.save();
                ctx.translate(coinCx, coinCy);
                ctx.rotate(-0.14);

                // Outer solar golden corona (warm, radiant, non-glaring)
                const coinCorona = ctx.createRadialGradient(0, 0, coinRx * 0.78, 0, 0, coinRx * 1.62);
                coinCorona.addColorStop(0, 'rgba(255, 224, 118, ' + (0.40 * coinPulse * liveBlend).toFixed(3) + ')');
                coinCorona.addColorStop(0.45, 'rgba(245, 184, 46, ' + (0.28 * coinPulse * liveBlend).toFixed(3) + ')');
                coinCorona.addColorStop(0.76, 'rgba(217, 138, 12, ' + (0.11 * coinPulse * liveBlend).toFixed(3) + ')');
                coinCorona.addColorStop(1, 'rgba(245, 184, 46, 0)');
                ctx.fillStyle = coinCorona;
                ctx.beginPath();
                ctx.ellipse(0, 0, coinRx * 1.62, coinRy * 1.62, 0, 0, Math.PI * 2);
                ctx.fill();

                // Edge-lit warm golden illumination over the coin relief (keeps griffin & ORX sharp)
                ctx.save();
                ctx.beginPath();
                ctx.ellipse(0, 0, coinRx * 0.98, coinRy * 0.98, 0, 0, Math.PI * 2);
                ctx.clip();

                const faceRimLight = ctx.createRadialGradient(0, 0, coinRx * 0.14, 0, 0, coinRx * 0.98);
                faceRimLight.addColorStop(0, 'rgba(255, 232, 146, ' + (0.07 * liveBlend).toFixed(3) + ')');
                faceRimLight.addColorStop(0.62, 'rgba(255, 214, 96, ' + (0.17 * coinPulse * liveBlend).toFixed(3) + ')');
                faceRimLight.addColorStop(0.92, 'rgba(255, 236, 162, ' + (0.30 * coinPulse * liveBlend).toFixed(3) + ')');
                faceRimLight.addColorStop(1, 'rgba(255, 244, 198, ' + (0.36 * liveBlend).toFixed(3) + ')');
                ctx.fillStyle = faceRimLight;
                ctx.fillRect(-coinRx, -coinRy, coinRx * 2, coinRy * 2);

                // Smooth metallic specular sweep across the embossed coin face
                const sheenOffset = prefersReducedMotion ? 0 : (((timeSec * 0.36) % 2.4) - 1.2) * coinRx * 1.45;
                const sheenGrad = ctx.createLinearGradient(sheenOffset - coinRx * 0.46, -coinRy, sheenOffset + coinRx * 0.46, coinRy);
                sheenGrad.addColorStop(0, 'rgba(255, 236, 164, 0)');
                sheenGrad.addColorStop(0.5, 'rgba(255, 248, 214, ' + (0.34 * liveBlend).toFixed(3) + ')');
                sheenGrad.addColorStop(1, 'rgba(255, 236, 164, 0)');
                ctx.fillStyle = sheenGrad;
                ctx.fillRect(-coinRx * 1.1, -coinRy * 1.1, coinRx * 2.2, coinRy * 2.2);
                ctx.restore();

                // Soft glowing beveled gold rim bloom + crisp molten rim
                ctx.beginPath();
                ctx.ellipse(0, 0, coinRx, coinRy, 0, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255, 206, 72, ' + (0.36 * coinPulse * liveBlend).toFixed(3) + ')';
                ctx.lineWidth = 7.2;
                ctx.stroke();

                ctx.beginPath();
                ctx.ellipse(0, 0, coinRx, coinRy, 0, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255, 240, 178, ' + (0.86 * coinPulse * liveBlend).toFixed(3) + ')';
                ctx.lineWidth = 2.4;
                ctx.stroke();

                // Orbital rim glint + subtle diamond glints along outer coin rim
                if (!prefersReducedMotion) {
                    const rimAngle = timeSec * 1.05;
                    const gx = Math.cos(rimAngle) * coinRx;
                    const gy = Math.sin(rimAngle) * coinRy;
                    const glintGlow = ctx.createRadialGradient(gx, gy, 0.5, gx, gy, 11);
                    glintGlow.addColorStop(0, 'rgba(255, 252, 232, ' + (0.92 * liveBlend).toFixed(2) + ')');
                    glintGlow.addColorStop(0.35, 'rgba(255, 218, 108, ' + (0.48 * liveBlend).toFixed(2) + ')');
                    glintGlow.addColorStop(1, 'rgba(255, 218, 108, 0)');
                    ctx.fillStyle = glintGlow;
                    ctx.beginPath();
                    ctx.arc(gx, gy, 11, 0, Math.PI * 2);
                    ctx.fill();

                    const starAngles = [0.65, 2.35, 3.85, 5.45];
                    for (let sg = 0; sg < starAngles.length; sg++) {
                        const twinkle = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * 1.85 + sg * 1.6), 2);
                        const sx = Math.cos(starAngles[sg]) * (coinRx * 1.02);
                        const sy = Math.sin(starAngles[sg]) * (coinRy * 1.02);
                        const sr = (3.4 + twinkle * 2.8) * liveBlend;
                        ctx.save();
                        ctx.translate(sx, sy);
                        ctx.fillStyle = 'rgba(255, 246, 204, ' + (0.76 * twinkle * liveBlend).toFixed(2) + ')';
                        ctx.beginPath();
                        ctx.moveTo(0, -sr);
                        ctx.lineTo(sr * 0.24, -sr * 0.24);
                        ctx.lineTo(sr, 0);
                        ctx.lineTo(sr * 0.24, sr * 0.24);
                        ctx.lineTo(0, sr);
                        ctx.lineTo(-sr * 0.24, sr * 0.24);
                        ctx.lineTo(-sr, 0);
                        ctx.lineTo(-sr * 0.24, -sr * 0.24);
                        ctx.closePath();
                        ctx.fill();
                        ctx.restore();
                    }
                }
                ctx.restore();
            }

            // 5. Prominent Branching Luminous Energy Roots Into Pedestal (LIVE only)
            if (liveBlend > 0.02) {
                for (let v = 0; v < ROOT_VEINS.length; v++) {
                    const root = ROOT_VEINS[v];
                    const wave = prefersReducedMotion
                        ? 0.85
                        : (0.64 + 0.36 * Math.sin(timeSec * root.speed + root.phase));
                    const rootAlpha = Math.min(0.92, wave * 0.86) * liveBlend;

                    const sx = cx + root.startX * radius;
                    const sy = cy + radius * 0.74;
                    const ex = cx + root.endX * radius;
                    const ey = cy + radius * root.reachY;
                    const c1x = sx + root.curve * radius * 0.85 + Math.sin(timeSec * 0.9 + root.phase) * 3;
                    const c1y = sy + radius * 0.28;
                    const c2x = ex - root.curve * radius * 0.45;
                    const c2y = ey - radius * 0.22;

                    const strokeColor = root.gold ? 'rgba(255, 214, 92, ' : 'rgba(66, 222, 255, ';
                    const coreHot = root.gold ? 'rgba(255, 248, 210, ' : 'rgba(208, 248, 255, ';

                    // Outer soft luminescence
                    ctx.save();
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
                    ctx.strokeStyle = strokeColor + (rootAlpha * 0.24).toFixed(3) + ')';
                    ctx.lineWidth = 8.8;
                    ctx.stroke();

                    // Mid glow sheath
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
                    ctx.strokeStyle = strokeColor + (rootAlpha * 0.52).toFixed(3) + ')';
                    ctx.lineWidth = 4.2;
                    ctx.stroke();

                    // Vivid primary vein core
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
                    ctx.strokeStyle = strokeColor + rootAlpha.toFixed(3) + ')';
                    ctx.lineWidth = 1.95;
                    ctx.stroke();

                    // Inner bright filament highlight
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
                    ctx.strokeStyle = coreHot + (rootAlpha * 0.62).toFixed(3) + ')';
                    ctx.lineWidth = 0.8;
                    ctx.stroke();

                    // Secondary branching tendril
                    const bx = (sx + ex) * 0.5 + root.curve * radius * 0.3;
                    const by = (sy + ey) * 0.52;
                    const bex = ex + root.curve * radius * 0.44;
                    const bey = ey - radius * 0.08;
                    ctx.beginPath();
                    ctx.moveTo(bx, by);
                    ctx.quadraticCurveTo((bx + bex) * 0.5, by + radius * 0.14, bex, bey);
                    ctx.strokeStyle = strokeColor + (rootAlpha * 0.34).toFixed(3) + ')';
                    ctx.lineWidth = 3.4;
                    ctx.stroke();

                    ctx.beginPath();
                    ctx.moveTo(bx, by);
                    ctx.quadraticCurveTo((bx + bex) * 0.5, by + radius * 0.14, bex, bey);
                    ctx.strokeStyle = strokeColor + (rootAlpha * 0.84).toFixed(3) + ')';
                    ctx.lineWidth = 1.25;
                    ctx.stroke();

                    // Soft pedestal anchor flare where root meets marble stage
                    const anchorGrad = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, 9);
                    anchorGrad.addColorStop(0, strokeColor + (rootAlpha * 0.55).toFixed(3) + ')');
                    anchorGrad.addColorStop(1, strokeColor + '0)');
                    ctx.fillStyle = anchorGrad;
                    ctx.beginPath();
                    ctx.arc(ex, ey, 9, 0, Math.PI * 2);
                    ctx.fill();

                    // Flowing luminous energy droplets descending the roots
                    if (!prefersReducedMotion) {
                        for (let dp = 0; dp < 2; dp++) {
                            const st = (timeSec * 0.54 + root.phase * 0.25 + dp * 0.5) % 1;
                            const u = 1 - st;
                            const rx = u * u * u * sx + 3 * u * u * st * c1x + 3 * u * st * st * c2x + st * st * st * ex;
                            const ry = u * u * u * sy + 3 * u * u * st * c1y + 3 * u * st * st * c2y + st * st * st * ey;

                            const dGlow = ctx.createRadialGradient(rx, ry, 0.4, rx, ry, 6.2);
                            dGlow.addColorStop(0, coreHot + (0.85 * liveBlend).toFixed(2) + ')');
                            dGlow.addColorStop(1, strokeColor + '0)');
                            ctx.fillStyle = dGlow;
                            ctx.beginPath();
                            ctx.arc(rx, ry, 6.2, 0, Math.PI * 2);
                            ctx.fill();

                            ctx.fillStyle = coreHot + Math.min(0.96, rootAlpha * 1.3).toFixed(2) + ')';
                            ctx.beginPath();
                            ctx.arc(rx, ry, 1.9, 0, Math.PI * 2);
                            ctx.fill();
                        }
                    }
                    ctx.restore();
                }
            }

            // 6. Floating Orbital Energy Particles (LIVE only)
            if (liveBlend > 0.02) {
                for (let p = 0; p < PARTICLES.length; p++) {
                    const ptc = PARTICLES[p];
                    const ang = ptc.angle + timeSec * ptc.speed;
                    const lx = Math.cos(ang) * radius * ptc.orbitRx;
                    const ly = Math.sin(ang) * radius * ptc.orbitRy;
                    const rx = lx * Math.cos(ptc.tilt) - ly * Math.sin(ptc.tilt);
                    const ry = lx * Math.sin(ptc.tilt) + ly * Math.cos(ptc.tilt);
                    const twinkle = 0.4 + 0.6 * Math.sin(timeSec * 2.1 + ptc.phase);
                    const pAlpha = twinkle * 0.7 * liveBlend;

                    ctx.fillStyle = ptc.gold
                        ? 'rgba(255, 217, 112, ' + pAlpha.toFixed(3) + ')'
                        : 'rgba(103, 232, 249, ' + pAlpha.toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(cx + rx, cy + ry, ptc.size, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            renderFloorReflection(timeSec, liveBlend, rotY);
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
