#!/bin/bash

################################################################################
# FotoYaYuk - Automated Deployment Script
# 
# This script automates:
# - Docker & Docker Compose installation
# - Project setup and configuration
# - Domain setup with SSL (Certbot)
# - Admin user creation
# - Service deployment
#
# Usage: sudo ./deploy.sh
################################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

################################################################################
# Helper Functions
################################################################################

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_root() {
    if [ "$EUID" -ne 0 ]; then
        log_error "Please run as root (use: sudo ./deploy.sh)"
        exit 1
    fi
}

prompt_input() {
    local prompt_text="$1"
    local default_value="$2"
    local result=""
    
    if [ -n "$default_value" ]; then
        read -p "$prompt_text [$default_value]: " result
        result=${result:-$default_value}
    else
        read -p "$prompt_text: " result
    fi
    
    echo "$result"
}

prompt_password() {
    local prompt_text="$1"
    local result=""
    
    while true; do
        read -s -p "$prompt_text: " result
        echo
        read -s -p "Confirm: " result_confirm
        echo
        
        if [ "$result" = "$result_confirm" ] && [ -n "$result" ]; then
            echo "$result"
            return
        else
            log_warning "Passwords do not match or empty. Please try again."
        fi
    done
}

################################################################################
# Configuration Variables
################################################################################

ADMIN_EMAIL=""
ADMIN_PASSWORD=""
DOMAIN=""
SUBDOMAIN=""
USE_SSL=false
DEPLOY_FRONTEND=false

################################################################################
# Installation Steps
################################################################################

install_docker() {
    log_info "Installing Docker and Docker Compose..."
    
    # Check if Docker is already installed
    if command -v docker &> /dev/null; then
        DOCKER_VERSION=$(docker --version)
        log_warning "Docker is already installed: $DOCKER_VERSION"
        read -p "Do you want to reinstall Docker? (y/N): " reinstall
        if [[ ! "$reinstall" =~ ^[Yy]$ ]]; then
            log_success "Docker installation skipped"
            return 0
        fi
    fi
    
    # Update package index
    log_info "Updating package index..."
    apt-get update
    
    # Install prerequisites
    log_info "Installing prerequisites..."
    apt-get install -y \
        ca-certificates \
        curl \
        gnupg \
        lsb-release \
        apt-transport-https \
        software-properties-common
    
    # Add Docker's official GPG key
    log_info "Adding Docker GPG key..."
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    chmod a+r /etc/apt/keyrings/docker.gpg
    
    # Set up the stable repository
    log_info "Adding Docker repository..."
    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
    
    # Install Docker Engine
    log_info "Installing Docker Engine..."
    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    
    # Install Docker Compose standalone (for older systems)
    if ! command -v docker-compose &> /dev/null; then
        log_info "Installing Docker Compose..."
        curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
        chmod +x /usr/local/bin/docker-compose
    fi
    
    # Start and enable Docker service
    log_info "Starting Docker service..."
    systemctl enable docker
    systemctl start docker
    
    # Add current user to docker group (if not root)
    if [ -n "$SUDO_USER" ]; then
        usermod -aG docker "$SUDO_USER"
    fi
    
    log_success "Docker and Docker Compose installed successfully"
    docker --version
    docker-compose --version
}

install_certbot() {
    log_info "Installing Certbot..."
    
    if command -v certbot &> /dev/null; then
        log_warning "Certbot is already installed"
        return 0
    fi
    
    apt-get update
    apt-get install -y certbot python3-certbot-nginx
    
    log_success "Certbot installed successfully"
}

configure_domain() {
    log_info ""
    log_info "=========================================="
    log_info "Domain Configuration"
    log_info "=========================================="
    
    # Ask if user wants to configure a domain
    read -p "Do you want to configure a custom domain with SSL? (y/N): " use_domain
    
    if [[ "$use_domain" =~ ^[Yy]$ ]]; then
        USE_SSL=true
        
        # Get domain from user
        DOMAIN=$(prompt_input "Enter your domain name (e.g., example.com)" "")
        
        if [ -z "$DOMAIN" ]; then
            log_error "Domain name is required for SSL configuration"
            exit 1
        fi
        
        # Get subdomain (optional)
        SUBDOMAIN=$(prompt_input "Enter subdomain (press Enter for root domain)" "www")
        
        if [ -n "$SUBDOMAIN" ] && [ "$SUBDOMAIN" != "root" ]; then
            FULL_DOMAIN="${SUBDOMAIN}.${DOMAIN}"
        else
            FULL_DOMAIN="${DOMAIN}"
            SUBDOMAIN=""
        fi
        
        log_info "Domain: $FULL_DOMAIN"
        
        # Check if domain resolves to this server
        log_warning "Make sure your domain DNS points to this server IP: $(curl -s ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')"
        read -p "Have you configured DNS records? (y/N): " dns_configured
        
        if [[ ! "$dns_configured" =~ ^[Yy]$ ]]; then
            log_warning "Please configure DNS A record to point to this server before proceeding"
            log_info "DNS Record: $FULL_DOMAIN -> $(hostname -I | awk '{print $1}')"
            read -p "Continue anyway? (y/N): " continue_anyway
            if [[ ! "$continue_anyway" =~ ^[Yy]$ ]]; then
                log_info "Deployment cancelled. Configure DNS and run again."
                exit 0
            fi
        fi
    else
        USE_SSL=false
        DEPLOY_FRONTEND=true
        log_warning "Deploying without SSL (not recommended for production)"
    fi
}

create_admin_user() {
    log_info ""
    log_info "=========================================="
    log_info "Admin User Configuration"
    log_info "=========================================="
    
    # Get admin email
    ADMIN_EMAIL=$(prompt_input "Enter admin email address" "admin@facegallery.com")
    
    # Get admin password
    log_info "Enter admin password (min 6 characters)"
    ADMIN_PASSWORD=$(prompt_password "Password")
    
    if [ ${#ADMIN_PASSWORD} -lt 6 ]; then
        log_error "Password must be at least 6 characters"
        exit 1
    fi
    
    log_success "Admin user configured: $ADMIN_EMAIL"
}

update_env_file() {
    log_info "Updating environment configuration..."
    
    # Create .env file if it doesn't exist
    if [ ! -f "$SCRIPT_DIR/backend/.env" ]; then
        cp "$SCRIPT_DIR/backend/.env.example" "$SCRIPT_DIR/backend/.env" 2>/dev/null || true
    fi
    
    # Generate JWT secret
    JWT_SECRET=$(openssl rand -base64 32)
    
    # Update .env file
    cat > "$SCRIPT_DIR/backend/.env" <<EOF
# Environment Configuration for Face Gallery Platform - Production
# Generated by deploy.sh on $(date)

# Server Configuration
NODE_ENV=production
PORT=3000

# Database Configuration
DATABASE_URL=mysql://root:rootpassword@mysql:3306/face_gallery

# Redis Configuration
REDIS_HOST=redis
REDIS_PORT=6379

# JWT Configuration
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=7d

# Upload Configuration
UPLOADS_PATH=/app/uploads
MAX_FILE_SIZE=52428800

# Rate Limiting
API_REQUESTS_PER_WINDOW=200
AUTH_REQUESTS_PER_WINDOW=50
SEARCH_REQUESTS_PER_WINDOW=20
WINDOW_MS=900000

# Frontend URL (for CORS)
FRONTEND_URL=*
EOF

    log_success "Environment file updated"
}

update_nginx_config() {
    if [ "$USE_SSL" = true ] && [ -n "$DOMAIN" ]; then
        log_info "Updating Nginx configuration for domain: $FULL_DOMAIN"
        
        cat > "$SCRIPT_DIR/nginx.conf" <<EOF
events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    # Logging
    access_log /var/log/nginx/access.log;
    error_log /var/log/nginx/error.log;

    # Upstream backend
    upstream backend {
        server app:3000;
    }

    # Redirect HTTP to HTTPS
    server {
        listen 80;
        server_name ${FULL_DOMAIN};

        # ACME challenge location for Certbot
        location /.well-known/acme-challenge/ {
            root /var/www/certbot;
        }

        # Redirect all HTTP to HTTPS
        location / {
            return 301 https://\$server_name\$request_uri;
        }
    }

    # HTTPS Server
    server {
        listen 443 ssl http2;
        server_name ${FULL_DOMAIN};

        # SSL Configuration
        ssl_certificate /etc/letsencrypt/live/${FULL_DOMAIN}/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/${FULL_DOMAIN}/privkey.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers HIGH:!aNULL:!MD5;
        ssl_prefer_server_ciphers on;
        ssl_session_cache shared:SSL:10m;
        ssl_session_timeout 10m;

        # Security headers
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-XSS-Protection "1; mode=block" always;

        # Root location - proxy to backend
        location / {
            proxy_pass http://backend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade \$http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host \$host;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;
            proxy_set_header X-Forwarded-Host \$host;
            proxy_set_header X-Forwarded-Port \$server_port;

            # Allow large file uploads (up to 100MB)
            client_max_body_size 100M;

            # Timeouts for long-running requests
            proxy_connect_timeout 60s;
            proxy_send_timeout 120s;
            proxy_read_timeout 120s;
        }

        # Health check endpoint
        location /nginx-health {
            return 200 'OK';
            add_header Content-Type text/plain;
        }
    }
}
EOF
    else
        # Default localhost configuration
        log_info "Using default localhost configuration"
        cat > "$SCRIPT_DIR/nginx.conf" <<EOF
events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    # Logging
    access_log /var/log/nginx/access.log;
    error_log /var/log/nginx/error.log;

    # Upstream backend
    upstream backend {
        server app:3000;
    }

    server {
        listen 80;
        server_name _;

        # Root location - proxy to backend
        location / {
            proxy_pass http://backend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade \$http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host \$host;
            proxy_set_header X-Real-IP \$remote_addr;
            proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto \$scheme;

            # Allow large file uploads (up to 100MB)
            client_max_body_size 100M;

            # Timeouts for long-running requests
            proxy_connect_timeout 60s;
            proxy_send_timeout 120s;
            proxy_read_timeout 120s;
        }

        # Health check endpoint
        location /nginx-health {
            return 200 'OK';
            add_header Content-Type text/plain;
        }
    }
}
EOF
    fi
    
    log_success "Nginx configuration updated"
}

setup_ssl_certificate() {
    if [ "$USE_SSL" = true ] && [ -n "$DOMAIN" ]; then
        log_info "Setting up SSL certificate with Certbot..."
        
        # Create directory for Certbot
        mkdir -p /var/www/certbot
        
        # Start nginx temporarily to get certificate
        log_info "Starting Nginx temporarily for SSL verification..."
        docker-compose up -d nginx
        
        # Wait for nginx to start
        sleep 5
        
        # Get SSL certificate
        log_info "Requesting SSL certificate from Let's Encrypt..."
        
        if [ -n "$SUBDOMAIN" ]; then
            certbot certonly --webroot -w /var/www/certbot \
                --register-unsafely-without-email \
                --agree-tos \
                --non-interactive \
                -d "$FULL_DOMAIN"
        else
            certbot certonly --webroot -w /var/www/certbot \
                --register-unsafely-without-email \
                --agree-tos \
                --non-interactive \
                -d "$DOMAIN" -d "www.$DOMAIN"
        fi
        
        if [ $? -eq 0 ]; then
            log_success "SSL certificate obtained successfully"
            
            # Setup auto-renewal
            log_info "Setting up SSL certificate auto-renewal..."
            echo "0 3 * * * root certbot renew --quiet --deploy-hook 'docker-compose restart nginx'" >> /etc/crontab
            
            # Restart nginx with SSL config
            docker-compose up -d nginx
            
            log_success "SSL configured for https://$FULL_DOMAIN"
        else
            log_error "Failed to obtain SSL certificate"
            log_warning "Continuing without SSL..."
            USE_SSL=false
        fi
    fi
}

create_admin_in_database() {
    log_info "Creating admin user in database..."
    
    # Wait for database to be ready
    log_info "Waiting for database to be ready..."
    sleep 10
    
    # Create admin user using Node.js script
    docker-compose up -d app
    
    # Wait for app to start
    sleep 10
    
    # Hash password and create user
    docker exec face-gallery-app node -e "
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createAdmin() {
  try {
    // Check if admin exists
    const existingAdmin = await prisma.user.findFirst({
      where: { role: 'ADMIN' }
    });
    
    if (existingAdmin) {
      // Update existing admin password
      const hashedPassword = await bcrypt.hash('${ADMIN_PASSWORD}', 12);
      await prisma.user.update({
        where: { id: existingAdmin.id },
        data: { 
          email: '${ADMIN_EMAIL}',
          password: hashedPassword 
        }
      });
      console.log('Admin user updated: ${ADMIN_EMAIL}');
    } else {
      // Create new admin
      const hashedPassword = await bcrypt.hash('${ADMIN_PASSWORD}', 12);
      await prisma.user.create({
        data: {
          email: '${ADMIN_EMAIL}',
          password: hashedPassword,
          role: 'ADMIN'
        }
      });
      console.log('Admin user created: ${ADMIN_EMAIL}');
    }
    
    await prisma.\$disconnect();
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

createAdmin();
"
    
    if [ $? -eq 0 ]; then
        log_success "Admin user configured successfully"
    else
        log_error "Failed to create admin user"
        exit 1
    fi
}

build_frontend() {
    log_info "Building frontend application..."
    
    # Check if Node.js is available
    if command -v npm &> /dev/null; then
        cd "$SCRIPT_DIR/frontend"
        npm install
        npm run build
        cd "$SCRIPT_DIR"
        log_success "Frontend built successfully"
    else
        log_warning "Node.js not found. Frontend will be built inside Docker container."
        DEPLOY_FRONTEND=true
    fi
}

deploy_services() {
    log_info ""
    log_info "=========================================="
    log_info "Deploying Services"
    log_info "=========================================="
    
    # Stop any existing containers
    log_info "Stopping existing containers..."
    docker-compose down 2>/dev/null || true
    
    # Build and start all services
    log_info "Building and starting services..."
    docker-compose up -d --build
    
    # Wait for services to be ready
    log_info "Waiting for services to start..."
    sleep 15
    
    # Check service status
    docker-compose ps
    
    log_success "All services deployed"
}

print_summary() {
    log_info ""
    log_info "=========================================="
    log_info "Deployment Complete!"
    log_info "=========================================="
    log_info ""
    log_info "Access URLs:"
    
    if [ "$USE_SSL" = true ] && [ -n "$DOMAIN" ]; then
        log_info "  - Application: https://$FULL_DOMAIN"
        log_info "  - phpMyAdmin: https://$FULL_DOMAIN:8082 (configure nginx for access)"
    else
        log_info "  - Application: http://$(hostname -I | awk '{print $1}'):8080"
        log_info "  - API: http://$(hostname -I | awk '{print $1}'):3001"
        log_info "  - phpMyAdmin: http://$(hostname -I | awk '{print $1}'):8082"
    fi
    
    log_info ""
    log_info "Admin Login Credentials:"
    log_info "  - Email: $ADMIN_EMAIL"
    log_info "  - Password: $ADMIN_PASSWORD"
    log_info ""
    log_warning "IMPORTANT: Save these credentials in a secure location!"
    log_info ""
    log_info "Useful Commands:"
    log_info "  - View logs: docker-compose logs -f"
    log_info "  - Stop services: docker-compose down"
    log_info "  - Restart services: docker-compose restart"
    log_info "  - Rebuild: docker-compose up -d --build"
    log_info ""
    
    if [ "$USE_SSL" = true ] && [ -n "$DOMAIN" ]; then
        log_info "SSL certificate will auto-renew. Next renewal check: $(certbot certificates | grep -A1 "Certificate Name" | tail -1 | awk '{print $4}')"
    fi
}

################################################################################
# Main Execution
################################################################################

main() {
    log_info ""
    log_info "=========================================="
    log_info "FotoYayuk Deployment"
    log_info "=========================================="
    log_info ""
    
    # Check if running as root
    check_root
    
    # Step 1: Install Docker
    log_info "Step 1/9: Installing Docker..."
    install_docker
    
    # Step 2: Install Certbot
    log_info "Step 2/9: Installing Certbot..."
    install_certbot
    
    # Step 3: Configure domain
    log_info "Step 3/9: Configuring domain..."
    configure_domain
    
    # Step 4: Create admin user
    log_info "Step 4/9: Creating admin user..."
    create_admin_user
    
    # Step 5: Update environment file
    log_info "Step 5/9: Updating environment configuration..."
    update_env_file
    
    # Step 6: Update Nginx configuration
    log_info "Step 6/9: Updating Nginx configuration..."
    update_nginx_config
    
    # Step 7: Build frontend
    log_info "Step 7/9: Building frontend..."
    build_frontend
    
    # Step 8: Deploy services
    log_info "Step 8/9: Deploying services..."
    deploy_services
    
    # Step 9: Create admin in database
    log_info "Step 9/9: Creating admin user in database..."
    create_admin_in_database
    
    # Setup SSL if configured
    if [ "$USE_SSL" = true ] && [ -n "$DOMAIN" ]; then
        log_info "Setting up SSL certificate..."
        setup_ssl_certificate
    fi
    
    # Print summary
    print_summary
    
    log_success ""
    log_success "Deployment completed successfully!"
    log_success ""
}

# Run main function
main "$@"
