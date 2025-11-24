import React from 'react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip } from 'recharts';
import { ObjectMetrics } from '../types';

interface MetricsChartProps {
  metrics: ObjectMetrics;
}

const MetricsChart: React.FC<MetricsChartProps> = ({ metrics }) => {
  const data = [
    { subject: 'Complexity', A: metrics.complexity, fullMark: 100 },
    { subject: 'Metallic', A: metrics.metallic, fullMark: 100 },
    { subject: 'Roughness', A: metrics.roughness, fullMark: 100 },
    { subject: 'Geometric', A: metrics.geometric, fullMark: 100 },
    { subject: 'Organic', A: metrics.organic, fullMark: 100 },
  ];

  return (
    <div className="w-full h-64 font-mono text-xs">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="#44403c" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#a8a29e', fontSize: 10 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            name="Object Properties"
            dataKey="A"
            stroke="#65a30d" 
            strokeWidth={2}
            fill="#65a30d"
            fillOpacity={0.3}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1c1917', borderColor: '#44403c', color: '#fff' }}
            itemStyle={{ color: '#84cc16' }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MetricsChart;