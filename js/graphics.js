// graphics.js
class Graphics {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x050a15);
        this.scene.fog = new THREE.FogExp2(0x050a15, 0.02);

        // Camera setup
        this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
        this.camera.position.set(0, 5, 20);
        this.camera.lookAt(0, 0, 0);

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        this.meshes = [];
        this._setupLights();
        this._setupStars();

        window.addEventListener('resize', this.onWindowResize.bind(this), false);
    }

    _setupLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);

        const pointLight1 = new THREE.PointLight(0x00f0ff, 1.5, 50);
        pointLight1.position.set(5, 10, 5);
        pointLight1.castShadow = true;
        this.scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0xff0055, 1.5, 50);
        pointLight2.position.set(-5, 10, -5);
        pointLight2.castShadow = true;
        this.scene.add(pointLight2);
        
        const hemiLight = new THREE.HemisphereLight( 0xffffff, 0x050a15, 0.6 );
        hemiLight.position.set( 0, 20, 0 );
        this.scene.add( hemiLight );
    }

    _setupStars() {
        const geometry = new THREE.BufferGeometry();
        const vertices = [];
        for (let i = 0; i < 500; i++) {
            vertices.push(
                THREE.MathUtils.randFloatSpread(100),
                THREE.MathUtils.randFloatSpread(100),
                THREE.MathUtils.randFloatSpread(100)
            );
        }
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        const material = new THREE.PointsMaterial({ color: 0xffffff, size: 0.1 });
        this.stars = new THREE.Points(geometry, material);
        this.scene.add(this.stars);
    }

    createGlowingMaterial(colorHex) {
        return new THREE.MeshStandardMaterial({
            color: colorHex,
            emissive: colorHex,
            emissiveIntensity: 0.5,
            metalness: 0.8,
            roughness: 0.2
        });
    }

    addSphere(radius, colorHex) {
        const geometry = new THREE.SphereGeometry(radius, 32, 32);
        const material = this.createGlowingMaterial(colorHex);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.meshes.push(mesh);
        return mesh;
    }

    addBox(size, colorHex) {
        const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
        const material = this.createGlowingMaterial(colorHex);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.meshes.push(mesh);
        return mesh;
    }

    addBottle(colorHex) {
        // Realistic Glass Material for Base
        const glassMat = new THREE.MeshPhysicalMaterial({
            color: colorHex,
            metalness: 0.1,
            roughness: 0.05,
            transmission: 0.9, // glass effect
            ior: 1.5,
            thickness: 0.5,
            transparent: true,
            opacity: 1
        });

        // Base geometry (Combining a body and a neck using a Group)
        const baseGroup = new THREE.Group();
        
        const bodyGeom = new THREE.CylinderGeometry(0.6, 0.6, 1.5, 32);
        const bodyMesh = new THREE.Mesh(bodyGeom, glassMat);
        bodyMesh.position.y = -0.25; // center is 0
        bodyMesh.castShadow = true;
        bodyMesh.receiveShadow = true;

        const neckGeom = new THREE.CylinderGeometry(0.25, 0.6, 0.5, 32);
        const neckMesh = new THREE.Mesh(neckGeom, glassMat);
        neckMesh.position.y = 0.75;
        neckMesh.castShadow = true;
        neckMesh.receiveShadow = true;
        
        const rimGeom = new THREE.TorusGeometry(0.27, 0.05, 16, 32);
        const rimMesh = new THREE.Mesh(rimGeom, glassMat);
        rimMesh.position.y = 1.0;
        rimMesh.rotation.x = Math.PI / 2;

        baseGroup.add(bodyMesh);
        baseGroup.add(neckMesh);
        baseGroup.add(rimMesh);

        // Cap (Realistic Metallic)
        const capMat = new THREE.MeshStandardMaterial({
            color: 0xe0e0e0,
            metalness: 0.9,
            roughness: 0.2
        });
        const capGeom = new THREE.CylinderGeometry(0.28, 0.28, 0.15, 32);
        const capMesh = new THREE.Mesh(capGeom, capMat);
        capMesh.castShadow = true;
        capMesh.receiveShadow = true;

        this.scene.add(baseGroup);
        this.scene.add(capMesh);
        
        this.meshes.push(baseGroup, capMesh);
        return { baseMesh: baseGroup, capMesh: capMesh };
    }

    render() {
        this.stars.rotation.y += 0.0005;
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    setTheme(mode) {
        if (mode === 'light') {
            this.scene.background = new THREE.Color(0xf0f0f5);
            this.scene.fog.color = new THREE.Color(0xf0f0f5);
        } else {
            this.scene.background = new THREE.Color(0x050a15);
            this.scene.fog.color = new THREE.Color(0x050a15);
        }
    }
}
