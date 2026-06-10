# Futuristic Anti-Gravity Hand Gesture App

This is a web application that simulates an anti-gravity environment utilizing **Three.js** for 3D graphics, **Cannon-es** for 3D physics, and **MediaPipe** for real-time hand tracking.

## Features
- **3D Physics & Graphics:** Glowing spheres, cubes, and a starry background.
- **Hand Tracking:** Uses your webcam to detect hand landmarks locally in the browser (100% private, no cloud processing).
- **Gesture Controls:**
  - **Fist:** Apply normal gravity (Objects fall).
  - **Open Palm:** Activate Anti-Gravity (Objects float upwards).
  - **Pinch:** Grab and drag an object.
  - **Swipe Up/Down:** Apply an immediate directional force to all floating objects.

## Requirements
- A modern web browser (Chrome, Edge, Firefox, Safari).
- A connected webcam.

## Instructions to Run Locally
Due to browser security restrictions for accessing the webcam (`getUserMedia`), this application **must be served via a local web server**. You cannot just double-click `index.html`.

### Option 1: Using VS Code (Recommended)
1. Open this project folder in **Visual Studio Code**.
2. Install the **Live Server** extension.
3. Right-click on `index.html` and select **Open with Live Server**.
4. Grant webcam permissions in your browser when prompted.

### Option 2: Using Node.js (`npx`)
If you have Node/npm installed, you can use `http-server`:
1. Open a terminal in this folder.
2. Run `npx http-server`
3. Open the provided `http://localhost:8080` (or similar) URL in your browser.

### Option 3: Using Python
If you have Python installed:
1. Open a terminal in this folder.
2. Run `python -m http.server` (or `python3 -m http.server` on macOS/Linux).
3. Open `http://localhost:8000` in your browser.
