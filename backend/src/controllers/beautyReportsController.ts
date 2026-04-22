import { Request, Response } from "express";
import * as beautyReportsService from "../services/beautyReportsService";

export const getDailyReport = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { date } = req.query;
    const reportDate = date ? new Date(date as string) : new Date();
    const report = await beautyReportsService.getDailyReport(reportDate);
    res.json({
      success: true,
      message: "Daily beauty report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating daily beauty report:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to generate daily report",
      error: error.message,
    });
  }
};

export const getWeeklyReport = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { startDate } = req.query;
    const weekStart = startDate ? new Date(startDate as string) : new Date();
    const report = await beautyReportsService.getWeeklyReport(weekStart);
    res.json({
      success: true,
      message: "Weekly beauty report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating weekly beauty report:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to generate weekly report",
      error: error.message,
    });
  }
};

export const getStylistPerformance = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { stylistId, startDate, endDate } = req.query;
    const report = await beautyReportsService.getStylistPerformanceReport(
      stylistId as string,
      startDate
        ? new Date(startDate as string)
        : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      endDate ? new Date(endDate as string) : new Date(),
    );
    res.json({
      success: true,
      message: "Stylist performance report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error(
      "Error generating stylist performance report:",
      error.message,
    );
    res.status(500).json({
      success: false,
      message: "Failed to generate performance report",
      error: error.message,
    });
  }
};

export const getServicePerformance = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { startDate, endDate } = req.query;
    const report = await beautyReportsService.getServicePerformanceReport(
      startDate
        ? new Date(startDate as string)
        : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      endDate ? new Date(endDate as string) : new Date(),
    );
    res.json({
      success: true,
      message: "Service performance report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error(
      "Error generating service performance report:",
      error.message,
    );
    res.status(500).json({
      success: false,
      message: "Failed to generate service report",
      error: error.message,
    });
  }
};
exports.getDailyReport = async function (
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { date } = req.query;
    const reportDate = date ? new Date(date as string) : new Date();
    const report = await beautyReportsService.getDailyReport(reportDate);
    res.json({
      success: true,
      message: "Daily beauty report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating daily beauty report:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to generate daily report",
      error: error.message,
    });
  }
};

exports.getWeeklyReport = async function (
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { startDate } = req.query;
    const weekStart = startDate ? new Date(startDate as string) : new Date();
    const report = await beautyReportsService.getWeeklyReport(weekStart);
    res.json({
      success: true,
      message: "Weekly beauty report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating weekly beauty report:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to generate weekly report",
      error: error.message,
    });
  }
};

exports.getStylistPerformance = async function (
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { stylistId, startDate, endDate } = req.query;
    const report = await beautyReportsService.getStylistPerformanceReport(
      stylistId as string,
      startDate
        ? new Date(startDate as string)
        : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      endDate ? new Date(endDate as string) : new Date(),
    );
    res.json({
      success: true,
      message: "Stylist performance report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error(
      "Error generating stylist performance report:",
      error.message,
    );
    res.status(500).json({
      success: false,
      message: "Failed to generate performance report",
      error: error.message,
    });
  }
};

exports.getServicePerformance = async function (
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { startDate, endDate } = req.query;
    const report = await beautyReportsService.getServicePerformanceReport(
      startDate
        ? new Date(startDate as string)
        : new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      endDate ? new Date(endDate as string) : new Date(),
    );
    res.json({
      success: true,
      message: "Service performance report retrieved",
      data: report,
    });
  } catch (error: any) {
    console.error(
      "Error generating service performance report:",
      error.message,
    );
    res.status(500).json({
      success: false,
      message: "Failed to generate service report",
      error: error.message,
    });
  }
};
