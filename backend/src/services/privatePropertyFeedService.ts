// Service to fetch and parse PrivateProperty XML/JSON feed
import axios from 'axios';
import xml2js from 'xml2js';

export class PrivatePropertyFeedService {
  static async fetchAndParseFeed(feedUrl: string) {
    const res = await axios.get(feedUrl, { responseType: 'text' });
    if (feedUrl.endsWith('.xml')) {
      const parsed = await xml2js.parseStringPromise(res.data, { explicitArray: false });
      return parsed;
    } else {
      return res.data;
    }
  }

  // Map and upsert logic would go here
}
