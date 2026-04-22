"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.importPrivatePropertyFeed = importPrivatePropertyFeed;
// Controller to trigger PrivateProperty feed import
const express_1 = require("express");
const privatePropertyFeedService_1 = require("../services/privatePropertyFeedService");
const privatePropertyFeedMapping_1 = require("../services/privatePropertyFeedMapping");
async function importPrivatePropertyFeed(req, res) {
    const feedUrl = req.body.feedUrl || process.env.PRIVATEPROPERTY_FEED_URL;
    if (!feedUrl)
        return res.status(400).json({ error: "Feed URL required" });
    try {
        const data = await privatePropertyFeedService_1.PrivatePropertyFeedService.fetchAndParseFeed(feedUrl);
        let items = [];
        if (Array.isArray(data)) {
            items = data;
        }
        else if (data?.properties?.property) {
            items = Array.isArray(data.properties.property) ? data.properties.property : [data.properties.property];
        }
        else if (data?.property) {
            items = Array.isArray(data.property) ? data.property : [data.property];
        }
        else {
            items = [data];
        }
        let upserted = 0;
        for (const item of items) {
            try {
                await (0, privatePropertyFeedMapping_1.upsertPropertyFromFeed)(item);
                upserted++;
            }
            catch (err) {
                // Log and skip bad items
                console.error('[PrivatePropertyFeed] Upsert error:', err);
            }
        }
        res.json({ success: true, count: upserted });
    }
    catch (e) {
        res.status(500).json({ error: e.message });
    }
}
//# sourceMappingURL=privatePropertyController.js.map