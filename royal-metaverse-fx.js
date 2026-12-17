// =========================================================================
// ORXcoin ($ORX) - 3D Metaverse Earth, Wrapping Veins/Roots, Glowing Coin & Marble Reflections
// Balanced Royal Lighting + Lightweight 3D Projection (v5.4)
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

    // Stylized continental polygons [lat, lon] in degrees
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

    // Digital network nodes & connection pairs across continents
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

    // 3D Energy Ribbons wrapping completely around the Earth (back pass + front pass)
    const WRAP_RINGS = [
        { tiltX: 0.42, tiltZ: -0.26, radiusMult: 1.13, speed: 0.52, gold: true, phase: 0.1 },
        { tiltX: -0.34, tiltZ: 0.28, radiusMult: 1.17, speed: -0.44, gold: false, phase: 1.9 },
        { tiltX: 0.18, tiltZ: 0.14, radiusMult: 1.09, speed: 0.61, gold: true, phase: 3.3 },
        { tiltX: -0.52, tiltZ: -0.18, radiusMult: 1.21, speed: -0.38, gold: false, phase: 4.8 }
    ];

    // Luminous Root Veins descending from globe lower hemisphere into the royal pedestal
    const ROOT_VEINS = [
        { startX: -0.44, endX: -1.16, reachY: 1.46, curve: -0.24, speed: 0.85, phase: 0.2, gold: true },
        { startX: -0.22, endX: -0.68, reachY: 1.56, curve: -0.14, speed: 1.05, phase: 1.5, gold: false },
        { startX: -0.08, endX: -0.26, reachY: 1.62, curve: -0.08, speed: 0.92, phase: 2.9, gold: true },
        { startX: 0.08, endX: 0.28, reachY: 1.62, curve: 0.09, speed: 0.98, phase: 3.7, gold: false },
        { startX: 0.24, endX: 0.72, reachY: 1.55, curve: 0.16, speed: 1.12, phase: 0.8, gold: true },
        { startX: 0.44, endX: 1.16, reachY: 1.45, curve: 0.25, speed: 0.88, phase: 4.4, gold: false }
    ];

    // Orbiting light motes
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

        // Rotate around X (perspective depth)
        const cosX = Math.cos(ring.tiltX);
        const sinX = Math.sin(ring.tiltX);
        const y1 = y0 * cosX - z0 * sinX;
        const z1 = y0 * sinX + z0 * cosX;

        // Rotate around Z (diagonal orbital plane)
        const cosZ = Math.cos(ring.tiltZ);
        const sinZ = Math.sin(ring.tiltZ);
        const x2 = x0 * cosZ - y1 * sinZ;
        const y2 = x0 * sinZ + y1 * cosZ;

        return { x: cx + x2, y: cy + y2, z: z1 };
    }

    function drawWrapRingPass(ctx, ring, cx, cy, radius, timeSec, live, frontPass) {
        const segments = 56;
        const baseAlpha = live ? (ring.gold ? 0.42 : 0.36) : (ring.gold ? 0.22 : 0.18);
        const glowColor = ring.gold ? 'rgba(255, 214, 98, ' : 'rgba(78, 224, 255, ';

        ctx.save();
        ctx.lineCap = 'round';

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
                ctx.strokeStyle = glowColor + (baseAlpha * (frontPass ? 0.32 : 0.14)).toFixed(3) + ')';
                ctx.lineWidth = frontPass ? 5.2 : 3.2;
            } else {
                ctx.strokeStyle = glowColor + (baseAlpha * (frontPass ? 1.0 : 0.44)).toFixed(3) + ')';
                ctx.lineWidth = frontPass ? 1.55 : 1.05;
            }
            ctx.stroke();
        }

        // Traveling luminous spark along this wrapping ring
        if (!prefersReducedMotion) {
            for (let k = 0; k < 2; k++) {
                const sparkTheta = (timeSec * ring.speed * (live ? 1.0 : 0.48) + ring.phase + k * Math.PI) % (Math.PI * 2);
                const sp = projectWrapRingPoint(sparkTheta, ring, cx, cy, radius);
                const onSide = frontPass ? (sp.z >= 0) : (sp.z < 0);
                if (onSide) {
                    const sparkAlpha = frontPass ? (live ? 0.88 : 0.5) : 0.32;
                    ctx.fillStyle = ring.gold
                        ? 'rgba(255, 236, 168, ' + sparkAlpha.toFixed(2) + ')'
                        : 'rgba(186, 246, 255, ' + sparkAlpha.toFixed(2) + ')';
                    ctx.beginPath();
                    ctx.arc(sp.x, sp.y, frontPass ? 2.2 : 1.4, 0, Math.PI * 2);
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

        let rotY = 0.6;
        let lastFrameMs = 0;
        let lastTickMs = performance.now();
        let staticRendered = false;

        function renderFloorReflection(timeSec, live, currentRotY) {
            if (!floorCtx || !fWidth || !fHeight) return;
            floorCtx.clearRect(0, 0, fWidth, fHeight);

            const cx = fWidth * 0.5;
            const globeRadius = Math.min(fWidth * 0.34, fHeight * 0.66);
            const ry = fHeight * 0.34;
            const sway = prefersReducedMotion ? 0 : Math.sin(timeSec * 0.65) * 3;

            // 1. Royal marble specular surface pool & concentric sanctuary rings
            const floorGlow = floorCtx.createRadialGradient(cx, ry * 0.85, 12, cx, ry, globeRadius * 1.45);
            floorGlow.addColorStop(0, live ? 'rgba(56, 189, 248, 0.24)' : 'rgba(56, 189, 248, 0.14)');
            floorGlow.addColorStop(0.45, live ? 'rgba(245, 195, 66, 0.13)' : 'rgba(245, 195, 66, 0.07)');
            floorGlow.addColorStop(1, 'rgba(2, 6, 18, 0)');
            floorCtx.fillStyle = floorGlow;
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry * 0.92, globeRadius * 1.42, fHeight * 0.44, 0, 0, Math.PI * 2);
            floorCtx.fill();

            // Subtle gold & cyan palace floor inlay rings
            floorCtx.strokeStyle = 'rgba(245, 195, 66, 0.22)';
            floorCtx.lineWidth = 1.1;
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry * 0.84, fWidth * 0.38, fHeight * 0.26, 0, 0.04 * Math.PI, 0.96 * Math.PI);
            floorCtx.stroke();

            floorCtx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry * 0.92, fWidth * 0.52, fHeight * 0.38, 0, 0.04 * Math.PI, 0.96 * Math.PI);
            floorCtx.stroke();

            // 2. Clear mirrored inverted Earth globe silhouette & rotating cyan meridians
            floorCtx.save();
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry * 0.94, globeRadius * 0.86, fHeight * 0.35, 0, 0, Math.PI * 2);
            floorCtx.clip();

            const globeMirror = floorCtx.createRadialGradient(
                cx + globeRadius * 0.12, ry * 0.82, globeRadius * 0.05,
                cx + globeRadius * 0.04, ry * 0.96, globeRadius * 0.86
            );
            globeMirror.addColorStop(0, live ? 'rgba(94, 224, 255, 0.34)' : 'rgba(56, 189, 248, 0.20)');
            globeMirror.addColorStop(0.65, live ? 'rgba(14, 116, 144, 0.18)' : 'rgba(14, 116, 144, 0.10)');
            globeMirror.addColorStop(1, 'rgba(3, 10, 24, 0)');
            floorCtx.fillStyle = globeMirror;
            floorCtx.fillRect(cx - globeRadius, ry * 0.4, globeRadius * 2, fHeight * 0.65);

            // Rotating mirrored globe grid curves on the polished floor
            floorCtx.lineWidth = 1.05;
            for (let ring = 0; ring < 4; ring++) {
                const phase = (currentRotY + ring * (Math.PI / 2)) % (Math.PI * 2);
                const rx = Math.max(8, Math.abs(Math.cos(phase)) * globeRadius * 0.78);
                floorCtx.strokeStyle = ring === 1
                    ? 'rgba(255, 217, 112, ' + (live ? '0.24' : '0.13') + ')'
                    : 'rgba(110, 231, 255, ' + (live ? '0.26' : '0.14') + ')';
                floorCtx.beginPath();
                floorCtx.ellipse(cx + sway * 0.45, ry * 0.94, rx, fHeight * 0.31, 0, 0, Math.PI * 2);
                floorCtx.stroke();
            }

            // Mirrored continent shimmer blotches rotating with currentRotY
            for (let d = 0; d < 18; d++) {
                const lon = ((d * 20) * Math.PI) / 180 + currentRotY;
                if (Math.cos(lon) > 0) {
                    const mx = cx + Math.sin(lon) * globeRadius * 0.66;
                    const my = ry * 0.92 + Math.sin(d * 1.9) * fHeight * 0.15;
                    floorCtx.fillStyle = 'rgba(125, 228, 255, ' + ((live ? 0.22 : 0.12) * Math.cos(lon)).toFixed(3) + ')';
                    floorCtx.beginPath();
                    floorCtx.ellipse(mx, my, 10, 4.5, 0, 0, Math.PI * 2);
                    floorCtx.fill();
                }
            }
            floorCtx.restore();

            // Subtle mirrored globe horizon rim on marble
            floorCtx.strokeStyle = 'rgba(56, 189, 248, ' + (live ? '0.24' : '0.14') + ')';
            floorCtx.lineWidth = 1.1;
            floorCtx.beginPath();
            floorCtx.ellipse(cx, ry * 0.94, globeRadius * 0.86, fHeight * 0.35, 0, 0, Math.PI * 2);
            floorCtx.stroke();

            // 3. Clear warm golden ORX coin mirror reflection directly below coin left-center position
            const coinReflectX = cx - globeRadius * 0.38;
            const coinReflectY = ry * 0.86;
            const coinReflect = floorCtx.createRadialGradient(
                coinReflectX, coinReflectY, 3,
                coinReflectX, coinReflectY + 6, globeRadius * 0.56
            );
            coinReflect.addColorStop(0, live ? 'rgba(255, 228, 138, 0.38)' : 'rgba(245, 195, 66, 0.22)');
            coinReflect.addColorStop(0.42, live ? 'rgba(245, 184, 46, 0.20)' : 'rgba(245, 184, 46, 0.10)');
            coinReflect.addColorStop(1, 'rgba(2, 6, 18, 0)');
            floorCtx.fillStyle = coinReflect;
            floorCtx.beginPath();
            floorCtx.ellipse(coinReflectX, coinReflectY + 6, globeRadius * 0.56, fHeight * 0.22, -0.06, 0, Math.PI * 2);
            floorCtx.fill();

            // Mirrored golden coin rim glimmer on floor
            floorCtx.strokeStyle = 'rgba(255, 217, 112, ' + (live ? '0.28' : '0.15') + ')';
            floorCtx.lineWidth = 1.1;
            floorCtx.beginPath();
            floorCtx.ellipse(coinReflectX, coinReflectY + 2, globeRadius * 0.31, fHeight * 0.11, -0.06, 0, Math.PI * 2);
            floorCtx.stroke();

            // 4. Mirrored golden & cyan pillar light beams down the polished floor
            const pillarOffsets = [-0.38, -0.26, 0.26, 0.38];
            for (let i = 0; i < pillarOffsets.length; i++) {
                const px = cx + fWidth * pillarOffsets[i];
                const isOuter = Math.abs(pillarOffsets[i]) > 0.32;
                const pGrad = floorCtx.createLinearGradient(px, 0, px, fHeight * 0.92);
                pGrad.addColorStop(0, isOuter ? 'rgba(255, 210, 92, 0.22)' : 'rgba(56, 189, 248, 0.16)');
                pGrad.addColorStop(0.48, 'rgba(245, 195, 66, 0.07)');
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
            const speedMult = live ? 1.0 : 0.48;
            if (!prefersReducedMotion) {
                // Smooth visible planetary rotation
                rotY += dt * (live ? 0.42 : 0.20);
            }

            ctx.clearRect(0, 0, width, height);

            // Globe & coin aligned to mining-stage.png
            const cx = width * 0.5;
            const cy = height * 0.475;
            const radius = width * 0.268;
            const timeSec = nowMs * 0.001;

            // Coin center on globe's upper-left
            const coinCx = width * 0.39;
            const coinCy = height * 0.378;
            const coinRx = width * 0.138;
            const coinRy = height * 0.107;

            // 1. Back half of 3D wrapping energy veins (passes BEHIND the globe)
            for (let r = 0; r < WRAP_RINGS.length; r++) {
                drawWrapRingPass(ctx, WRAP_RINGS[r], cx, cy, radius, timeSec, live, false);
            }

            // 2. Soft Cyan Atmospheric Rim Halo (comfortable, non-blinding)
            const haloGrad = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius * 1.24);
            haloGrad.addColorStop(0, 'rgba(56, 189, 248, 0.02)');
            haloGrad.addColorStop(0.68, live ? 'rgba(56, 189, 248, 0.21)' : 'rgba(56, 189, 248, 0.13)');
            haloGrad.addColorStop(0.88, live ? 'rgba(56, 189, 248, 0.10)' : 'rgba(56, 189, 248, 0.05)');
            haloGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = haloGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, radius * 1.24, 0, Math.PI * 2);
            ctx.fill();

            // Clip inner rotating Earth sphere
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.clip();

            // 3D spherical daylight/night terminator gradient
            const sphereTint = ctx.createRadialGradient(
                cx + radius * 0.28,
                cy - radius * 0.24,
                radius * 0.08,
                cx - radius * 0.1,
                cy + radius * 0.1,
                radius * 1.05
            );
            sphereTint.addColorStop(0, 'rgba(72, 205, 255, 0.14)');
            sphereTint.addColorStop(0.62, 'rgba(14, 116, 144, 0.10)');
            sphereTint.addColorStop(1, 'rgba(3, 10, 24, 0.28)');
            ctx.fillStyle = sphereTint;
            ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

            // Latitude & Longitude Rotating Digital Grid Lines
            ctx.lineWidth = 0.72;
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
                ctx.strokeStyle = live ? 'rgba(74, 212, 255, 0.30)' : 'rgba(56, 189, 248, 0.18)';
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
                ctx.strokeStyle = lat === 0
                    ? (live ? 'rgba(255, 210, 92, 0.34)' : 'rgba(56, 189, 248, 0.22)')
                    : (live ? 'rgba(74, 212, 255, 0.24)' : 'rgba(56, 189, 248, 0.15)');
                ctx.stroke();
            }

            // Continental Digital Matrix (clearly rotating continents)
            for (let i = 0; i < LAND_DOTS.length; i++) {
                const d = LAND_DOTS[i];
                const pt = projectSpherePoint(d.latRad, d.lonRad, rotY, radius * 0.985, cx, cy);
                if (pt.z > 0) {
                    const alpha = Math.min(0.76, pt.depth * (live ? 0.76 : 0.48));
                    ctx.fillStyle = 'rgba(138, 232, 255, ' + alpha.toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, 1.05 + pt.depth * 0.52, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Curved Digital Data Links & Pulsing Network Nodes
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

                    const arcAlpha = Math.max(0.08, Math.min(0.44, ((a.depth + b.depth) * 0.5 + 0.3) * (live ? 0.45 : 0.25)));
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
                    ctx.strokeStyle = l % 2 === 0
                        ? 'rgba(56, 189, 248, ' + arcAlpha.toFixed(3) + ')'
                        : 'rgba(245, 195, 66, ' + (arcAlpha * 0.92).toFixed(3) + ')';
                    ctx.lineWidth = 1.0;
                    ctx.stroke();

                    if (!prefersReducedMotion) {
                        const t = (timeSec * (live ? 0.42 : 0.22) + link[2]) % 1;
                        const inv = 1 - t;
                        const px = inv * inv * a.x + 2 * inv * t * cpx + t * t * b.x;
                        const py = inv * inv * a.y + 2 * inv * t * cpy + t * t * b.y;
                        ctx.fillStyle = l % 2 === 0 ? 'rgba(186, 242, 255, 0.85)' : 'rgba(255, 226, 138, 0.85)';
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
                    const alpha = Math.min(0.85, node.pt.depth * pulse * (live ? 0.88 : 0.6));
                    ctx.fillStyle = node.gold
                        ? 'rgba(255, 217, 112, ' + alpha.toFixed(3) + ')'
                        : 'rgba(125, 232, 255, ' + alpha.toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(node.pt.x, node.pt.y, 1.9 + pulse * 0.7, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            ctx.restore();

            // Outer Earth Rim
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.strokeStyle = live ? 'rgba(74, 212, 255, 0.46)' : 'rgba(56, 189, 248, 0.28)';
            ctx.lineWidth = 1.25;
            ctx.stroke();

            // Softly carve globe silhouette under the tilted golden ORX coin so rotating globe stays behind coin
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

            // 3. Front half of 3D wrapping energy veins (passes OVER globe circumference)
            for (let r = 0; r < WRAP_RINGS.length; r++) {
                drawWrapRingPass(ctx, WRAP_RINGS[r], cx, cy, radius, timeSec, live, true);
            }

            // 4. Warm Balanced Glowing Golden ORX Coin Aura + Specular Sheen Sweep
            const coinPulse = prefersReducedMotion ? 0.65 : (0.55 + 0.45 * Math.sin(timeSec * 1.65));
            ctx.save();
            ctx.translate(coinCx, coinCy);
            ctx.rotate(-0.14);

            // Warm outer golden halo around coin (balanced luminance)
            const coinGlow = ctx.createRadialGradient(0, 0, coinRx * 0.74, 0, 0, coinRx * 1.28);
            coinGlow.addColorStop(0, 'rgba(255, 224, 128, ' + ((live ? 0.22 : 0.14) * coinPulse).toFixed(3) + ')');
            coinGlow.addColorStop(0.55, 'rgba(245, 184, 46, ' + ((live ? 0.16 : 0.10) * coinPulse).toFixed(3) + ')');
            coinGlow.addColorStop(1, 'rgba(245, 184, 46, 0)');
            ctx.fillStyle = coinGlow;
            ctx.beginPath();
            ctx.ellipse(0, 0, coinRx * 1.28, coinRy * 1.28, 0, 0, Math.PI * 2);
            ctx.fill();

            // Subtle sweeping metallic gold specular sheen over coin face
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(0, 0, coinRx * 0.96, coinRy * 0.96, 0, 0, Math.PI * 2);
            ctx.clip();
            const sheenOffset = prefersReducedMotion ? 0 : (((timeSec * 0.36) % 2.4) - 1.2) * coinRx * 1.4;
            const sheenGrad = ctx.createLinearGradient(sheenOffset - coinRx * 0.42, -coinRy, sheenOffset + coinRx * 0.42, coinRy);
            sheenGrad.addColorStop(0, 'rgba(255, 232, 150, 0)');
            sheenGrad.addColorStop(0.5, 'rgba(255, 238, 178, ' + (live ? '0.24' : '0.14') + ')');
            sheenGrad.addColorStop(1, 'rgba(255, 232, 150, 0)');
            ctx.fillStyle = sheenGrad;
            ctx.fillRect(-coinRx * 1.1, -coinRy * 1.1, coinRx * 2.2, coinRy * 2.2);
            ctx.restore();

            // Refined golden coin bevel highlight ring
            ctx.beginPath();
            ctx.ellipse(0, 0, coinRx * 1.0, coinRy * 1.0, 0, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 224, 122, ' + ((live ? 0.56 : 0.34) * (0.7 + 0.3 * coinPulse)).toFixed(3) + ')';
            ctx.lineWidth = live ? 2.1 : 1.4;
            ctx.stroke();
            ctx.restore();

            // 5. Luminous Branching Roots Anchoring Earth to Royal Marble Pedestal
            for (let v = 0; v < ROOT_VEINS.length; v++) {
                const root = ROOT_VEINS[v];
                const wave = prefersReducedMotion
                    ? 0.65
                    : (0.42 + 0.58 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * root.speed * speedMult + root.phase), 2));
                const rootAlpha = wave * (live ? 0.52 : 0.28);

                const sx = cx + root.startX * radius;
                const sy = cy + radius * 0.78;
                const ex = cx + root.endX * radius;
                const ey = cy + radius * root.reachY;
                const c1x = sx + root.curve * radius * 0.8 + Math.sin(timeSec * 0.9 + root.phase) * 3;
                const c1y = sy + radius * 0.28;
                const c2x = ex - root.curve * radius * 0.45;
                const c2y = ey - radius * 0.22;

                const strokeColor = root.gold ? 'rgba(255, 212, 92, ' : 'rgba(72, 220, 255, ';

                // Soft outer luminous root aura
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
                ctx.strokeStyle = strokeColor + (rootAlpha * 0.32).toFixed(3) + ')';
                ctx.lineWidth = 4.4;
                ctx.stroke();

                // Crisp glowing root core
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
                ctx.strokeStyle = strokeColor + rootAlpha.toFixed(3) + ')';
                ctx.lineWidth = live ? 1.45 : 1.05;
                ctx.stroke();

                // Small tributary branch
                const bx = (sx + ex) * 0.5 + root.curve * radius * 0.3;
                const by = (sy + ey) * 0.52;
                const bex = ex + root.curve * radius * 0.42;
                const bey = ey - radius * 0.08;
                ctx.beginPath();
                ctx.moveTo(bx, by);
                ctx.quadraticCurveTo((bx + bex) * 0.5, by + radius * 0.14, bex, bey);
                ctx.strokeStyle = strokeColor + (rootAlpha * 0.68).toFixed(3) + ')';
                ctx.lineWidth = 1.0;
                ctx.stroke();

                // Energy spark rising along root into globe
                if (!prefersReducedMotion) {
                    const st = 1 - ((timeSec * (live ? 0.52 : 0.26) + root.phase * 0.25) % 1);
                    const u = 1 - st;
                    const rx = u * u * u * sx + 3 * u * u * st * c1x + 3 * u * st * st * c2x + st * st * st * ex;
                    const ry = u * u * u * sy + 3 * u * u * st * c1y + 3 * u * st * st * c2y + st * st * st * ey;
                    ctx.fillStyle = root.gold
                        ? 'rgba(255, 236, 166, ' + Math.min(0.86, rootAlpha * 1.45).toFixed(3) + ')'
                        : 'rgba(186, 246, 255, ' + Math.min(0.86, rootAlpha * 1.45).toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(rx, ry, 1.85, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // 6. Floating Orbital Light Motes
            for (let p = 0; p < PARTICLES.length; p++) {
                const ptc = PARTICLES[p];
                const ang = ptc.angle + timeSec * ptc.speed * speedMult;
                const lx = Math.cos(ang) * radius * ptc.orbitRx;
                const ly = Math.sin(ang) * radius * ptc.orbitRy;
                const rx = lx * Math.cos(ptc.tilt) - ly * Math.sin(ptc.tilt);
                const ry = lx * Math.sin(ptc.tilt) + ly * Math.cos(ptc.tilt);
                const twinkle = 0.4 + 0.6 * Math.sin(timeSec * 2.1 + ptc.phase);
                const pAlpha = twinkle * (live ? 0.68 : 0.36);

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
