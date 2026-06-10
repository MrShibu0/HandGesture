// gestureLogic.js

let lastGestureTime = 0;
let handStates = [];

window.GestureLogic = {
    reset: () => {
        handStates = [];
    }
};

function processGestures(multiHandLandmarks) {
    while (handStates.length < multiHandLandmarks.length) {
        handStates.push({ lastPinchY: null, lastDrawCoords: null, lastHovered: null, gesture: "NONE" });
    }

    let gestures = [];

    for (let i = 0; i < multiHandLandmarks.length; i++) {
        const landmarks = multiHandLandmarks[i];
        const state = handStates[i];

        const isIndexOpen = landmarks[8].y < landmarks[6].y;
        const isMiddleOpen = landmarks[12].y < landmarks[10].y;
        const isRingOpen = landmarks[16].y < landmarks[14].y;
        const isPinkyOpen = landmarks[20].y < landmarks[18].y;

        let gesture = "NONE";
        const openFingersCount = [isIndexOpen, isMiddleOpen, isRingOpen, isPinkyOpen].filter(Boolean).length;
        
        const pinchDist = Math.hypot(landmarks[8].x - landmarks[4].x, landmarks[8].y - landmarks[4].y);

        if (pinchDist < 0.05) {
            gesture = "PINCH";
        } else if (openFingersCount === 0) {
            gesture = "FIST";
        } else if (openFingersCount >= 3) {
            gesture = "OPEN_PALM";
        } else if (openFingersCount === 1 && isIndexOpen) {
            if (landmarks[8].y < landmarks[5].y - 0.1) gesture = "SWIPE_UP";
            else if (landmarks[8].y > landmarks[5].y + 0.1) gesture = "SWIPE_DOWN";
            else gesture = "POINTING";
        }

        if (gesture !== "PINCH") {
            state.lastPinchY = null;
        }

        // Virtual Cursor Logic (Hand 0 Only)
        if (i === 0) {
            const indexTip = landmarks[8];
            const screenX = (1 - indexTip.x) * window.innerWidth;
            const screenY = indexTip.y * window.innerHeight;

            let vCursor = document.getElementById('virtual-cursor');
            if (vCursor) {
                vCursor.style.left = `${screenX}px`;
                vCursor.style.top = `${screenY}px`;

                // We must hide the virtual cursor temporarily to grab the element under it 
                // Alternatively, vCursor should have pointer-events: none, which it does.
                const hoveredEl = document.elementFromPoint(screenX, screenY);
                
                // Hover Effects
                if (state.lastHovered && state.lastHovered !== hoveredEl) {
                    state.lastHovered.classList.remove('v-hover');
                }
                
                if (hoveredEl && hoveredEl.classList.contains('cyber-button')) {
                    hoveredEl.classList.add('v-hover');
                    state.lastHovered = hoveredEl;
                } else {
                    state.lastHovered = null;
                }

                // Click Trigger (On Initial Pinch)
                if (gesture === "PINCH" && state.gesture !== "PINCH") {
                    vCursor.classList.add('clicking');
                    setTimeout(() => vCursor?.classList.remove('clicking'), 200);

                    if (hoveredEl && typeof hoveredEl.click === 'function') {
                        hoveredEl.click();
                    }
                }
            }
        }

        // Apply global effects (throttle to avoid rapid global switching)
        const now = Date.now();
        if (gesture !== state.gesture && (now - lastGestureTime > 500)) {
            if (window.App && window.App.currentMode === 'BOTTLE') {
                if (gesture === "OPEN_PALM") window.App?.setGlobalGravity(3);
                else if (gesture === "FIST") window.App?.setGlobalGravity(-9.81);
                else if (gesture === "SWIPE_UP" && window.App?.getBottleData) {
                    const b = window.App.getBottleData();
                    b?.base?.body.velocity.set(0, 10, 0);
                }
            }
            if (gesture === "SWIPE_DOWN") {
                window.App?.clearDrawing?.();
            }
            lastGestureTime = now;
        }

        if (gesture === "PINCH" && (!window.App || window.App.currentMode === 'BOTTLE')) {
            handleBottleInteraction(landmarks, state);
        }

        if (gesture === "POINTING" && window.App && window.App.currentMode === 'BOARD') {
            const indexTip = landmarks[8];
            const screenX = (1 - indexTip.x) * window.innerWidth;
            const screenY = indexTip.y * window.innerHeight;

            if (window.App && window.App.drawingCtx) {
                const ctx = window.App.drawingCtx();
                if (ctx) {
                    if (state.lastDrawCoords) {
                        ctx.beginPath();
                        ctx.moveTo(state.lastDrawCoords.x, state.lastDrawCoords.y);
                        ctx.lineTo(screenX, screenY);
                        ctx.strokeStyle = '#00f0ff'; // Neon blue
                        ctx.lineWidth = 5;
                        ctx.lineCap = 'round';
                        ctx.shadowBlur = 15;
                        ctx.shadowColor = '#00f0ff';
                        ctx.stroke();
                    }
                    state.lastDrawCoords = { x: screenX, y: screenY };
                }
            }
        } else {
            state.lastDrawCoords = null; // lift pen
        }

        // Universe Zoom Control (only bind to first hand to avoid flickering)
        if (i === 0 && window.App && window.App.currentMode === 'NETWORK') {
            const dist = Math.hypot(landmarks[8].x - landmarks[4].x, landmarks[8].y - landmarks[4].y);
            window.App.setNetworkZoom(dist);
        }

        state.gesture = gesture;
        gestures.push(gesture);
    }

    // Update UI readout avoiding "double gesture" text
    const gestureVal = document.getElementById('gesture-val');
    if (gestureVal) {
        let displayGesture = "NONE";
        if (gestures.includes("PINCH")) displayGesture = "PINCH";
        else if (gestures.includes("OPEN_PALM")) displayGesture = "OPEN_PALM";
        else if (gestures.includes("FIST")) displayGesture = "FIST";
        else if (gestures.includes("SWIPE_UP")) displayGesture = "SWIPE_UP";
        else if (gestures.includes("SWIPE_DOWN")) displayGesture = "SWIPE_DOWN";
        else if (gestures.includes("POINTING")) displayGesture = "POINTING";

        gestureVal.innerText = displayGesture;
        gestureVal.style.color = displayGesture === "PINCH" ? "#00ffaa" : 
                                 displayGesture === "OPEN_PALM" ? "#00f0ff" : 
                                 displayGesture === "FIST" ? "#ff0055" : "white";
        gestureVal.style.textShadow = `0 0 10px ${gestureVal.style.color}`;
    }
}

function handleBottleInteraction(landmarks, state) {
    if (!window.App || !window.App.getBottleData) return;
    const bottle = window.App.getBottleData();
    if (!bottle) return;

    const pinchX = (landmarks[8].x + landmarks[4].x) / 2;
    const pinchY = (landmarks[8].y + landmarks[4].y) / 2;
    
    // Map from MediaPipe [0, 1] to Three.js approx [-10, 10]
    const targetX = -(pinchX - 0.5) * 25; 
    const targetY = -(pinchY - 0.5) * 20 + 5; 

    const basePos = bottle.base.body.position;
    const capPos = bottle.cap.body.position;

    const distToBase = Math.hypot(basePos.x - targetX, basePos.y - targetY);
    const distToCap = Math.hypot(capPos.x - targetX, capPos.y - targetY);

    const baseClose = distToBase < 8;
    const capClose = distToCap < 5;

    // Determine target body based on proximity
    if (baseClose && (!capClose || distToBase <= distToCap)) {
        // Drag base
        bottle.base.body.velocity.set(
            (targetX - basePos.x) * 10,
            (targetY - basePos.y) * 10,
            basePos.z * -2
        );
        // Reduce tumbling when held
        bottle.base.body.angularVelocity.set(
            -bottle.base.body.quaternion.x * 5,
            -bottle.base.body.quaternion.y * 5,
            -bottle.base.body.quaternion.z * 5
        );
    } else if (capClose) {
        if (!bottle.isOpened) {
            // Logic to pop the cap
            if (state.lastPinchY !== null) {
                const deltaY = state.lastPinchY - pinchY; // positive = up
                if (deltaY > 0.03) { 
                    window.App.openBottle();
                }
            }
        } else {
            // Playfully drag the free cap around
            bottle.cap.body.velocity.set(
                (targetX - capPos.x) * 10,
                (targetY - capPos.y) * 10,
                capPos.z * -2
            );
        }
    }

    state.lastPinchY = pinchY;
}
