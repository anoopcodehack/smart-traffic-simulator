/**
 * Traffic Signal Simulator
 * JavaScript Implementation
 * Implements traffic signal logic with multiple simulation modes
 */

class TrafficSignal {
    constructor() {
        this.state = 'RED'; // RED, YELLOW, GREEN
        this.timeRemaining = 0;
        this.vehicleCount = 0;
    }

    setState(newState, duration) {
        this.state = newState;
        this.timeRemaining = duration;
    }

    decrementTime() {
        if (this.timeRemaining > 0) {
            this.timeRemaining--;
        }
    }

    addVehicle() {
        this.vehicleCount++;
    }

    removeVehicle() {
        if (this.vehicleCount > 0) {
            this.vehicleCount--;
        }
    }
}

class TrafficIntersection {
    constructor() {
        this.signals = {
            north: new TrafficSignal(),
            south: new TrafficSignal(),
            east: new TrafficSignal(),
            west: new TrafficSignal()
        };

        this.currentPhase = 'northSouth'; // northSouth or eastWest
        this.simRunning = false;
        this.simTime = 0;
        this.totalVehiclesPassed = 0;
        this.totalWaitTime = 0;
        this.vehiclesProcessed = 0;

        // Configuration
        this.greenDuration = 20;
        this.yellowDuration = 3;
        this.redDuration = 23; // greenDuration + yellowDuration
        this.speed = 1;
        this.mode = 'automatic';

        // UI Elements
        this.initializeUI();
    }

    initializeUI() {
        // Control buttons
        document.getElementById('startBtn').addEventListener('click', () => this.start());
        document.getElementById('stopBtn').addEventListener('click', () => this.stop());
        document.getElementById('resetBtn').addEventListener('click', () => this.reset());

        // Controls
        document.getElementById('speedControl').addEventListener('change', (e) => {
            this.speed = parseFloat(e.target.value);
            document.getElementById('speedValue').textContent = this.speed + 'x';
        });

        document.getElementById('modeSelect').addEventListener('change', (e) => {
            this.mode = e.target.value;
            document.getElementById('currentMode').textContent = 
                this.mode.charAt(0).toUpperCase() + this.mode.slice(1);
            
            const manualPanel = document.getElementById('manualControlPanel');
            manualPanel.style.display = this.mode === 'manual' ? 'block' : 'none';

            if (this.mode === 'manual') {
                this.setupManualControls();
            }
        });

        document.getElementById('greenDuration').addEventListener('change', (e) => {
            this.greenDuration = parseInt(e.target.value);
            this.redDuration = this.greenDuration + this.yellowDuration;
        });

        document.getElementById('yellowDuration').addEventListener('change', (e) => {
            this.yellowDuration = parseInt(e.target.value);
            this.redDuration = this.greenDuration + this.yellowDuration;
        });
    }

    setupManualControls() {
        document.getElementById('northGreenBtn').addEventListener('click', () => {
            this.setManualPhase('north');
        });
        document.getElementById('southGreenBtn').addEventListener('click', () => {
            this.setManualPhase('south');
        });
        document.getElementById('eastGreenBtn').addEventListener('click', () => {
            this.setManualPhase('east');
        });
        document.getElementById('westGreenBtn').addEventListener('click', () => {
            this.setManualPhase('west');
        });
    }

    setManualPhase(direction) {
        if (this.mode !== 'manual') return;

        // Reset all signals to red
        Object.keys(this.signals).forEach(dir => {
            if (dir !== direction) {
                this.signals[dir].setState('RED', this.greenDuration + this.yellowDuration);
            }
        });

        // Set selected direction to green
        this.signals[direction].setState('GREEN', this.greenDuration);
    }

    start() {
        if (!this.simRunning) {
            this.simRunning = true;
            document.getElementById('startBtn').disabled = true;
            document.getElementById('stopBtn').disabled = false;
            document.getElementById('greenDuration').disabled = true;
            document.getElementById('yellowDuration').disabled = true;
            
            // Initialize signals
            this.initializeSignals();
            this.runSimulation();
        }
    }

    stop() {
        this.simRunning = false;
        document.getElementById('startBtn').disabled = false;
        document.getElementById('stopBtn').disabled = true;
        document.getElementById('greenDuration').disabled = false;
        document.getElementById('yellowDuration').disabled = false;
    }

    reset() {
        this.stop();
        this.simTime = 0;
        this.totalVehiclesPassed = 0;
        this.totalWaitTime = 0;
        this.vehiclesProcessed = 0;
        this.currentPhase = 'northSouth';

        // Reset all signals
        Object.keys(this.signals).forEach(dir => {
            this.signals[dir].vehicleCount = 0;
        });

        this.updateDisplay();
    }

    initializeSignals() {
        // North-South phase: North and South are green, East and West are red
        this.signals.north.setState('GREEN', this.greenDuration);
        this.signals.south.setState('GREEN', this.greenDuration);
        this.signals.east.setState('RED', this.greenDuration + this.yellowDuration);
        this.signals.west.setState('RED', this.greenDuration + this.yellowDuration);

        // Add initial random vehicles
        Object.keys(this.signals).forEach(dir => {
            this.signals[dir].vehicleCount = Math.floor(Math.random() * 8) + 2;
        });
    }

    runSimulation() {
        if (!this.simRunning) return;

        this.updateSimulation();
        this.updateDisplay();
        
        // Speed multiplier for faster simulation
        const delay = 1000 / this.speed;
        setTimeout(() => this.runSimulation(), delay);
    }

    updateSimulation() {
        if (this.mode === 'manual') {
            this.updateManualMode();
        } else if (this.mode === 'adaptive') {
            this.updateAdaptiveMode();
        } else {
            this.updateAutomaticMode();
        }

        this.simTime++;
        this.addRandomVehicles();
        this.processVehicles();
    }

    updateAutomaticMode() {
        // Standard traffic light cycle
        if (this.currentPhase === 'northSouth') {
            this.signals.north.setState('GREEN', this.greenDuration);
            this.signals.south.setState('GREEN', this.greenDuration);
            this.signals.east.setState('RED', this.greenDuration + this.yellowDuration);
            this.signals.west.setState('RED', this.greenDuration + this.yellowDuration);
        } else {
            this.signals.north.setState('RED', this.greenDuration + this.yellowDuration);
            this.signals.south.setState('RED', this.greenDuration + this.yellowDuration);
            this.signals.east.setState('GREEN', this.greenDuration);
            this.signals.west.setState('GREEN', this.greenDuration);
        }

        // Decrement all signal timers
        Object.values(this.signals).forEach(signal => signal.decrementTime());

        // Phase transition logic
        const timeLeftInPhase = Math.min(
            this.signals.north.timeRemaining,
            this.signals.east.timeRemaining
        );

        if (timeLeftInPhase <= 0) {
            this.currentPhase = this.currentPhase === 'northSouth' ? 'eastWest' : 'northSouth';
        }

        // Handle yellow light phase
        if (timeLeftInPhase <= this.yellowDuration && timeLeftInPhase > 0) {
            if (this.currentPhase === 'northSouth') {
                this.signals.east.setState('YELLOW', timeLeftInPhase);
                this.signals.west.setState('YELLOW', timeLeftInPhase);
            } else {
                this.signals.north.setState('YELLOW', timeLeftInPhase);
                this.signals.south.setState('YELLOW', timeLeftInPhase);
            }
        }
    }

    updateAdaptiveMode() {
        // AI-based adaptive traffic control
        const totalNorthSouth = this.signals.north.vehicleCount + this.signals.south.vehicleCount;
        const totalEastWest = this.signals.east.vehicleCount + this.signals.west.vehicleCount;

        // Allocate more time to congested direction
        let adaptiveGreen = this.greenDuration;
        if (totalNorthSouth > totalEastWest && totalNorthSouth > 10) {
            adaptiveGreen = Math.min(this.greenDuration + 10, 40);
        } else if (totalEastWest > totalNorthSouth && totalEastWest > 10) {
            adaptiveGreen = Math.min(this.greenDuration + 10, 40);
        }

        if (this.currentPhase === 'northSouth') {
            this.signals.north.setState('GREEN', adaptiveGreen);
            this.signals.south.setState('GREEN', adaptiveGreen);
            this.signals.east.setState('RED', adaptiveGreen + this.yellowDuration);
            this.signals.west.setState('RED', adaptiveGreen + this.yellowDuration);
        } else {
            this.signals.north.setState('RED', adaptiveGreen + this.yellowDuration);
            this.signals.south.setState('RED', adaptiveGreen + this.yellowDuration);
            this.signals.east.setState('GREEN', adaptiveGreen);
            this.signals.west.setState('GREEN', adaptiveGreen);
        }

        Object.values(this.signals).forEach(signal => signal.decrementTime());

        const timeLeftInPhase = Math.min(
            this.signals.north.timeRemaining,
            this.signals.east.timeRemaining
        );

        if (timeLeftInPhase <= 0) {
            this.currentPhase = this.currentPhase === 'northSouth' ? 'eastWest' : 'northSouth';
        }

        if (timeLeftInPhase <= this.yellowDuration && timeLeftInPhase > 0) {
            if (this.currentPhase === 'northSouth') {
                this.signals.east.setState('YELLOW', timeLeftInPhase);
                this.signals.west.setState('YELLOW', timeLeftInPhase);
            } else {
                this.signals.north.setState('YELLOW', timeLeftInPhase);
                this.signals.south.setState('YELLOW', timeLeftInPhase);
            }
        }
    }

    updateManualMode() {
        // Manual mode - timers just count down
        Object.values(this.signals).forEach(signal => {
            if (signal.timeRemaining > 0) {
                signal.decrementTime();
            }
        });
    }

    addRandomVehicles() {
        const directions = ['north', 'south', 'east', 'west'];
        directions.forEach(dir => {
            if (Math.random() < 0.3) { // 30% chance each second
                this.signals[dir].addVehicle();
            }
        });
    }

    processVehicles() {
        const directions = ['north', 'south', 'east', 'west'];
        directions.forEach(dir => {
            if (this.signals[dir].state === 'GREEN' && this.signals[dir].vehicleCount > 0) {
                // Process 2-3 vehicles per second when green
                const vehicleToProcess = Math.min(
                    Math.floor(Math.random() * 2) + 1,
                    this.signals[dir].vehicleCount
                );
                
                for (let i = 0; i < vehicleToProcess; i++) {
                    this.signals[dir].removeVehicle();
                    this.totalVehiclesPassed++;
                    this.vehiclesProcessed++;
                    this.totalWaitTime += this.greenDuration / 2; // Estimate
                }
            }
        });
    }

    updateDisplay() {
        // Update traffic lights
        this.updateTrafficLights();

        // Update vehicle counters
        document.getElementById('northVehicles').textContent = this.signals.north.vehicleCount;
        document.getElementById('southVehicles').textContent = this.signals.south.vehicleCount;
        document.getElementById('eastVehicles').textContent = this.signals.east.vehicleCount;
        document.getElementById('westVehicles').textContent = this.signals.west.vehicleCount;

        // Update statistics
        document.getElementById('totalPassed').textContent = this.totalVehiclesPassed;
        const totalQueue = Object.values(this.signals).reduce((sum, s) => sum + s.vehicleCount, 0);
        document.getElementById('queueLength').textContent = totalQueue;
        
        const avgWait = this.vehiclesProcessed > 0 
            ? Math.round(this.totalWaitTime / this.vehiclesProcessed)
            : 0;
        document.getElementById('avgWaitTime').textContent = avgWait + 's';

        // Update simulation time
        const minutes = Math.floor(this.simTime / 60);
        const seconds = this.simTime % 60;
        document.getElementById('simTime').textContent = 
            `${minutes}:${String(seconds).padStart(2, '0')}`;

        // Update info panel
        const currentLight = this.getCurrentLightInfo();
        document.getElementById('currentLight').textContent = currentLight;
        document.getElementById('currentMode').textContent = 
            this.mode.charAt(0).toUpperCase() + this.mode.slice(1);
        document.getElementById('cycleInfo').textContent = 
            `Cycle Time: ${this.greenDuration + this.yellowDuration}s | Green: ${this.greenDuration}s | Yellow: ${this.yellowDuration}s`;

        // Update timer display
        const minTime = Math.min(
            this.signals.north.timeRemaining,
            this.signals.south.timeRemaining,
            this.signals.east.timeRemaining,
            this.signals.west.timeRemaining
        );
        document.getElementById('timerDisplay').textContent = minTime + 's';
    }

    updateTrafficLights() {
        const directions = ['north', 'south', 'east', 'west'];
        
        directions.forEach(dir => {
            const signal = this.signals[dir];
            const redLight = document.getElementById(`${dir}Red`);
            const yellowLight = document.getElementById(`${dir}Yellow`);
            const greenLight = document.getElementById(`${dir}Green`);

            // Remove all active classes
            redLight.classList.remove('active');
            yellowLight.classList.remove('active');
            greenLight.classList.remove('active');

            // Add active class based on state
            if (signal.state === 'RED') {
                redLight.classList.add('active');
            } else if (signal.state === 'YELLOW') {
                yellowLight.classList.add('active');
            } else if (signal.state === 'GREEN') {
                greenLight.classList.add('active');
            }
        });
    }

    getCurrentLightInfo() {
        const directions = ['north', 'south', 'east', 'west'];
        const greenLights = directions.filter(dir => this.signals[dir].state === 'GREEN');
        
        if (greenLights.length === 0) {
            return 'All Red (Transition)';
        }
        
        return greenLights.map(dir => dir.charAt(0).toUpperCase() + dir.slice(1)).join(', ') + ' - Green';
    }
}

// Initialize the simulation
let intersection;
document.addEventListener('DOMContentLoaded', () => {
    intersection = new TrafficIntersection();
    intersection.updateDisplay();
});
