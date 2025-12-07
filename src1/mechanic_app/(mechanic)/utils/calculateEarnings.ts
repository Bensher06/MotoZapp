export interface EarningsBreakdown {
  daily: number[];
  weekly: number[];
  monthly: number[];
  total: number;
  jobsCompleted: number;
  averageRating: number;
}

export const mockEarningsBreakdown: EarningsBreakdown = {
  daily: [],
  weekly: [],
  monthly: [],
  total: 0,
  jobsCompleted: 0,
  averageRating: 0,
};

export const calculateTotalFromSeries = (series: number[]): number =>
  series.reduce((sum, value) => sum + value, 0);



