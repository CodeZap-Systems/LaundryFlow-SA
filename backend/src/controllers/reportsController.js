const reportsService = require('../services/reportsService');

/**
 * GET /api/reports/daily?date=YYYY-MM-DD
 * Get daily report for a specific date
 */
exports.getDailyReport = async (req, res) => {
  try {
    const { date } = req.query;

    if (!date || !date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return res.status(400).json({
        error: 'Invalid date format. Use YYYY-MM-DD',
      });
    }

    const report = await reportsService.getDailyReport(date);

    res.json({
      data: report,
    });
  } catch (error) {
    console.error('Error fetching daily report:', error);
    res.status(500).json({
      error: 'Failed to generate daily report',
      message: error.message,
    });
  }
};

/**
 * GET /api/reports/daily/csv?date=YYYY-MM-DD
 * Get daily report as CSV
 */
exports.getDailyReportCSV = async (req, res) => {
  try {
    const { date } = req.query;

    if (!date || !date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return res.status(400).json({
        error: 'Invalid date format. Use YYYY-MM-DD',
      });
    }

    const csv = await reportsService.generateDailyCSV(date);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="LaundryFlow_Daily_Report_${date}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Error generating daily CSV:', error);
    res.status(500).json({
      error: 'Failed to generate daily report CSV',
      message: error.message,
    });
  }
};

/**
 * GET /api/reports/weekly?start=YYYY-MM-DD
 * Get weekly report starting from specified Monday
 */
exports.getWeeklyReport = async (req, res) => {
  try {
    const { start } = req.query;

    if (!start || !start.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return res.status(400).json({
        error: 'Invalid date format. Use YYYY-MM-DD',
      });
    }

    const report = await reportsService.getWeeklyReport(start);

    res.json({
      data: report,
    });
  } catch (error) {
    console.error('Error fetching weekly report:', error);
    res.status(500).json({
      error: 'Failed to generate weekly report',
      message: error.message,
    });
  }
};

/**
 * GET /api/reports/monthly?year=YYYY&month=MM
 * Get monthly report for specified year and month
 */
exports.getMonthlyReport = async (req, res) => {
  try {
    let { year, month } = req.query;

    year = parseInt(year);
    month = parseInt(month);

    if (!year || !month || month < 1 || month > 12) {
      return res.status(400).json({
        error: 'Invalid year or month. Month must be 1-12',
      });
    }

    const report = await reportsService.getMonthlyReport(year, month);

    res.json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error('Error fetching monthly report:', error);
    res.status(500).json({
      error: 'Failed to generate monthly report',
      message: error.message,
    });
  }
};

/**
 * GET /api/reports/monthly/csv?year=YYYY&month=MM
 * Get monthly report as CSV
 */
exports.getMonthlyReportCSV = async (req, res) => {
  try {
    let { year, month } = req.query;

    year = parseInt(year);
    month = parseInt(month);

    if (!year || !month || month < 1 || month > 12) {
      return res.status(400).json({
        error: 'Invalid year or month. Month must be 1-12',
      });
    }

    const csv = await reportsService.generateMonthlyCSV(year, month);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="LaundryFlow_Monthly_Report_${year}-${month.toString().padStart(2, '0')}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Error generating monthly CSV:', error);
    res.status(500).json({
      error: 'Failed to generate monthly report CSV',
      message: error.message,
    });
  }
};

/**
 * GET /api/reports/sage-export?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Get Sage accounting software export (CSV format)
 */
exports.getSageExport = async (req, res) => {
  try {
    const { from, to } = req.query;

    if (!from || !from.match(/^\d{4}-\d{2}-\d{2}$/) ||
        !to || !to.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return res.status(400).json({
        error: 'Invalid date format. Use YYYY-MM-DD for both from and to',
      });
    }

    if (from > to) {
      return res.status(400).json({
        error: 'Invalid date range. "from" date must be before "to" date',
      });
    }

    const csv = await reportsService.generateSageExportCSV(from, to);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="LaundryFlow_Sage_Export_${from}_to_${to}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Error generating Sage export:', error);
    res.status(500).json({
      error: 'Failed to generate Sage export',
      message: error.message,
    });
  }
};

module.exports = exports;
