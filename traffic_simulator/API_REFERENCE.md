/**
 * API Reference for Traffic Signal Simulator Backend
 * This document describes the REST API endpoints for integrating
 * the C++ backend with the web frontend.
 */

# Traffic Signal Simulator - REST API Reference

## Base URL
```
http://localhost:3000/api
```

## Endpoints

### 1. Get Intersection Status
**Endpoint**: `GET /intersection/status`

**Description**: Retrieve current state of all signals and queues

**Response**:
```json
{
  "simulationTime": 125,
  "currentMode": "automatic",
  "currentPhase": "northSouth",
  "directions": {
    "north": {
      "signalState": "GREEN",
      "timeRemaining": 15,
      "queueLength": 3,
      "vehiclesPassed": 45
    },
    "south": {
      "signalState": "GREEN",
      "timeRemaining": 15,
      "queueLength": 5,
      "vehiclesPassed": 42
    },
    "east": {
      "signalState": "RED",
      "timeRemaining": 18,
      "queueLength": 8,
      "vehiclesPassed": 38
    },
    "west": {
      "signalState": "RED",
      "timeRemaining": 18,
      "queueLength": 6,
      "vehiclesPassed": 40
    }
  }
}
```

---

### 2. Get Statistics
**Endpoint**: `GET /intersection/statistics`

**Description**: Retrieve detailed statistics about the simulation

**Response**:
```json
{
  "totalVehiclesPassed": 165,
  "totalQueueLength": 22,
  "averageWaitTime": 18.5,
  "simulationTime": 125,
  "vehiclesProcessed": 165,
  "directionStats": {
    "north": {
      "vehiclesPassed": 45,
      "averageWaitTime": 17.2,
      "maxQueueLength": 8
    },
    "south": {
      "vehiclesPassed": 42,
      "averageWaitTime": 19.1,
      "maxQueueLength": 7
    },
    "east": {
      "vehiclesPassed": 38,
      "averageWaitTime": 20.3,
      "maxQueueLength": 12
    },
    "west": {
      "vehiclesPassed": 40,
      "averageWaitTime": 18.8,
      "maxQueueLength": 9
    }
  }
}
```

---

### 3. Start Simulation
**Endpoint**: `POST /simulation/start`

**Description**: Start or resume the traffic simulation

**Request Body**:
```json
{
  "mode": "automatic",
  "greenDuration": 20,
  "yellowDuration": 3
}
```

**Response**:
```json
{
  "status": "started",
  "message": "Simulation started successfully",
  "simulationId": "sim_123456"
}
```

---

### 4. Stop Simulation
**Endpoint**: `POST /simulation/stop`

**Description**: Pause the traffic simulation

**Response**:
```json
{
  "status": "stopped",
  "message": "Simulation stopped",
  "finalStatistics": {
    "totalVehiclesPassed": 165,
    "averageWaitTime": 18.5,
    "totalSimulationTime": 125
  }
}
```

---

### 5. Reset Simulation
**Endpoint**: `POST /simulation/reset`

**Description**: Reset all counters and start fresh

**Response**:
```json
{
  "status": "reset",
  "message": "Simulation reset successfully"
}
```

---

### 6. Set Simulation Mode
**Endpoint**: `POST /intersection/mode`

**Description**: Change operation mode (automatic, manual, adaptive)

**Request Body**:
```json
{
  "mode": "adaptive"
}
```

**Response**:
```json
{
  "status": "success",
  "currentMode": "adaptive"
}
```

---

### 7. Manual Signal Control
**Endpoint**: `POST /intersection/signal/{direction}/control`

**Description**: Set a specific signal state (manual mode only)

**Parameters**:
- `direction`: north | south | east | west

**Request Body**:
```json
{
  "state": "GREEN",
  "duration": 20
}
```

**Response**:
```json
{
  "status": "success",
  "direction": "north",
  "newState": "GREEN",
  "timeRemaining": 20
}
```

---

### 8. Update Timings
**Endpoint**: `POST /intersection/timings`

**Description**: Update green and yellow duration globally

**Request Body**:
```json
{
  "greenDuration": 25,
  "yellowDuration": 4
}
```

**Response**:
```json
{
  "status": "success",
  "greenDuration": 25,
  "yellowDuration": 4,
  "cycleTime": 29
}
```

---

### 9. Set Simulation Speed
**Endpoint**: `POST /simulation/speed`

**Description**: Adjust simulation execution speed

**Request Body**:
```json
{
  "speed": 2.0
}
```

**Response**:
```json
{
  "status": "success",
  "speed": 2.0
}
```

---

### 10. Add Vehicle
**Endpoint**: `POST /intersection/vehicle/add`

**Description**: Manually add a vehicle to a lane (for testing)

**Request Body**:
```json
{
  "direction": "north"
}
```

**Response**:
```json
{
  "status": "success",
  "vehicleId": 12345,
  "direction": "north",
  "arrivalTime": 125,
  "queueLength": 4
}
```

---

### 11. Get Simulation Configuration
**Endpoint**: `GET /intersection/config`

**Description**: Retrieve current simulation configuration

**Response**:
```json
{
  "mode": "automatic",
  "greenDuration": 20,
  "yellowDuration": 3,
  "cycleTime": 23,
  "simulationSpeed": 1.0,
  "vehicleArrivalRate": 0.3
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "status": "error",
  "code": "INVALID_REQUEST",
  "message": "Invalid direction parameter"
}
```

### 409 Conflict
```json
{
  "status": "error",
  "code": "INVALID_MODE",
  "message": "Manual signal control only available in manual mode"
}
```

### 500 Internal Server Error
```json
{
  "status": "error",
  "code": "SERVER_ERROR",
  "message": "Internal server error occurred"
}
```

---

## WebSocket Events (Real-time Updates)

### Connection
```javascript
const socket = io('http://localhost:3000');

socket.on('connect', () => {
    console.log('Connected to server');
});
```

### Status Update (emitted every second)
```javascript
socket.on('status-update', (data) => {
    console.log('Intersection status:', data);
    // Updates include current signal states and queue lengths
});
```

### Statistics Update
```javascript
socket.on('stats-update', (data) => {
    console.log('Statistics updated:', data);
    // Updates include totals and averages
});
```

### Signal Change Event
```javascript
socket.on('signal-changed', (data) => {
    console.log('Signal changed:', data);
    // { direction: 'north', newState: 'YELLOW', timeRemaining: 3 }
});
```

---

## Rate Limiting

- **Default**: 100 requests per minute per IP
- **Upgrade available**: Contact administrator for higher limits

---

## Authentication (Optional)

If implementing authentication, include bearer token:

```
Authorization: Bearer <token>
```

---

## Example Implementation (JavaScript/Node.js)

```javascript
// Using fetch API
async function getStatus() {
    try {
        const response = await fetch('http://localhost:3000/api/intersection/status');
        const data = await response.json();
        console.log('Intersection status:', data);
        return data;
    } catch (error) {
        console.error('Error fetching status:', error);
    }
}

// Using WebSocket for real-time updates
const socket = io('http://localhost:3000');
socket.on('status-update', (data) => {
    updateUI(data);
});
```

---

## Integration Checklist

- [ ] Verify backend server is running on port 3000
- [ ] Test all endpoints with Postman or curl
- [ ] Implement error handling in frontend
- [ ] Set up WebSocket connection for real-time updates
- [ ] Test with different simulation modes
- [ ] Verify statistics calculations
- [ ] Test manual signal control
- [ ] Load testing (concurrent simulations)

---

## Deployment Notes

1. **CORS**: Configure CORS headers for cross-origin requests
2. **HTTPS**: Use HTTPS in production
3. **Database**: Optional database for historical data
4. **Logging**: Implement request logging for debugging
5. **Monitoring**: Set up system monitoring and alerts

---

**Last Updated**: December 2025  
**API Version**: 1.0  
**Status**: Stable
