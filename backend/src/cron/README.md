# Cron Jobs

This folder contains scheduled scripts for backend automation.

## beautyReminders.ts
- Sends SMS reminders for upcoming BeautyFlow appointments (1 hour before).
- Run manually or schedule with a task runner (e.g., node-cron, PM2, OS scheduler).

## Usage

```
cd backend
node dist/cron/beautyReminders.js
```

Or add to your scheduler (e.g., crontab, Windows Task Scheduler).
