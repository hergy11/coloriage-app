# Makefile for Coloriage App

.PHONY: help install dev build start stop restart clean logs

# Default target
help:
	@echo "Coloriage App - Makefile Commands"
	@echo "================================="
	@echo ""
	@echo "Setup:"
	@echo "  make install          - Install all dependencies"
	@echo ""
	@echo "Development:"
	@echo "  make dev             - Run both backend and frontend in dev mode"
	@echo "  make dev-backend     - Run only backend in dev mode"
	@echo "  make dev-frontend    - Run only frontend in dev mode"
	@echo ""
	@echo "Production:"
	@echo "  make build           - Build Docker images"
	@echo "  make start           - Start all services with Docker"
	@echo "  make stop            - Stop all services"
	@echo "  make restart         - Restart all services"
	@echo ""
	@echo "Cleanup:"
	@echo "  make clean           - Stop and remove containers, volumes, and images"
	@echo ""
	@echo "Utilities:"
	@echo "  make logs            - View logs for all services"
	@echo "  make logs-backend    - View backend logs"
	@echo "  make logs-frontend   - View frontend logs"
	@echo ""

# Install dependencies
install:
	@echo "Installing backend dependencies..."
	cd backend && pip install -r requirements.txt
	@echo "Installing frontend dependencies..."
	cd frontend && npm install

# Development mode - both services
dev:
	@echo "Starting backend in dev mode..."
	@cd backend && uvicorn main:app --reload --host 0.0.0.0 --port 8000 &
	@sleep 2
	@echo "Starting frontend in dev mode..."
	@cd frontend && npm run dev

# Development mode - backend only
dev-backend:
	cd backend && uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Development mode - frontend only
dev-frontend:
	cd frontend && npm run dev

# Build Docker images
build:
	docker-compose build

# Start services
start:
	docker-compose up -d

# Stop services
stop:
	docker-compose down

# Restart services
restart:
	docker-compose restart

# Clean everything
clean:
	docker-compose down -v --rmi local
	@echo "Removing __pycache__..."
	find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	@echo "Removing .next..."
	find . -type d -name ".next" -exec rm -rf {} + 2>/dev/null || true
	@echo "Removing node_modules..."
	find . -type d -name "node_modules" -exec rm -rf {} + 2>/dev/null || true

# View logs
logs:
	docker-compose logs -f

logs-backend:
	docker-compose logs -f backend

logs-frontend:
	docker-compose logs -f frontend

# Database migrations (if needed in future)
migrate:
	@echo "No database migrations needed"

# Health check
health:
	@echo "Checking backend health..."
	@curl -f http://localhost:8000/health || echo "Backend is not healthy"
	@echo ""
	@echo "Checking frontend..."
	@curl -f http://localhost:3000 || echo "Frontend is not running"

# Test API
test-api:
	@echo "Testing API endpoints..."
	@curl -X GET http://localhost:8000/health && echo "✓ Health check passed"
	@curl -X GET http://localhost:8000/palettes && echo "✓ Palettes endpoint works"
