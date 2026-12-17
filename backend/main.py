"""
FastAPI Backend for Coloriage App
Image processing API for photo to coloring page conversion
"""

from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
import uvicorn
import os
import uuid
from datetime import datetime
from typing import Optional
import logging

# Import image processing functions
from processors.image_processor import (
    process_to_coloring_page,
    image_to_base64,
    base64_to_image,
    get_available_palettes,
    PASTEL_COLORS,
    DEFAULT_COLORS
)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="Coloriage API",
    description="Convert photos to coloring book pages",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create uploads directory
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@app.get("/")
async def root():
    """Root endpoint"""
    return JSONResponse(
        content={
            "message": "Welcome to Coloriage API",
            "docs": "/docs",
            "health": "/health"
        }
    )


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return JSONResponse(content={"status": "healthy", "service": "coloriage-api"})


@app.get("/palettes")
async def get_palettes():
    """Get available color palettes"""
    try:
        palettes = get_available_palettes()
        result = {}
        for name, colors in palettes.items():
            result[name] = {
                "colors": colors.tolist(),
                "count": len(colors)
            }
        return JSONResponse(content=result)
    except Exception as e:
        logger.error(f"Error getting palettes: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/process")
async def process_image(
    file: Optional[UploadFile] = File(None),
    image_data: Optional[str] = Form(None),
    n_colors: int = Form(12),
    smoothing: float = Form(3.0),
    use_palette: bool = Form(True),
    palette_name: str = Form("pastel"),
    add_outlines: bool = Form(False),
    outline_strength: float = Form(0.3)
):
    """
    Process an image to create a coloring page.
    Accepts either file upload or base64 encoded image data.
    """
    try:
        img_array = None
        
        # Get image from file upload
        if file:
            contents = await file.read()
            img_array = base64_to_image(contents)
        
        # Get image from base64 data
        elif image_data:
            img_array = base64_to_image(image_data)
        
        if img_array is None:
            raise HTTPException(status_code=400, detail="No image data provided")
        
        # Select palette
        palette = None
        if use_palette:
            palettes = get_available_palettes()
            if palette_name in palettes:
                palette = palettes[palette_name]
                if n_colors > len(palette):
                    n_colors = len(palette)
        
        # Process image
        result = process_to_coloring_page(
            img_array,
            n_colors=n_colors,
            smoothing=smoothing,
            use_palette=use_palette,
            color_palette=palette,
            add_outlines=add_outlines,
            outline_strength=outline_strength
        )
        
        # Convert to base64
        result_base64 = image_to_base64(result)
        
        return JSONResponse(content={
            "success": True,
            "result_image": result_base64,
            "original_size": img_array.shape[:2] if img_array is not None else None,
            "result_size": result.shape[:2],
            "parameters": {
                "n_colors": n_colors,
                "smoothing": smoothing,
                "use_palette": use_palette,
                "palette": palette_name,
                "add_outlines": add_outlines,
                "outline_strength": outline_strength
            }
        })
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing image: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/process-file")
async def process_file(
    file: UploadFile = File(...),
    n_colors: int = 12,
    smoothing: float = 3.0,
    use_palette: bool = True,
    palette_name: str = "pastel",
    add_outlines: bool = False,
    outline_strength: float = 0.3
):
    """
    Process an uploaded file to create a coloring page.
    Convenience endpoint for form-based file uploads.
    """
    try:
        # Read file content
        contents = await file.read()
        img_array = base64_to_image(contents)
        
        # Select palette
        palette = None
        if use_palette:
            palettes = get_available_palettes()
            if palette_name in palettes:
                palette = palettes[palette_name]
                if n_colors > len(palette):
                    n_colors = len(palette)
        
        # Process image
        result = process_to_coloring_page(
            img_array,
            n_colors=n_colors,
            smoothing=smoothing,
            use_palette=use_palette,
            color_palette=palette,
            add_outlines=add_outlines,
            outline_strength=outline_strength
        )
        
        # Convert to base64
        result_base64 = image_to_base64(result)
        
        return JSONResponse(content={
            "success": True,
            "result_image": result_base64,
            "filename": file.filename
        })
        
    except Exception as e:
        logger.error(f"Error processing file: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/download")
async def download_image(
    image_data: str = Form(...),
    filename: Optional[str] = Form(None)
):
    """
    Download the processed image as a PNG file.
    """
    try:
        img_array = base64_to_image(image_data)
        
        # Convert to PIL Image
        from PIL import Image
        import io
        
        # Convert BGR to RGB
        import cv2
        if len(img_array.shape) == 3 and img_array.shape[2] == 3:
            img_rgb = cv2.cvtColor(img_array, cv2.COLOR_BGR2RGB)
        else:
            img_rgb = img_array
        
        img = Image.fromarray(img_rgb)
        
        # Create response
        img_bytes = io.BytesIO()
        img.save(img_bytes, 'PNG')
        img_bytes.seek(0)
        
        # Generate filename if not provided
        if not filename:
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"coloriage_{timestamp}.png"
        
        return StreamingResponse(
            img_bytes,
            media_type="image/png",
            headers={
                "Content-Disposition": f"attachment; filename={filename}",
                "Content-Type": "image/png"
            }
        )
        
    except Exception as e:
        logger.error(f"Error downloading image: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
