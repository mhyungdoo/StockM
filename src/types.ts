export type ScenarioStatus = 'active' | 'triggered' | 'completed' | 'cancelled';

export interface User {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  createdAt: string;
}

export interface StockScenario {
  id: string;
  uid: string;
  ticker: string;
  buyPrice?: number;
  quantity?: number;
  targetBuy?: number;
  targetSell?: number;
  stopLoss?: number;
  memo: string;
  status: ScenarioStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TradingReview {
  id: string;
  uid: string;
  scenarioId: string;
  ticker: string;
  executed: boolean;
  reflection: string;
  rating: number; // 1-5
  createdAt: string;
}

export interface StockData {
  ticker: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  open: number;
  prevClose: number;
  timestamp: number;
}
