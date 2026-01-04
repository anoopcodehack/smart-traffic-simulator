#include <iostream>
#include <vector>
#include <queue>
#include <ctime>
#include <cstdlib>
#include <chrono>
#include <thread>

/**
 * Traffic Signal Simulator - C++ Implementation
 * This is the backend logic that can be used with a REST API or web server
 * 
 * Classes:
 * - Vehicle: Represents a single vehicle
 * - TrafficLane: Represents a lane with vehicles
 * - TrafficSignal: Manages signal state and timing
 * - Intersection: Manages the entire 4-way traffic intersection
 */

// Enum for signal states
enum SignalState {
    RED,
    YELLOW,
    GREEN
};

// Enum for directions
enum Direction {
    NORTH,
    SOUTH,
    EAST,
    WEST
};

// Enum for operation modes
enum OperationMode {
    AUTOMATIC,
    MANUAL,
    ADAPTIVE
};

/**
 * Vehicle Class
 * Represents a single vehicle in the traffic system
 */
class Vehicle {
private:
    static int vehicleCounter;
    int vehicleID;
    Direction direction;
    long long arrivalTime;
    long long departureTime;
    bool hasPassed;

public:
    Vehicle(Direction dir, long long arrival) 
        : direction(dir), arrivalTime(arrival), departureTime(0), hasPassed(false) {
        vehicleID = ++vehicleCounter;
    }

    int getVehicleID() const { return vehicleID; }
    Direction getDirection() const { return direction; }
    long long getArrivalTime() const { return arrivalTime; }
    long long getDepartureTime() const { return departureTime; }
    long long getWaitTime() const { 
        return hasPassed ? (departureTime - arrivalTime) : 0; 
    }

    void setPassed(long long departure) {
        hasPassed = true;
        departureTime = departure;
    }

    bool hasLeftIntersection() const { return hasPassed; }
};

int Vehicle::vehicleCounter = 0;

/**
 * TrafficSignal Class
 * Manages the state and timing of a traffic signal
 */
class TrafficSignal {
private:
    SignalState currentState;
    int timeRemaining;
    int greenDuration;
    int yellowDuration;
    int redDuration;
    bool stateChanged;

public:
    TrafficSignal(int green = 20, int yellow = 3) 
        : currentState(RED), greenDuration(green), yellowDuration(yellow), 
          redDuration(green + yellow), stateChanged(false) {
        timeRemaining = redDuration;
    }

    SignalState getState() const { return currentState; }
    int getTimeRemaining() const { return timeRemaining; }
    bool hasStateChanged() const { return stateChanged; }

    void setState(SignalState newState) {
        stateChanged = (currentState != newState);
        currentState = newState;
        
        if (newState == GREEN) {
            timeRemaining = greenDuration;
        } else if (newState == YELLOW) {
            timeRemaining = yellowDuration;
        } else {
            timeRemaining = redDuration;
        }
    }

    void decrementTime() {
        if (timeRemaining > 0) {
            timeRemaining--;
        }
    }

    void setTimings(int green, int yellow) {
        greenDuration = green;
        yellowDuration = yellow;
        redDuration = green + yellow;
    }

    std::string getStateString() const {
        switch (currentState) {
            case RED: return "RED";
            case YELLOW: return "YELLOW";
            case GREEN: return "GREEN";
            default: return "UNKNOWN";
        }
    }
};

/**
 * TrafficLane Class
 * Represents a lane with a queue of vehicles
 */
class TrafficLane {
private:
    std::queue<Vehicle*> vehicleQueue;
    Direction direction;
    long long totalWaitTime;
    int vehiclesProcessed;

public:
    TrafficLane() : direction(NORTH), totalWaitTime(0), vehiclesProcessed(0) {}

    TrafficLane(Direction dir) 
        : direction(dir), totalWaitTime(0), vehiclesProcessed(0) {}

    ~TrafficLane() {
        while (!vehicleQueue.empty()) {
            delete vehicleQueue.front();
            vehicleQueue.pop();
        }
    }

    void addVehicle(Vehicle* vehicle) {
        vehicleQueue.push(vehicle);
    }

    Vehicle* processVehicle() {
        if (!vehicleQueue.empty()) {
            Vehicle* vehicle = vehicleQueue.front();
            vehicleQueue.pop();
            return vehicle;
        }
        return nullptr;
    }

    int getQueueLength() const {
        return vehicleQueue.size();
    }

    Direction getDirection() const { return direction; }

    void addWaitTime(long long waitTime) {
        totalWaitTime += waitTime;
        vehiclesProcessed++;
    }

    long long getAverageWaitTime() const {
        if (vehiclesProcessed == 0) return 0;
        return totalWaitTime / vehiclesProcessed;
    }

    int getVehiclesProcessed() const { return vehiclesProcessed; }
};

/**
 * Intersection Class
 * Main class managing the entire 4-way traffic intersection
 */
class Intersection {
private:
    TrafficSignal signals[4];
    TrafficLane lanes[4];
    
    OperationMode currentMode;
    int cycleTime;
    long long simulationTime;
    int totalVehiclesPassed;
    long long totalWaitTime;
    int vehiclesProcessed;
    
    // Phase management (0 = N-S green, 1 = E-W green)
    int currentPhase;
    int timeInPhase;

public:
    Intersection(int greenDur = 20, int yellowDur = 3) 
        : currentMode(AUTOMATIC), simulationTime(0), totalVehiclesPassed(0), 
          totalWaitTime(0), vehiclesProcessed(0), currentPhase(0), timeInPhase(0) {
        
        // Initialize all lanes
        for (int i = 0; i < 4; i++) {
            lanes[i] = TrafficLane(static_cast<Direction>(i));
            signals[i] = TrafficSignal(greenDur, yellowDur);
        }
        
        cycleTime = greenDur + yellowDur;
        initializeSignals();
    }

    void setOperationMode(OperationMode mode) {
        currentMode = mode;
    }

    void setTimings(int greenDur, int yellowDur) {
        for (int i = 0; i < 4; i++) {
            signals[i].setTimings(greenDur, yellowDur);
        }
        cycleTime = greenDur + yellowDur;
    }

    void initializeSignals() {
        // North-South green phase
        signals[NORTH].setState(GREEN);
        signals[SOUTH].setState(GREEN);
        signals[EAST].setState(RED);
        signals[WEST].setState(RED);
        currentPhase = 0;
        timeInPhase = 0;
    }

    void addVehicle(Direction dir) {
        long long arrivalTime = simulationTime;
        Vehicle* vehicle = new Vehicle(dir, arrivalTime);
        lanes[dir].addVehicle(vehicle);
    }

    void updateSignals() {
        switch (currentMode) {
            case AUTOMATIC:
                updateAutomatic();
                break;
            case MANUAL:
                // Manual mode - signals stay as set
                break;
            case ADAPTIVE:
                updateAdaptive();
                break;
        }
    }

    void updateAutomatic() {
        // Decrement all timers
        for (int i = 0; i < 4; i++) {
            signals[i].decrementTime();
        }

        timeInPhase++;

        // Check if phase should transition
        int minTime = signals[NORTH].getTimeRemaining();
        for (int i = 1; i < 4; i++) {
            minTime = std::min(minTime, signals[i].getTimeRemaining());
        }

        if (minTime <= 0) {
            // Switch phase
            currentPhase = 1 - currentPhase;
            initializeSignals();
            timeInPhase = 0;
        }

        // Handle yellow light transition
        int greenDur = signals[NORTH].getTimeRemaining();
        if (greenDur <= 3 && greenDur > 0 && currentPhase == 0) {
            signals[NORTH].setState(YELLOW);
            signals[SOUTH].setState(YELLOW);
        } else if (greenDur <= 3 && greenDur > 0 && currentPhase == 1) {
            signals[EAST].setState(YELLOW);
            signals[WEST].setState(YELLOW);
        }
    }

    void updateAdaptive() {
        // Adaptive control based on vehicle counts
        int northSouthVehicles = lanes[NORTH].getQueueLength() + lanes[SOUTH].getQueueLength();
        int eastWestVehicles = lanes[EAST].getQueueLength() + lanes[WEST].getQueueLength();

        // Give more time to congested direction
        int adaptiveGreen = 20;
        if (northSouthVehicles > eastWestVehicles && northSouthVehicles > 10) {
            adaptiveGreen = std::min(30, northSouthVehicles);
        } else if (eastWestVehicles > northSouthVehicles && eastWestVehicles > 10) {
            adaptiveGreen = std::min(30, eastWestVehicles);
        }

        for (int i = 0; i < 4; i++) {
            signals[i].decrementTime();
        }

        if (signals[NORTH].getTimeRemaining() <= 0) {
            currentPhase = 1 - currentPhase;
            if (currentPhase == 0) {
                signals[NORTH].setState(GREEN);
                signals[SOUTH].setState(GREEN);
                signals[EAST].setState(RED);
                signals[WEST].setState(RED);
            } else {
                signals[NORTH].setState(RED);
                signals[SOUTH].setState(RED);
                signals[EAST].setState(GREEN);
                signals[WEST].setState(GREEN);
            }
        }
    }

    void processVehicles() {
        // Process vehicles from green lights
        for (int i = 0; i < 4; i++) {
            if (signals[i].getState() == GREEN) {
                // Process 2-3 vehicles per cycle when green
                int vehiclesToProcess = std::min(3, lanes[i].getQueueLength());
                
                for (int j = 0; j < vehiclesToProcess; j++) {
                    Vehicle* vehicle = lanes[i].processVehicle();
                    if (vehicle != nullptr) {
                        long long waitTime = simulationTime - vehicle->getArrivalTime();
                        vehicle->setPassed(simulationTime);
                        lanes[i].addWaitTime(waitTime);
                        totalVehiclesPassed++;
                        totalWaitTime += waitTime;
                        vehiclesProcessed++;
                        delete vehicle;
                    }
                }
            }
        }
    }

    void simulationStep() {
        simulationTime++;
        
        // Randomly add vehicles (30% chance per direction per step)
        for (int i = 0; i < 4; i++) {
            if (rand() % 100 < 30) {
                addVehicle(static_cast<Direction>(i));
            }
        }

        updateSignals();
        processVehicles();
    }

    void setManualSignal(Direction dir, SignalState state) {
        if (currentMode == MANUAL) {
            signals[dir].setState(state);
        }
    }

    void printStatistics() const {
        std::cout << "\n========== TRAFFIC INTERSECTION STATISTICS ==========" << std::endl;
        std::cout << "Simulation Time: " << simulationTime << " seconds" << std::endl;
        std::cout << "Total Vehicles Passed: " << totalVehiclesPassed << std::endl;
        
        if (vehiclesProcessed > 0) {
            std::cout << "Average Wait Time: " << (totalWaitTime / vehiclesProcessed) << " seconds" << std::endl;
        }

        std::cout << "\nCurrent Queue Lengths:" << std::endl;
        for (int i = 0; i < 4; i++) {
            std::string dirName;
            switch (i) {
                case NORTH: dirName = "NORTH"; break;
                case SOUTH: dirName = "SOUTH"; break;
                case EAST: dirName = "EAST"; break;
                case WEST: dirName = "WEST"; break;
            }
            std::cout << "  " << dirName << ": " << lanes[i].getQueueLength() 
                      << " vehicles, Signal: " << signals[i].getStateString() << std::endl;
        }

        std::cout << "\nMode: ";
        switch (currentMode) {
            case AUTOMATIC: std::cout << "AUTOMATIC" << std::endl; break;
            case MANUAL: std::cout << "MANUAL" << std::endl; break;
            case ADAPTIVE: std::cout << "ADAPTIVE" << std::endl; break;
        }
        
        std::cout << "====================================================\n" << std::endl;
    }

    // Getters for web API integration
    int getQueueLength(Direction dir) const { return lanes[dir].getQueueLength(); }
    std::string getSignalState(Direction dir) const { return signals[dir].getStateString(); }
    int getSignalTimeRemaining(Direction dir) const { return signals[dir].getTimeRemaining(); }
    long long getSimulationTime() const { return simulationTime; }
    int getTotalVehiclesPassed() const { return totalVehiclesPassed; }
};

/**
 * Main function - Example usage and console simulation
 */
int main() {
    srand(static_cast<unsigned>(time(0)));

    std::cout << "Traffic Signal Simulator - C++ Backend" << std::endl;
    std::cout << "=======================================" << std::endl;

    Intersection intersection(20, 3); // 20s green, 3s yellow
    intersection.setOperationMode(AUTOMATIC);

    std::cout << "\nStarting simulation in AUTOMATIC mode..." << std::endl;
    std::cout << "Green Duration: 20s | Yellow Duration: 3s\n" << std::endl;

    // Run simulation for 300 seconds
    for (int i = 0; i < 300; i++) {
        intersection.simulationStep();

        // Print status every 30 seconds
        if ((i + 1) % 30 == 0) {
            std::cout << "Simulation at " << (i + 1) << " seconds..." << std::endl;
        }
    }

    // Print final statistics
    intersection.printStatistics();

    std::cout << "Simulation complete!" << std::endl;

    return 0;
}
