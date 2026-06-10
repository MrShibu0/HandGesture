// networkApp.js
class NetworkApp {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x010103); 

        // Camera setup (far plane pushed to 5000 to see galaxy)
        this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 5000);
        this.camera.position.z = 80;
        this.camera.position.y = 40;
        this.camera.lookAt(0,0,0);

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, logarithmicDepthBuffer: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);

        this.initUniverse();

        window.addEventListener('resize', this.onWindowResize.bind(this), false);

        this.targetZoom = 80;
        this.currentZoom = 80;
    }

    createLabel(text) {
        const div = document.createElement('div');
        div.className = 'planet-label';
        div.innerText = text.toUpperCase();
        div.style.position = 'absolute';
        div.style.left = '0px';
        div.style.top = '0px';
        div.style.color = '#ccc';
        div.style.fontFamily = 'monospace';
        div.style.fontSize = '12px';
        div.style.letterSpacing = '2px';
        div.style.pointerEvents = 'none';
        div.style.textShadow = '1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000';
        div.style.opacity = '0';
        div.style.transition = 'opacity 0.2s';
        div.style.zIndex = '2';
        this.container.appendChild(div);
        return div;
    }

    initUniverse() {
        this.planets = [];
        this.labels = [];
        this.orbits = new THREE.Group();
        this.galaxy = new THREE.Group();
        this.scene.add(this.orbits);
        this.scene.add(this.galaxy);

        // --- SOLAR SYSTEM ---
        const sunGeom = new THREE.SphereGeometry(3.5, 32, 32);
        const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff0b3 });
        const sun = new THREE.Mesh(sunGeom, sunMat);
        
        const glowGeom = new THREE.SphereGeometry(4.2, 32, 32);
        const glowMat = new THREE.MeshBasicMaterial({ color: 0xffa500, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending });
        const glow = new THREE.Mesh(glowGeom, glowMat);
        sun.add(glow);
        this.scene.add(sun);

        const sunLight = new THREE.PointLight(0xffffee, 3.5, 1000);
        this.scene.add(sunLight);
        this.scene.add(new THREE.AmbientLight(0x08080c));

        const planetData = [
            { name: "Mercury", color: 0x999999, radius: 0.3, distance: 8, speed: 0.04 },
            { name: "Venus", color: 0xe3bb76, radius: 0.6, distance: 12, speed: 0.015 },
            { name: "Earth", color: 0x3366ff, radius: 0.65, distance: 17, speed: 0.01 },
            { name: "Mars", color: 0xc1440e, radius: 0.45, distance: 23, speed: 0.008 },
            { name: "Jupiter", color: 0xc88b3a, radius: 2.2, distance: 34, speed: 0.002 },
            { name: "Saturn", color: 0xe3e0c0, radius: 1.8, distance: 48, speed: 0.0009, hasRings: true },
            { name: "Uranus", color: 0x4fd0e7, radius: 1.2, distance: 60, speed: 0.0004 },
            { name: "Neptune", color: 0x3b5bdd, radius: 1.1, distance: 72, speed: 0.0001 }
        ];

        planetData.forEach(data => {
            const orbitGeom = new THREE.RingGeometry(data.distance, data.distance + 0.03, 128);
            const orbitMat = new THREE.MeshBasicMaterial({ color: 0x445566, side: THREE.DoubleSide, transparent: true, opacity: 0.4 });
            const orbitMesh = new THREE.Mesh(orbitGeom, orbitMat);
            orbitMesh.rotation.x = Math.PI / 2;
            this.orbits.add(orbitMesh);

            const geom = new THREE.SphereGeometry(data.radius, 32, 32);
            const mat = new THREE.MeshStandardMaterial({ color: data.color, roughness: 1.0, metalness: 0.0 });
            const mesh = new THREE.Mesh(geom, mat);
            
            if (data.hasRings) {
                const ringGeom = new THREE.RingGeometry(data.radius * 1.3, data.radius * 2.2, 64);
                const ringMat = new THREE.MeshStandardMaterial({ color: 0xc2b280, side: THREE.DoubleSide, transparent: true, opacity: 0.6, roughness: 1.0 });
                const ringMesh = new THREE.Mesh(ringGeom, ringMat);
                ringMesh.rotation.x = Math.PI / 2;
                mesh.add(ringMesh);
            }

            const pivot = new THREE.Group();
            pivot.add(mesh);
            mesh.position.x = data.distance;
            pivot.rotation.y = Math.random() * Math.PI * 2;
            this.scene.add(pivot);
            this.planets.push({ pivot: pivot, mesh: mesh, speed: data.speed });

            const labelDiv = this.createLabel(data.name);
            this.labels.push({ element: labelDiv, mesh: mesh });
        });

        const sunLabel = this.createLabel("SUN");
        this.labels.push({ element: sunLabel, mesh: sun });

        // --- MILKY WAY GALAXY (Scaled up massively around Solar System) ---
        const particleCount = 20000;
        const galGeom = new THREE.BufferGeometry();
        const galPos = new Float32Array(particleCount * 3);
        const galColors = new Float32Array(particleCount * 3);

        const colorInside = new THREE.Color(0xfff8d6); 
        const colorOutside = new THREE.Color(0x1144ff); 

        const arms = 4;
        const armSpin = 5;
        const maxRadius = 1500; // HUGE radius spanning far beyond Neptune (72)

        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            // Space them outwards so they don't clog the literal center (sun)
            // Starts slightly past neptune (100) and expands exponentially to 1500
            const r = 100 + Math.pow(Math.random(), 1.5) * (maxRadius - 100);
            
            const armAngle = (i % arms) * (Math.PI * 2 / arms);
            const spinAngle = (r / maxRadius) * armSpin;
            
            const scatterAmount = (maxRadius - r) / maxRadius * 30 + 10;
            const scatterX = (Math.random() - 0.5) * scatterAmount;
            const scatterY = (Math.random() - 0.5) * scatterAmount * (1 - r/maxRadius*0.8) * 1.5; 
            const scatterZ = (Math.random() - 0.5) * scatterAmount;

            const angle = armAngle + spinAngle;

            galPos[i3]     = Math.cos(angle) * r + scatterX;
            galPos[i3 + 1] = scatterY;
            galPos[i3 + 2] = Math.sin(angle) * r + scatterZ;

            const mixedColor = colorInside.clone().lerp(colorOutside, r / maxRadius);
            galColors[i3]     = mixedColor.r;
            galColors[i3 + 1] = mixedColor.g;
            galColors[i3 + 2] = mixedColor.b;
        }

        galGeom.setAttribute('position', new THREE.BufferAttribute(galPos, 3));
        galGeom.setAttribute('color', new THREE.BufferAttribute(galColors, 3));

        const galMat = new THREE.PointsMaterial({
            size: 2.0, // Thicker stars because they are far away
            vertexColors: true,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false
        });

        this.galaxyMesh = new THREE.Points(galGeom, galMat);
        this.galaxy.add(this.galaxyMesh);
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));

        if (this.container.style.display === 'none') {
            this.labels.forEach(l => l.element.style.opacity = '0');
            return;
        }

        // Rotate Planets
        this.planets.forEach(p => {
            p.pivot.rotation.y -= p.speed;
            p.mesh.rotation.y += 0.05; 
        });

        // Slowly rotate massive galaxy
        this.galaxy.rotation.y -= 0.0005;

        // Smooth zoom
        this.currentZoom += (this.targetZoom - this.currentZoom) * 0.1;
        this.camera.position.z = this.currentZoom;
        
        // Flatten the angle slightly as we zoom out to see the galactic disc better
        // When close (z<100) y is 40. When far (z>800) y scales up.
        this.camera.position.y = Math.max(20, this.currentZoom * 0.35);
        this.camera.lookAt(0,0,0);

        // Update Labels Projection
        this.camera.updateMatrixWorld();
        const proj = new THREE.Vector3();
        
        this.labels.forEach((l) => {
            // Hide labels if camera is zoomed out perfectly past the solar system
            if (this.currentZoom > 200) {
                l.element.style.opacity = '0';
                return;
            }

            l.mesh.getWorldPosition(proj);
            proj.project(this.camera);

            if (proj.z > 1) {
                l.element.style.opacity = '0';
            } else {
                const x = (proj.x *  .5 + .5) * window.innerWidth;
                const y = (proj.y * -.5 + .5) * window.innerHeight;
                l.element.style.opacity = '0.9';
                l.element.style.transform = `translate(-50%, -100%) translate(${x}px, ${y - 12}px)`;
            }
        });

        this.renderer.render(this.scene, this.camera);
    }

    setZoom(val) {
        // Massive exponent zoom factor
        // val = 0 (fingers pinched tightly) -> Zoom In (Z=15, inner solar system)
        // val = 1 (fingers fully apart) -> Zoom Out (Z=1500, full milky way galaxy)
        let zoomZ = 15 + Math.pow(val, 2.5) * 1500;
        this.targetZoom = Math.max(15, Math.min(zoomZ, 1600));
    }

    setTheme(mode) {
        if (mode === 'light') {
            this.scene.background = new THREE.Color(0xf0f0f5);
        } else {
            this.scene.background = new THREE.Color(0x010103);
        }
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}
