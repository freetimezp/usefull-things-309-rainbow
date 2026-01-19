// -----------------
// COLORS
// -----------------
const rainbow = ["#ff3b3b", "#ff9500", "#ffd60a", "#4cd964", "#5ac8fa", "#5856d6", "#ff2aff", "#00ffe4"];

const letters = document.querySelectorAll(".logo span");

// assign rainbow colors
letters.forEach((l, i) => {
    l.style.color = rainbow[i % rainbow.length];
});

// neon pulse on letters
letters.forEach((l) => {
    gsap.to(l, {
        textShadow: "0 0 12px white, 0 0 25px currentColor, 0 0 40px currentColor",
        duration: 1.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
    });
});

// show letters then init three.js
gsap.to(letters, {
    opacity: 1,
    y: 0,
    stagger: 0.12,
    duration: 0.7,
    ease: "power3.out",
    onComplete: initThree,
});

let scene, camera, renderer;
let beams = [];
let squares = [];

// -----------------
function initThree() {
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0b0b12, 0.5, 10);

    // Orthographic camera for flat letter-beam alignment
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
    camera.position.z = 3;

    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    document.body.appendChild(renderer.domElement);

    createBeams();
    createParticles();
    animate();
}

// -----------------
// RAINBOW BEAMS
// -----------------
function createBeams() {
    const targetY = 0.55;
    const spacing = 1.2 / letters.length;

    letters.forEach((_, i) => {
        const x = -0.6 + i * spacing;

        const geometry = new THREE.PlaneGeometry(0.05, 1.2);

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uProgress: { value: 0 },
                uFade: { value: 1 },
                uColor: { value: new THREE.Color(rainbow[i % rainbow.length]) },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,

            vertexShader: `
                uniform float uProgress;
                varying vec2 vUv;

                void main() {
                    vUv = uv;
                    vec3 pos = position;
                    pos.y = mix(-0.6, pos.y, uProgress);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                }
            `,

            fragmentShader: `
                uniform vec3 uColor;
                uniform float uFade;
                varying vec2 vUv;

                void main() {
                    float center = abs(vUv.x - 0.5);
                    float core = smoothstep(0.5, 0.0, center);
                    float vertical = smoothstep(1.0, 0.2, vUv.y);
                    float alpha = core * vertical * uFade;
                    gl_FragColor = vec4(uColor, alpha);
                }
            `,
        });

        const beam = new THREE.Mesh(geometry, material);
        beam.position.set(x, 0, 0);
        beam.scale.y = targetY * 2;

        scene.add(beam);
        beams.push(material);

        // animate rainbow flicker
        gsap.to(material.uniforms.uColor.value, {
            r: "+=0.2",
            g: "+=0.2",
            b: "+=0.2",
            duration: 1.5,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
        });

        // flicker
        gsap.to(material.uniforms.uFade, {
            value: 0.9,
            duration: 0.12,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
        });
    });

    // show beams
    gsap.to(
        beams.map((b) => b.uniforms.uProgress),
        {
            value: 1,
            duration: 1.5,
            stagger: 0.12,
            ease: "power3.out",
            onComplete: () => {
                hideBeams();
                hideLogo();
                flySquares();
            },
        }
    );
}

// -----------------
// PARTICLES BACKGROUND
// -----------------
let particles;
function createParticles() {
    const particleGeometry = new THREE.BufferGeometry();
    const particleCount = 150;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i++) positions[i] = (Math.random() - 0.5) * 6;

    particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const particleMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 1.5,
        transparent: true,
        opacity: 0.9,
    });

    particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    gsap.to(particles.rotation, { y: "+=3.14", duration: 20, repeat: -1, ease: "linear" });
}

// -----------------
// FLYING SQUARES
// -----------------
function flySquares() {
    const size = 0.12;
    const flyDuration = 1.4;

    for (let x = -1; x < 1; x += size) {
        for (let y = -1; y < 1; y += size) {
            const sq = new THREE.Mesh(
                new THREE.PlaneGeometry(size, size),
                new THREE.MeshBasicMaterial({
                    color: 0xffffff,
                    transparent: true,
                    opacity: 1,
                })
            );
            sq.position.set(x, y, 0.5);
            scene.add(sq);
            squares.push(sq);

            // fly + rotation + scale
            gsap.to(sq.position, {
                x: x + (Math.random() - 0.5) * 4,
                y: y + (Math.random() - 0.5) * 4,
                z: -3,
                duration: flyDuration,
                ease: "power3.in",
            });

            gsap.to(sq.rotation, {
                x: Math.random() * Math.PI,
                y: Math.random() * Math.PI,
                duration: flyDuration,
            });

            gsap.to(sq.scale, {
                x: Math.random() * 0.8 + 0.2,
                y: Math.random() * 0.8 + 0.2,
                duration: flyDuration,
            });

            gsap.to(sq.material, {
                opacity: 0,
                duration: 0.6,
                delay: flyDuration * 0.6,
                onComplete: () => scene.remove(sq),
            });
        }
    }

    // show greeting after squares fly
    gsap.delayedCall(flyDuration, () => {
        gsap.to(".greeting", {
            opacity: 1,
            duration: 1.0,
            ease: "power2.out",
        });
    });
}

// -----------------
function animate(time = 0) {
    requestAnimationFrame(animate);

    // update shader uniforms
    scene.traverse((obj) => {
        if (obj.material?.uniforms?.uTime) {
            obj.material.uniforms.uTime.value = time * 0.001;
        }
    });

    renderer.render(scene, camera);
}

// -----------------
function hideLogo() {
    gsap.to(".logo span", {
        opacity: 0,
        y: 40,
        duration: 0.8,
        stagger: 0.05,
        ease: "power3.inOut",
    });
}

function hideBeams() {
    gsap.timeline()
        .to(
            beams.map((b) => b.uniforms.uFade),
            {
                value: 0,
                duration: 0.1,
                ease: "power2.out",
            },
            0
        )
        .to(
            beams.map((b) => b.uniforms.uProgress),
            {
                value: 0,
                duration: 1,
                stagger: 0,
                ease: "power3.in",
                onComplete: () => {
                    scene.children.filter((o) => o.material?.uniforms?.uFade).forEach((o) => scene.remove(o));
                },
            },
            0
        );
}
