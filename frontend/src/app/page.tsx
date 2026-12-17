'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import axios from 'axios'
import Image from 'next/image'
import { motion } from 'framer-motion'
import {
  Palette,
  Upload,
  Camera,
  X,
  Loader2,
  Download,
  Share2,
  Settings,
  Magic,
  Type,
  Image as ImageIcon
} from 'lucide-react'

// API base URL - can be configured via environment variable
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// Color palette options
const PALETTE_OPTIONS = [
  { value: 'pastel', label: 'Pastel Colors', colors: ['#FFD1DC', '#FFE5B4', '#B4E9FF', '#B4FFB4', '#FFB4B4'] },
  { value: 'default', label: 'Vibrant Colors', colors: ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF'] },
  { value: 'monochrome', label: 'Monochrome', colors: ['#FFFFFF', '#CCCCCC', '#999999', '#666666', '#000000'] },
]

export default function Home() {
  // State for image upload
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  
  // State for processing
  const [isProcessing, setIsProcessing] = useState(false)
  const [processedImage, setProcessedImage] = useState<string | null>(null)
  const [processingError, setProcessingError] = useState<string | null>(null)
  
  // State for settings
  const [settings, setSettings] = useState({
    nColors: 12,
    smoothing: 3,
    palette: 'pastel',
    addOutlines: false,
    outlineStrength: 0.3,
  })
  
  // State for camera
  const [showCamera, setShowCamera] = useState(false)
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  // State for toast notifications
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  
  // Handle dropzone
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = () => {
        const imageData = reader.result as string
        setUploadedImage(imageData)
        setPreviewImage(imageData)
        setProcessingError(null)
      }
      reader.readAsDataURL(file)
    }
  }, [])
  
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.gif'] },
    maxFiles: 1,
    onDragEnter: () => setIsDragging(true),
    onDragLeave: () => setIsDragging(false),
    onDrop: () => setIsDragging(false),
  })
  
  // Show toast notification
  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])
  
  // Handle camera
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setCameraStream(stream)
      setShowCamera(true)
    } catch (error) {
      showToast('Could not access camera', 'error')
    }
  }, [showToast])
  
  const stopCamera = useCallback(() => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop())
      setCameraStream(null)
    }
    setShowCamera(false)
  }, [cameraStream])
  
  const capturePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current
      const canvas = canvasRef.current
      
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      
      const context = canvas.getContext('2d')
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height)
        const imageData = canvas.toDataURL('image/png')
        
        setUploadedImage(imageData)
        setPreviewImage(imageData)
        stopCamera()
        showToast('Photo captured!', 'success')
      }
    }
  }, [stopCamera, showToast])
  
  // Remove uploaded image
  const removeImage = useCallback(() => {
    setUploadedImage(null)
    setPreviewImage(null)
    setProcessedImage(null)
    setProcessingError(null)
  }, [])
  
  // Handle setting changes
  const handleSettingChange = useCallback((key: string, value: number | string | boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }, [])
  
  // Process image
  const processImage = useCallback(async () => {
    if (!uploadedImage) {
      showToast('Please upload an image first', 'error')
      return
    }
    
    setIsProcessing(true)
    setProcessingError(null)
    
    try {
      const response = await axios.post(`${API_URL}/process`, {
        image_data: uploadedImage,
        n_colors: settings.nColors,
        smoothing: settings.smoothing,
        use_palette: true,
        palette_name: settings.palette,
        add_outlines: settings.addOutlines,
        outline_strength: settings.outlineStrength,
      }, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      
      if (response.data.success) {
        setProcessedImage(response.data.result_image)
        showToast('Coloring page created!', 'success')
      } else {
        throw new Error('Processing failed')
      }
    } catch (error) {
      console.error('Error processing image:', error)
      setProcessingError('Failed to process image. Please try again.')
      showToast('Error processing image', 'error')
    } finally {
      setIsProcessing(false)
    }
  }, [uploadedImage, settings, showToast])
  
  // Download image
  const downloadImage = useCallback(async () => {
    if (!processedImage) {
      showToast('No image to download', 'error')
      return
    }
    
    try {
      const response = await axios.post(`${API_URL}/download`, {
        image_data: processedImage,
        filename: `coloriage-${Date.now()}.png`,
      }, {
        responseType: 'blob',
      })
      
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.download = `coloriage-${Date.now()}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      showToast('Downloading...', 'success')
    } catch (error) {
      console.error('Error downloading image:', error)
      showToast('Error downloading image', 'error')
    }
  }, [processedImage, showToast])
  
  // Share image
  const shareImage = useCallback(async () => {
    if (!processedImage) {
      showToast('No image to share', 'error')
      return
    }
    
    try {
      // Convert base64 to blob
      const response = await fetch(processedImage)
      const blob = await response.blob()
      
      // Create share data
      const shareData: ShareData = {
        title: 'Coloriage - My Coloring Page',
        text: 'Check out this coloring page I created with Coloriage!',
        files: [new File([blob], 'coloriage.png', { type: 'image/png' })],
      }
      
      // Use Web Share API if available
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData)
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ])
        showToast('Image copied to clipboard!', 'success')
      }
    } catch (error) {
      console.error('Error sharing image:', error)
      showToast('Error sharing image', 'error')
    }
  }, [processedImage, showToast])
  
  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop())
      }
    }
  }, [cameraStream])
  
  return (
    <main className="min-h-screen bg-gray-50">
      {/* Toast Notification */}
      {toast && (
        <motion.div
          initial={{ x: -400, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -400, opacity: 0 }}
          className={`fixed top-6 left-6 z-50 px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'
          }`}
        >
          {toast.type === 'error' ? <X size={18} /> : <Palette size={18} />}
          <span>{toast.message}</span>
        </motion.div>
      )}
      
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 to-indigo-700 text-white py-6">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-center gap-4">
            <div className="bg-white p-2 rounded-lg">
              <Palette className="text-purple-600" size={28} />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Coloriage</h1>
              <p className="text-purple-200">Turn photos into coloring pages</p>
            </div>
          </div>
        </div>
      </header>
      
      <div className="container mx-auto px-6 py-8">
        {/* Upload Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <div className="bg-white rounded-xl shadow-lg p-8 card-shadow">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <Upload className="text-purple-600" /> Upload Your Photo
            </h2>
            
            {/* Dropzone */}
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
                isDragActive || isDragging
                  ? 'border-purple-500 bg-purple-50'
                  : 'border-gray-300 bg-gray-50'
              }`}
            >
              <input {...getInputProps()} />
              
              {previewImage ? (
                <div className="relative">
                  <Image
                    src={previewImage}
                    alt="Preview"
                    width={200}
                    height={200}
                    className="mx-auto rounded-lg shadow-md max-h-64 object-contain"
                    unoptimized
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      removeImage()
                    }}
                    className="absolute top-4 right-4 bg-red-500 text-white rounded-full p-2 hover:bg-red-600 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <div className="bg-purple-100 p-4 rounded-full">
                    <Upload className="text-purple-600" size={40} />
                  </div>
                  <p className="text-gray-600 font-medium">
                    {isDragActive || isDragging ? 'Drop your image here' : 'Click to upload or drag and drop'}
                  </p>
                  <p className="text-gray-400 text-sm">PNG, JPG, JPEG (Max 16MB)</p>
                </div>
              )}
            </div>
            
            {/* Camera Option */}
            <div className="mt-6 flex justify-center">
              <p className="text-gray-500 mr-4">or use camera</p>
              <button
                onClick={startCamera}
                className="bg-purple-100 text-purple-600 px-4 py-2 rounded-full hover:bg-purple-200 transition-colors flex items-center gap-2"
              >
                <Camera size={18} /> Camera
              </button>
            </div>
          </div>
        </motion.section>
        
        {/* Settings Section */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-12"
        >
          <div className="bg-white rounded-xl shadow-lg p-8 card-shadow">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <Settings className="text-purple-600" /> Customize Your Coloring Page
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Number of Colors */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Number of Colors
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="2"
                    max="24"
                    value={settings.nColors}
                    onChange={(e) => handleSettingChange('nColors', parseInt(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-purple-600 font-medium min-w-[30px] text-center">
                    {settings.nColors}
                  </span>
                </div>
                <p className="text-xs text-gray-400">Fewer colors = simpler coloring page</p>
              </div>
              
              {/* Smoothing */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Smoothing
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="0"
                    max="10"
                    step="0.5"
                    value={settings.smoothing}
                    onChange={(e) => handleSettingChange('smoothing', parseFloat(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-purple-600 font-medium min-w-[30px] text-center">
                    {settings.smoothing}
                  </span>
                </div>
                <p className="text-xs text-gray-400">Higher = smoother areas, lower = more detail</p>
              </div>
              
              {/* Color Palette */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Color Palette
                </label>
                <select
                  value={settings.palette}
                  onChange={(e) => handleSettingChange('palette', e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                >
                  {PALETTE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1">
                  {PALETTE_OPTIONS.find(p => p.value === settings.palette)?.colors.map((color, index) => (
                    <div key={index} className="w-4 h-4 rounded-full" style={{ backgroundColor: color }} />
                  ))}
                </div>
              </div>
              
              {/* Add Outlines */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Add Outlines
                </label>
                <button
                  onClick={() => handleSettingChange('addOutlines', !settings.addOutlines)}
                  className={`w-full p-2 rounded-lg transition-colors flex items-center justify-between ${
                    settings.addOutlines
                      ? 'bg-purple-100 border border-purple-500'
                      : 'bg-gray-100 border border-gray-300'
                  }`}
                >
                  <span className={settings.addOutlines ? 'text-purple-600' : 'text-gray-600'}>Toggle Outlines</span>
                  <div className={`w-10 h-6 rounded-full relative transition-colors ${
                    settings.addOutlines ? 'bg-purple-500' : 'bg-gray-300'
                  }`}>
                    <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                      settings.addOutlines ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </div>
                </button>
                <p className="text-xs text-gray-400">Add black outlines for easier coloring</p>
              </div>
              
              {/* Outline Strength (only show if outlines enabled) */}
              {settings.addOutlines && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Outline Strength
                  </label>
                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min="0.1"
                      max="0.8"
                      step="0.1"
                      value={settings.outlineStrength}
                      onChange={(e) => handleSettingChange('outlineStrength', parseFloat(e.target.value))}
                      className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="text-purple-600 font-medium min-w-[40px] text-center">
                      {settings.outlineStrength.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">How prominent the outlines should be</p>
                </div>
              )}
            </div>
          </div>
        </motion.section>
        
        {/* Process Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex justify-center mb-12"
        >
          <button
            onClick={processImage}
            disabled={!uploadedImage || isProcessing}
            className={`px-8 py-4 rounded-xl text-white font-semibold text-lg flex items-center gap-2 transition-all shadow-lg ${
              !uploadedImage || isProcessing
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 hover:shadow-xl btn-primary'
            }`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="animate-spin" size={24} />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Magic size={24} />
                <span>Create Coloring Page</span>
              </>
            )}
          </button>
        </motion.div>
        
        {/* Result Section */}
        {processedImage && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="bg-white rounded-xl shadow-lg p-8 card-shadow"
          >
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <ImageIcon className="text-purple-600" /> Your Coloring Page
            </h2>
            
            {/* Image Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Original */}
              <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-700 mb-3">Original</h3>
                <div className="border border-gray-200 rounded-lg p-2 bg-gray-50">
                  <Image
                    src={uploadedImage || ''}
                    alt="Original"
                    width={500}
                    height={500}
                    className="w-full h-auto rounded-lg object-contain max-h-96"
                    unoptimized
                  />
                </div>
              </div>
              
              {/* Processed */}
              <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-700 mb-3">Coloring Page</h3>
                <div className="border border-gray-200 rounded-lg p-2 bg-gray-50">
                  <Image
                    src={processedImage}
                    alt="Processed"
                    width={500}
                    height={500}
                    className="w-full h-auto rounded-lg object-contain max-h-96"
                    unoptimized
                  />
                </div>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex justify-center gap-4">
              <button
                onClick={downloadImage}
                className="bg-green-500 text-white px-6 py-3 rounded-xl flex items-center gap-2 hover:bg-green-600 transition-colors btn-secondary"
              >
                <Download size={20} />
                <span>Download PNG</span>
              </button>
              <button
                onClick={shareImage}
                className="bg-blue-500 text-white px-6 py-3 rounded-xl flex items-center gap-2 hover:bg-blue-600 transition-colors btn-secondary"
              >
                <Share2 size={20} />
                <span>Share</span>
              </button>
              <button
                onClick={processImage}
                className="bg-gray-100 text-gray-700 px-6 py-3 rounded-xl flex items-center gap-2 hover:bg-gray-200 transition-colors btn-secondary"
              >
                <Magic size={20} />
                <span>Reprocess</span>
              </button>
            </div>
          </motion.section>
        )}
        
        {/* Error Message */}
        {processingError && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700"
          >
            {processingError}
          </motion.div>
        )}
      </div>
      
      {/* Camera Modal */}
      {showCamera && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4"
          onClick={stopCamera}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <Camera className="text-purple-600" /> Take a Photo
              </h2>
              <button
                onClick={stopCamera}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="mb-4">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full rounded-lg"
              />
              <canvas ref={canvasRef} className="hidden" />
            </div>
            
            <div className="flex justify-between gap-4">
              <button
                onClick={stopCamera}
                className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={capturePhoto}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
              >
                <Camera size={18} />
                <span>Capture</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      
      {/* Footer */}
      <footer className="bg-gray-100 py-8 mt-12">
        <div className="container mx-auto px-6 text-center">
          <p className="text-gray-500 flex items-center justify-center gap-2">
            <Palette className="text-purple-500" size={18} />
            Made with love for coloring enthusiasts
          </p>
          <p className="text-gray-400 text-sm mt-2">
            Powered by FastAPI & Next.js
          </p>
        </div>
      </footer>
    </main>
  )
}
