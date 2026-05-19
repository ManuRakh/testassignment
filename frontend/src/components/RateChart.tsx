import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type Props = {
  history: Record<string, { date: string; rate: number }[]>;
};

const COLORS = ['#38bdf8', '#818cf8', '#34d399', '#fbbf24', '#f472b6'];

const LABELS: Record<string, string> = {
  mortgage_2yr_fixed: '2yr Fixed',
  mortgage_3yr_fixed: '3yr Fixed',
  mortgage_5yr_fixed: '5yr Fixed',
  mortgage_variable: 'Variable',
  base_rate: 'Bank Rate',
  savings_easy_access: 'Easy Access',
  savings_1yr_fixed: '1yr Fixed',
  savings_2yr_fixed: '2yr Fixed',
};

export function RateChart({ history }: Props) {
  const series = Object.keys(history);
  if (!series.length) {
    return <p className="loading">No historical data available for chart.</p>;
  }

  type ChartRow = { date: string; [seriesKey: string]: string | number };
  const dateMap = new Map<string, ChartRow>();
  for (const key of series) {
    for (const point of history[key] || []) {
      const row: ChartRow = dateMap.get(point.date) ?? { date: point.date };
      row[key] = point.rate;
      dateMap.set(point.date, row);
    }
  }

  const data = Array.from(dateMap.values()).sort((a, b) =>
    String(a.date).localeCompare(String(b.date)),
  );

  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
          <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <YAxis
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            unit="%"
            domain={['auto', 'auto']}
          />
          <Tooltip
            contentStyle={{
              background: '#1a2644',
              border: '1px solid rgba(148,163,184,0.2)',
              borderRadius: 8,
            }}
          />
          <Legend />
          {series.map((key, i) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              name={LABELS[key] || key}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
