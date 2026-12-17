"""
Image Processor Module
Optimized image processing for coloring page generation
"""

import numpy as np
import cv2
from sklearn.cluster import KMeans
from io import BytesIO
from PIL import Image
import base64
import logging

logger = logging.getLogger(__name__)


# Predefined color palettes for coloring books
DEFAULT_COLORS = np.array([
    [255, 255, 255],  # White
    [0, 0, 0],        # Black
    [255, 255, 0],    # Yellow
    [255, 128, 0],    # Orange
    [255, 0, 0],      # Red
    [128, 0, 128],    # Purple
    [0, 128, 0],      # Green
    [0, 0, 255],      # Blue
    [255, 105, 180],  # Pink
    [165, 42, 42],    # Brown
    [135, 206, 255],  # Sky Blue
    [1, 238, 118],    # Pale Green
    [255, 160, 122],  # Salmon
])

# Softer pastel colors for coloring books
PASTEL_COLORS = np.array([
    [255, 255, 255],  # White
    [220, 220, 220],  # Light Gray
    [255, 228, 196],  # Bisque
    [255, 182, 193],  # Light Pink
    [176, 196, 222],  # Light Steel Blue
    [152, 251, 152],  # Pale Green
    [255, 218, 185],  # Peach
    [255, 250, 205],  # Lemon Chiffon
    [173, 216, 230],  # Light Blue
    [221, 160, 221],  # Plum
    [255, 165, 0],    # Orange
    [147, 116, 116],  # Rosy Brown
])

# Monochrome palette (black and white only)
MONOCHROME_COLORS = np.array([
    [255, 255, 255],  # White
    [220, 220, 220],  # Light Gray
    [180, 180, 180],  # Medium Gray
    [128, 128, 128],  # Gray
    [70, 70, 70],     # Dark Gray
    [0, 0, 0],        # Black
])


def get_available_palettes():
    """
    Get all available color palettes.
    
    Returns:
        dict: Dictionary of palette names and color arrays
    """
    return {
        "default": DEFAULT_COLORS,
        "pastel": PASTEL_COLORS,
        "monochrome": MONOCHROME_COLORS,
    }


def histogram_equalization(img):
    """
    Apply CLAHE (Contrast Limited Adaptive Histogram Equalization) to enhance contrast.
    
    Args:
        img: numpy ndarray - Input image (BGR format, uint8)
    
    Returns:
        numpy ndarray - Enhanced image (BGR format, uint8)
    """
    if img is None:
        raise ValueError("Input image is None")
    
    if len(img.shape) == 2:
        # Grayscale image
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        return clahe.apply(img)
    
    # Separate channels
    b, g, r = cv2.split(img)
    
    # Apply CLAHE to each channel
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    b = clahe.apply(b)
    g = clahe.apply(g)
    r = clahe.apply(r)
    
    return cv2.merge((b, g, r))


def enhance_image(img):
    """
    Enhance image contrast using median-based enhancement.
    
    Args:
        img: numpy ndarray - Input image (BGR format, uint8)
    
    Returns:
        numpy ndarray - Enhanced image (BGR format, uint8)
    """
    if img is None:
        raise ValueError("Input image is None")
    
    # Convert to float for calculations
    img_float = img.astype(np.float32)
    
    # Calculate median along color channel
    med_c = np.median(img_float, axis=-1, keepdims=True)
    
    # Enhance: img + (img - median)
    enhanced = img_float + (img_float - med_c)
    
    # Clip to valid range
    enhanced = np.clip(enhanced, 0, 255)
    
    return enhanced.astype(np.uint8)


def apply_gaussian_smoothing(img, sigma=3):
    """
    Apply Gaussian smoothing to reduce noise.
    
    Args:
        img: numpy ndarray - Input image
        sigma: float - Smoothing factor (standard deviation)
    
    Returns:
        numpy ndarray - Smoothed image
    """
    if img is None:
        raise ValueError("Input image is None")
    
    if sigma is None or sigma <= 0:
        return img.copy()
    
    # Apply Gaussian blur to each channel
    smoothed = np.zeros_like(img)
    for i in range(img.shape[2] if len(img.shape) == 3 else 1):
        if len(img.shape) == 3:
            smoothed[:, :, i] = cv2.GaussianBlur(img[:, :, i], (0, 0), sigma)
        else:
            smoothed = cv2.GaussianBlur(img, (0, 0), sigma)
            break
    
    return smoothed


def reduce_colors_kmeans(img, n_colors=12, color_palette=None):
    """
    Reduce image colors using K-means clustering.
    
    Args:
        img: numpy ndarray - Input image (H x W x 3, uint8)
        n_colors: int - Number of colors to reduce to
        color_palette: numpy ndarray - Optional predefined palette (N x 3)
    
    Returns:
        numpy ndarray - Image with reduced colors (H x W x 3, uint8)
    """
    if img is None:
        raise ValueError("Input image is None")
    
    h, w = img.shape[:2]
    
    # Reshape to 2D array of pixels
    if len(img.shape) == 3:
        pixels = img.reshape(h * w, 3).astype(np.float32)
    else:
        pixels = img.reshape(h * w, 1).astype(np.float32)
    
    if color_palette is not None:
        # Use predefined palette
        palette = color_palette.astype(np.float32)
        
        # Find closest color for each pixel
        # Vectorized distance calculation
        diff = pixels[:, np.newaxis, :] - palette[np.newaxis, :, :]
        distances = np.sqrt(np.sum(diff ** 2, axis=2))
        closest_indices = np.argmin(distances, axis=1)
        
        # Assign palette colors
        result_pixels = palette[closest_indices]
    else:
        # Use K-means clustering
        kmeans = KMeans(n_clusters=n_colors, n_init=10, random_state=42)
        labels = kmeans.fit_predict(pixels)
        
        # Get cluster centers
        palette = kmeans.cluster_centers_.astype(np.uint8)
        
        # Assign median color for each cluster (more stable than centroids)
        result_pixels = np.zeros_like(pixels)
        for i in range(n_colors):
            cluster_mask = labels == i
            if np.any(cluster_mask):
                cluster_pixels = pixels[cluster_mask]
                median_color = np.median(cluster_pixels, axis=0).astype(np.uint8)
                result_pixels[cluster_mask] = median_color
    
    # Reshape back to image
    if len(img.shape) == 3:
        result = result_pixels.reshape(h, w, 3).astype(np.uint8)
    else:
        result = result_pixels.reshape(h, w).astype(np.uint8)
    
    return result


def create_line_art(img, edge_strength=0.5, line_thickness=1):
    """
    Create line art (outlines) from an image using edge detection.
    
    Args:
        img: numpy ndarray - Input image (BGR format)
        edge_strength: float - Edge detection strength (not used directly, but controls Canny thresholds)
        line_thickness: int - Thickness of outline lines
    
    Returns:
        numpy ndarray - Line art image (BGR format)
    """
    if img is None:
        raise ValueError("Input image is None")
    
    # Convert to grayscale
    if len(img.shape) == 3:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    else:
        gray = img
    
    # Apply adaptive threshold for better edge detection
    # First, apply Gaussian blur to reduce noise
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    
    # Adaptive threshold
    thresh = cv2.adaptiveThreshold(
        blurred, 255, 
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
        cv2.THRESH_BINARY_INV, 11, 2
    )
    
    # Edge detection using Canny
    edges = cv2.Canny(blurred, 50, 150, apertureSize=3)
    
    # Combine threshold and edges for better line detection
    lines = cv2.bitwise_or(thresh, edges)
    
    # Dilate to make lines thicker
    if line_thickness > 1:
        kernel_size = max(3, line_thickness * 2 - 1)
        kernel = np.ones((kernel_size, kernel_size), np.uint8)
        lines = cv2.dilate(lines, kernel, iterations=1)
    
    # Invert to get black lines on white
    line_art = cv2.bitwise_not(lines)
    
    # Create 3-channel image
    if len(img.shape) == 3:
        line_art_3ch = cv2.cvtColor(line_art, cv2.COLOR_GRAY2BGR)
    else:
        line_art_3ch = line_art
    
    return line_art_3ch


def process_to_coloring_page(
    img,
    n_colors=12,
    smoothing=3,
    use_palette=True,
    color_palette=None,
    add_outlines=False,
    outline_strength=0.3
):
    """
    Convert an image to a coloring page.
    
    Args:
        img: numpy ndarray - Input image (BGR format, uint8)
        n_colors: int - Number of colors for reduction
        smoothing: float - Smoothing factor (sigma for Gaussian blur)
        use_palette: bool - Whether to use predefined palette
        color_palette: numpy ndarray - Color palette to use (if use_palette=True)
        add_outlines: bool - Whether to add outlines
        outline_strength: float - Strength of outlines (0-1)
    
    Returns:
        numpy ndarray - Coloring page image (BGR format, uint8)
    """
    if img is None:
        raise ValueError("Input image is None")
    
    # Ensure uint8
    if img.dtype != np.uint8:
        img = np.clip(img * 255, 0, 255).astype(np.uint8)
    
    # Ensure 3 channels
    if len(img.shape) == 2:
        img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    
    # Step 1: Enhance the image
    enhanced = enhance_image(img)
    
    # Step 2: Apply histogram equalization
    equalized = histogram_equalization(enhanced)
    
    # Step 3: Apply smoothing
    smoothed = apply_gaussian_smoothing(equalized, sigma=smoothing)
    
    # Step 4: Reduce colors
    if use_palette and color_palette is None:
        # Use default pastel palette
        color_palette = PASTEL_COLORS
    
    color_reduced = reduce_colors_kmeans(
        smoothed, 
        n_colors=n_colors, 
        color_palette=color_palette
    )
    
    # Step 5: Add outlines if requested
    if add_outlines:
        # Create line art
        line_art = create_line_art(img, line_thickness=1)
        
        # Convert to float for blending
        line_art_float = line_art.astype(np.float32) / 255.0
        color_reduced_float = color_reduced.astype(np.float32) / 255.0
        
        # Blend line art with color reduced image
        blended = (color_reduced_float * (1 - outline_strength) + 
                   line_art_float * outline_strength)
        blended = np.clip(blended * 255, 0, 255).astype(np.uint8)
        
        return blended
    
    return color_reduced


def image_to_base64(img):
    """
    Convert numpy array to base64 encoded image.
    
    Args:
        img: numpy ndarray - Image array (BGR format)
    
    Returns:
        str - Base64 encoded image (data URI)
    """
    if img is None:
        raise ValueError("Input image is None")
    
    # Convert BGR to RGB
    if len(img.shape) == 3 and img.shape[2] == 3:
        img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    else:
        img_rgb = img
    
    # Convert to PIL Image
    pil_img = Image.fromarray(img_rgb)
    
    # Convert to base64
    buffered = BytesIO()
    pil_img.save(buffered, format="PNG")
    img_str = base64.b64encode(buffered.getvalue()).decode()
    
    return f"data:image/png;base64,{img_str}"


def base64_to_image(img_str, is_bytes=False):
    """
    Convert base64 string or bytes to numpy array.
    
    Args:
        img_str: str or bytes - Base64 encoded image or raw bytes
        is_bytes: bool - Whether input is bytes instead of base64 string
    
    Returns:
        numpy ndarray - Image array (BGR format)
    """
    if img_str is None:
        raise ValueError("Input is None")
    
    # Handle different input types
    if is_bytes:
        img_data = img_str
    elif isinstance(img_str, str):
        # Remove prefix if present
        if "," in img_str:
            img_str = img_str.split(",")[1]
        img_data = base64.b64decode(img_str)
    else:
        raise ValueError("Input must be string or bytes")
    
    # Load image
    img = Image.open(BytesIO(img_data))
    
    # Convert to numpy array
    img_array = np.array(img)
    
    # Convert RGB to BGR
    if len(img_array.shape) == 3 and img_array.shape[2] == 3:
        img_array = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)
    
    return img_array
