// =========================================================================
// ORXcoin ($ORX) - 3D Metaverse Digital Earth, Curved Energy Veins & Particles
// Lightweight Canvas 3D Projection with Auto-Throttling & Reduced-Motion Support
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

    const TARGET_FPS = prefersReducedMotion ? 1 : (lowHardware ? 24 : 50);
    const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

    // Stylized simplified continental polygons [lat, lon] in degrees
    const CONTINENT_POLYGONS = [
        // North America
        [[68, -162], [70, -135], [60, -110], [58, -78], [46, -64], [34, -77], [25, -81], [21, -97], [14, -87], [19, -104], [31, -116], [48, -125], [59, -142]],
        // South America
        [[11, -74], [8, -60], [-4, -36], [-18, -39], [-35, -56], [-53, -68], [-45, -74], [-18, -71], [-2, -80]],
        // Europe + Africa
        [[69, 18], [60, 30], [52, 22], [44, 28], [38, 16], [36, -6], [44, -9], [52, -4], [58, 6]],
        [[35, -6], [33, 11], [31, 32], [13, 44], [5, 49], [-12, 41], [-34, 20], [-20, 13], [4, 8], [14, -17], [26, -15]],
        // Asia
        [[68, 42], [72, 102], [65, 165], [52, 142], [38, 128], [23, 116], [10, 105], [14, 98], [22, 88], [8, 77], [24, 67], [30, 48], [42, 40], [54, 42]],
        // Australia
        [[-12, 131], [-18, 146], [-34, 151], [-38, 142], [-33, 115], [-21, 114]]
    ];

    // Generate dense digital surface dots inside continent polygons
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
    const step = lowHardware ? 9 : 6.5;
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

    // Digital network nodes & connection pairs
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

    // Curved electric energy veins around globe
    const ENERGY_VEINS = [
        { side: -1, yOff: -0.18, spread: 0.34, speed: 0.9, phase: 0.2, gold: true },
        { side: 1, yOff: -0.14, spread: 0.36, speed: 1.1, phase: 1.7, gold: false },
        { side: -1, yOff: 0.08, spread: 0.39, speed: 0.75, phase: 2.8, gold: false },
        { side: 1, yOff: 0.12, spread: 0.38, speed: 1.05, phase: 4.1, gold: true },
        { side: -0.45, yOff: 0.28, spread: 0.32, speed: 1.25, phase: 0.9, gold: true },
        { side: 0.45, yOff: 0.29, spread: 0.32, speed: 0.95, phase: 3.4, gold: false }
    ];

    // Orbiting light motes
    const PARTICLE_COUNT = prefersReducedMotion ? 0 : (lowHardware ? 10 : 22);
    const PARTICLES = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        PARTICLES.push({
            angle: (i / Math.max(1, PARTICLE_COUNT)) * Math.PI * 2,
            orbitRx: 0.95 + (i % 5) * 0.11,
            orbitRy: 0.36 + (i % 4) * 0.09,
            tilt: ((i % 3) - 1) * 0.32,
            speed: (0.28 + (i % 6) * 0.07) * (i % 2 === 0 ? 1 : -1),
            size: 1.1 + (i % 3) * 0.55,
            gold: i % 3 === 0,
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

        // Apply slight axial tilt
        const y1 = y0 * COS_TILT - z0 * SIN_TILT;
        const z1 = y0 * SIN_TILT + z0 * COS_TILT;

        return {
            x: cx + x0,
            y: cy + y1,
            z: z1,
            depth: z1 / radius
        };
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

        let rotY = 0.55;
        let lastFrameMs = 0;
        let lastTickMs = performance.now();
        let staticRendered = false;

        function renderFloorReflection(timeSec, live, currentRotY) {
            if (!floorCtx || !fWidth || !fHeight) return;
            floorCtx.clearRect(0, 0, fWidth, fHeight);

            const cx = fWidth * 0.5;
            const globeRadius = Math.min(fWidth * 0.34, fHeight * 0.62);
            const ry = fHeight * 0.34;
            const sway = prefersReducedMotion ? 0 : Math.sin(timeSec * 0.7) * 4;

            // 1. Soft cyan globe reflection & warm golden ORX coin reflection on wet dark marble
            const cyanReflect = floorCtx.createRadialGradient(
                cx + globeRadius * 0.08, ry * 0.85, globeRadius * 0.08,
                cx + globeRadius * 0.05, ry, globeRadius * 1.18
            );
            cyanReflect.addColorStop(0, live ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.12)');
            cyanReflect.addColorStop(0.55, live ? 'rgba(14, 116, 144, 0.12)' : 'rgba(14, 116, 144, 0.06)');
            cyanReflect.addColorStop(1, 'rgba(2, 6, 18, 0)');
            floorCtx.fillStyle = cyanReflect;
            floorCtx.beginPath();
            floorCtx.ellipse(cx + globeRadius * 0.04, ry, globeRadius * 1.18, fHeight * 0.42, 0, 0, Math.PI * 2);
            floorCtx.fill();

            const coinReflectX = cx - globeRadius * 0.36;
            const goldReflect = floorCtx.createRadialGradient(
                coinReflectX, ry * 0.82, 4,
                coinReflectX, ry * 0.95, globeRadius * 0.72
            );
            goldReflect.addColorStop(0, live ? 'rgba(255, 214, 102, 0.24)' : 'rgba(245, 195, 66, 0.13)');
            goldReflect.addColorStop(0.52, live ? 'rgba(245, 184, 46, 0.11)' : 'rgba(245, 184, 46, 0.05)');
            goldReflect.addColorStop(1, 'rgba(2, 6, 18, 0)');
            floorCtx.fillStyle = goldReflect;
            floorCtx.beginPath();
            floorCtx.ellipse(coinReflectX, ry * 0.92, globeRadius * 0.72, fHeight * 0.3, 0, 0, Math.PI * 2);
            floorCtx.fill();

            // 2. Inverted soft pillar light streaks extending smoothly down the marble floor
            const pillarOffsets = [-0.38, -0.26, 0.26, 0.38];
            for (let i = 0; i < pillarOffsets.length; i++) {
                const px = cx + fWidth * pillarOffsets[i];
                const isOuter = Math.abs(pillarOffsets[i]) > 0.32;
                const pGrad = floorCtx.createLinearGradient(px, 0, px, fHeight * 0.95);
                pGrad.addColorStop(0, isOuter ? 'rgba(245, 195, 66, 0.14)' : 'rgba(56, 189, 248, 0.12)');
                pGrad.addColorStop(0.45, 'rgba(245, 195, 66, 0.05)');
                pGrad.addColorStop(1, 'rgba(2, 5, 13, 0)');
                floorCtx.fillStyle = pGrad;
                floorCtx.fillRect(px - (isOuter ? 16 : 11), 0, isOuter ? 32 : 22, fHeight * 0.95);
            }

            // 3. Subtle shimmering meridian arcs mirrored onto the dark marble surface
            floorCtx.save();
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry * 0.95, globeRadius * 0.88, fHeight * 0.36, 0, 0, Math.PI * 2);
            floorCtx.clip();
            floorCtx.lineWidth = 1.0;
            for (let ring = 0; ring < 3; ring++) {
                const phase = (currentRotY * 0.8 + ring * 2.1) % (Math.PI * 2);
                const rx = Math.max(8, Math.abs(Math.cos(phase)) * globeRadius * 0.82);
                floorCtx.strokeStyle = ring === 1
                    ? 'rgba(245, 195, 66, ' + (live ? '0.16' : '0.08') + ')'
                    : 'rgba(56, 189, 248, ' + (live ? '0.18' : '0.09') + ')';
                floorCtx.beginPath();
                floorCtx.ellipse(cx + sway * 0.4, ry * 0.96, rx, fHeight * 0.31, 0, 0, Math.PI * 2);
                floorCtx.stroke();
            }
            floorCtx.restore();

            // 4. Delicate architectural perspective marble inlay arcs (no sharp borders)
            floorCtx.strokeStyle = 'rgba(245, 195, 66, 0.14)';
            floorCtx.lineWidth = 1;
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry * 0.88, fWidth * 0.42, fHeight * 0.34, 0, 0.08 * Math.PI, 0.92 * Math.PI);
            floorCtx.stroke();

            floorCtx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry * 0.92, fWidth * 0.56, fHeight * 0.46, 0, 0.06 * Math.PI, 0.94 * Math.PI);
            floorCtx.stroke();
        }

        function renderFrame(nowMs) {
            requestAnimationFrame(renderFrame);

            if (!isHomeStageVisible()) {
                lastTickMs = nowMs;
                return;
            }
            if (prefersReducedMotion && staticRendered) {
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
            const speedMult = live ? 1.0 : 0.42;
            if (!prefersReducedMotion) {
                rotY += dt * 0.22 * speedMult;
            }

            ctx.clearRect(0, 0, width, height);

            // Globe center & radius aligned to mining-stage.png
            const cx = width * 0.5;
            const cy = height * 0.475;
            const radius = width * 0.265;
            const timeSec = nowMs * 0.001;

            // 1. Soft Cyan Atmospheric Rim Halo
            const haloGrad = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius * 1.24);
            haloGrad.addColorStop(0, 'rgba(56, 189, 248, 0.02)');
            haloGrad.addColorStop(0.68, live ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.13)');
            haloGrad.addColorStop(0.88, live ? 'rgba(56, 189, 248, 0.12)' : 'rgba(56, 189, 248, 0.06)');
            haloGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = haloGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, radius * 1.24, 0, Math.PI * 2);
            ctx.fill();

            // Clip inner globe layers cleanly
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.clip();

            // Subtle spherical tint
            const sphereTint = ctx.createRadialGradient(
                cx - radius * 0.25,
                cy - radius * 0.25,
                radius * 0.1,
                cx,
                cy,
                radius
            );
            sphereTint.addColorStop(0, 'rgba(56, 189, 248, 0.10)');
            sphereTint.addColorStop(0.7, 'rgba(14, 116, 144, 0.08)');
            sphereTint.addColorStop(1, 'rgba(3, 10, 24, 0.22)');
            ctx.fillStyle = sphereTint;
            ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

            // 2. Latitude & Longitude Digital Grid Lines
            ctx.lineWidth = 0.7;
            for (let m = 0; m < 12; m++) {
                const lon = (m / 12) * Math.PI * 2;
                ctx.beginPath();
                let started = false;
                for (let lat = -84; lat <= 84; lat += 12) {
                    const pt = projectSpherePoint((lat * Math.PI) / 180, lon, rotY, radius, cx, cy);
                    if (pt.z >= -radius * 0.1) {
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
                ctx.strokeStyle = live ? 'rgba(56, 189, 248, 0.26)' : 'rgba(56, 189, 248, 0.16)';
                ctx.stroke();
            }

            for (let lat = -60; lat <= 60; lat += 30) {
                const latRad = (lat * Math.PI) / 180;
                ctx.beginPath();
                let started = false;
                for (let deg = 0; deg <= 360; deg += 15) {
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
                ctx.strokeStyle = lat === 0
                    ? (live ? 'rgba(245, 195, 66, 0.28)' : 'rgba(56, 189, 248, 0.2)')
                    : (live ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.14)');
                ctx.stroke();
            }

            // 3. Futuristic Continental Digital Dot Matrix
            for (let i = 0; i < LAND_DOTS.length; i++) {
                const d = LAND_DOTS[i];
                const pt = projectSpherePoint(d.latRad, d.lonRad, rotY, radius * 0.985, cx, cy);
                if (pt.z > 0) {
                    const alpha = Math.min(0.72, pt.depth * (live ? 0.72 : 0.45));
                    ctx.fillStyle = 'rgba(125, 224, 255, ' + alpha.toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, 1.05 + pt.depth * 0.55, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // 4. Curved Digital Data Links & Pulsing Nodes on Surface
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

                    const arcAlpha = Math.max(0.08, Math.min(0.45, ((a.depth + b.depth) * 0.5 + 0.3) * (live ? 0.46 : 0.26)));
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
                    ctx.strokeStyle = l % 2 === 0
                        ? 'rgba(56, 189, 248, ' + arcAlpha.toFixed(3) + ')'
                        : 'rgba(245, 195, 66, ' + (arcAlpha * 0.9).toFixed(3) + ')';
                    ctx.lineWidth = 1.0;
                    ctx.stroke();

                    // Traveling data pulse along arc
                    if (!prefersReducedMotion) {
                        const t = (timeSec * (live ? 0.42 : 0.2) + link[2]) % 1;
                        const inv = 1 - t;
                        const px = inv * inv * a.x + 2 * inv * t * cpx + t * t * b.x;
                        const py = inv * inv * a.y + 2 * inv * t * cpy + t * t * b.y;
                        ctx.fillStyle = l % 2 === 0 ? 'rgba(186, 242, 255, 0.88)' : 'rgba(255, 226, 138, 0.88)';
                        ctx.beginPath();
                        ctx.arc(px, py, 1.6, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }

            for (let n = 0; n < projNodes.length; n++) {
                const node = projNodes[n];
                if (node.pt.z > 0) {
                    const pulse = prefersReducedMotion ? 0.75 : (0.55 + 0.45 * Math.sin(timeSec * 2.2 + n));
                    const alpha = Math.min(0.9, node.pt.depth * pulse * (live ? 0.95 : 0.65));
                    ctx.fillStyle = node.gold
                        ? 'rgba(255, 217, 112, ' + alpha.toFixed(3) + ')'
                        : 'rgba(125, 232, 255, ' + alpha.toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(node.pt.x, node.pt.y, 2.0 + pulse * 0.8, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            ctx.restore();

            // Crisp cyan-gold outer globe boundary arc (drawn before coin mask so rim sits behind the coin)
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.strokeStyle = live ? 'rgba(56, 189, 248, 0.48)' : 'rgba(56, 189, 248, 0.28)';
            ctx.lineWidth = 1.25;
            ctx.stroke();

            // Softly carve out the integrated tilted 3D ORX coin silhouette so the rotating Earth sits cleanly behind it
            const coinCx = width * 0.39;
            const coinCy = height * 0.378;
            const coinRx = width * 0.136;
            const coinRy = height * 0.106;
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

            // Subtle living golden rim pulse around the angled 3D ORX coin
            const coinPulse = prefersReducedMotion ? 0.45 : (0.35 + 0.35 * Math.sin(timeSec * 1.8));
            ctx.save();
            ctx.translate(coinCx, coinCy);
            ctx.rotate(-0.14);
            ctx.beginPath();
            ctx.ellipse(0, 0, coinRx * 1.02, coinRy * 1.02, 0, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 222, 118, ' + ((live ? 0.36 : 0.16) * coinPulse).toFixed(3) + ')';
            ctx.lineWidth = live ? 2.0 : 1.2;
            ctx.stroke();
            ctx.restore();

            // 5. Living Curved Electric Energy Veins Around Globe
            for (let v = 0; v < ENERGY_VEINS.length; v++) {
                const vein = ENERGY_VEINS[v];
                const wave = prefersReducedMotion
                    ? 0.55
                    : (0.32 + 0.68 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * vein.speed * speedMult + vein.phase), 2));
                const veinAlpha = wave * (live ? 0.54 : 0.24);
                if (veinAlpha < 0.05) continue;

                const startX = cx + vein.side * radius * 0.68;
                const startY = cy + vein.yOff * radius;
                const endX = cx + vein.side * radius * (1.28 + vein.spread * 0.28);
                const endY = cy + (vein.yOff + 0.42) * radius;
                const cp1x = cx + vein.side * radius * (1.22 + Math.sin(timeSec * 0.9 + vein.phase) * 0.12);
                const cp1y = cy + (vein.yOff - 0.15) * radius;
                const cp2x = cx + vein.side * radius * (1.02 + Math.cos(timeSec * 0.8 + vein.phase) * 0.1);
                const cp2y = cy + (vein.yOff + 0.24) * radius;

                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
                ctx.strokeStyle = vein.gold
                    ? 'rgba(245, 195, 66, ' + veinAlpha.toFixed(3) + ')'
                    : 'rgba(56, 189, 248, ' + veinAlpha.toFixed(3) + ')';
                ctx.lineWidth = live ? 1.55 : 1.1;
                ctx.stroke();

                // Soft glowing energy spark traveling along the vein
                if (!prefersReducedMotion) {
                    const st = (timeSec * (live ? 0.55 : 0.24) + vein.phase * 0.3) % 1;
                    const u = 1 - st;
                    const sx = u * u * u * startX + 3 * u * u * st * cp1x + 3 * u * st * st * cp2x + st * st * st * endX;
                    const sy = u * u * u * startY + 3 * u * u * st * cp1y + 3 * u * st * st * cp2y + st * st * st * endY;
                    ctx.fillStyle = vein.gold
                        ? 'rgba(255, 232, 150, ' + Math.min(0.85, veinAlpha * 1.4).toFixed(3) + ')'
                        : 'rgba(170, 240, 255, ' + Math.min(0.85, veinAlpha * 1.4).toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // 6. Small Floating Orbital Energy Particles Around Globe
            for (let p = 0; p < PARTICLES.length; p++) {
                const ptc = PARTICLES[p];
                const ang = ptc.angle + timeSec * ptc.speed * speedMult;
                const lx = Math.cos(ang) * radius * ptc.orbitRx;
                const ly = Math.sin(ang) * radius * ptc.orbitRy;
                const rx = lx * Math.cos(ptc.tilt) - ly * Math.sin(ptc.tilt);
                const ry = lx * Math.sin(ptc.tilt) + ly * Math.cos(ptc.tilt);
                const twinkle = 0.4 + 0.6 * Math.sin(timeSec * 2.1 + ptc.phase);
                const pAlpha = twinkle * (live ? 0.72 : 0.35);

                ctx.fillStyle = ptc.gold
                    ? 'rgba(255, 217, 112, ' + pAlpha.toFixed(3) + ')'
                    : 'rgba(103, 232, 249, ' + pAlpha.toFixed(3) + ')';
                ctx.beginPath();
                ctx.arc(cx + rx, cy + ry, ptc.size, 0, Math.PI * 2);
                ctx.fill();
            }

            renderFloorReflection(timeSec, live, rotY);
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
