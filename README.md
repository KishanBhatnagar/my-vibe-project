# Whack-a-Mole 3D

An interactive 3D version of the classic Whack-a-Mole game built with Three.js. Test your reflexes and accuracy in this immersive 3D environment!

## Features

- **3D Environment**: Fully 3D scene with realistic lighting and shadows
- **Interactive Gameplay**: Click on moles to score points using raycasting
- **Smooth Animations**: Moles animate up and down with easing functions
- **Orbit Controls**: Rotate and zoom the camera to get the best view
- **Real-time Scoring**: Track your score and time remaining
- **Responsive Design**: Works on different screen sizes
- **Game Over Screen**: Shows final score with restart option

## How to Play

1. **Objective**: Click on moles as they appear from holes to score points
2. **Scoring**: Each successful hit earns 10 points
3. **Time Limit**: You have 60 seconds to get the highest score possible
4. **Controls**: 
   - Click to whack moles
   - Mouse drag to rotate camera
   - Mouse wheel to zoom in/out
5. **Strategy**: Moles appear randomly and stay visible for 1.5 seconds

## Game Mechanics

- **9 Holes**: Arranged in a 3x3 grid on the ground
- **Random Spawning**: Moles appear at random holes
- **Animation**: Moles smoothly animate up from holes and back down
- **Hit Detection**: Uses Three.js raycasting for accurate click detection
- **Visual Feedback**: Moles flash red when hit

## Setup and Running

### Prerequisites
- A modern web browser with WebGL support
- No additional software installation required

### Running the Game

1. **Download/Clone** the project files
2. **Open** `index.html` in your web browser
3. **Start Playing** immediately - no build process needed!

### File Structure
```
Whack-a-Mole 3D/
├── index.html          # Main HTML file with UI
├── game.js            # Game logic and Three.js implementation
└── README.md          # This file
```

## Technical Details

### Built With
- **Three.js**: 3D graphics and rendering
- **WebGL**: Hardware-accelerated graphics
- **Vanilla JavaScript**: No frameworks required

### Key Components
- **Scene Setup**: Camera, lighting, renderer, and controls
- **Game Objects**: Ground plane, holes, and animated mole
- **Raycasting**: Mouse interaction and hit detection
- **Animation System**: Smooth mole movement with easing
- **Game Loop**: Real-time rendering and state management
- **UI Overlay**: Score display and game over screen

### Performance Features
- **Shadow Mapping**: Realistic shadows for depth perception
- **Antialiasing**: Smooth edges and better visual quality
- **Optimized Rendering**: Efficient 3D scene management
- **Responsive Design**: Adapts to different screen sizes

## Customization

You can easily modify the game by adjusting these constants in `game.js`:

```javascript
const GAME_DURATION = 60;        // Game length in seconds
const MOLE_SHOW_TIME = 1500;     // How long moles stay visible (ms)
const HOLE_COUNT = 9;            // Number of holes (perfect square)
const GROUND_SIZE = 20;          // Size of the ground plane
const HOLE_RADIUS = 1.5;         // Size of holes
const MOLE_SIZE = 0.8;           // Size of moles
```

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## License

This project is open source and available under the MIT License.

## Future Enhancements

Potential improvements for future versions:
- Sound effects and background music
- Particle effects for hits
- Multiple difficulty levels
- High score tracking
- Different mole types with varying point values
- Power-ups and special events
- Mobile touch support
- Multiplayer mode

Enjoy playing Whack-a-Mole 3D! 🎮
