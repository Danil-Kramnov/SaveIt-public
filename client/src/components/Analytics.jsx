import React from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { formatCurrency } from '../utils/currency';
import { useAuth } from '../context/AuthContext';

const Analytics = ({ transactions, budgets }) => {
  const { user } = useAuth();
  const userCurrency = user?.currency || 'EUR';
  // Calculate spending by category
  const categoryData = transactions
    .filter(t => t.amount < 0)
    .reduce((acc, t) => {
      const category = t.category;
      if (!acc[category]) acc[category] = 0;
      acc[category] += Math.abs(t.amount);
      return acc;
    }, {});

  const pieData = Object.entries(categoryData)
    .map(([name, value]) => ({
      name,
      value: parseFloat(value.toFixed(2))
    }))
    .sort((a, b) => b.value - a.value); // Sort by value

  // Calculate monthly trend (last 6 months)
  const monthlyData = {};
  transactions.forEach(t => {
    const month = new Date(t.date).toLocaleDateString('en-IE', { 
      month: 'short', 
      year: 'numeric' 
    });
    
    if (!monthlyData[month]) {
      monthlyData[month] = { month, income: 0, expenses: 0 };
    }
    
    if (t.amount > 0) {
      monthlyData[month].income += t.amount;
    } else {
      monthlyData[month].expenses += Math.abs(t.amount);
    }
  });

  const trendData = Object.values(monthlyData)
    .slice(-6)
    .map(d => ({
      ...d,
      income: parseFloat(d.income.toFixed(2)),
      expenses: parseFloat(d.expenses.toFixed(2))
    }));

  const COLORS = [
    '#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6',
    '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16'
  ];

  // Custom label for pie chart (mobile-friendly)
  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) => {
    if (percent < 0.05) return null; // Hide labels for slices < 5%
    
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor="middle" 
        dominantBaseline="central"
        className="text-xs font-bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="space-y-6">
      {/* Spending by Category - Pie Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">
          Spending by Category
        </h2>

        {/* Legend - Mobile Friendly */}
        <div className="mb-4 grid grid-cols-2 gap-2 text-sm">
          {pieData.slice(0, 6).map((entry, index) => (
            <div key={entry.name} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <span className="truncate text-gray-700 dark:text-gray-300">{entry.name}</span>
            </div>
          ))}
        </div>

        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={renderCustomLabel}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value) => formatCurrency(value, userCurrency)}
              contentStyle={{ fontSize: '14px' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Monthly Income vs Expenses - Line Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">
          Monthly Trend
        </h2>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis 
              dataKey="month" 
              tick={{ fontSize: 12 }}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip 
              formatter={(value) => formatCurrency(value, userCurrency)}
              contentStyle={{ fontSize: '14px' }}
            />
            <Legend 
              wrapperStyle={{ fontSize: '14px' }}
              iconType="line"
            />
            <Line 
              type="monotone" 
              dataKey="income" 
              stroke="#10B981" 
              strokeWidth={3}
              name="Income"
              dot={{ r: 4 }}
            />
            <Line 
              type="monotone" 
              dataKey="expenses" 
              stroke="#EF4444" 
              strokeWidth={3}
              name="Expenses"
              dot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Budget Performance - Bar Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-4">
          Budget Performance
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart 
            data={budgets.filter(b => b.amount > 0)}
            margin={{ bottom: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis 
              dataKey="category" 
              tick={{ fontSize: 11 }}
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip 
              formatter={(value) => formatCurrency(value, userCurrency)}
              contentStyle={{ fontSize: '14px' }}
            />
            <Legend 
              wrapperStyle={{ fontSize: '14px' }}
              iconType="rect"
            />
            <Bar dataKey="amount" fill="#3B82F6" name="Budget" radius={[4, 4, 0, 0]} />
            <Bar dataKey="spent" fill="#EF4444" name="Spent" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default Analytics;