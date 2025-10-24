# Face-api.js Models Download Script

# Download the required models for face-api.js
# These models are needed for face detection, landmarks, and recognition

Write-Host "Downloading face-api.js models..." -ForegroundColor Green

# Create models directory
$modelsDir = "public\models"
if (!(Test-Path $modelsDir)) {
    New-Item -ItemType Directory -Path $modelsDir
}

# Model URLs (these are the official face-api.js models)
$models = @{
    "tiny_face_detector_model-weights_manifest.json" = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/tiny_face_detector_model-weights_manifest.json"
    "tiny_face_detector_model-shard1" = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/tiny_face_detector_model-shard1"
    "face_landmark_68_model-weights_manifest.json" = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_landmark_68_model-weights_manifest.json"
    "face_landmark_68_model-shard1" = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_landmark_68_model-shard1"
    "face_recognition_model-weights_manifest.json" = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_recognition_model-weights_manifest.json"
    "face_recognition_model-shard1" = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_recognition_model-shard1"
    "face_recognition_model-shard2" = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_recognition_model-shard2"
}

# Download each model file
foreach ($model in $models.GetEnumerator()) {
    $fileName = $model.Key
    $url = $model.Value
    $filePath = Join-Path $modelsDir $fileName
    
    Write-Host "Downloading $fileName..." -ForegroundColor Yellow
    try {
        Invoke-WebRequest -Uri $url -OutFile $filePath -UseBasicParsing
        Write-Host "✅ Downloaded $fileName" -ForegroundColor Green
    } catch {
        Write-Host "❌ Failed to download $fileName : $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "Model download complete!" -ForegroundColor Green
Write-Host "Models are now available in: $modelsDir" -ForegroundColor Cyan
