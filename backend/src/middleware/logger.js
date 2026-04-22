const fs = require("fs");
const path = require("path");

const logFile = path.join(__dirname, "../../logs/api.log");

function logToFile(message) {
  fs.appendFile(logFile, message + "\n", (err) => {
    if (err) console.error("Failed to write log:", err);
  });
}

function requestLogger(req, res, next) {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    const log = `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`;
    logToFile(log);
  });
  next();
}

function errorLogger(err, req, res, next) {
  const log = `[${new Date().toISOString()}] ERROR ${req.method} ${req.originalUrl} ${err.status || 500} ${err.message}`;
  logToFile(log);
  next(err);
}

module.exports = { requestLogger, errorLogger };
