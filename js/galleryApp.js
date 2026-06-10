// galleryApp.js

class GalleryApp {
    constructor() {
        this.container = document.getElementById('gallery-container');
        this.wrapper = document.getElementById('swiper-wrapper');
        this.indexDisplay = document.getElementById('gallery-index');
        this.zoomInBtn = document.getElementById('zoom-in');
        this.zoomOutBtn = document.getElementById('zoom-out');
        this.zoomResetBtn = document.getElementById('zoom-reset');
        
        this.audioCtx = null;
        this.swiper = null;
        
        this.init();
    }

    init() {
        // 1. Generate 20 high-res space image URLs
        const images = [];
        for (let i = 1; i <= 20; i++) {
            // Using a reliable high-res placeholder service tailored roughly via seed
            images.push(`https://picsum.photos/seed/space${i}/1920/1080`);
        }

        // 2. Inject into the DOM
        images.forEach((url, i) => {
            const slide = document.createElement('div');
            slide.className = 'swiper-slide';
            slide.innerHTML = `
                <div class="swiper-zoom-container">
                    <img src="${url}" loading="lazy" />
                    <div class="swiper-lazy-preloader"></div>
                </div>
            `;
            this.wrapper.appendChild(slide);
        });

        // 3. Initialize Swiper
        this.swiper = new Swiper('.mySwiper', {
            effect: 'fade', // Smooth crossfade slide transition
            fadeEffect: {
                crossFade: true
            },
            observer: true,
            observeParents: true,
            speed: 600,
            lazy: true,
            zoom: {
                maxRatio: 3,
                toggle: true, // Enables double-tap to zoom
            },
            keyboard: {
                enabled: true,
            },
            on: {
                slideChange: () => this.onSlideChange(),
            }
        });

        // 4. Bind Custom Zoom Controls
        this.zoomInBtn.addEventListener('click', () => {
             if(this.swiper.zoom) this.swiper.zoom.in();
        });
        
        this.zoomOutBtn.addEventListener('click', () => {
             if(this.swiper.zoom) this.swiper.zoom.out();
        });
        
        this.zoomResetBtn.addEventListener('click', () => {
             if(this.swiper.zoom) {
                 // Try resetting zoom usually toggle out or changing scale manually
                 this.swiper.zoom.out();
             }
        });

        // Add mousewheel manually to trigger zoom if shift key is pressed, or just strictly bind it 
        // We'll rely on pinch natively via swiper. For mouse wheel:
        this.container.addEventListener('wheel', (e) => {
            if(window.App && window.App.currentMode !== 'GALLERY') return;
            
            // Only zoom on wheel if we are currently holding CTRL, otherwise we could map it natively.
            // Let's just map wheel explicitly to zoom for desktop:
            e.preventDefault();
            if (e.deltaY < 0) {
                if(this.swiper.zoom) this.swiper.zoom.in();
            } else {
                if(this.swiper.zoom) this.swiper.zoom.out();
            }
        }, { passive: false });

        // Force initial index update
        this.onSlideChange();
    }

    playSwipeSound() {
        if (!this.audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.audioCtx = new AudioContext();
        }
        
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }

        // Spacey synthesized 'woosh' sound
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        
        osc.type = 'sine';
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        
        // Start high, sweep low
        osc.frequency.setValueAtTime(600, this.audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, this.audioCtx.currentTime + 0.3);
        
        gain.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.3);
        
        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.3);
    }

    onSlideChange() {
        if (!this.swiper) return;
        const current = this.swiper.activeIndex + 1;
        const total = this.swiper.slides.length;
        this.indexDisplay.innerText = `${current} / ${total}`;
        
        // Only play sound if visible/active
        if (window.App && window.App.currentMode === 'GALLERY') {
            this.playSwipeSound();
        }
    }
}
