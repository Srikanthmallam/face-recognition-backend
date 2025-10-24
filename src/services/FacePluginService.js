import * as faceapi from 'face-api.js';

class FacePluginService {
  constructor() {
    this.session = null;
    this.isInitialized = false;
    this.authToken = null;
    this.currentUser = null;
    this.useMockMode = false; // Flag to enable mock mode
    this.init();
  }

  // Set authentication token
  setAuthToken(token) {
    this.authToken = token;
  }

  // Set current user
  setCurrentUser(user) {
    this.currentUser = user;
  }

  // Get auth headers
  getAuthHeaders() {
    const headers = {
      'Content-Type': 'application/json'
    };
    
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }
    
    return headers;
  }

  async init() {
    try {
      console.log('🚀 Initializing FacePlugin SDK...');
      
      // Load models with proper error handling
      await this.loadModels();
      
      this.isInitialized = true;
      console.log('✅ FacePlugin SDK initialized successfully');
    } catch (error) {
      console.error('❌ FacePlugin SDK initialization failed:', error);
      this.isInitialized = false;
      throw error;
    }
  }

  async loadModels() {
    try {
      console.log('📦 Loading face-api.js models...');
      
      // Load face detection model
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri('/models');
        console.log('✅ Face detection model loaded');
      } catch (error) {
        console.error('❌ Detection model failed:', error.message);
        throw new Error(`Detection model failed: ${error.message}`);
      }
      
      // Load face landmark model
      try {
        await faceapi.nets.faceLandmark68Net.loadFromUri('/models');
        console.log('✅ Face landmark model loaded');
      } catch (error) {
        console.error('❌ Landmark model failed:', error.message);
        throw new Error(`Landmark model failed: ${error.message}`);
      }
      
      // Load face recognition model
      try {
        await faceapi.nets.faceRecognitionNet.loadFromUri('/models');
        console.log('✅ Face recognition model loaded');
      } catch (error) {
        console.error('❌ Recognition model failed:', error.message);
        throw new Error(`Recognition model failed: ${error.message}`);
      }
      
      console.log('🎉 All face-api.js models loaded successfully');
      
    } catch (error) {
      console.error('❌ Failed to load face-api.js models:', error);
      throw error;
    }
  }

        async detectFace(canvasId) {
          if (!this.isInitialized) {
            throw new Error('Face-api.js not initialized');
          }

          try {
            console.log('🔍 Detecting faces with face-api.js...');

            const canvas = document.getElementById(canvasId);
            if (!canvas) {
              throw new Error('Canvas not found');
            }

            console.log('Canvas dimensions:', canvas.width, 'x', canvas.height);

            // Try different detection options for better face detection
            let detections = [];
            
            // Method 1: Default TinyFaceDetector
            try {
              detections = await faceapi.detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions());
              console.log(`Method 1 - TinyFaceDetector: ${detections.length} faces`);
            } catch (error) {
              console.log('Method 1 failed:', error.message);
            }

            // Method 2: Lower threshold for better detection
            if (detections.length === 0) {
              try {
                const options = new faceapi.TinyFaceDetectorOptions({
                  inputSize: 224,
                  scoreThreshold: 0.3  // Lower threshold for better detection
                });
                detections = await faceapi.detectAllFaces(canvas, options);
                console.log(`Method 2 - Lower threshold: ${detections.length} faces`);
              } catch (error) {
                console.log('Method 2 failed:', error.message);
              }
            }

            // Method 3: Even lower threshold
            if (detections.length === 0) {
              try {
                const options = new faceapi.TinyFaceDetectorOptions({
                  inputSize: 320,
                  scoreThreshold: 0.1  // Very low threshold
                });
                detections = await faceapi.detectAllFaces(canvas, options);
                console.log(`Method 3 - Very low threshold: ${detections.length} faces`);
              } catch (error) {
                console.log('Method 3 failed:', error.message);
              }
            }

            console.log(`✅ Final detection result: ${detections.length} faces`);

            if (detections.length === 0) {
              console.log('❌ No faces detected. Possible reasons:');
              console.log('  - Face too small or too far from camera');
              console.log('  - Poor lighting conditions');
              console.log('  - Face at extreme angles');
              console.log('  - Face partially obscured');
              console.log('  - Camera resolution issues');
            }

            // Convert face-api.js detections to our format
            return detections.map(detection => ({
              x: detection.box.x,
              y: detection.box.y,
              width: detection.box.width,
              height: detection.box.height,
              confidence: detection.score
            }));
          } catch (error) {
            console.error('❌ Face detection error:', error);
            throw error;
          }
        }

        async extractFaceFeatures(canvasId, faceBbox) {
          if (!this.isInitialized) {
            throw new Error('Face-api.js not initialized');
          }

          try {
            console.log('🎯 Extracting face features with face-api.js...');

            const canvas = document.getElementById(canvasId);
            if (!canvas) {
              throw new Error('Canvas not found');
            }

            // Use the same detection method that worked for face detection
            let detection = null;
            
            // Method 1: Default TinyFaceDetector
            try {
              detection = await faceapi.detectSingleFace(canvas, new faceapi.TinyFaceDetectorOptions())
                .withFaceLandmarks()
                .withFaceDescriptor();
              console.log('Method 1 - Default detection: ' + (detection ? 'Success' : 'Failed'));
            } catch (error) {
              console.log('Method 1 failed:', error.message);
            }

            // Method 2: Lower threshold (same as detection)
            if (!detection) {
              try {
                const options = new faceapi.TinyFaceDetectorOptions({
                  inputSize: 224,
                  scoreThreshold: 0.3
                });
                detection = await faceapi.detectSingleFace(canvas, options)
                  .withFaceLandmarks()
                  .withFaceDescriptor();
                console.log('Method 2 - Lower threshold: ' + (detection ? 'Success' : 'Failed'));
              } catch (error) {
                console.log('Method 2 failed:', error.message);
              }
            }

            // Method 3: Very low threshold
            if (!detection) {
              try {
                const options = new faceapi.TinyFaceDetectorOptions({
                  inputSize: 320,
                  scoreThreshold: 0.1
                });
                detection = await faceapi.detectSingleFace(canvas, options)
                  .withFaceLandmarks()
                  .withFaceDescriptor();
                console.log('Method 3 - Very low threshold: ' + (detection ? 'Success' : 'Failed'));
              } catch (error) {
                console.log('Method 3 failed:', error.message);
              }
            }

            if (!detection) {
              throw new Error('No face detected for feature extraction with any method');
            }

            console.log('✅ Face features extracted successfully');

            return {
              landmarks: detection.landmarks.positions.map(point => [point.x, point.y]).flat(),
              features: Array.from(detection.descriptor),
              bbox: {
                x: detection.detection.box.x,
                y: detection.detection.box.y,
                width: detection.detection.box.width,
                height: detection.detection.box.height,
                confidence: detection.detection.score
              }
            };
          } catch (error) {
            console.error('❌ Face feature extraction error:', error);
            throw error;
          }
        }

  async detectLiveness(canvasId, faceBbox) {
    if (!this.isInitialized) {
      throw new Error('Face-api.js not initialized');
    }

    try {
      console.log('👁️ Detecting liveness with face-api.js...');
      
      const canvas = document.getElementById(canvasId);
      if (!canvas) {
        throw new Error('Canvas not found');
      }
      
      // Use face detection for liveness (simplified approach)
      const detections = await faceapi.detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions());
      
      // Check if face is detected and has reasonable confidence
      const isLive = detections && detections.length > 0 && detections[0].score > 0.7;
      
      console.log(`✅ Liveness detection: ${isLive ? 'Live' : 'Not Live'}`);
      
      return {
        isLive,
        confidence: detections && detections.length > 0 ? detections[0].score : 0,
        faces: detections.map(detection => ({
          x: detection.box.x,
          y: detection.box.y,
          width: detection.box.width,
          height: detection.box.height,
          confidence: detection.score
        }))
      };
    } catch (error) {
      console.error('❌ Liveness detection error:', error);
      throw error;
    }
  }

  async enrollFace(canvasId, employeeId) {
    try {
      console.log(`📸 Enrolling face for employee: ${employeeId}`);
      
      if (!this.authToken) {
        throw new Error('Authentication required for face enrollment');
      }
      
      // Detect face
      const faces = await this.detectFace(canvasId);
      
      if (!faces || faces.length === 0) {
        throw new Error('No face detected in the image');
      }

      const faceBbox = faces[0];
      
      // Extract face features
      const faceData = await this.extractFaceFeatures(canvasId, faceBbox);
      
      // Send face data to backend
      const response = await fetch('http://localhost:5000/api/face/enroll', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          faceFeatures: JSON.stringify(faceData.features),
          faceLandmarks: JSON.stringify(faceData.landmarks),
          faceBbox: JSON.stringify(faceData.bbox)
        })
      });

      const result = await response.json();

      if (result.success) {
        console.log(`✅ Face enrolled successfully for ${employeeId}`);
        return result;
      } else {
        throw new Error(result.error || 'Face enrollment failed');
      }
      
    } catch (error) {
      console.error('Face enrollment error:', error);
      return {
        success: false,
        error: error.message || 'Face enrollment failed'
      };
    }
  }

  async verifyFace(canvasId, employeeId) {
    try {
      console.log(`🔍 Verifying face for employee: ${employeeId}`);
      
      // Detect face
      const faces = await this.detectFace(canvasId);
      
      if (!faces || faces.length === 0) {
        return {
          success: false,
          error: 'No face detected in the image',
          isMatch: false,
          isLive: false
        };
      }

      const faceBbox = faces[0];
      
      // Extract face features
      const faceData = await this.extractFaceFeatures(canvasId, faceBbox);
      
      // Check liveness
      const livenessResult = await this.detectLiveness(canvasId, faceBbox);
      
      // Send verification data to backend
      const response = await fetch('http://localhost:5000/api/face/verify', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          employeeId,
          faceFeatures: JSON.stringify(faceData.features),
          faceLandmarks: JSON.stringify(faceData.landmarks),
          faceBbox: JSON.stringify(faceData.bbox),
          confidence: faceBbox.confidence,
          livenessScore: livenessResult.confidence
        })
      });

      const result = await response.json();

      if (result.success) {
        console.log(`🔍 Verification result: Match=${result.isMatch}, Live=${result.isLive}, Similarity=${result.confidence.toFixed(3)}`);
        return result;
      } else {
        return {
          success: false,
          error: result.error || 'Face verification failed',
          isMatch: false,
          isLive: false
        };
      }
      
    } catch (error) {
      console.error('Face verification error:', error);
      return {
        success: false,
        error: error.message || 'Face verification failed',
        isMatch: false,
        isLive: false
      };
    }
  }

  async healthCheck() {
    return {
      status: this.isInitialized ? 'OK' : 'ERROR',
      message: this.isInitialized 
        ? 'Face-api.js is running' 
        : 'Face-api.js not initialized',
      initialized: this.isInitialized,
      authenticated: !!this.authToken,
      currentUser: this.currentUser
    };
  }
}

export default FacePluginService;
