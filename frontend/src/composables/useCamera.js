import { ref, onMounted, onUnmounted } from 'vue';

/**
 * Composable for camera access and selfie capture
 */
export function useCamera() {
  const video = ref(null);
  const canvas = ref(null);
  const stream = ref(null);
  const isCameraOn = ref(false);
  const error = ref(null);
  const facingMode = ref('user');

  const startCamera = async () => {
    error.value = null;
    
    try {
      if (stream.value) {
        await stopCamera();
      }

      const constraints = {
        video: {
          facingMode: facingMode.value,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      stream.value = await navigator.mediaDevices.getUserMedia(constraints);
      
      if (video.value) {
        video.value.srcObject = stream.value;
        await video.value.play();
        isCameraOn.value = true;
      }
    } catch (err) {
      console.error('Camera error:', err);
      error.value = err.name === 'NotAllowedError'
        ? 'Camera access denied. Please allow camera permissions.'
        : 'Unable to access camera. Please ensure a camera is connected.';
      isCameraOn.value = false;
    }
  };

  const stopCamera = () => {
    if (stream.value) {
      stream.value.getTracks().forEach(track => track.stop());
      stream.value = null;
    }
    isCameraOn.value = false;
  };

  const capturePhoto = () => {
    if (!video.value || !canvas.value) return null;

    const ctx = canvas.value.getContext('2d');
    const videoWidth = video.value.videoWidth;
    const videoHeight = video.value.videoHeight;

    canvas.value.width = videoWidth;
    canvas.value.height = videoHeight;

    // Flip horizontally for mirror effect
    ctx.translate(videoWidth, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video.value, 0, 0, videoWidth, videoHeight);

    return canvas.value.toDataURL('image/jpeg', 0.85);
  };

  const switchCamera = async () => {
    facingMode.value = facingMode.value === 'user' ? 'environment' : 'user';
    await startCamera();
  };

  onMounted(() => {
    // Auto-start camera on mount
    startCamera();
  });

  onUnmounted(() => {
    stopCamera();
  });

  return {
    video,
    canvas,
    isCameraOn,
    error,
    startCamera,
    stopCamera,
    capturePhoto,
    switchCamera,
  };
}
