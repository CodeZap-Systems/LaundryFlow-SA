import { Request, Response } from "express";
import * as serviceReportsService from "../services/serviceReportsService";

/**
 * Service Flow Reports Controller
 */

export async function getDailyReport(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { date } = req.query;
    const reportDate = date ? new Date(date as string) : new Date();
    const report = await serviceReportsService.getDailyReport(reportDate);
    res.json({
      success: true,
      message: "Daily service report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating daily service report:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to generate daily report",
      error: error.message,
    });
  }
}

export async function getWeeklyReport(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { startDate } = req.query;
    const weekStart = startDate ? new Date(startDate as string) : new Date();
    const report = await serviceReportsService.getWeeklyReport(weekStart);
    res.json({
      success: true,
      message: "Weekly service report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating weekly service report:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to generate weekly report",
      error: error.message,
    });
  }
}

export async function getProviderPerformance(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { providerId, startDate, endDate } = req.query;
    const report = await serviceReportsService.getProviderPerformanceReport(
      providerId as string,
      startDate
        ? new Date(startDate as string)
        : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      endDate ? new Date(endDate as string) : new Date(),
    );
    res.json({
      success: true,
      message: "Provider performance report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error(
      "Error generating provider performance report:",
      error.message,
    );
    res.status(500).json({
      success: false,
      message: "Failed to generate performance report",
      error: error.message,
    });
  }
}

export async function getCategoryPerformance(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { startDate, endDate } = req.query;
    const report = await serviceReportsService.getCategoryPerformanceReport(
      startDate
        ? new Date(startDate as string)
        : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      endDate ? new Date(endDate as string) : new Date(),
    );
    res.json({
      success: true,
      message: "Category performance report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error(
      "Error generating category performance report:",
      error.message,
    );
    res.status(500).json({
      success: false,
      message: "Failed to generate category report",
      error: error.message,
    });
  }
}
