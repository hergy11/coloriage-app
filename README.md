# 🎨 Coloriage App

A modern web application that converts photos into beautiful coloring book pages using FastAPI (Python) for the backend and Next.js (React) for the frontend.

## ✨ Features

- **📤 Easy Upload**: Drag & drop or click to upload images
- **📷 Camera Support**: Take photos directly with your device camera
- **🎨 Customizable**: Control colors, smoothing, palettes, and outlines
- **🚀 Fast Processing**: Optimized image processing with OpenCV & scikit-learn
- **💾 Download & Share**: Save coloring pages as PNG files or share them
- **📱 Responsive**: Works on desktop, tablet, and mobile devices
- **🔒 Production Ready**: Dockerized for easy deployment

## 🏗️ Project Structure

```
coloriage-app/
├── backend/                    # FastAPI Backend
│   ├── main.py                # API endpoints
│   ├── processors/            # Image processing logic
│   │   └── image_processor.py # Core processing functions
│   ├── requirements.txt       # Python dependencies
│   └── Dockerfile             # Backend Docker config
│
├── frontend/                   # Next.js Frontend
│   ├── src/
│   │   ├── app/               # Next.js pages
│   │   │   ├── layout.tsx     # Root layout
│   │   │   ├── page.tsx       # Main page
│   │   │   └── globals.css    # Global styles
│   │   ├── components/        # React components
│   │   ├── lib/               # Utility functions
│   │   ├── types/             # TypeScript types
│   │   └── ...
│   ├── package.json           # Node.js dependencies
│   ├── tsconfig.json          # TypeScript config
│   └── Dockerfile             # Frontend Docker config
│
├── nginx/                      # Nginx Reverse Proxy
│   ├── Dockerfile
│   └── nginx.conf
│
├── docker-compose.yml         # Multi-container orchestration
└── README.md                  # This file
```

## 🚀 Quick Start

### Option 1: Run with Docker (Recommended)

1. **Start all services**:
   ```bash
   docker-compose up -d
   ```

2. **Access the application**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

3. **Stop services**:
   ```bash
   docker-compose down
   ```

### Option 2: Run Locally

#### Backend (FastAPI)

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Create virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Run the backend:
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

5. Access API docs at: http://localhost:8000/docs

#### Frontend (Next.js)

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create .env file:
   ```bash
   cp .env.example .env
   ```

4. Run the frontend:
   ```bash
   npm run dev
   ```

5. Access at: http://localhost:3000

## 🎯 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Root endpoint |
| GET | `/health` | Health check |
| GET | `/palettes` | Get available color palettes |
| POST | `/process` | Process image to coloring page |
| POST | `/process-file` | Process uploaded file |
| POST | `/download` | Download processed image |

### Process Request Example

```bash
curl -X POST http://localhost:8000/process \
  -H "Content-Type: multipart/form-data" \
  -F "image_data=@photo.jpg" \
  -F "n_colors=12" \
  -F "smoothing=3" \
  -F "use_palette=true" \
  -F "palette_name=pastel" \
  -F "add_outlines=false"
```

### Process Response

```json
{
  "success": true,
  "result_image": "data:image/png;base64,...",
  "original_size": [800, 600],
  "result_size": [800, 600],
  "parameters": {
    "n_colors": 12,
    "smoothing": 3,
    "use_palette": true,
    "palette": "pastel",
    "add_outlines": false,
    "outline_strength": 0.3
  }
}
```

## 📦 Deployment

### Production Deployment

1. **Build and run with Docker**:
   ```bash
   docker-compose -f docker-compose.yml up -d --build
   ```

2. **With Nginx (reverse proxy)**:
   ```bash
   docker-compose -f docker-compose.yml up -d --build
   ```
   Access at: http://localhost

### Cloud Deployment

#### Vercel (Frontend)

1. Connect your GitHub repository to Vercel
2. Set environment variable: `NEXT_PUBLIC_API_URL=https://your-backend-url.com`
3. Deploy!

#### Render/Heroku (Backend)

1. Push backend code to GitHub
2. Connect to your preferred hosting provider
3. Set port to 8000
4. Deploy!

### Kubernetes (Advanced)

Create k8s manifests based on the Docker images and deploy to your cluster.

## 🛠️ Configuration

### Environment Variables

#### Backend

Create `.env` file in `backend/`:
```
HOST=0.0.0.0
PORT=8000
CORS_ORIGINS=http://localhost:3000
MAX_UPLOAD_SIZE=16777216
LOG_LEVEL=INFO
```

#### Frontend

Create `.env.local` file in `frontend/`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## 🔧 Customization

### Add New Color Palettes

Edit `backend/processors/image_processor.py` and add your custom palette:

```python
MY_COLORS = np.array([
    [255, 255, 255],  # White
    [255, 0, 0],      # Red
    # Add more colors...
])
```

Then add it to `get_available_palettes()` function.

### Change Styling

Edit `frontend/src/app/globals.css` or modify Tailwind config in `frontend/tailwind.config.js`.

### Add New Features

- Add more image filters in `image_processor.py`
- Create new React components in `frontend/src/components/`
- Add new API endpoints in `backend/main.py`

## 📊 Performance Optimization

- **Caching**: Implement caching for processed images
- **CDN**: Use a CDN for static assets
- **Load Balancing**: Use multiple backend instances
- **Compression**: Enable gzip compression in Nginx

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📜 License

MIT License - Feel free to use, modify, and distribute.

## 🙏 Credits

- **Backend**: FastAPI, Python, OpenCV, scikit-learn
- **Frontend**: Next.js, React, Tailwind CSS, Framer Motion
- **UI**: Lucide Icons
- **Containerization**: Docker, Docker Compose

---

Enjoy creating beautiful coloring pages! 🎨✨

For questions or issues, please open a GitHub issue.
