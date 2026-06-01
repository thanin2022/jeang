// Type สำหรับ Recharts data point ของ Waterfall chart
// แปลงจาก WaterfallStep (API) → WaterfallSeriesPoint (chart)
export type WaterfallSeriesPoint = {
  label: string;
  value: number;
  type: 'START' | 'INFLOW' | 'OUTFLOW' | 'END';
};
