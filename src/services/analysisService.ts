/**
 * Technical Analysis Service (Non-AI)
 * Calculates trading strength and guidelines based on price action and indicators.
 */

export interface StockInfo {
  ticker: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  summary: string;
  timestamp: number;
  high: number;
  low: number;
  open: number;
  prevClose: number;
}

export interface AnalysisResult {
  strength: string;
  analysis: string;
  guideline: string;
  trend: string;
}

/**
 * Fetches stock info from the backend API.
 */
export async function getStockInfo(ticker: string): Promise<StockInfo> {
  const response = await fetch(`/api/stock/${ticker}`);
  if (!response.ok) {
    let errorMessage = `Failed to fetch ${ticker}`;
    try {
      const errorData = await response.json();
      errorMessage = errorData.error || errorMessage;
    } catch (e) {
      // If response is not JSON, use status text
      errorMessage = `${response.status} ${response.statusText}`;
    }
    throw new Error(errorMessage);
  }
  return response.json();
}

/**
 * Fetches recent news for a given ticker.
 */
export async function getStockNews(ticker: string): Promise<any[]> {
  const response = await fetch(`/api/stock/${ticker}/news`);
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || `Failed to fetch news for ${ticker}`);
  }
  return response.json();
}

/**
 * Fetches historical stock data from the backend API.
 */
export async function getStockHistory(ticker: string): Promise<any[]> {
  const response = await fetch(`/api/stock/${ticker}/history`);
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || `Failed to fetch history for ${ticker}`);
  }
  return response.json();
}

/**
 * Analyzes trading strength based on technical indicators.
 * This replaces the Gemini AI analysis.
 */
export async function analyzeTradingStrength(
  ticker: string, 
  price: number, 
  volume: number, 
  rsi: number = 50 // Default RSI if not provided
): Promise<AnalysisResult> {
  // Simple logic for demonstration (can be expanded with real historical data)
  let strength = "보통";
  let trend = "중립";
  let analysis = "";
  let guideline = "";

  if (rsi < 30) {
    strength = "강함 (과매도)";
    trend = "반등 가능성";
    analysis = `현재 RSI가 ${rsi.toFixed(1)}로 과매도 구간에 진입했습니다. 기술적 반등이 기대되는 시점입니다.`;
    guideline = "분할 매수를 고려해볼 수 있는 구간입니다. 손절가를 타이트하게 잡고 대응하세요.";
  } else if (rsi > 70) {
    strength = "약함 (과매수)";
    trend = "조정 가능성";
    analysis = `RSI가 ${rsi.toFixed(1)}로 과매수 구간입니다. 단기 과열 양상을 보이고 있어 차익 실현 매물이 나올 수 있습니다.`;
    guideline = "추격 매수보다는 수익 실현 또는 관망을 권장합니다. 지지선 확인이 필요합니다.";
  } else {
    strength = "보통";
    trend = "횡보/완만한 추세";
    analysis = `현재 주가는 안정적인 흐름을 보이고 있습니다. 거래량(${volume.toLocaleString()})은 평이한 수준입니다.`;
    guideline = "기존 시나리오를 유지하며 목표가 도달 여부를 모니터링하세요.";
  }

  return { strength, analysis, guideline, trend };
}

/**
 * Simple RSI Calculation (Simplified for demo)
 * In a real app, you'd fetch historical data and calculate this properly.
 */
export function calculateRSI(history: any[]): number {
  if (history.length < 14) return 50;

  let gains = 0;
  let losses = 0;

  for (let i = 1; i < 15; i++) {
    const change = history[i].close - history[i - 1].close;
    if (change > 0) gains += change;
    else losses -= change;
  }

  if (losses === 0) return 100;
  const rs = gains / losses;
  return 100 - (100 / (1 + rs));
}
