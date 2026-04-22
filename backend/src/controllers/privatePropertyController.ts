// Controller to trigger PrivateProperty feed import
import { Request, Response } from "express";

import { PrivatePropertyFeedService } from "../services/privatePropertyFeedService";
import { upsertPropertyFromFeed } from "../services/privatePropertyFeedMapping";

export async function importPrivatePropertyFeed(req: Request, res: Response) {
  const feedUrl = req.body.feedUrl || process.env.PRIVATEPROPERTY_FEED_URL;
  if (!feedUrl) {
    return res.status(400).json({ error: "Feed URL required" });
  }

  try {
    const data = await PrivatePropertyFeedService.fetchAndParseFeed(feedUrl);
    let items: any[] = [];
    if (Array.isArray(data)) {
      items = data;
    } else if (data?.properties?.property) {
      items = Array.isArray(data.properties.property)
        ? data.properties.property
        : [data.properties.property];
    } else if (data?.property) {
      items = Array.isArray(data.property) ? data.property : [data.property];
    } else {
      items = [data];
    }
    let upserted = 0;
    for (const item of items) {
      try {
        await upsertPropertyFromFeed(item);
        upserted++;
      } catch (err) {
        console.error("[PrivatePropertyFeed] Upsert error:", err);
      }
    }
    return res.json({ success: true, count: upserted });
  } catch (e) {
    return res.status(500).json({
      error: e instanceof Error ? e.message : "Failed to import feed",
    });
  }
}
