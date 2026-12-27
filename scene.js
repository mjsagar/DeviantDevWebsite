// Deviant Dev — hero 3D scene.
// An orderly field of graphite pillars, and the one piece that deviates: the
// Deviant Dev mark, extruded in brand lime, rising out of a crater in the grid.
import * as THREE from './vendor/three.module.min.js';

const LIME = new THREE.Color('#c1ff72');
const GRAPHITE = new THREE.Color('#16191d');
const BG = new THREE.Color('#07080a');

function markGeometry() {
    // Logo mark in a unit square (y up): a quarter disc pinned to the top-left
    // corner, plus a small quarter disc in the bottom-right corner.
    const a = new THREE.Shape();
    a.moveTo(0, 1);
    a.lineTo(1, 1);
    a.absarc(0, 1, 1, 0, -Math.PI / 2, true);
    a.lineTo(0, 1);

    const r = 0.36;
    const b = new THREE.Shape();
    b.moveTo(1, 0);
    b.lineTo(1, r);
    b.absarc(1, 0, r, Math.PI / 2, Math.PI, false);
    b.lineTo(1, 0);

    const geo = new THREE.ExtrudeGeometry([a, b], {
        depth: 0.28, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03,
        bevelSegments: 5, curveSegments: 64,
    });
    geo.center();
    return geo;
}

export function startScene(canvas, { reduceMotion = false } = {}) {
    const host = canvas.parentElement;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setClearColor(BG, 1);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(BG, 13, 32);

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);

    // Lights
    scene.add(new THREE.HemisphereLight('#d9e2ff', '#050506', 0.35));
    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(-7, 11, 9);
    scene.add(key);
    const rim = new THREE.DirectionalLight('#c1ff72', 0.7);
    rim.position.set(6, 0.8, -10);
    scene.add(rim);
    const glow = new THREE.PointLight('#c1ff72', 22, 8, 1.8);
    scene.add(glow);

    // Layout depends on viewport shape
    let layout;
    const computeLayout = (aspect) => {
        const narrow = aspect < 0.9;
        return narrow
            ? { cols: 22, rows: 22, mark: new THREE.Vector3(1.5, 1.2, 2.5), scale: 1.8, cam: new THREE.Vector3(0, 7.5, 17), look: new THREE.Vector3(0.4, 4.2, -1) }
            : { cols: 36, rows: 22, mark: new THREE.Vector3(5.6, 2.8, -0.5), scale: 2.7, cam: new THREE.Vector3(0, 6.2, 15.5), look: new THREE.Vector3(1.8, 1.0, 0) };
    };

    // Pillar field
    const pillarGeo = new THREE.BoxGeometry(0.84, 1, 0.84);
    pillarGeo.translate(0, 0.5, 0);
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, metalness: 0.4 });
    let field = null;
    let cells = [];

    const buildField = () => {
        if (field) { scene.remove(field); field.dispose(); }
        const { cols, rows, mark } = layout;
        field = new THREE.InstancedMesh(pillarGeo, pillarMat, cols * rows);
        cells = [];
        const ox = mark.x - (cols - 1) / 2;
        const oz = mark.z - (rows - 1) / 2 - 2;
        for (let i = 0; i < cols; i++) {
            for (let j = 0; j < rows; j++) {
                cells.push({ x: ox + i, z: oz + j, seed: Math.random() * Math.PI * 2 });
            }
        }
        cells.forEach((_, k) => field.setColorAt(k, GRAPHITE));
        scene.add(field);
    };

    // The mark
    const mark = new THREE.Mesh(markGeometry(), new THREE.MeshPhysicalMaterial({
        color: LIME, roughness: 0.25, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.15,
        emissive: LIME, emissiveIntensity: 0.18,
    }));
    scene.add(mark);

    // Pointer → ground position (smoothed)
    const ndc = new THREE.Vector2(0.4, -0.1);
    const target = new THREE.Vector3();
    const ground = new THREE.Vector3(3, 0, 1);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const ray = new THREE.Raycaster();
    let pointerActive = false;
    let lastMove = 0;
    if (!reduceMotion) {
        window.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch') return;
            ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
            pointerActive = true;
            lastMove = performance.now();
        }, { passive: true });
    }

    // Size
    const resize = () => {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        const aspect = w / h;
        const next = computeLayout(aspect);
        if (!layout || next.cols !== layout.cols) { layout = next; buildField(); } else layout = next;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, aspect < 0.9 ? 1.5 : 1.75));
        renderer.setSize(w, h, false);
        camera.aspect = aspect;
        camera.fov = aspect < 0.9 ? 44 : 36;
        scene.fog.near = aspect < 0.9 ? 15 : 13;
        scene.fog.far = aspect < 0.9 ? 38 : 32;
        camera.updateProjectionMatrix();
        mark.scale.setScalar(layout.scale);
        if (reduceMotion) frame(4.2);
    };

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();
    let scrollP = 0;

    function frame(t) {
        const { mark: m, cam, look } = layout;

        // Scroll drives a camera crane and lifts the mark away
        const p = reduceMotion ? 0 : scrollP;
        camera.position.set(cam.x + ndc.x * 0.6, cam.y + p * 5 + ndc.y * 0.35, cam.z - p * 4);
        camera.lookAt(look.x, look.y - p * 1.5, look.z);

        // Pointer ripple target: follow the cursor, or wander when idle
        if (pointerActive && performance.now() - lastMove < 4000) {
            ray.setFromCamera(ndc, camera);
            if (ray.ray.intersectPlane(plane, target)) ground.lerp(target, 0.08);
        } else {
            target.set(m.x + Math.sin(t * 0.35) * 6, 0, m.z + Math.cos(t * 0.27) * 4);
            ground.lerp(target, reduceMotion ? 1 : 0.02);
        }

        // Pillars
        for (let k = 0; k < cells.length; k++) {
            const c = cells[k];
            const wave = 0.42 + 0.26 * Math.sin(c.x * 0.42 + t * 0.7) * Math.cos(c.z * 0.36 + t * 0.55) + 0.08 * Math.sin(t * 1.3 + c.seed);
            const dx = c.x - ground.x, dz = c.z - ground.z;
            const bump = 1.5 * Math.exp(-(dx * dx + dz * dz) / 5);
            const mx = c.x - m.x, mz = c.z - m.z;
            const crater = Math.exp(-(mx * mx + mz * mz) / 7);
            const h = Math.max(0.06, (wave + bump) * (1 - 0.92 * crater));
            dummy.position.set(c.x, 0, c.z);
            dummy.scale.set(1, h, 1);
            dummy.updateMatrix();
            field.setMatrixAt(k, dummy.matrix);
            tmpColor.copy(GRAPHITE).lerp(LIME, Math.min(0.8, bump * 0.4 + crater * 0.08));
            field.setColorAt(k, tmpColor);
        }
        field.instanceMatrix.needsUpdate = true;
        field.instanceColor.needsUpdate = true;

        // The deviant piece
        mark.position.set(m.x, m.y + Math.sin(t * 0.9) * 0.18 + p * 2.2, m.z);
        mark.rotation.set(
            -0.32 + Math.sin(t * 0.5) * 0.08 - ndc.y * 0.18,
            -0.55 + Math.sin(t * 0.33) * 0.22 + ndc.x * 0.35 + p * 1.6,
            0.12 + Math.sin(t * 0.4) * 0.04,
        );
        glow.position.set(m.x, 0.9, m.z + 0.6);

        renderer.render(scene, camera);
    }

    resize();
    new ResizeObserver(resize).observe(host);

    if (reduceMotion) {
        frame(4.2);
        return Promise.resolve();
    }

    // Scroll progress through the hero
    const onScroll = () => { scrollP = Math.min(1, Math.max(0, window.scrollY / host.clientHeight)); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Only animate while the hero is on screen and the tab is visible
    let visible = true;
    let raf = 0;
    const clock = new THREE.Clock();
    const loop = () => {
        raf = 0;
        if (!visible || document.hidden) return;
        frame(clock.getElapsedTime());
        raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop); };
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; kick(); }).observe(host);
    document.addEventListener('visibilitychange', kick);

    return new Promise((resolve) => {
        frame(0);
        kick();
        requestAnimationFrame(() => resolve());
    });
}
