import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import YahooFinance from 'yahoo-finance2';

const yahooFinance = new YahooFinance();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Get Stock Info
  app.get("/api/stock/:ticker", async (req, res) => {
    const { ticker } = req.params;
    console.log(`[API] Fetching stock info for: ${ticker}`);
    try {
      // Validate ticker format
      if (!ticker || ticker.length > 10) {
        console.warn(`[API] Invalid ticker format: ${ticker}`);
        return res.status(400).json({ error: "Invalid ticker format" });
      }

      const quote: any = await yahooFinance.quote(ticker);
      console.log(`[API] Successfully fetched quote for: ${ticker}`);
      
      if (!quote || !quote.regularMarketPrice) {
        console.warn(`[API] Stock not found or delisted: ${ticker}`);
        return res.status(404).json({ error: `Stock not found or delisted: ${ticker}` });
      }

      // Format response to match the previous structure
      res.json({
        ticker: quote.symbol,
        price: quote.regularMarketPrice,
        change: quote.regularMarketChange || 0,
        changePercent: quote.regularMarketChangePercent || 0,
        volume: quote.regularMarketVolume || 0,
        summary: `${quote.shortName || quote.longName || ticker} (${quote.fullExchangeName || 'Market'}). 최근 거래가: $${quote.regularMarketPrice}.`,
        timestamp: Date.now(),
        // Additional data for technical analysis
        high: quote.regularMarketDayHigh || quote.regularMarketPrice,
        low: quote.regularMarketDayLow || quote.regularMarketPrice,
        open: quote.regularMarketOpen || quote.regularMarketPrice,
        prevClose: quote.regularMarketPreviousClose || quote.regularMarketPrice
      });
    } catch (error: any) {
      console.error(`Error fetching stock ${ticker}:`, error);
      
      // Handle specific yahoo-finance2 errors
      if (error.name === 'YahooFinanceError' || error.message?.includes('Not Found')) {
        return res.status(404).json({ error: `종목을 찾을 수 없습니다: ${ticker}` });
      }
      
      res.status(500).json({ error: `데이터를 가져오는 중 오류가 발생했습니다: ${error.message}` });
    }
  });

  // API Route: Get Historical Data (for technical analysis)
  app.get("/api/stock/:ticker/history", async (req, res) => {
    const { ticker } = req.params;
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - 30); // Last 30 days

      const queryOptions = { period1: startDate, period2: endDate };
      const history = await yahooFinance.historical(ticker, queryOptions);
      
      res.json(history);
    } catch (error: any) {
      console.error(`Error fetching history for ${ticker}:`, error);
      res.status(500).json({ error: error.message || "Failed to fetch historical data" });
    }
  });

  // API Route: Get Recent News
  app.get("/api/stock/:ticker/news", async (req, res) => {
    const { ticker } = req.params;
    try {
      const result = await yahooFinance.search(ticker, { newsCount: 5 });
      res.json(result.news || []);
    } catch (error: any) {
      console.error(`Error fetching news for ${ticker}:`, error);
      res.status(500).json({ error: error.message || "Failed to fetch news" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
