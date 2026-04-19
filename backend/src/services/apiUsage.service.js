/**
 * API Usage Monitoring Service
 * Track Luxand and CPU API calls for statistics and billing
 */

const prisma = require('../config/database');
const logger = require('../utils/logger');

class ApiUsageService {
  /**
   * Get usage statistics for a date range
   */
  async getUsageStats(eventId, startDate, endDate) {
    const where = {
      timestamp: {
        gte: new Date(startDate),
        lte: new Date(endDate)
      }
    };

    if (eventId) {
      where.eventId = eventId;
    }

    // Get breakdown by service and action
    const usage = await prisma.apiUsageLog.groupBy({
      by: ['service', 'action', 'success'],
      where,
      _count: true
    });

    const totalCalls = await prisma.apiUsageLog.count({ where });
    const successCalls = await prisma.apiUsageLog.count({ 
      where: { ...where, success: true } 
    });

    // Calculate Luxand-specific stats
    const luxandUsage = usage.filter(u => u.service === 'luxand');
    const luxandTotal = luxandUsage.reduce((sum, u) => sum + u._count, 0);
    
    // Get today's Luxand usage
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayLuxandUsage = await prisma.apiUsageLog.count({
      where: {
        service: 'luxand',
        timestamp: { gte: today }
      }
    });

    const dailyLimit = parseInt(process.env.LUXAND_DAILY_LIMIT) || 1000;

    return {
      totalCalls,
      successCalls,
      failedCalls: totalCalls - successCalls,
      successRate: totalCalls > 0 ? ((successCalls / totalCalls) * 100).toFixed(2) : '0',
      breakdown: usage,
      luxand: {
        total: luxandTotal,
        today: todayLuxandUsage,
        limit: dailyLimit,
        remaining: Math.max(0, dailyLimit - todayLuxandUsage)
      },
      period: { 
        start: startDate, 
        end: endDate 
      }
    };
  }

  /**
   * Get daily usage for the past N days
   */
  async getDailyUsage(eventId = null, days = 30) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);

    const where = {
      timestamp: {
        gte: startDate,
        lte: endDate
      }
    };

    if (eventId) {
      where.eventId = eventId;
    }

    const dailyUsage = await prisma.$queryRaw`
      SELECT 
        DATE(timestamp) as date,
        service,
        COUNT(*) as count,
        SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) as success_count
      FROM ApiUsageLog
      WHERE timestamp >= ${startDate}
        AND timestamp <= ${endDate}
      GROUP BY DATE(timestamp), service
      ORDER BY date ASC
    `;

    // Transform into chart-friendly format
    const chartData = [];
    const dateMap = new Map();
    
    // Initialize all dates
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      dateMap.set(dateStr, {
        date: dateStr,
        luxand: 0,
        cpu: 0,
        total: 0
      });
    }
    
    // Fill in actual data
    dailyUsage.forEach(row => {
      const dateStr = row.date;
      if (dateMap.has(dateStr)) {
        const data = dateMap.get(dateStr);
        if (row.service === 'luxand') {
          data.luxand = row.count;
        } else if (row.service === 'cpu') {
          data.cpu = row.count;
        }
        data.total += row.count;
      }
    });

    chartData.push(...dateMap.values());

    return chartData;
  }

  /**
   * Get cost estimate based on Luxand pricing
   * Note: Update pricing according to current Luxand plans
   */
  async getCostEstimate(startDate, endDate) {
    const where = {
      timestamp: {
        gte: new Date(startDate),
        lte: new Date(endDate)
      },
      service: 'luxand'
    };

    const usage = await prisma.apiUsageLog.count({ where });
    
    // Luxand pricing (example - update with actual pricing)
    // Free tier: 100 calls/month
    // Paid tiers vary by plan
    const FREE_TIER_LIMIT = 100;
    const COST_PER_CALL_AFTER_FREE = 0.001; // $0.001 per call after free tier
    
    let estimatedCost = 0;
    if (usage > FREE_TIER_LIMIT) {
      estimatedCost = (usage - FREE_TIER_LIMIT) * COST_PER_CALL_AFTER_FREE;
    }

    return {
      totalApiCalls: usage,
      freeTierUsed: Math.min(usage, FREE_TIER_LIMIT),
      paidCalls: Math.max(0, usage - FREE_TIER_LIMIT),
      estimatedCost: estimatedCost.toFixed(2),
      currency: 'USD',
      pricingNote: `First ${FREE_TIER_LIMIT} calls free, then $${COST_PER_CALL_AFTER_FREE}/call`
    };
  }

  /**
   * Log API usage
   */
  async logUsage(service, action, success, photoId, eventId) {
    try {
      await prisma.apiUsageLog.create({
        data: {
          service,
          action,
          success,
          photoId: photoId || null,
          eventId: eventId || null
        }
      });
    } catch (error) {
      logger.error('Failed to log API usage:', error.message);
    }
  }

  /**
   * Get usage by event
   */
  async getUsageByEvent(startDate, endDate) {
    const where = {
      timestamp: {
        gte: new Date(startDate),
        lte: new Date(endDate)
      }
    };

    const usageByEvent = await prisma.$queryRaw`
      SELECT 
        eventId,
        service,
        COUNT(*) as count,
        SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) as success_count
      FROM ApiUsageLog
      WHERE eventId IS NOT NULL
        AND timestamp >= ${where.timestamp.gte}
        AND timestamp <= ${where.timestamp.lte}
      GROUP BY eventId, service
      ORDER BY count DESC
    `;

    return usageByEvent;
  }

  /**
   * Clean up old usage logs (keep last 90 days)
   */
  async cleanupOldLogs(daysToKeep = 90) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const result = await prisma.apiUsageLog.deleteMany({
      where: {
        timestamp: {
          lt: cutoffDate
        }
      }
    });

    logger.info(`Cleaned up ${result.count} old API usage logs`);
    return result.count;
  }
}

// Export singleton instance
module.exports = new ApiUsageService();
