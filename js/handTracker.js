// handTracker.js
const videoElement = document.getElementById('input_video');
const canvasElement = document.getElementById('gesture_canvas');
const canvasCtx = canvasElement.getContext('2d');
const gestureVal = document.getElementById('gesture-val');

function onResults(results) {
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        for (const landmarks of results.multiHandLandmarks) {
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS,
                           {color: '#00f0ff', lineWidth: 2});
            drawLandmarks(canvasCtx, landmarks, {color: '#ff0055', lineWidth: 1, radius: 2});
        }
        
        // Pass to gesture logic (defined in gestureLogic.js)
        if (typeof processGestures === 'function') {
            processGestures(results.multiHandLandmarks);
        }
    } else {
        if (gestureVal) {
            gestureVal.innerText = "NO HAND DETECTED";
            gestureVal.style.color = "gray";
            gestureVal.style.textShadow = "none";
        }
        // Reset interacting state
        if (window.GestureLogic) window.GestureLogic.reset();
    }
    canvasCtx.restore();
}

const hands = new Hands({locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
}});

hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

hands.onResults(onResults);

const camera = new Camera(videoElement, {
    onFrame: async () => {
        if(videoElement.readyState >= 2) {
            if (canvasElement.width !== videoElement.videoWidth) {
                canvasElement.width = videoElement.videoWidth;
                canvasElement.height = videoElement.videoHeight;
            }
            await hands.send({image: videoElement});
        }
    },
    width: 640,
    height: 480
});

window.addEventListener('DOMContentLoaded', () => {
    camera.start().then(() => {
        console.log("Camera started successfully");
    }).catch(err => {
        console.error("Camera failed", err);
        if (gestureVal) gestureVal.innerText = "CAMERA ERROR";
    });
});
