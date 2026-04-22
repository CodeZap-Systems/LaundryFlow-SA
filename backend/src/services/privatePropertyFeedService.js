"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrivatePropertyFeedService = void 0;
// Service to fetch and parse PrivateProperty XML/JSON feed
const axios_1 = __importDefault(require("axios"));
const xml2js_1 = __importDefault(require("xml2js"));
class PrivatePropertyFeedService {
    static async fetchAndParseFeed(feedUrl) {
        const res = await axios_1.default.get(feedUrl, { responseType: 'text' });
        if (feedUrl.endsWith('.xml')) {
            const parsed = await xml2js_1.default.parseStringPromise(res.data, { explicitArray: false });
            return parsed;
        }
        else {
            return res.data;
        }
    }
}
exports.PrivatePropertyFeedService = PrivatePropertyFeedService;
//# sourceMappingURL=privatePropertyFeedService.js.map