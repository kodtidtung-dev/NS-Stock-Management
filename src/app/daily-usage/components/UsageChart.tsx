'use client'

import React from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export interface UsageChartItem {
  name: string
  fullName: string
  used: number
  unit: string
}

// Loaded via next/dynamic so recharts stays out of the shared bundle
const UsageChart: React.FC<{ data: UsageChartItem[] }> = ({ data }) => {
  return (
    <div className="h-96 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff" />
          <XAxis
            dataKey="name"
            stroke="#ffffff"
            fontSize={12}
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis
            stroke="#ffffff"
            fontSize={12}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#000000',
              border: '1px solid #ffffff',
              borderRadius: '8px',
              color: '#ffffff'
            }}
            formatter={(value, name, props) => [
              `${value} ${props.payload.unit}`,
              'การใช้งาน'
            ]}
            labelFormatter={(label, payload) => {
              const item = payload?.[0]?.payload
              return item?.fullName || label
            }}
          />
          <Bar
            dataKey="used"
            fill="#ea580c"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default UsageChart
