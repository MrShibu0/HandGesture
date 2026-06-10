// milkywayApp.js
class MilkyWayApp {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x010103); 

        // Camera setup
        this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.z = 80;
        this.camera.position.y = 40;
        this.camera.lookAt(0,0,0);

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);

        this.particles = new THREE.Group();
        this.scene.add(this.particles);

        this.initGalaxy();

        window.addEventListener('resize', this.onWindowResize.bind(this), false);

        this.targetZoom = 80;
        this.currentZoom = 80;
    }

    initGalaxy() {
        const particleCount = 20000;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        const colorInside = new THREE.Color(0xfff8d6); 
        const colorOutside = new THREE.Color(0x1144ff); 

        const arms = 4;
        const armSpin = 5;
        const maxRadius = 40;

        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            // Bias particles towards the center heavily
            const r = Math.pow(Math.random(), 1.5) * maxRadius;
            
            const armAngle = (i % arms) * (Math.PI * 2 / arms);
            const spinAngle = (r / maxRadius) * armSpin;
            
            // Random scatter decreases as radius increases to form crisp arms outwards
            const scatterAmount = (maxRadius - r) / maxRadius * 4 + 0.5;
            const scatterX = (Math.random() - 0.5) * scatterAmount;
            const scatterY = (Math.random() - 0.5) * scatterAmount * (1 - r/maxRadius*0.8) * 1.5; 
            const scatterZ = (Math.random() - 0.5) * scatterAmount;

            const angle = armAngle + spinAngle;

            positions[i3]     = Math.cos(angle) * r + scatterX;
            positions[i3 + 1] = scatterY;
            positions[i3 + 2] = Math.sin(angle) * r + scatterZ;

            const mixedColor = colorInside.clone().lerp(colorOutside, r / maxRadius);
            
            colors[i3]     = mixedColor.r;
            colors[i3 + 1] = mixedColor.g;
            colors[i3 + 2] = mixedColor.b;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.15,
            vertexColors: true,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false
        });

        this.pointsMesh = new THREE.Points(geometry, material);
        this.particles.add(this.pointsMesh);
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));

        if (this.container.style.display === 'none') return;

        // Auto rotate entire galaxy slowly
        this.particles.rotation.y -= 0.0015;

        // Smooth zoom
        this.currentZoom += (this.targetZoom - this.currentZoom) * 0.1;
        this.camera.position.z = this.currentZoom;
        this.camera.position.y = this.currentZoom * 0.4; // Lower tracking angle
        this.camera.lookAt(0,0,0);

        this.renderer.render(this.scene, this.camera);
    }

    setZoom(val) {
        let zoomZ = 15 + (val * 135);
        this.targetZoom = Math.max(15, Math.min(zoomZ, 150));
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}
