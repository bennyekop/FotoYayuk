/**
 * Statistics Controller
 * Admin-only server monitoring and statistics
 */
const os = require('os');
const fs = require('fs').promises;
const path = require('path');
const prisma = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const apiUsageService = require('../services/apiUsage.service');

// Cache for network stats
let prevNetworkStats = null;
let prevTime = Date.now();

/**
 * Get CPU usage
 */
const getCPUUsage = () => {
  const cpus = os.cpus();
  let totalIdle = 0;
  let totalTick = 0;

  cpus.forEach(cpu => {
    totalIdle += cpu.times.idle;
    totalTick += cpu.times.idle + cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.irq;
  });

  const idle = totalIdle / cpus.length;
  const tick = totalTick / cpus.length;

  return 100 - Math.round((idle / tick) * 100);
};

/**
 * Get memory usage
 */
const getMemoryUsage = () => {
  const total = os.totalmem();
  const free = os.freemem();
  const used = total - free;

  return {
    total,
    free,
    used,
    percentage: Math.round((used / total) * 100),
  };
};

/**
 * Get disk usage
 */
const getDiskUsage = async () => {
  const stats = await fs.statfs('/');
  const total = stats.bsize * stats.blocks;
  const free = stats.bsize * stats.bfree;
  const used = total - free;

  return {
    total,
    free,
    used,
    percentage: Math.round((used / total) * 100),
  };
};

/**
 * Get network stats
 */
const getNetworkStats = async () => {
  try {
    const netData = await fs.readFile('/proc/net/dev', 'utf8');
    const lines = netData.split('\n').filter(line => line.includes(':'));
    
    let totalRx = 0;
    let totalTx = 0;

    lines.forEach(line => {
      const parts = line.split(':');
      if (parts[0].trim() !== 'lo' && parts[1]) {
        const values = parts[1].trim().split(/\s+/);
        totalRx += parseInt(values[0], 10);
        totalTx += parseInt(values[8], 10);
      }
    });

    const currentTime = Date.now();
    const timeDiff = (currentTime - prevTime) / 1000;

    let rxPerSec = 0;
    let txPerSec = 0;

    if (prevNetworkStats) {
      rxPerSec = Math.round((totalRx - prevNetworkStats.rx) / timeDiff);
      txPerSec = Math.round((totalTx - prevNetworkStats.tx) / timeDiff);
    }

    prevNetworkStats = { rx: totalRx, tx: totalTx };
    prevTime = currentTime;

    return {
      totalRx,
      totalTx,
      rxPerSec,
      txPerSec,
    };
  } catch (error) {
    return {
      totalRx: 0,
      totalTx: 0,
      rxPerSec: 0,
      txPerSec: 0,
    };
  }
};

/**
 * Get database statistics
 */
const getDatabaseStats = async () => {
  const [userCount, eventCount, photoCount] = await Promise.all([
    prisma.user.count(),
    prisma.event.count(),
    prisma.photo.count(),
  ]);

  const processedPhotos = await prisma.photo.count({
    where: { status: 'PROCESSED' },
  });

  const pendingPhotos = await prisma.photo.count({
    where: { status: 'PENDING' },
  });

  return {
    users: userCount,
    events: eventCount,
    photos: photoCount,
    processedPhotos,
    pendingPhotos,
  };
};

/**
 * Get API health status
 */
const getAPIHealth = async () => {
  const startTime = Date.now();

  // Check database connection
  let dbHealthy = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbHealthy = true;
  } catch (error) {
    dbHealthy = false;
  }

  // Check Redis connection (via environment)
  let redisHealthy = false;
  try {
    const net = require('net');
    redisHealthy = await new Promise((resolve) => {
      const socket = net.createConnection(
        parseInt(process.env.REDIS_PORT) || 6379,
        process.env.REDIS_HOST || 'redis',
        () => {
          socket.end();
          resolve(true);
        }
      );
      socket.on('error', () => resolve(false));
      socket.setTimeout(1000);
    });
  } catch (error) {
    redisHealthy = false;
  }

  const responseTime = Date.now() - startTime;

  return {
    database: dbHealthy,
    redis: redisHealthy,
    responseTime,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  };
};

/**
 * Get process information
 */
const getProcessInfo = () => {
  const memUsage = process.memoryUsage();
  
  return {
    pid: process.pid,
    uptime: process.uptime(),
    memoryUsage: {
      rss: memUsage.rss,
      heapUsed: memUsage.heapUsed,
      heapTotal: memUsage.heapTotal,
      external: memUsage.external,
    },
    nodeVersion: process.version,
    platform: process.platform,
  };
};

/**
 * Get all statistics
 * GET /api/statistics
 */
const getStatistics = asyncHandler(async (req, res) => {
  const [cpu, memory, disk, network, dbStats, apiHealth, processInfo] = await Promise.all([
    getCPUUsage(),
    getMemoryUsage(),
    getDiskUsage(),
    getNetworkStats(),
    getDatabaseStats(),
    getAPIHealth(),
    getProcessInfo(),
  ]);

  res.json({
    success: true,
    data: {
      server: {
        cpu,
        memory,
        disk,
        network,
        hostname: os.hostname(),
        platform: os.platform(),
        arch: os.arch(),
        cpus: os.cpus().length,
      },
      database: dbStats,
      api: apiHealth,
      process: processInfo,
    },
  });
});

/**
 * Get quick stats summary
 * GET /api/statistics/summary
 */
const getStatisticsSummary = asyncHandler(async (req, res) => {
  const [dbStats, cpu, memory] = await Promise.all([
    getDatabaseStats(),
    getCPUUsage(),
    getMemoryUsage(),
  ]);

  res.json({
    success: true,
    data: {
      cpu,
      memory: memory.percentage,
      users: dbStats.users,
      events: dbStats.events,
      photos: dbStats.photos,
    },
  });
});

/**
 * Get API usage statistics
 * GET /api/statistics/api-usage
 */
const getApiUsageStats = asyncHandler(async (req, res) => {
  const { eventId, startDate, endDate } = req.query;
  
  const start = startDate ? new Date(startDate) : new Date(Date.now() - 30*24*60*60*1000);
  const end = endDate ? new Date(endDate) : new Date();
  
  const stats = await apiUsageService.getUsageStats(eventId, start, end);
  
  res.json({
    success: true,
    data: { stats }
  });
});

/**
 * Get daily API usage
 * GET /api/statistics/api-usage/daily
 */
const getDailyUsage = asyncHandler(async (req, res) => {
  const { eventId, days = 30 } = req.query;
  
  const dailyUsage = await apiUsageService.getDailyUsage(eventId, parseInt(days));
  
  res.json({
    success: true,
    data: { dailyUsage }
  });
});

/**
 * Get cost estimate
 * GET /api/statistics/api-usage/cost
 */
const getCostEstimate = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  
  const start = startDate ? new Date(startDate) : new Date(Date.now() - 30*24*60*60*1000);
  const end = endDate ? new Date(endDate) : new Date();
  
  const costEstimate = await apiUsageService.getCostEstimate(start, end);
  
  res.json({
    success: true,
    data: { costEstimate }
  });
});

module.exports = {
  getStatistics,
  getStatisticsSummary,
  getApiUsageStats,
  getDailyUsage,
  getCostEstimate,
};
