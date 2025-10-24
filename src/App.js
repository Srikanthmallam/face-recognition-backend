import React, { useState, useRef, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';
import FacePluginService from './services/FacePluginService';

const AuthApp = () => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [facePluginService, setFacePluginService] = useState(null);
  const [isSDKReady, setIsSDKReady] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [showRegister, setShowRegister] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [webcamReady, setWebcamReady] = useState(false);

  // Initialize FacePlugin SDK
  useEffect(() => {
    const initSDK = async () => {
      try {
        const service = new FacePluginService();
        setFacePluginService(service);
        
        // Wait for SDK to initialize
        const checkReady = setInterval(() => {
          if (service.isInitialized) {
            setIsSDKReady(true);
            setMessage('✅ FacePlugin SDK ready');
            clearInterval(checkReady);
          }
        }, 1000);
        
        // Timeout after 30 seconds
        setTimeout(() => {
          if (!service.isInitialized) {
            clearInterval(checkReady);
            setMessage('❌ FacePlugin SDK initialization timeout');
          }
        }, 30000);
        
      } catch (error) {
        console.error('Failed to initialize FacePlugin SDK:', error);
        setMessage('❌ Failed to initialize FacePlugin SDK');
      }
    };

    initSDK();
  }, []);

  // Capture photo and process
  const captureAndProcess = useCallback(async (operation) => {
    if (!isSDKReady || !facePluginService) {
      throw new Error('Face-api.js not ready');
    }

    if (!webcamReady) {
      throw new Error('Webcam not ready - please wait for camera initialization');
    }

    try {
      // Check webcam video element
      const video = webcamRef.current?.video;
      if (!video || video.readyState < 2) {
        throw new Error('Webcam video not ready - readyState: ' + (video?.readyState || 'undefined'));
      }

      console.log('📸 Attempting to capture image...');
      console.log('Video ready state:', video.readyState);
      console.log('Video dimensions:', video.videoWidth, 'x', video.videoHeight);
      
      // Try multiple capture methods
      let imageSrc = null;
      
      // Method 1: Try react-webcam getScreenshot
      try {
        imageSrc = webcamRef.current.getScreenshot();
        console.log('Method 1 - getScreenshot result:', imageSrc ? imageSrc.substring(0, 50) + '...' : 'null');
      } catch (error) {
        console.log('Method 1 failed:', error.message);
      }
      
      // Method 2: Direct canvas capture from video element
      if (!imageSrc || imageSrc.length < 100) {
        try {
          console.log('Trying Method 2 - Direct canvas capture...');
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');
          
          tempCanvas.width = video.videoWidth;
          tempCanvas.height = video.videoHeight;
          tempCtx.drawImage(video, 0, 0);
          
          imageSrc = tempCanvas.toDataURL('image/jpeg', 0.9);
          console.log('Method 2 - Canvas capture result:', imageSrc ? imageSrc.substring(0, 50) + '...' : 'null');
        } catch (error) {
          console.log('Method 2 failed:', error.message);
        }
      }
      
      // Method 3: Try with different quality settings
      if (!imageSrc || imageSrc.length < 100) {
        try {
          console.log('Trying Method 3 - Different quality...');
          imageSrc = webcamRef.current.getScreenshot({ 
            mimeType: 'image/jpeg',
            quality: 0.8 
          });
          console.log('Method 3 - Quality capture result:', imageSrc ? imageSrc.substring(0, 50) + '...' : 'null');
        } catch (error) {
          console.log('Method 3 failed:', error.message);
        }
      }
      
      if (!imageSrc) {
        throw new Error('All capture methods failed');
      }

      console.log('📸 Image captured successfully!');
      console.log('Image data length:', imageSrc.length);
      console.log('Image src preview:', imageSrc.substring(0, 50) + '...');

      // Validate image data
      if (imageSrc.length < 100 || !imageSrc.startsWith('data:image/')) {
        throw new Error(`Invalid image data: length=${imageSrc.length}, starts with: ${imageSrc.substring(0, 20)}`);
      }

      // Create canvas element for processing
      const canvas = canvasRef.current;
      if (!canvas) {
        throw new Error('Canvas not available');
      }

      const ctx = canvas.getContext('2d');
      
      // Create image element
      const img = new Image();
      
      return new Promise((resolve, reject) => {
        // Set up image load handler
        img.onload = async () => {
          try {
            console.log('🖼️ Image loaded successfully, drawing to canvas...');
            console.log('Image dimensions:', img.width, 'x', img.height);
            
            // Validate image dimensions
            if (img.width === 0 || img.height === 0) {
              throw new Error('Invalid image dimensions');
            }
            
                  // Set canvas dimensions to match image
                  canvas.width = img.width;
                  canvas.height = img.height;

                  // Clear canvas and draw image
                  ctx.clearRect(0, 0, canvas.width, canvas.height);
                  ctx.drawImage(img, 0, 0);

                  console.log('🎨 Canvas ready, processing with face-api.js...');
            
            // Process with face-api.js
            let result;
            if (operation === 'register') {
              result = await facePluginService.enrollFace('faceCanvas', employeeId);
            } else if (operation === 'login') {
              result = await facePluginService.verifyFace('faceCanvas', employeeId);
            }
            
            resolve(result);
          } catch (error) {
            console.error('❌ Processing error:', error);
            reject(error);
          }
        };
        
        // Set up error handler
        img.onerror = (error) => {
          console.error('❌ Image load error:', error);
          console.error('Image src preview:', imageSrc.substring(0, 100) + '...');
          reject(new Error('Failed to load captured image - check image format'));
        };
        
        // Set image source with error handling
        try {
          img.src = imageSrc;
        } catch (error) {
          console.error('❌ Error setting image src:', error);
          reject(new Error('Invalid image data from webcam'));
        }
      });
      
    } catch (error) {
      console.error('❌ Capture error:', error);
      throw error;
    }
  }, [isSDKReady, facePluginService, employeeId, webcamReady]);

  // Handle user registration
  const handleRegister = async () => {
    if (!employeeId || !name || !email || !password) {
      setMessage('❌ Please fill all fields');
      return;
    }

    if (!isSDKReady) {
      setMessage('❌ FacePlugin SDK not ready');
      return;
    }

    setIsCapturing(true);
    setIsLoading(true);
    setMessage('Registering user...');

    try {
      // First register the user
      const registerResponse = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          employeeId,
          name,
          email,
          password
        })
      });

      const registerData = await registerResponse.json();

      if (!registerData.success) {
        throw new Error(registerData.error);
      }

      // Set auth token
      facePluginService.setAuthToken(registerData.token);
      facePluginService.setCurrentUser(registerData.user);

      // Now enroll face
      const result = await captureAndProcess('register');
      
      if (result.success) {
        setMessage('✅ User registered and face enrolled successfully!');
        setUserInfo(registerData.user);
        setIsLoggedIn(true);
      } else {
        setMessage(`❌ Registration failed: ${result.error}`);
      }
      
    } catch (error) {
      console.error('Registration error:', error);
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setIsCapturing(false);
      setIsLoading(false);
    }
  };

  // Handle user login
  const handleLogin = async () => {
    if (!employeeId) {
      setMessage('❌ Please enter Employee ID');
      return;
    }

    if (!isSDKReady) {
      setMessage('❌ FacePlugin SDK not ready');
      return;
    }

    setIsCapturing(true);
    setIsLoading(true);
    setMessage('Logging in...');

    try {
      // Verify face
      const result = await captureAndProcess('login');
      
      if (result.success && result.isMatch && result.isLive) {
        setMessage('✅ You are logged in!');
        setIsLoggedIn(true);
        setUserInfo({ employeeId, name: 'User', email: 'user@company.com' });
      } else {
        setMessage(`❌ Login failed - Face not recognized`);
      }
      
    } catch (error) {
      console.error('Login error:', error);
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setIsCapturing(false);
      setIsLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserInfo(null);
    setMessage('');
    setEmployeeId('');
    setName('');
    setEmail('');
    setPassword('');
    setShowRegister(false);
  };

  const videoConstraints = {
    width: { ideal: 640 },
    height: { ideal: 480 },
    facingMode: "user",
    frameRate: { ideal: 30 }
  };

  // If user is logged in, show success message
  if (isLoggedIn) {
    return (
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        gap: '20px',
        padding: '40px',
        border: '2px solid #28a745',
        borderRadius: '10px',
        backgroundColor: '#d4edda',
        maxWidth: '500px',
        margin: '50px auto'
      }}>
        <h2 style={{ color: '#155724', margin: 0 }}>🎉 Welcome!</h2>
        <p style={{ color: '#155724', fontSize: '18px', margin: 0 }}>
          You are successfully logged in!
        </p>
        {userInfo && (
          <div style={{ color: '#155724', textAlign: 'center' }}>
            <p><strong>Employee ID:</strong> {userInfo.employeeId}</p>
            <p><strong>Name:</strong> {userInfo.name}</p>
            <p><strong>Email:</strong> {userInfo.email}</p>
          </div>
        )}
        <button
          onClick={handleLogout}
          style={{
            padding: '12px 24px',
            backgroundColor: '#dc3545',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontSize: '16px'
          }}
        >
          Logout
        </button>
      </div>
    );
  }

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      gap: '20px',
      padding: '20px',
      border: '2px solid #ddd',
      borderRadius: '10px',
      backgroundColor: '#f9f9f9',
      maxWidth: '600px',
      margin: '50px auto'
    }}>
      <h2>Face Recognition Authentication</h2>
      
      {/* Live Webcam Feed */}
      <div style={{ 
        margin: '20px auto', 
        textAlign: 'center',
        border: '2px solid #007bff',
        borderRadius: '10px',
        padding: '10px',
        backgroundColor: '#f8f9fa'
      }}>
        <h4 style={{ margin: '0 0 10px 0', color: '#007bff' }}>📹 Live Camera Feed</h4>
        <Webcam
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          screenshotQuality={0.9}
          videoConstraints={videoConstraints}
          style={{
            width: '100%',
            maxWidth: '400px',
            height: 'auto',
            borderRadius: '5px',
            border: '1px solid #ddd'
          }}
          onUserMedia={() => {
            console.log('✅ Webcam initialized successfully');
            console.log('Webcam ref:', webcamRef.current);
            console.log('Webcam video element:', webcamRef.current?.video);
            console.log('Webcam video ready state:', webcamRef.current?.video?.readyState);
            
            // Wait for video to be ready
            setTimeout(() => {
              const video = webcamRef.current?.video;
              if (video && video.readyState >= 2) {
                console.log('✅ Video is ready for capture');
                console.log('Video dimensions:', video.videoWidth, 'x', video.videoHeight);
                setWebcamReady(true);
              } else {
                console.log('⚠️ Video not ready yet, readyState:', video?.readyState);
                setWebcamReady(false);
              }
            }, 2000);
          }}
          onUserMediaError={(error) => {
            console.error('❌ Webcam error:', error);
            setMessage('❌ Webcam access denied or not available');
          }}
        />
        <p style={{ fontSize: '12px', color: '#666', margin: '5px 0 0 0' }}>
          Position your face in the center of the frame for best results
        </p>
      </div>

      {/* Hidden Canvas for FacePlugin processing */}
      <canvas
        ref={canvasRef}
        id="faceCanvas"
        style={{ display: 'none' }}
      />


      {/* SDK Status */}
      <div style={{ fontSize: '12px', marginBottom: '15px', textAlign: 'center', color: '#666' }}>
        {isSDKReady && webcamReady ? '✅ Ready for face recognition' : '⏳ Initializing...'}
      </div>

      {/* Toggle between Login and Register */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button
          onClick={() => setShowRegister(false)}
          style={{
            padding: '8px 16px',
            backgroundColor: showRegister ? '#6c757d' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Login
        </button>
        <button
          onClick={() => setShowRegister(true)}
          style={{
            padding: '8px 16px',
            backgroundColor: showRegister ? '#007bff' : '#6c757d',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Register
        </button>
      </div>

      {/* Employee ID Input */}
      <div style={{ width: '100%' }}>
        <input
          type="text"
          placeholder="Employee ID"
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          style={{
            width: '100%',
            padding: '10px',
            border: '1px solid #ddd',
            borderRadius: '5px',
            fontSize: '16px'
          }}
        />
      </div>

      {/* Register Form Fields */}
      {showRegister && (
        <>
          <div style={{ width: '100%' }}>
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ddd',
                borderRadius: '5px',
                fontSize: '16px'
              }}
            />
          </div>
          <div style={{ width: '100%' }}>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ddd',
                borderRadius: '5px',
                fontSize: '16px'
              }}
            />
          </div>
          <div style={{ width: '100%' }}>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #ddd',
                borderRadius: '5px',
                fontSize: '16px'
              }}
            />
          </div>
        </>
      )}


      {/* Action Button */}
      <button
        onClick={showRegister ? handleRegister : handleLogin}
        disabled={isLoading || isCapturing || !isSDKReady || !webcamReady}
        style={{
          padding: '15px 30px',
          backgroundColor: showRegister ? '#28a745' : '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: isLoading || isCapturing || !isSDKReady || !webcamReady ? 'not-allowed' : 'pointer',
          fontSize: '18px',
          opacity: isLoading || isCapturing || !isSDKReady || !webcamReady ? 0.6 : 1,
          width: '100%'
        }}
      >
        {isCapturing ? 'Capturing...' : (showRegister ? 'Register & Enroll Face' : 'Login with Face')}
      </button>

      {/* Status Message */}
      {message && (
        <div style={{ 
          marginTop: '20px', 
          padding: '15px', 
          borderRadius: '5px', 
          backgroundColor: message.startsWith('✅') ? '#d4edda' : '#f8d7da',
          color: message.startsWith('✅') ? '#155724' : '#721c24',
          border: message.startsWith('✅') ? '1px solid #c3e6cb' : '1px solid #f5c6cb',
          width: '100%',
          textAlign: 'center'
        }}>
          {message}
        </div>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <div style={{ fontSize: '14px', color: '#666' }}>
          🔄 Processing...
        </div>
      )}
    </div>
  );
};

export default AuthApp;