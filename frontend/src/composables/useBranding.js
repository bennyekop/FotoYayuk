import { watchEffect } from 'vue';

/**
 * Composable for dynamic branding (CSS variables)
 */
export function useBranding(event) {
  const setBranding = (eventData) => {
    if (!eventData) return;

    const root = document.documentElement;
    
    // Set primary color
    if (eventData.primaryColor) {
      root.style.setProperty('--color-primary', eventData.primaryColor);
      
      // Generate lighter and darker variants
      const primaryLight = lightenColor(eventData.primaryColor, 20);
      const primaryDark = darkenColor(eventData.primaryColor, 20);
      root.style.setProperty('--color-primary-light', primaryLight);
      root.style.setProperty('--color-primary-dark', primaryDark);
    }

    // Set secondary color
    if (eventData.secondaryColor) {
      root.style.setProperty('--color-secondary', eventData.secondaryColor);
      
      const secondaryLight = lightenColor(eventData.secondaryColor, 20);
      const secondaryDark = darkenColor(eventData.secondaryColor, 20);
      root.style.setProperty('--color-secondary-light', secondaryLight);
      root.style.setProperty('--color-secondary-dark', secondaryDark);
    }
  };

  // Watch for event changes and update branding
  watchEffect(() => {
    if (event?.value) {
      setBranding(event.value);
    }
  });

  // Cleanup on unmount
  const cleanup = () => {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', '#4F46E5');
    root.style.setProperty('--color-secondary', '#06B6D4');
    root.style.setProperty('--color-primary-light', '#818cf8');
    root.style.setProperty('--color-primary-dark', '#3730a3');
    root.style.setProperty('--color-secondary-light', '#22d3ee');
    root.style.setProperty('--color-secondary-dark', '#0891b2');
  };

  return {
    setBranding,
    cleanup,
  };
}

// Helper functions for color manipulation
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  } : { r: 0, g: 0, b: 0 };
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(x => {
    const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

function lightenColor(hex, percent) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(
    r + (255 - r) * (percent / 100),
    g + (255 - g) * (percent / 100),
    b + (255 - b) * (percent / 100)
  );
}

function darkenColor(hex, percent) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(
    r * (1 - percent / 100),
    g * (1 - percent / 100),
    b * (1 - percent / 100)
  );
}
