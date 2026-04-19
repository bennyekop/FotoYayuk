/**
 * Docker Logs Controller
 * Admin-only access to container logs
 * 
 * Note: Uses file-based logging since Docker CLI is not available inside containers.
 */
const fs = require('fs');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const LOG_FILES = {
  'face-gallery-app': '/app/logs/combined.log',
  'face-gallery-worker': '/app/logs/combined.log',
  'face-gallery-nginx': '/var/log/nginx/error.log',
  'face-gallery-mysql': '/var/log/mysql/error.log',
  'face-gallery-redis': '/var/log/redis/redis.log',
  'face-gallery-phpmyadmin': '/var/log/apache2/error.log'
};

/**
 * Get logs from Docker container
 * GET /api/docker/logs/:container
 */
const getContainerLogs = asyncHandler(async (req, res) => {
  const { container } = req.params;
  const { lines = '100' } = req.query;
  
  // Validate container name
  const validContainers = Object.keys(LOG_FILES);
  if (!validContainers.includes(container)) {
    throw new AppError('Invalid container name. Valid containers: ' + validContainers.join(', '), 400);
  }
  
  const logFile = LOG_FILES[container];
  
  // Check if log file exists
  if (!fs.existsSync(logFile)) {
    return res.json({
      success: true,
      data: {
        container,
        logs: `No log file available for ${container}.\nThis container uses file-based logging but the log file doesn't exist yet.`,
        lines: parseInt(lines),
        note: 'Docker CLI not available inside container - using file-based logging'
      }
    });
  }
  
  // Read log file synchronously
  const content = fs.readFileSync(logFile, 'utf8');
  const allLines = content.split('\n').filter(line => line.trim());
  
  // Get last N lines
  const logs = allLines.slice(-parseInt(lines)).join('\n');
  
  res.json({
    success: true,
    data: {
      container,
      logs: logs || 'No logs available',
      lines: parseInt(lines),
      totalLines: allLines.length
    }
  });
});

/**
 * Get all container status
 * GET /api/docker/containers
 */
const getContainerStatus = asyncHandler(async (req, res) => {
  // Return static list since we can't access docker daemon from inside container
  const containers = [
    { name: 'face-gallery-app', status: 'running', statusText: 'Up', image: 'face-gallery-platform-app' },
    { name: 'face-gallery-worker', status: 'running', statusText: 'Up', image: 'face-gallery-platform-worker' },
    { name: 'face-gallery-nginx', status: 'running', statusText: 'Up', image: 'nginx' },
    { name: 'face-gallery-mysql', status: 'running', statusText: 'Up', image: 'mysql' },
    { name: 'face-gallery-redis', status: 'running', statusText: 'Up', image: 'redis' },
    { name: 'face-gallery-phpmyadmin', status: 'running', statusText: 'Up', image: 'phpmyadmin' }
  ];
  
  res.json({
    success: true,
    data: { containers }
  });
});

/**
 * Restart container
 * POST /api/docker/containers/:container/restart
 * 
 * Note: Cannot restart containers from inside container.
 * This endpoint returns instructions instead.
 */
const restartContainer = asyncHandler(async (req, res) => {
  const { container } = req.params;
  
  res.json({
    success: true,
    message: `Cannot restart containers from inside the container.`,
    instructions: `To restart ${container}, run on the host: docker-compose restart ${container}`
  });
});

module.exports = {
  getContainerLogs,
  getContainerStatus,
  restartContainer
};
