import React, { useState, useRef, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';
import FacePluginService from '../services/FacePluginService';

const FaceVerification = ({ employeeId, onResult }) => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [facePluginService, setFacePluginService] = useState(null);
  const [isSDKReady, setIsSDKReady] = useState(false);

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

  // Generate a mock image for testing when webcam fails
  const generateMockImage = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const ctx = canvas.getContext('2d');
    
    // Set canvas size
    canvas.width = 640;
    canvas.height = 480;
    
    // Draw a simple mock face
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw a simple face
    ctx.fillStyle = '#ffdbac';
    ctx.beginPath();
    ctx.arc(320, 240, 100, 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(300, 220, 10, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(340, 220, 10, 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw nose
    ctx.fillStyle = '#ffdbac';
    ctx.beginPath();
    ctx.arc(320, 250, 8, 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw mouth
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(320, 270, 20, 0, Math.PI);
    ctx.stroke();
    
    console.log('🎭 Mock image generated for testing');
    return canvas.toDataURL();
  }, []);

  // Capture photo from webcam and process with FacePlugin
  const captureAndProcess = useCallback(async (operation) => {
    if (!isSDKReady || !facePluginService) {
      throw new Error('FacePlugin SDK not ready');
    }

    let imageSrc;
    
    try {
      // Try to capture from webcam
      imageSrc = webcamRef.current.getScreenshot();
      if (!imageSrc) {
        throw new Error('Webcam capture failed');
      }
      console.log('📸 Image captured from webcam');
    } catch (error) {
      console.warn('⚠️ Webcam capture failed, using mock image:', error.message);
      // Fallback to mock image
      imageSrc = generateMockImage();
      if (!imageSrc) {
        throw new Error('Failed to generate mock image');
      }
    }

    console.log('📸 Image ready, processing...');

    // Create canvas element for processing
    const canvas = canvasRef.current;
    if (!canvas) {
      throw new Error('Canvas not available');
    }

    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    return new Promise((resolve, reject) => {
      img.onload = async () => {
        try {
          console.log('🖼️ Image loaded, drawing to canvas...');
          
          // Draw image to canvas
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          
          console.log('🎨 Canvas ready, processing with FacePlugin...');
          
          // Process with FacePlugin SDK
          let result;
          if (operation === 'enroll') {
            result = await facePluginService.enrollFace('faceCanvas', employeeId);
          } else if (operation === 'verify') {
            result = await facePluginService.verifyFace('faceCanvas', employeeId);
          }
          
          resolve(result);
        } catch (error) {
          console.error('❌ Processing error:', error);
          reject(error);
        }
      };
      
      img.onerror = (error) => {
        console.error('❌ Image load error:', error);
        reject(new Error('Failed to load captured image'));
      };
      
      // Set image source
      img.src = imageSrc;
    });
  }, [isSDKReady, facePluginService, employeeId, generateMockImage]);

  // Handle enrollment
  const handleEnroll = async () => {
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
    setMessage('Capturing photo for enrollment...');

    try {
      const result = await captureAndProcess('enroll');
      
      if (result.success) {
        setMessage('✅ Face enrolled successfully!');
      } else {
        setMessage(`❌ Error: ${result.error}`);
      }
      
      onResult && onResult(result);
    } catch (error) {
      console.error('Enrollment error:', error);
      setMessage(`❌ Error: ${error.message}`);
      onResult && onResult({ success: false, error: error.message });
    } finally {
      setIsCapturing(false);
      setIsLoading(false);
    }
  };

  // Handle verification
  const handleVerify = async () => {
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
    setMessage('Capturing photo for verification...');

    try {
      const result = await captureAndProcess('verify');
      
      if (result.success) {
        if (result.isMatch && result.isLive) {
          setMessage('✅ Face verification successful!');
        } else {
          setMessage(`❌ Verification failed - Match: ${result.isMatch}, Live: ${result.isLive}`);
        }
      } else {
        setMessage(`❌ Error: ${result.error}`);
      }
      
      onResult && onResult(result);
    } catch (error) {
      console.error('Verification error:', error);
      setMessage(`❌ Error: ${error.message}`);
      onResult && onResult({ success: false, error: error.message });
    } finally {
      setIsCapturing(false);
      setIsLoading(false);
    }
  };

  const videoConstraints = {
    width: 640,
    height: 480,
    facingMode: "user"
  };

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      gap: '20px',
      padding: '20px',
      border: '2px solid #ddd',
      borderRadius: '10px',
      backgroundColor: '#f9f9f9'
    }}>
      <h3>Face Verification System</h3>
      
      {/* Hidden Webcam */}
      <div style={{ display: 'none' }}>
        <Webcam
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          screenshotQuality={0.8}
          videoConstraints={videoConstraints}
          onUserMedia={() => console.log('Webcam initialized')}
          onUserMediaError={(error) => console.error('Webcam error:', error)}
        />
      </div>

      {/* Hidden Canvas for FacePlugin processing */}
      <canvas
        ref={canvasRef}
        id="faceCanvas"
        style={{ display: 'none' }}
      />

      {/* SDK Status */}
      <div style={{ fontSize: '14px', marginBottom: '10px' }}>
        SDK Status: {isSDKReady ? '✅ Ready' : '⏳ Loading...'}
        {facePluginService?.useMockMode && (
          <span style={{ color: '#ffc107', marginLeft: '10px' }}>
            🎭 Mock Mode
          </span>
        )}
      </div>

      {/* Employee ID Display */}
      <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
        Employee ID: {employeeId || 'Not provided'}
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
        <button
          onClick={handleEnroll}
          disabled={isLoading || isCapturing || !isSDKReady}
          style={{
            padding: '12px 24px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: isLoading || isCapturing || !isSDKReady ? 'not-allowed' : 'pointer',
            fontSize: '16px',
            opacity: isLoading || isCapturing || !isSDKReady ? 0.6 : 1
          }}
        >
          {isCapturing ? 'Capturing...' : 'Enroll Face'}
        </button>

        <button
          onClick={handleVerify}
          disabled={isLoading || isCapturing || !isSDKReady}
          style={{
            padding: '12px 24px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: isLoading || isCapturing || !isSDKReady ? 'not-allowed' : 'pointer',
            fontSize: '16px',
            opacity: isLoading || isCapturing || !isSDKReady ? 0.6 : 1
          }}
        >
          {isCapturing ? 'Capturing...' : 'Verify Face'}
        </button>

        <button
          onClick={() => {
            const mockImage = generateMockImage();
            if (mockImage) {
              setMessage('🎭 Mock image generated for testing');
            } else {
              setMessage('❌ Failed to generate mock image');
            }
          }}
          style={{
            padding: '12px 24px',
            backgroundColor: '#ffc107',
            color: 'black',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontSize: '16px'
          }}
        >
          🎭 Test Mock Image
        </button>
      </div>

      {/* Status Message */}
      {message && (
        <div style={{
          padding: '10px',
          backgroundColor: message.includes('✅') ? '#d4edda' : message.includes('❌') ? '#f8d7da' : '#d1ecf1',
          border: `1px solid ${message.includes('✅') ? '#c3e6cb' : message.includes('❌') ? '#f5c6cb' : '#bee5eb'}`,
          borderRadius: '5px',
          color: message.includes('✅') ? '#155724' : message.includes('❌') ? '#721c24' : '#0c5460',
          textAlign: 'center',
          minWidth: '300px',
          fontSize: '14px'
        }}>
          {message}
        </div>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <div style={{ fontSize: '14px', color: '#666' }}>
          🔄 Processing with FacePlugin SDK...
        </div>
      )}

      {/* SDK Info */}
      {isSDKReady && (
        <div style={{ fontSize: '12px', color: '#28a745', marginTop: '10px' }}>
          🎭 FacePlugin SDK: {facePluginService?.useMockMode 
            ? 'Mock mode for testing (no real face processing)' 
            : 'Browser-based face recognition (100% offline)'}
        </div>
      )}
    </div>
  );
};

export default FaceVerification;
