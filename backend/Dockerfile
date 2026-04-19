# White-label Face Recognition Photo Gallery - Backend Dockerfile
# Optimized for CPU-only face recognition with TensorFlow.js

FROM node:20-bullseye-slim

# Install system dependencies for canvas and TensorFlow.js CPU backend
RUN apt-get update && apt-get install -y \
    build-essential \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    libgl1 \
    libglu1-mesa \
    libx11-dev \
    libxkbfile-dev \
    pkg-config \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy package files first for better layer caching
COPY package*.json ./
COPY prisma/ ./prisma/

# Install dependencies (install all since some "dev" deps are needed at runtime)
RUN npm install && \
    npm cache clean --force

# Copy application source
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Create uploads directory with proper permissions
RUN mkdir -p /app/uploads/photos /app/uploads/assets && \
    chmod -R 755 /app/uploads

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"

# Start application
CMD ["node", "src/server.js"]
