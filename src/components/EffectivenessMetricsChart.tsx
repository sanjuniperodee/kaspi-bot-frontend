import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface EffectivenessMetrics {
  totalPriceChanges: number;
  changesWithPlaceData: number;
  positionImproved: number;
  positionWorsened: number;
  positionUnchanged: number;
  averagePositionChange: number;
  effectivenessRate: number;
  changesByReason: Record<string, number>;
  averagePriceChangeByReason: Record<string, number>;
}

interface EffectivenessMetricsChartProps {
  data: EffectivenessMetrics;
  loading?: boolean;
}

const COLORS = {
  improved: '#10b981',
  worsened: '#ef4444',
  unchanged: '#6b7280',
  manual: '#3b82f6',
  auto_competitor: '#10b981',
  auto_scheduled: '#8b5cf6',
  bulk_update: '#f59e0b',
  system: '#6b7280',
};

const EffectivenessMetricsChart = ({ data, loading }: EffectivenessMetricsChartProps) => {
  const positionData = useMemo(() => {
    return [
      { name: 'Улучшилась', value: data.positionImproved, color: COLORS.improved },
      { name: 'Ухудшилась', value: data.positionWorsened, color: COLORS.worsened },
      { name: 'Без изменений', value: data.positionUnchanged, color: COLORS.unchanged },
    ].filter(item => item.value > 0);
  }, [data]);

  const reasonData = useMemo(() => {
    const reasonLabels: Record<string, string> = {
      manual: 'Вручную',
      auto_competitor: 'Авто (конкурент)',
      auto_scheduled: 'Авто (расписание)',
      bulk_update: 'Массовое',
      system: 'Система',
    };

    return Object.entries(data.changesByReason).map(([reason, count]) => ({
      name: reasonLabels[reason] || reason,
      value: count,
      color: COLORS[reason as keyof typeof COLORS] || COLORS.system,
    }));
  }, [data.changesByReason]);

  const averageChangeData = useMemo(() => {
    const reasonLabels: Record<string, string> = {
      manual: 'Вручную',
      auto_competitor: 'Авто (конкурент)',
      auto_scheduled: 'Авто (расписание)',
      bulk_update: 'Массовое',
      system: 'Система',
    };

    return Object.entries(data.averagePriceChangeByReason).map(([reason, avg]) => ({
      name: reasonLabels[reason] || reason,
      value: Math.round(avg),
      color: COLORS[reason as keyof typeof COLORS] || COLORS.system,
    }));
  }, [data.averagePriceChangeByReason]);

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

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-system-background-secondary rounded-2xl p-5 border border-system-separator shadow-sm">
          <p className="text-xs font-semibold text-system-secondary uppercase tracking-wide mb-2">Эффективность</p>
          <p className="text-3xl font-bold text-system-label mb-1" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' }}>
            {data.effectivenessRate.toFixed(1)}%
          </p>
          <p className="text-xs text-system-tertiary mt-2">
            {data.positionImproved} из {data.positionImproved + data.positionWorsened + data.positionUnchanged} улучшений
          </p>
        </div>
        <div className="bg-system-background-secondary rounded-2xl p-5 border border-system-separator shadow-sm">
          <p className="text-xs font-semibold text-system-secondary uppercase tracking-wide mb-2">Улучшений</p>
          <p className="text-3xl font-bold text-[#34C759] mb-1" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' }}>
            {data.positionImproved}
          </p>
        </div>
        <div className="bg-system-background-secondary rounded-2xl p-5 border border-system-separator shadow-sm">
          <p className="text-xs font-semibold text-system-secondary uppercase tracking-wide mb-2">Ухудшений</p>
          <p className="text-3xl font-bold text-[#FF3B30] mb-1" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' }}>
            {data.positionWorsened}
          </p>
        </div>
        <div className="bg-system-background-secondary rounded-2xl p-5 border border-system-separator shadow-sm">
          <p className="text-xs font-semibold text-system-secondary uppercase tracking-wide mb-2">Среднее изменение позиции</p>
          <p className="text-3xl font-bold text-system-label mb-1" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' }}>
            {data.averagePositionChange > 0 ? '+' : ''}
            {data.averagePositionChange.toFixed(1)}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Position Changes Pie Chart */}
        {positionData.length > 0 && (
          <div className="bg-system-background-secondary rounded-2xl p-6 border border-system-separator shadow-sm">
            <h3 className="text-lg font-semibold text-system-label mb-6" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' }}>
              Изменения позиции
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={positionData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {positionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Changes by Reason Pie Chart */}
        {reasonData.length > 0 && (
          <div className="bg-system-background-secondary rounded-2xl p-6 border border-system-separator shadow-sm">
            <h3 className="text-lg font-semibold text-system-label mb-6" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' }}>
              Изменения по типу
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={reasonData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {reasonData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Average Price Change by Reason Bar Chart */}
        {averageChangeData.length > 0 && (
          <div className="bg-system-background-secondary rounded-2xl p-6 border border-system-separator shadow-sm lg:col-span-2">
            <h3 className="text-lg font-semibold text-system-label mb-6" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif' }}>
              Среднее изменение цены по типу
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={averageChangeData} margin={{ top: 10, right: 30, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 0, 0, 0.06)" />
                  <XAxis
                    dataKey="name"
                    stroke="rgba(0, 0, 0, 0.4)"
                    style={{ fontSize: '11px', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
                    tick={{ fill: 'rgba(0, 0, 0, 0.6)' }}
                  />
                  <YAxis
                    stroke="rgba(0, 0, 0, 0.4)"
                    style={{ fontSize: '11px', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
                    tick={{ fill: 'rgba(0, 0, 0, 0.6)' }}
                    tickFormatter={(value) => `${value} ₸`}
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
                    formatter={(value: number) => [`${value} ₸`, 'Среднее изменение']}
                  />
                  <Bar dataKey="value" fill="#007AFF" radius={[12, 12, 0, 0]}>
                    {averageChangeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EffectivenessMetricsChart;

