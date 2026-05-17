/* ============================================================
   JVMora — "The Java Forge"
   3D Coffee Cup Reactor · Keyword Steam · Code Rain
   ============================================================ */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// ── COLORS ──
const C = {
    bg: 0x080604, ember: 0xff6b00, amber: 0xe8a317,
    copper: 0xb87333, coffee: 0x3c1518, terminal: 0x39ff14,
    cream: 0xf5e6c8, dark: 0x1a0f08,
};

// ── CODE RAIN (2D canvas behind Three.js) ──
const KEYWORDS = [
    'class','void','int','new','static','final','return','if','for',
    'while','try','catch','throw','public','private','import','extends',
    'implements','abstract','interface','synchronized','volatile',
    'Thread','Object','String','byte[]','null','true','false','super',
    'this','break','switch','case','default','enum','record','sealed',
    'var','yield','module','JVM','GC','heap',
];

class CodeRain {
    constructor() {
        this.canvas = document.getElementById('code-rain-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        this.cols = Math.floor(this.w / 18);
        this.drops = Array.from({ length: this.cols }, () => Math.random() * -50);
        window.addEventListener('resize', () => this.resize());
    }
    resize() {
        this.w = this.canvas.width = window.innerWidth;
        this.h = this.canvas.height = window.innerHeight;
    }
    draw() {
        this.ctx.fillStyle = 'rgba(8,6,4,0.12)';
        this.ctx.fillRect(0, 0, this.w, this.h);
        this.ctx.font = '13px "Azeret Mono", monospace';
        for (let i = 0; i < this.cols; i++) {
            const word = KEYWORDS[Math.floor(Math.random() * KEYWORDS.length)];
            const x = i * 18;
            const y = this.drops[i] * 16;
            const alpha = 0.15 + Math.random() * 0.25;
            this.ctx.fillStyle = `rgba(255,107,0,${alpha})`;
            this.ctx.fillText(word.charAt(Math.floor(Math.random() * word.length)), x, y);
            if (y > this.h && Math.random() > 0.975) this.drops[i] = 0;
            this.drops[i] += 0.4 + Math.random() * 0.3;
        }
    }
}
const codeRain = new CodeRain();

// ── THREE.JS SCENE ──
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(C.bg);
scene.fog = new THREE.FogExp2(C.bg, 0.025);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 2.5, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
container.appendChild(renderer.domElement);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.0, 0.5, 0.8);
composer.addPass(bloom);

// ── LIGHTING ──
scene.add(new THREE.AmbientLight(0x221100, 0.4));
const keyLight = new THREE.PointLight(C.ember, 4, 40);
keyLight.position.set(3, 6, 5);
scene.add(keyLight);
const fillLight = new THREE.PointLight(C.amber, 2, 30);
fillLight.position.set(-4, 2, 6);
scene.add(fillLight);
const rimLight = new THREE.PointLight(C.copper, 1.5, 25);
rimLight.position.set(0, -2, -5);
scene.add(rimLight);
// Inner glow inside cup
const innerLight = new THREE.PointLight(C.ember, 3, 5);
innerLight.position.set(0, 2.2, 0);
scene.add(innerLight);

// ── COFFEE CUP (LatheGeometry) ──
const cupGroup = new THREE.Group();
const cupProfile = [
    [0.01,0],[0.9,0],[0.95,0.05],[1.0,0.35],[1.05,0.85],
    [1.08,1.4],[1.12,1.9],[1.16,2.15],[1.19,2.22],[1.16,2.28],
    [1.1,2.22],[1.05,1.9],[1.0,1.4],[0.95,0.85],[0.9,0.35],
    [0.85,0.18],[0.01,0.18],
].map(([x, y]) => new THREE.Vector2(x, y));

const cupGeo = new THREE.LatheGeometry(cupProfile, 64);

// Fresnel edge-glow shader
const cupMat = new THREE.ShaderMaterial({
    uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(C.dark) },
        uGlow: { value: new THREE.Color(C.ember) },
    },
    vertexShader: `
        varying vec3 vNormal; varying vec3 vViewDir; varying vec2 vUv;
        void main(){
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position,1.0);
            vViewDir = normalize(-mv.xyz);
            vUv = uv;
            gl_Position = projectionMatrix * mv;
        }`,
    fragmentShader: `
        uniform vec3 uColor; uniform vec3 uGlow; uniform float uTime;
        varying vec3 vNormal; varying vec3 vViewDir; varying vec2 vUv;
        void main(){
            float fresnel = pow(1.0 - abs(dot(vNormal, vViewDir)), 2.5);
            float scanline = sin(vUv.y * 80.0 + uTime * 2.0) * 0.03;
            vec3 col = mix(uColor, uGlow, fresnel * 0.9 + scanline);
            float alpha = 0.3 + fresnel * 0.7;
            gl_FragColor = vec4(col, alpha);
        }`,
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
});
const cupMesh = new THREE.Mesh(cupGeo, cupMat);
cupGroup.add(cupMesh);

// Wireframe overlay
const wireGeo = new THREE.LatheGeometry(cupProfile, 32);
const wireMat = new THREE.MeshBasicMaterial({ color: C.ember, wireframe: true, transparent: true, opacity: 0.06 });
cupGroup.add(new THREE.Mesh(wireGeo, wireMat));

// ── HANDLE (TubeGeometry) ──
const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.12, 1.7, 0), new THREE.Vector3(1.55, 1.6, 0),
    new THREE.Vector3(1.65, 1.1, 0), new THREE.Vector3(1.55, 0.55, 0),
    new THREE.Vector3(1.08, 0.45, 0),
]);
const handleGeo = new THREE.TubeGeometry(handleCurve, 24, 0.055, 8, false);
const handleMat = new THREE.MeshStandardMaterial({ color: C.dark, metalness: 0.7, roughness: 0.3, emissive: C.ember, emissiveIntensity: 0.15 });
cupGroup.add(new THREE.Mesh(handleGeo, handleMat));

// ── COFFEE LIQUID SURFACE ──
const liquidGeo = new THREE.CircleGeometry(0.84, 48);
const liquidMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
        uniform float uTime; varying vec2 vUv;
        void main(){
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            float swirl = sin(atan(p.y,p.x)*3.0 + uTime*1.5 + r*4.0)*0.5+0.5;
            vec3 c1 = vec3(0.24,0.08,0.04);
            vec3 c2 = vec3(0.5,0.2,0.05);
            vec3 col = mix(c1,c2,swirl*(1.0-r));
            float steam = sin(r*8.0-uTime*3.0)*0.1;
            col += vec3(1.0,0.4,0.1)*steam*(1.0-r);
            gl_FragColor = vec4(col, 0.92);
        }`,
    transparent: true,
});
const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
liquidMesh.rotation.x = -Math.PI / 2;
liquidMesh.position.y = 2.05;
cupGroup.add(liquidMesh);

// ── SAUCER PLATFORM ──
const saucerGeo = new THREE.CylinderGeometry(1.8, 1.9, 0.08, 64);
const saucerMat = new THREE.MeshStandardMaterial({ color: 0x0f0a06, metalness: 0.8, roughness: 0.2, emissive: C.ember, emissiveIntensity: 0.05 });
const saucer = new THREE.Mesh(saucerGeo, saucerMat);
saucer.position.y = -0.04;
cupGroup.add(saucer);

// Saucer ring
const ringGeo = new THREE.TorusGeometry(1.85, 0.015, 8, 64);
const ringMat = new THREE.MeshBasicMaterial({ color: C.ember, transparent: true, opacity: 0.3 });
const saucerRing = new THREE.Mesh(ringGeo, ringMat);
saucerRing.rotation.x = Math.PI / 2;
saucerRing.position.y = 0.01;
cupGroup.add(saucerRing);

cupGroup.position.y = -1.2;
scene.add(cupGroup);

// ── STEAM PARTICLES ──
const STEAM_COUNT = 300;
const steamGeo = new THREE.BufferGeometry();
const steamPos = new Float32Array(STEAM_COUNT * 3);
const steamAlpha = new Float32Array(STEAM_COUNT);
const steamVel = [];

for (let i = 0; i < STEAM_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.6;
    steamPos[i * 3] = Math.cos(angle) * r;
    steamPos[i * 3 + 1] = 2.1 + Math.random() * 3;
    steamPos[i * 3 + 2] = Math.sin(angle) * r;
    steamAlpha[i] = Math.random();
    steamVel.push({ speed: 0.005 + Math.random() * 0.01, drift: (Math.random() - 0.5) * 0.003 });
}

steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
const steamMat = new THREE.PointsMaterial({
    color: C.cream, size: 0.08, transparent: true, opacity: 0.25,
    blending: THREE.AdditiveBlending, depthWrite: false,
});
const steam = new THREE.Points(steamGeo, steamMat);
steam.position.y = -1.2;
scene.add(steam);

// ── KEYWORD STEAM SPRITES ──
const JAVA_TERMS = [
    'Thread.start()','new Object()','gc()','synchronized','volatile',
    '.class','ClassLoader','ByteBuffer','JVM','StructuredTaskScope',
    'sealed','record','pattern','virtual','ReentrantLock','StampedLock',
    'ForkJoinPool','ZGC','WeakRef','Cleaner',
];
const keywordSprites = [];

function makeTextSprite(text) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 256; canvas.height = 48;
    ctx.font = 'bold 20px "Azeret Mono", monospace';
    ctx.fillStyle = 'rgba(255,107,0,0.7)';
    ctx.textAlign = 'center';
    ctx.fillText(text, 128, 30);
    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.8, 0.35, 1);
    return sprite;
}

for (let i = 0; i < 15; i++) {
    const sprite = makeTextSprite(JAVA_TERMS[i % JAVA_TERMS.length]);
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.5;
    sprite.position.set(Math.cos(angle) * r, 1.5 + Math.random() * 4, Math.sin(angle) * r);
    sprite.userData = {
        speed: 0.003 + Math.random() * 0.006,
        drift: (Math.random() - 0.5) * 0.002,
        baseY: sprite.position.y,
    };
    sprite.material.opacity = 0;
    cupGroup.add(sprite);
    keywordSprites.push(sprite);
}



// ── AMBIENT PARTICLES ──
const ambientCount = 2000;
const ambGeo = new THREE.BufferGeometry();
const ambPos = new Float32Array(ambientCount * 3);
const ambCol = new Float32Array(ambientCount * 3);
const palette = [new THREE.Color(C.ember), new THREE.Color(C.amber), new THREE.Color(C.copper), new THREE.Color(C.cream)];
for (let i = 0; i < ambientCount; i++) {
    ambPos[i*3]   = (Math.random()-0.5)*40;
    ambPos[i*3+1] = (Math.random()-0.5)*30;
    ambPos[i*3+2] = (Math.random()-0.5)*40;
    const c = palette[Math.floor(Math.random()*palette.length)];
    ambCol[i*3]=c.r; ambCol[i*3+1]=c.g; ambCol[i*3+2]=c.b;
}
ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3));
ambGeo.setAttribute('color', new THREE.BufferAttribute(ambCol, 3));
const ambMat = new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
scene.add(new THREE.Points(ambGeo, ambMat));

// ── MOUSE ──
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
document.addEventListener('mousemove', e => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1;
});

// Scene card parallax
document.querySelectorAll('.scene-card').forEach(card => {
    card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        const y = ((e.clientY - r.top) / r.height - 0.5) * 2;
        card.style.setProperty('--mouse-x', `${(x+1)*50}%`);
        card.style.setProperty('--mouse-y', `${(y+1)*50}%`);
        card.style.transform = `translateY(-8px) rotateX(${-y*5}deg) rotateY(${x*5}deg) scale(1.02)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
});

// ── ANIMATION LOOP ──
const clock = new THREE.Clock();
function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    codeRain.draw();

    mouse.x += (mouse.tx - mouse.x) * 0.04;
    mouse.y += (mouse.ty - mouse.y) * 0.04;

    // Cup rotation
    cupGroup.rotation.y = t * 0.15 + mouse.x * 0.4;
    cupMat.uniforms.uTime.value = t;
    liquidMat.uniforms.uTime.value = t;

    // Inner light flicker
    innerLight.intensity = 2.5 + Math.sin(t * 3) * 0.8;

    // Saucer ring pulse
    saucerRing.material.opacity = 0.2 + Math.sin(t * 2) * 0.1;

    // Steam particles
    const sp = steamGeo.attributes.position.array;
    for (let i = 0; i < STEAM_COUNT; i++) {
        sp[i*3]   += steamVel[i].drift;
        sp[i*3+1] += steamVel[i].speed;
        sp[i*3+2] += steamVel[i].drift * 0.5;
        if (sp[i*3+1] > 5.5) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() * 0.5;
            sp[i*3] = Math.cos(a)*r; sp[i*3+1] = 2.1; sp[i*3+2] = Math.sin(a)*r;
        }
    }
    steamGeo.attributes.position.needsUpdate = true;

    // Keyword sprites
    keywordSprites.forEach(s => {
        s.position.y += s.userData.speed;
        s.position.x += s.userData.drift;
        const h = s.position.y - s.userData.baseY;
        s.material.opacity = Math.max(0, 0.6 - h * 0.15);
        if (s.material.opacity <= 0) {
            s.position.y = s.userData.baseY;
            s.position.x = (Math.random()-0.5)*0.8;
            s.material.map.dispose();
            const newTerm = JAVA_TERMS[Math.floor(Math.random()*JAVA_TERMS.length)];
            const c = document.createElement('canvas');
            const ctx = c.getContext('2d');
            c.width=256;c.height=48;
            ctx.font='bold 20px "Azeret Mono",monospace';
            ctx.fillStyle='rgba(255,107,0,0.7)';
            ctx.textAlign='center';
            ctx.fillText(newTerm,128,30);
            s.material.map = new THREE.CanvasTexture(c);
        }
    });



    // Camera
    camera.position.x = Math.sin(t * 0.08) * 0.5 + mouse.x * 2;
    camera.position.y = 2.5 + Math.cos(t * 0.06) * 0.3 + mouse.y * 0.8;
    camera.lookAt(0, 0.5, 0);

    composer.render();
}
animate();

// ── GSAP ──
gsap.registerPlugin(ScrollTrigger);

const heroTL = gsap.timeline({ delay: 0.4 });
heroTL
    .to('#heroBadge', { opacity:1, y:0, duration:0.7, ease:'power3.out' })
    .to('#heroTitle', { opacity:1, y:0, duration:0.9, ease:'power3.out' }, '-=0.4')
    .to('#heroTagline', { opacity:1, y:0, duration:0.6, ease:'power3.out' }, '-=0.5')
    .to('#heroSubtitle', { opacity:1, y:0, duration:0.7, ease:'power3.out' }, '-=0.4')
    .to('#heroStats', { opacity:1, y:0, duration:0.7, ease:'power3.out' }, '-=0.4');

ScrollTrigger.create({
    start: 'top -80',
    onEnter: () => document.getElementById('navBar').classList.add('visible'),
    onLeaveBack: () => document.getElementById('navBar').classList.remove('visible'),
});

gsap.to(camera.position, { z: 18, scrollTrigger: { trigger:'#scenes', start:'top bottom', end:'top top', scrub:1 }});
gsap.to(bloom, { strength: 0.5, scrollTrigger: { trigger:'#scenes', start:'top bottom', end:'bottom top', scrub:1 }});

gsap.utils.toArray('.scene-card').forEach((c, i) => {
    gsap.to(c, { opacity:1, y:0, rotateX:0, duration:0.7, ease:'power3.out',
        scrollTrigger: { trigger:c, start:'top 88%', toggleActions:'play none none reverse' }, delay: i*0.07 });
});

gsap.utils.toArray('.tech-column').forEach((c, i) => {
    gsap.to(c, { opacity:1, y:0, duration:0.7, ease:'power3.out',
        scrollTrigger: { trigger:c, start:'top 88%', toggleActions:'play none none reverse' }, delay: i*0.1 });
});

gsap.utils.toArray('.concept-pill').forEach((p, i) => {
    gsap.to(p, { opacity:1, scale:1, duration:0.4, ease:'back.out(2)',
        scrollTrigger: { trigger:'#conceptsGrid', start:'top 82%', toggleActions:'play none none reverse' }, delay: i*0.025 });
});

// ── WEBSOCKET ──
const wsHud = document.getElementById('wsHud');
const mHeap = document.getElementById('metricHeap');
const mThreads = document.getElementById('metricThreads');
const mPct = document.getElementById('metricHeapPct');
const mUp = document.getElementById('metricUptime');
let ws, pingInt;

function connectWS() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    try {
        ws = new WebSocket(`${proto}//${location.host}/ws/metrics`);
        ws.onopen = () => {
            wsHud.className = 'ws-hud connected';
            pingInt = setInterval(() => { if (ws.readyState===1) ws.send('ping'); }, 2000);
        };
        ws.onmessage = e => {
            try {
                const d = JSON.parse(e.data);
                if (d.type === 'pong') {
                    mHeap.textContent = `${d.heap_used_mb.toFixed(1)}M`;
                    mThreads.textContent = d.thread_count;
                    mPct.textContent = `${d.heap_percent.toFixed(1)}%`;
                    mUp.textContent = fmtUp(d.uptime_ms);
                    wsHud.style.boxShadow = '0 0 25px rgba(57,255,20,0.15)';
                    setTimeout(() => { wsHud.style.boxShadow = ''; }, 250);
                }
            } catch(_){}
        };
        ws.onclose = () => { wsHud.className='ws-hud disconnected'; clearInterval(pingInt); setTimeout(connectWS,3000); };
        ws.onerror = () => { wsHud.className='ws-hud disconnected'; };
    } catch(_){ setTimeout(connectWS,5000); }
}

function fmtUp(ms) {
    const s = Math.floor(ms/1000);
    if (s<60) return `${s}s`;
    const m = Math.floor(s/60);
    if (m<60) return `${m}m ${s%60}s`;
    return `${Math.floor(m/60)}h ${m%60}m`;
}

connectWS();

// ── RESIZE ──
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});
