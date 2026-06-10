// main.js
let physics, graphics;
let clock;
let objectsToUpdate = [];
let bottleData = null;
let drawingCanvas, drawingCtx;
let networkApp;
let galleryApp;

function setupDrawingCanvas() {
    const canvas = document.createElement('canvas');
    canvas.id = 'drawing-layer';
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '5';
    
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });

    return canvas;
}

function init() {
    clock = new THREE.Clock();

    drawingCanvas = setupDrawingCanvas();
    drawingCtx = drawingCanvas.getContext('2d');

    // Init modules
    graphics = new Graphics('canvas-container');
    physics = new PhysicsWorld();
    
    networkApp = new NetworkApp('network-container');
    networkApp.animate();
    
    galleryApp = new GalleryApp();

    // Spawn some objects
    spawnObjects();

    // Start Loop
    animate();
    
    // UI Connections
    setupUI();
}

function spawnObjects() {
    // Spawn the interactable bottle
    const bMesh = graphics.addBottle(0x2288ff);
    const bBody = physics.addBottle({x: 0, y: 5, z: 0}, 2);
    
    bottleData = {
        base: { mesh: bMesh.baseMesh, body: bBody.baseBody },
        cap: { mesh: bMesh.capMesh, body: bBody.capBody },
        constraint: bBody.constraint,
        isOpened: false
    };

    objectsToUpdate.push(bottleData.base);
    objectsToUpdate.push(bottleData.cap);

    updateUIObjectCount();
}

function updateUIObjectCount() {
    document.getElementById('object-count').innerText = objectsToUpdate.length;
}

function setupUI() {
    const gravitySlider = document.getElementById('gravity-slider');
    const gravityVal = document.getElementById('gravity-val');
    const toggleBtn = document.getElementById('toggle-gravity');
    const resetBtn = document.getElementById('reset-scene');

    gravitySlider.addEventListener('input', (e) => {
        const g = parseFloat(e.target.value);
        physics.setGravity(g);
        gravityVal.innerText = g.toFixed(2) + ' m/s²';
    });

    toggleBtn.addEventListener('click', () => {
        const currentG = physics.world.gravity.y;
        if (currentG < 0) {
            // Anti-gravity
            physics.setGravity(5);
            gravitySlider.value = 5;
            gravityVal.innerText = '5.00 m/s²';
            toggleBtn.classList.add('secondary');
            toggleBtn.innerText = 'RESTORE GRAVITY';
        } else {
            // Normal gravity
            physics.setGravity(-9.81);
            gravitySlider.value = -9.81;
            gravityVal.innerText = '-9.81 m/s²';
            toggleBtn.classList.remove('secondary');
            toggleBtn.innerText = 'TOGGLE ANTI-GRAVITY';
        }
    });

    resetBtn.addEventListener('click', () => {
        // Reset positions
        if (bottleData) {
            if (bottleData.isOpened) {
                bottleData.isOpened = false;
                physics.world.addConstraint(bottleData.constraint);
            }
            bottleData.base.body.position.set(0, 5, 0);
            bottleData.base.body.velocity.set(0,0,0);
            bottleData.base.body.angularVelocity.set(0,0,0);
            bottleData.cap.body.position.set(0, 6.2, 0); // Approx
            bottleData.cap.body.velocity.set(0,0,0);
            bottleData.cap.body.angularVelocity.set(0,0,0);
        }
        if (drawingCtx && drawingCanvas) {
            drawingCtx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
        }
    });

    // Navigation Logic
    const navBottle = document.getElementById('nav-bottle');
    const navBoard = document.getElementById('nav-board');
    const navNetwork = document.getElementById('nav-network');
    const navGallery = document.getElementById('nav-gallery');
    
    const bottleUI = document.getElementById('bottle-ui');
    const boardUI = document.getElementById('board-ui');
    
    const canvasContainer = document.getElementById('canvas-container');
    const networkContainer = document.getElementById('network-container');
    const galleryContainer = document.getElementById('gallery-container');
    
    const eraserBtn = document.getElementById('eraser-btn');
    const themeToggleBtn = document.getElementById('theme-toggle');

    let isLightMode = false;
    themeToggleBtn.addEventListener('click', () => {
        isLightMode = !isLightMode;
        if (isLightMode) {
            document.body.classList.add('light-theme');
            themeToggleBtn.innerText = 'DARK MODE';
            themeToggleBtn.classList.remove('secondary');
            if (graphics) graphics.setTheme('light');
            if (networkApp) networkApp.setTheme('light');
        } else {
            document.body.classList.remove('light-theme');
            themeToggleBtn.innerText = 'WHITE MODE';
            themeToggleBtn.classList.add('secondary');
            if (graphics) graphics.setTheme('dark');
            if (networkApp) networkApp.setTheme('dark');
        }
    });

    navBottle.addEventListener('click', () => {
        window.App.currentMode = 'BOTTLE';
        navBottle.classList.add('active-nav'); navBottle.classList.remove('secondary');
        navBoard.classList.remove('active-nav'); navBoard.classList.add('secondary');
        navNetwork.classList.remove('active-nav'); navNetwork.classList.add('secondary');
        navGallery.classList.remove('active-nav'); navGallery.classList.add('secondary');
        
        bottleUI.classList.remove('hidden');
        boardUI.classList.add('hidden');
        canvasContainer.style.display = 'block';
        networkContainer.style.display = 'none';
        galleryContainer.style.display = 'none';
        
        if (graphics && graphics.stars) graphics.stars.visible = true;
    });

    navBoard.addEventListener('click', () => {
        window.App.currentMode = 'BOARD';
        navBoard.classList.add('active-nav'); navBoard.classList.remove('secondary');
        navBottle.classList.remove('active-nav'); navBottle.classList.add('secondary');
        navNetwork.classList.remove('active-nav'); navNetwork.classList.add('secondary');
        navGallery.classList.remove('active-nav'); navGallery.classList.add('secondary');
        
        bottleUI.classList.add('hidden');
        boardUI.classList.remove('hidden');
        canvasContainer.style.display = 'block';
        networkContainer.style.display = 'none';
        galleryContainer.style.display = 'none';
        
        if (graphics && graphics.stars) graphics.stars.visible = false;
        if(physics) physics.setGravity(-9.81);
    });

    navNetwork.addEventListener('click', () => {
        window.App.currentMode = 'NETWORK';
        navNetwork.classList.add('active-nav'); navNetwork.classList.remove('secondary');
        navBottle.classList.remove('active-nav'); navBottle.classList.add('secondary');
        navBoard.classList.remove('active-nav'); navBoard.classList.add('secondary');
        navGallery.classList.remove('active-nav'); navGallery.classList.add('secondary');
        
        bottleUI.classList.add('hidden');
        boardUI.classList.add('hidden');
        canvasContainer.style.display = 'none';
        networkContainer.style.display = 'block';
        galleryContainer.style.display = 'none';
    });
    
    navGallery.addEventListener('click', () => {
        window.App.currentMode = 'GALLERY';
        navGallery.classList.add('active-nav'); navGallery.classList.remove('secondary');
        navBottle.classList.remove('active-nav'); navBottle.classList.add('secondary');
        navBoard.classList.remove('active-nav'); navBoard.classList.add('secondary');
        navNetwork.classList.remove('active-nav'); navNetwork.classList.add('secondary');
        
        bottleUI.classList.add('hidden');
        boardUI.classList.add('hidden');
        canvasContainer.style.display = 'none';
        networkContainer.style.display = 'none';
        galleryContainer.style.display = 'block';
        
        if (galleryApp) galleryApp.onSlideChange();
    });

    eraserBtn.addEventListener('click', () => {
        window.App.clearDrawing();
    });
}

function setGlobalGravity(g) {
    physics.setGravity(g);
    document.getElementById('gravity-slider').value = g;
    document.getElementById('gravity-val').innerText = parseFloat(g).toFixed(2) + ' m/s²';
}

function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.1); 

    // Step physics
    physics.step(dt);

    // Sync graphics with physics
    for(let obj of objectsToUpdate) {
        obj.mesh.position.copy(obj.body.position);
        obj.mesh.quaternion.copy(obj.body.quaternion);
    }

    // Render scene
    graphics.render();
}

// Export for external modules like hand gestures
window.App = {
    currentMode: 'BOTTLE',
    setGlobalGravity,
    getGlobalGravity: () => physics.world.gravity.y,
    getPhysicsObjects: () => objectsToUpdate,
    camera: () => graphics.camera,
    drawingCtx: () => drawingCtx,
    clearDrawing: () => {
        if (drawingCtx && drawingCanvas) {
            drawingCtx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
        }
    },
    getBottleData: () => bottleData,
    setNetworkZoom: (dist) => {
        // Map raw pinch distance (approx 0.05 to 0.3) to 0.0 - 1.0 multiplier
        let n = (dist - 0.05) / 0.25;
        n = Math.max(0, Math.min(n, 1));
        
        if (window.App.currentMode === 'NETWORK' && networkApp) {
            networkApp.setZoom(n);
        }
    },
    openBottle: () => {
        if (bottleData && !bottleData.isOpened) {
            bottleData.isOpened = true;
            physics.removeConstraint(bottleData.constraint);
            // Apply upward force and spin to pop it
            bottleData.cap.body.velocity.y += 15;
            bottleData.cap.body.angularVelocity.set(0, 10, 0);
        }
    }
};

window.addEventListener('DOMContentLoaded', init);
