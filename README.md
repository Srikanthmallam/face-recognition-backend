# FacePlugin On-Premise Frontend

React frontend application for the FacePlugin On-Premise facial recognition system.

## Features

- **React 18** with functional components and hooks
- **react-webcam** integration for camera access
- **Face Enrollment** - capture and register employee faces
- **Face Verification** - authenticate employees with liveness detection
- **Real-time Feedback** - instant status messages and results
- **Responsive Design** - works on desktop and mobile devices
- **Offline Operation** - works completely within your network
- **Modern UI** - clean, professional interface

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn package manager
- Modern web browser with camera support
- Backend server running on port 5000
- FacePlugin SDK server running on localhost:8080

## Installation

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

## Running the Application

Start the React development server:
```bash
npm start
```

The application will open in your browser at `http://localhost:3000`.

## Usage

### 1. Enter Employee ID
- Input a unique employee identifier (e.g., EMP001, JohnDoe123)

### 2. Enroll Face
- Click "Enroll Face" to register a new employee
- The system will capture a photo silently
- Wait for enrollment confirmation

### 3. Verify Face
- Click "Verify Face" to authenticate an employee
- The system will capture a live photo
- Check both face match and liveness detection

## Components

### App.js
Main application component with:
- Employee ID input
- Result display
- System status information
- Instructions

### FaceVerification.js
Core verification component with:
- Hidden webcam integration
- Photo capture functionality
- API communication
- Status messaging

## API Communication

The frontend communicates with the backend via:
- **POST** `/api/enrollFace` - Face enrollment
- **POST** `/api/verifyFace` - Face verification

All requests use `multipart/form-data` format with:
- `image`: Captured photo as blob
- `employeeId`: Employee identifier

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

## Camera Requirements

- Webcam or built-in camera
- HTTPS or localhost (required for camera access)
- Good lighting conditions
- Face should be clearly visible

## Development

### Available Scripts

- `npm start` - Start development server
- `npm build` - Build for production
- `npm test` - Run tests
- `npm eject` - Eject from Create React App

### Proxy Configuration

The app is configured to proxy API requests to the backend:
```json
"proxy": "http://localhost:5000"
```

## Security Notes

- Camera access requires user permission
- All processing happens locally
- No data transmitted to external servers
- Images are processed in memory only

## Troubleshooting

### Camera Not Working
- Ensure HTTPS or localhost
- Check browser permissions
- Verify camera is not in use by other applications

### API Errors
- Verify backend server is running on port 5000
- Check FacePlugin SDK server on localhost:8080
- Review browser console for error messages

### Performance Issues
- Ensure good lighting
- Close other camera applications
- Use a modern browser
