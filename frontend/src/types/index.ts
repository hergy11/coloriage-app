// Processing settings interface
export interface ProcessingSettings {
  nColors: number;
  smoothing: number;
  palette: string;
  addOutlines: boolean;
  outlineStrength: number;
}

// API response interfaces
export interface ProcessResponse {
  success: boolean;
  result_image: string;
  original_size?: [number, number];
  result_size?: [number, number];
  parameters?: ProcessingSettings;
}

export interface PaletteResponse {
  [key: string]: {
    colors: number[][];
    count: number;
  };
}

// Toast notification interface
export interface ToastNotification {
  message: string;
  type: 'success' | 'error';
}
