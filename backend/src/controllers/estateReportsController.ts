import { Request, Response } from "express";
// @ts-ignore
import * as estateReportsService from "../services/estateReportsService.js";

/**
 * Estate Flow Reports Controller
 */

export async function getDailyReport(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { date } = req.query;
    const reportDate = date ? new Date(date as string) : new Date();
    const report = await estateReportsService.getDailyReport(reportDate);
    res.json({
      success: true,
      message: "Daily estate report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating daily estate report:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to generate daily report",
      error: error.message,
    });
  }
}

export async function getLeadFunnel(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { startDate, endDate } = req.query;
    const report = await estateReportsService.getLeadFunnelReport(
      startDate
        ? new Date(startDate as string)
        : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      endDate ? new Date(endDate as string) : new Date(),
    );
    res.json({
      success: true,
      message: "Lead funnel report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating lead funnel report:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to generate funnel report",
      error: error.message,
    });
  }
}

export async function getPropertyPortfolio(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { agentId } = req.query;
    const report = await estateReportsService.getPropertyPortfolioReport(
      agentId as string,
    );
    res.json({
      success: true,
      message: "Property portfolio report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating portfolio report:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to generate portfolio report",
      error: error.message,
    });
  }
}

export async function getAgentPerformance(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { agentId, startDate, endDate } = req.query;
    const report = await estateReportsService.getAgentPerformanceReport(
      agentId as string,
      startDate
        ? new Date(startDate as string)
        : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      endDate ? new Date(endDate as string) : new Date(),
    );
    res.json({
      success: true,
      message: "Agent performance report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating agent performance report:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to generate performance report",
      error: error.message,
    });
  }
}
