import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale/ru';

interface TimelineData {
  date: string;
  totalChanges: number;
  averagePriceChange: number;
  increases: number;
  decreases: number;
  manualChanges: number;
  autoChanges: number;
}

interface PriceTimelineChartProps {
  data: TimelineData[];
  loading?: boolean;
}

const PriceTimelineChart = ({ data, loading }: PriceTimelineChartProps) => {
  const chartData = useMemo(() => {
    return data.map(item => ({
      ...item,
      dateFormatted: format(new Date(item.date), 'dd.MM', { locale: ru }),
    }));
  }, [data]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 bg-system-background-secondary rounded-2xl border border-system-separator">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-system-blue border-t-transparent rounded-full animate-spin" />
          <div className="text-system-secondary text-sm font-medium">Загрузка данных...</div>
        </div>
      </div>
    );
  }

  if (chartData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-system-background-secondary rounded-2xl border border-system-separator">
        <svg className="w-12 h-12 text-system-tertiary mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <div className="text-system-secondary text-sm font-medium">Нет данных за выбранный период</div>
        <div className="text-system-tertiary text-xs mt-1">Попробуйте выбрать другой период или дождитесь изменений цен</div>
      </div>
    );
  }

  return (
    <div className="w-full h-80 bg-system-background-secondary rounded-2xl p-6 border border-system-separator">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 0, 0, 0.06)" />
          <XAxis
            dataKey="dateFormatted"
            stroke="rgba(0, 0, 0, 0.4)"
            style={{ fontSize: '11px', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
            tick={{ fill: 'rgba(0, 0, 0, 0.6)' }}
          />
          <YAxis
            stroke="rgba(0, 0, 0, 0.4)"
            style={{ fontSize: '11px', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
            tick={{ fill: 'rgba(0, 0, 0, 0.6)' }}
            tickFormatter={(value) => `${value}`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.98)',
              border: '1px solid rgba(0, 0, 0, 0.1)',
              borderRadius: '12px',
              padding: '12px',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)',
              fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
            }}
            formatter={(value: number, name: string) => {
              const labels: Record<string, string> = {
                totalChanges: 'Всего изменений',
                increases: 'Повышений',
                decreases: 'Понижений',
                manualChanges: 'Вручную',
                autoChanges: 'Автоматически',
                averagePriceChange: 'Среднее изменение',
              };
              return [
                name === 'averagePriceChange' ? `${Math.round(value)} ₸` : value,
                labels[name] || name,
              ];
            }}
            labelFormatter={(label) => `Дата: ${label}`}
          />
          <Legend
            wrapperStyle={{ paddingTop: '20px', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
            formatter={(value) => {
              const labels: Record<string, string> = {
                totalChanges: 'Всего изменений',
                increases: 'Повышений',
                decreases: 'Понижений',
                manualChanges: 'Вручную',
                autoChanges: 'Автоматически',
              };
              return labels[value] || value;
            }}
          />
          <Line
            type="monotone"
            dataKey="totalChanges"
            stroke="#007AFF"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#007AFF' }}
            activeDot={{ r: 6 }}
            name="totalChanges"
          />
          <Line
            type="monotone"
            dataKey="increases"
            stroke="#FF3B30"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#FF3B30' }}
            activeDot={{ r: 6 }}
            name="increases"
          />
          <Line
            type="monotone"
            dataKey="decreases"
            stroke="#34C759"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#34C759' }}
            activeDot={{ r: 6 }}
            name="decreases"
          />
          <Line
            type="monotone"
            dataKey="manualChanges"
            stroke="#5856D6"
            strokeWidth={2.5}
            strokeDasharray="5 5"
            dot={{ r: 4, fill: '#5856D6' }}
            activeDot={{ r: 6 }}
            name="manualChanges"
          />
          <Line
            type="monotone"
            dataKey="autoChanges"
            stroke="#FF9500"
            strokeWidth={2.5}
            strokeDasharray="5 5"
            dot={{ r: 4, fill: '#FF9500' }}
            activeDot={{ r: 6 }}
            name="autoChanges"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PriceTimelineChart;

