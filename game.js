// Game state
let scene, camera, renderer, controls;
let ground, mole, holes = [];
let raycaster, mouse;
let hammer, hammerGroup;
let hammerSwinging = false;
let hammerSwingStartTime = 0;
let score = 0;
let timeLeft = 60;
let gameActive = true;
let gamePaused = false;
let moleActive = false;
let moleAnimation = null;
let gameTimer = null;
let moleTimer = null;
let pauseStartTime = 0;
let totalPausedTime = 0;
let moleAnimationData = null; // Store animation state during pause
let moleTimerData = null; // Store timer state during pause
let molePositionData = null; // Store mole position during pause
let highScore = 0; // High score storage
let gameStarted = false; // Track if game has started

// Game configuration
const GAME_DURATION = 60; // seconds
const MOLE_SHOW_TIME_MIN = 1000; // minimum milliseconds
const MOLE_SHOW_TIME_MAX = 2500; // maximum milliseconds
const MOLE_HIDE_TIME = 2000; // milliseconds
const HOLE_COUNT = 9; // 3x3 grid
const GROUND_SIZE = 20;
const HOLE_RADIUS = 1.5;
const MOLE_SIZE = 0.8;

// Initialize the game
function init() {
    // Scene setup
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB); // Sky blue background
    
    // Camera setup
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 15, 15);
    camera.lookAt(0, 0, 0);
    
    // Renderer setup
    const canvas = document.getElementById('gameCanvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // Controls - Disabled to lock camera view
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enabled = false; // Disable all controls to lock camera
    controls.enableDamping = false;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableRotate = false;
    
    // Lighting
    setupLighting();
    
    // Create ground and holes
    createGround();
    createHoles();
    
    // Create mole
    createMole();
    
    // Create hammer
    createHammer();
    
    // Raycaster for mouse interaction
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();
    
    // Event listeners
    setupEventListeners();
    
    // Start game loop
    animate();
    
    // Load high score from localStorage
    loadHighScore();
    
    // Show start screen
    showStartScreen();
}

function setupLighting() {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    scene.add(ambientLight);
    
    // Directional light (sun)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 50;
    directionalLight.shadow.camera.left = -20;
    directionalLight.shadow.camera.right = 20;
    directionalLight.shadow.camera.top = 20;
    directionalLight.shadow.camera.bottom = -20;
    scene.add(directionalLight);
}

function createGround() {
    // Ground plane
    const groundGeometry = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
    const groundMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x90EE90, // Light green
        side: THREE.DoubleSide
    });
    ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
}

function createHoles() {
    const gridSize = Math.sqrt(HOLE_COUNT);
    const spacing = GROUND_SIZE / (gridSize + 1);
    const startX = -GROUND_SIZE / 2 + spacing;
    const startZ = -GROUND_SIZE / 2 + spacing;
    
    for (let i = 0; i < gridSize; i++) {
        for (let j = 0; j < gridSize; j++) {
            const x = startX + i * spacing;
            const z = startZ + j * spacing;
            
            // Create hole (dark circle on ground)
            const holeGeometry = new THREE.CircleGeometry(HOLE_RADIUS, 32);
            const holeMaterial = new THREE.MeshLambertMaterial({ 
                color: 0x2F4F2F, // Dark green
                side: THREE.DoubleSide
            });
            const hole = new THREE.Mesh(holeGeometry, holeMaterial);
            hole.position.set(x, 0.01, z); // Slightly above ground
            hole.rotation.x = -Math.PI / 2;
            scene.add(hole);
            
            // Store hole position for mole spawning
            holes.push({ position: new THREE.Vector3(x, 0, z), mesh: hole });
        }
    }
}

function createMole() {
    // Create mole body (sphere)
    const moleGeometry = new THREE.SphereGeometry(MOLE_SIZE, 16, 16);
    const moleMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x8B4513, // Brown
        roughness: 0.8
    });
    mole = new THREE.Mesh(moleGeometry, moleMaterial);
    mole.castShadow = true;
    mole.visible = false;
    
    // Add eyes
    const eyeGeometry = new THREE.SphereGeometry(0.1, 8, 8);
    const eyeMaterial = new THREE.MeshLambertMaterial({ color: 0x000000 });
    
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(-0.3, 0.2, 0.6);
    mole.add(leftEye);
    
    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(0.3, 0.2, 0.6);
    mole.add(rightEye);
    
    // Add nose
    const noseGeometry = new THREE.SphereGeometry(0.08, 8, 8);
    const noseMaterial = new THREE.MeshLambertMaterial({ color: 0xFF69B4 });
    const nose = new THREE.Mesh(noseGeometry, noseMaterial);
    nose.position.set(0, 0, 0.7);
    mole.add(nose);
    
    scene.add(mole);
}

function createHammer() {
    // Create hammer group to manage all parts
    hammerGroup = new THREE.Group();
    
    // Hammer handle (cylinder)
    const handleGeometry = new THREE.CylinderGeometry(0.05, 0.05, 2, 8);
    const handleMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 }); // Brown wood
    const handle = new THREE.Mesh(handleGeometry, handleMaterial);
    handle.position.y = 1;
    handle.castShadow = true;
    hammerGroup.add(handle);
    
    // Hammer head (cube) - will be positioned independently
    const headGeometry = new THREE.BoxGeometry(0.4, 0.3, 0.4);
    const headMaterial = new THREE.MeshLambertMaterial({ color: 0x696969 }); // Dark gray metal
    hammer = new THREE.Mesh(headGeometry, headMaterial);
    hammer.castShadow = true;
    // Don't add hammer to group - we'll position it independently
    scene.add(hammer);
    
    // Position hammer group above the scene initially
    hammerGroup.position.set(0, 2, 0);
    
    scene.add(hammerGroup);
}

function setupEventListeners() {
    // Mouse click for whacking
    renderer.domElement.addEventListener('click', onMouseClick);
    
    // Mouse move for hammer tracking
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    
    // Window resize
    window.addEventListener('resize', onWindowResize);
    
    // Start button
    document.getElementById('startBtn').addEventListener('click', startGame);
    
    // Restart button
    document.getElementById('restartBtn').addEventListener('click', restartGame);
    
    // Main menu button
    document.getElementById('mainMenuBtn').addEventListener('click', showStartScreen);
    
    // Pause button
    document.getElementById('pauseBtn').addEventListener('click', togglePause);
}

function onMouseClick(event) {
    if (!gameActive || gamePaused || !moleActive || hammerSwinging) return;
    
    // Calculate mouse position in normalized device coordinates
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    
    // Swing the hammer
    swingHammer();
    
    // Update the picking ray with the camera and mouse position
    raycaster.setFromCamera(mouse, camera);
    
    // Calculate objects intersecting the picking ray
    const intersects = raycaster.intersectObject(mole);
    
    if (intersects.length > 0) {
        // Hit the mole!
        whackMole();
    }
}

function onMouseMove(event) {
    if (!gameActive || gamePaused) return;
    
    // Calculate mouse position in normalized device coordinates
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    
    // Update the picking ray with the camera and mouse position
    raycaster.setFromCamera(mouse, camera);
    
    // Get intersection with ground plane to position hammer
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const intersectionPoint = new THREE.Vector3();
    raycaster.ray.intersectPlane(groundPlane, intersectionPoint);
    
    // Position hammer head directly at the cursor intersection point
    if (intersectionPoint) {
        // Position the hammer head at the exact cursor position
        hammer.position.x = intersectionPoint.x;
        hammer.position.z = intersectionPoint.z;
        hammer.position.y = 0.2; // Slightly above ground level
        
        // Position the handle group to connect with the hammer head
        // The handle should point toward the user (camera is at z=15, so toward negative z)
        hammerGroup.position.x = intersectionPoint.x;
        hammerGroup.position.z = intersectionPoint.z - 1.0; // In front of the head (toward user)
        hammerGroup.position.y = 1.0; // At handle level
    }
}

function whackMole() {
    score += 10;
    updateScore();
    
    // Hide mole immediately
    hideMole();
    
    // Show hit effect (optional - could add particle effects here)
    mole.material.color.setHex(0xFF0000); // Flash red
    setTimeout(() => {
        mole.material.color.setHex(0x8B4513); // Back to brown
    }, 100);
}

function swingHammer() {
    if (hammerSwinging) return;
    
    hammerSwinging = true;
    hammerSwingStartTime = Date.now();
    
    // Store initial positions
    const initialHammerY = hammer.position.y;
    const initialHandleY = hammerGroup.position.y;
    
    // Animate hammer swing
    const swingInterval = setInterval(() => {
        const elapsed = Date.now() - hammerSwingStartTime;
        const duration = 300; // 300ms swing animation
        const progress = Math.min(elapsed / duration, 1);
        
        // Create a swing motion: down then up
        if (progress < 0.5) {
            // First half: swing down
            const swingDownProgress = progress * 2;
            const swingDownEase = Math.pow(swingDownProgress, 2);
            hammer.position.y = initialHammerY - (1.0 * swingDownEase); // Move hammer down
            hammerGroup.position.y = initialHandleY - (0.8 * swingDownEase); // Move handle down with hammer
        } else {
            // Second half: swing back up
            const swingUpProgress = (progress - 0.5) * 2;
            const swingUpEase = 1 - Math.pow(1 - swingUpProgress, 2);
            hammer.position.y = initialHammerY - (1.0 * (1 - swingUpEase)); // Move hammer back up
            hammerGroup.position.y = initialHandleY - (0.8 * (1 - swingUpEase)); // Move handle back up with hammer
        }
        
        if (progress >= 1) {
            // Animation complete
            clearInterval(swingInterval);
            hammerSwinging = false;
            hammer.position.y = initialHammerY; // Reset to original position
            hammerGroup.position.y = initialHandleY; // Reset to original position
        }
    }, 16); // ~60fps
}

function showMole() {
    if (!gameActive || gamePaused || !gameStarted) return;
    
    // Select random hole
    const randomHole = holes[Math.floor(Math.random() * holes.length)];
    mole.position.copy(randomHole.position);
    mole.position.y = 0;
    mole.visible = true;
    moleActive = true;
    
    // Animate mole coming up
    const targetY = 2;
    const duration = 500; // 500ms to come up
    const startTime = Date.now();
    
    moleAnimation = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function for smooth animation
        const easeOut = 1 - Math.pow(1 - progress, 3);
        mole.position.y = easeOut * targetY;
        
        if (progress >= 1) {
            clearInterval(moleAnimation);
            moleAnimation = null;
        }
    }, 16); // ~60fps
    
    // Store animation data for pause/resume
    moleAnimationData = {
        type: 'comingUp',
        targetY: targetY,
        duration: duration,
        startTime: startTime
    };
    
    // Random show time for variety
    const showTime = Math.random() * (MOLE_SHOW_TIME_MAX - MOLE_SHOW_TIME_MIN) + MOLE_SHOW_TIME_MIN;
    
    // Schedule mole to hide
    moleTimer = setTimeout(() => {
        hideMole();
    }, showTime);
    
    // Store timer data for pause/resume
    moleTimerData = {
        type: 'hide',
        endTime: Date.now() + showTime
    };
}

function hideMole() {
    if (!moleActive || gamePaused) return;
    
    moleActive = false;
    clearTimeout(moleTimer);
    
    if (moleAnimation) {
        clearInterval(moleAnimation);
        moleAnimation = null;
    }
    
    // Animate mole going down
    const startY = mole.position.y;
    const duration = 300; // 300ms to go down
    const startTime = Date.now();
    
    moleAnimation = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function for smooth animation
        const easeIn = Math.pow(progress, 3);
        mole.position.y = startY * (1 - easeIn);
        
        if (progress >= 1) {
            mole.visible = false;
            clearInterval(moleAnimation);
            moleAnimation = null;
            moleAnimationData = null;
            
            // Schedule next mole appearance
            if (gameActive) {
                const nextDelay = Math.random() * 1000 + 500;
                setTimeout(showMole, nextDelay);
                
                // Store timer data for pause/resume
                moleTimerData = {
                    type: 'nextMole',
                    endTime: Date.now() + nextDelay
                };
            }
        }
    }, 16);
    
    // Store animation data for pause/resume
    moleAnimationData = {
        type: 'goingDown',
        startY: startY,
        duration: duration,
        startTime: startTime
    };
}

function showStartScreen() {
    // Hide game UI and show start screen
    document.getElementById('ui').style.display = 'none';
    document.getElementById('gameOver').style.display = 'none';
    document.getElementById('startScreen').style.display = 'block';
    
    // Reset game state
    gameStarted = false;
    gameActive = false;
    moleActive = false;
    molePositionData = null;
    
    // Clear any existing timers
    if (moleAnimation) {
        clearInterval(moleAnimation);
        moleAnimation = null;
    }
    if (moleTimer) {
        clearTimeout(moleTimer);
        moleTimer = null;
    }
    if (gameTimer) {
        clearInterval(gameTimer);
        gameTimer = null;
    }
    
    // Hide mole
    mole.visible = false;
    
    // Hide hammer
    hammerGroup.visible = false;
    
    // Update high score display
    document.getElementById('highScoreDisplay').textContent = highScore;
}

function startGame() {
    // Hide start screen and show game UI
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('ui').style.display = 'block';
    
    // Initialize game state
    score = 0;
    timeLeft = GAME_DURATION;
    gameActive = true;
    gameStarted = true;
    gamePaused = false;
    totalPausedTime = 0;
    moleAnimationData = null; // Reset animation data
    moleTimerData = null; // Reset timer data
    molePositionData = null; // Reset position data
    updateScore();
    updateTimer();
    
    // Reset pause button
    const pauseBtn = document.getElementById('pauseBtn');
    pauseBtn.textContent = 'Pause';
    pauseBtn.classList.remove('paused');
    
    // Show hammer
    hammerGroup.visible = true;
    
    // Start game timer
    gameTimer = setInterval(() => {
        timeLeft--;
        updateTimer();
        
        if (timeLeft <= 0) {
            endGame();
        }
    }, 1000);
    
    // Show first mole after a short delay
    setTimeout(showMole, 1000);
    
    // Store initial timer data
    moleTimerData = {
        type: 'nextMole',
        endTime: Date.now() + 1000
    };
}

function loadHighScore() {
    const savedHighScore = localStorage.getItem('whackAMoleHighScore');
    if (savedHighScore) {
        highScore = parseInt(savedHighScore);
    }
    document.getElementById('highScoreDisplay').textContent = highScore;
}

function saveHighScore() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('whackAMoleHighScore', highScore.toString());
        return true; // New high score achieved
    }
    return false; // No new high score
}

function endGame() {
    gameActive = false;
    gameStarted = false;
    moleActive = false;
    
    if (moleAnimation) {
        clearInterval(moleAnimation);
    }
    if (moleTimer) {
        clearTimeout(moleTimer);
    }
    if (gameTimer) {
        clearInterval(gameTimer);
    }
    
    mole.visible = false;
    
    // Hide hammer
    hammerGroup.visible = false;
    
    // Check for new high score
    const isNewHighScore = saveHighScore();
    
    // Show game over screen
    document.getElementById('finalScore').textContent = score;
    document.getElementById('newHighScore').style.display = isNewHighScore ? 'block' : 'none';
    document.getElementById('gameOver').style.display = 'block';
}

function restartGame() {
    document.getElementById('gameOver').style.display = 'none';
    startGame();
}

function updateScore() {
    document.getElementById('score').textContent = `Score: ${score}`;
}

function updateTimer() {
    document.getElementById('timer').textContent = `Time: ${timeLeft}`;
}

function togglePause() {
    if (!gameActive) return;
    
    if (gamePaused) {
        // Resume game
        gamePaused = false;
        totalPausedTime += Date.now() - pauseStartTime;
        
            // Update button appearance
    const pauseBtn = document.getElementById('pauseBtn');
    pauseBtn.textContent = 'Pause';
    pauseBtn.classList.remove('paused');
        
        // Restore mole position if it was active
        if (moleActive && molePositionData) {
            mole.position.set(molePositionData.x, molePositionData.y, molePositionData.z);
            mole.visible = true;
        }
        
        // Show hammer if game is active
        if (gameActive) {
            hammerGroup.visible = true;
        }
        
        // Resume mole animations if they were running
        if (moleActive && moleAnimationData) {
            resumeMoleAnimation();
        }
        
        // Resume mole timer if it was running
        if (moleTimerData) {
            resumeMoleTimer();
        }
        
        // Resume game timer
        gameTimer = setInterval(() => {
            timeLeft--;
            updateTimer();
            
            if (timeLeft <= 0) {
                endGame();
            }
        }, 1000);
        
    } else {
        // Pause game
        gamePaused = true;
        pauseStartTime = Date.now();
        
        // Update button appearance
        const pauseBtn = document.getElementById('pauseBtn');
        pauseBtn.textContent = 'Resume';
        pauseBtn.classList.add('paused');
        
        // Store mole position before pausing
        if (moleActive) {
            molePositionData = {
                x: mole.position.x,
                y: mole.position.y,
                z: mole.position.z
            };
        }
        
        // Pause mole animations
        if (moleAnimation) {
            clearInterval(moleAnimation);
            moleAnimation = null;
            // Keep moleAnimationData for resume
        }
        
        // Hide hammer during pause
        hammerGroup.visible = false;
        
        // Pause mole timer
        if (moleTimer) {
            clearTimeout(moleTimer);
            moleTimer = null;
            // Keep moleTimerData for resume
        }
        
        // Pause game timer
        if (gameTimer) {
            clearInterval(gameTimer);
            gameTimer = null;
        }
    }
}

function pauseGame() {
    if (!gameActive || gamePaused) return;
    togglePause();
}

function resumeGame() {
    if (!gameActive || !gamePaused) return;
    togglePause();
}

function resumeMoleAnimation() {
    if (!moleAnimationData) return;
    
    const data = moleAnimationData;
    const currentTime = Date.now();
    const elapsed = currentTime - data.startTime;
    const progress = Math.min(elapsed / data.duration, 1);
    
    if (data.type === 'comingUp') {
        // Resume coming up animation
        const easeOut = 1 - Math.pow(1 - progress, 3);
        mole.position.y = easeOut * data.targetY;
        
        if (progress < 1) {
            // Continue animation
            moleAnimation = setInterval(() => {
                const newElapsed = Date.now() - data.startTime;
                const newProgress = Math.min(newElapsed / data.duration, 1);
                
                const newEaseOut = 1 - Math.pow(1 - newProgress, 3);
                mole.position.y = newEaseOut * data.targetY;
                
                if (newProgress >= 1) {
                    clearInterval(moleAnimation);
                    moleAnimation = null;
                    moleAnimationData = null;
                }
            }, 16);
        } else {
            // Animation was complete, clear data
            moleAnimationData = null;
        }
        
    } else if (data.type === 'goingDown') {
        // Resume going down animation
        const easeIn = Math.pow(progress, 3);
        mole.position.y = data.startY * (1 - easeIn);
        
        if (progress < 1) {
            // Continue animation
            moleAnimation = setInterval(() => {
                const newElapsed = Date.now() - data.startTime;
                const newProgress = Math.min(newElapsed / data.duration, 1);
                
                const newEaseIn = Math.pow(newProgress, 3);
                mole.position.y = data.startY * (1 - newEaseIn);
                
                if (newProgress >= 1) {
                    mole.visible = false;
                    clearInterval(moleAnimation);
                    moleAnimation = null;
                    moleAnimationData = null;
                    
                    // Schedule next mole appearance
                    if (gameActive) {
                        const nextDelay = Math.random() * 1000 + 500;
                        setTimeout(showMole, nextDelay);
                        
                        // Store timer data for pause/resume
                        moleTimerData = {
                            type: 'nextMole',
                            endTime: Date.now() + nextDelay
                        };
                    }
                }
            }, 16);
        } else {
            // Animation was complete
            mole.visible = false;
            moleAnimationData = null;
            
            // Schedule next mole appearance
            if (gameActive) {
                const nextDelay = Math.random() * 1000 + 500;
                setTimeout(showMole, nextDelay);
                
                // Store timer data for pause/resume
                moleTimerData = {
                    type: 'nextMole',
                    endTime: Date.now() + nextDelay
                };
            }
        }
    }
}

function resumeMoleTimer() {
    if (!moleTimerData) return;
    
    const data = moleTimerData;
    const currentTime = Date.now();
    const remainingTime = Math.max(0, data.endTime - currentTime);
    
    if (remainingTime > 0) {
        if (data.type === 'hide') {
            // Resume hide timer
            moleTimer = setTimeout(() => {
                hideMole();
            }, remainingTime);
        } else if (data.type === 'nextMole') {
            // Resume next mole timer
            moleTimer = setTimeout(() => {
                showMole();
            }, remainingTime);
        }
    } else {
        // Timer was already due, trigger the action immediately
        if (data.type === 'hide') {
            hideMole();
        } else if (data.type === 'nextMole') {
            showMole();
        }
        moleTimerData = null;
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    
    // No need to update controls since they're disabled
    
    // Render scene
    renderer.render(scene, camera);
}

// Start the game when page loads
window.addEventListener('load', init);
