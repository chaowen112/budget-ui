import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { motion } from 'motion/react';
import { ICONS, Transaction, Asset, BudgetStatus, SavingGoal } from './types';
import { format } from 'date-fns';
import { useCurrency } from './CurrencyContext';

const Dashboard: React.FC = () => {
  const { currency, setCurrency, formatAmount, convertAmount } = useCurrency();
  const [data, setData] = useState<{
    netWorth: number;
    totalAssets: number;
    totalLiabilities: number;
    recentTransactions: any[];
    budgets: any[];
    goals: any[];
    spendingReport: any;
  } | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [assetsRes, transRes, budgetsRes, goalsRes, reportRes] = await Promise.all([
          fetch('/api/v1/assets'),
          fetch('/api/v1/transactions'),
          fetch('/api/v1/budgets/status'),
          fetch('/api/v1/goals'),
          fetch('/api/v1/reports/monthly')
        ]);

        const responses = [assetsRes, transRes, budgetsRes, goalsRes, reportRes];
        for (const res of responses) {
          if (!res.ok) {
            const text = await res.text();
            throw new Error(`API error on ${res.url}: ${res.status} ${text.slice(0, 100)}`);
          }
        }

        const assets = await assetsRes.json();
        const trans = await transRes.json();
        const budgets = await budgetsRes.json();
        const goals = await goalsRes.json();
        const report = await reportRes.json();

        setData({
          netWorth: convertAmount(parseFloat(assets.netWorth), assets.baseCurrency),
          totalAssets: convertAmount(parseFloat(assets.totalAssetsValue), assets.baseCurrency),
          totalLiabilities: convertAmount(parseFloat(assets.totalLiabilitiesValue), assets.baseCurrency),
          recentTransactions: trans.transactions.slice(0, 5).map((tx: any) => ({
            ...tx,
            convertedAmount: convertAmount(parseFloat(tx.amount), tx.currency)
          })),
          budgets: budgets.statuses.map((b: any) => ({
            ...b,
            convertedSpent: convertAmount(parseFloat(b.spent.amount), b.spent.currency),
            convertedBudget: convertAmount(parseFloat(b.budget.amount), b.budget.currency)
          })),
          goals: goals.goals.map((g: any) => ({
            ...g,
            convertedCurrent: convertAmount(parseFloat(g.currentAmount), g.currency),
            convertedTarget: convertAmount(parseFloat(g.targetAmount), g.currency)
          })),
          spendingReport: report.report
        });
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      }
    };
    fetchData();
  }, [currency]);

  if (!data) return <div className="p-8">Loading...</div>;

  const chartData = data.spendingReport.spendingByCategory.map((item: any) => ({
    name: item.categoryName,
    value: convertAmount(parseFloat(item.amount.amount), item.amount.currency)
  }));

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Dashboard</h1>
          <p className="text-zinc-500">Welcome back, here's what's happening with your money.</p>
        </div>
        <div className="flex flex-col items-start md:items-end gap-4 w-full md:w-auto">
          <div className="flex bg-zinc-100 p-1 rounded-xl border border-zinc-200 w-full md:w-auto overflow-x-auto">
            {(['USD', 'NTD', 'RMB', 'SGD'] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCurrency(c)}
                className={`flex-1 md:flex-none px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${currency === c ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="text-left md:text-right">
            <p className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Net Worth</p>
            <p className="text-4xl font-bold text-emerald-600">{formatAmount(data.netWorth)}</p>
          </div>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
              <ICONS.Income size={24} />
            </div>
            <div>
              <p className="text-sm text-zinc-500 font-medium">Total Assets</p>
              <p className="text-2xl font-bold text-zinc-900">{formatAmount(data.totalAssets)}</p>
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
              <ICONS.Expense size={24} />
            </div>
            <div>
              <p className="text-sm text-zinc-500 font-medium">Total Liabilities</p>
              <p className="text-2xl font-bold text-zinc-900">{formatAmount(data.totalLiabilities)}</p>
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
              <ICONS.Budgets size={24} />
            </div>
            <div>
              <p className="text-sm text-zinc-500 font-medium">Monthly Savings</p>
              <p className="text-2xl font-bold text-zinc-900">{formatAmount(convertAmount(parseFloat(data.spendingReport.netSavings.amount), data.spendingReport.netSavings.currency))}</p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending Chart */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
          <h3 className="text-lg font-bold mb-6">Spending by Category</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            {chartData.map((item: any, index: number) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="text-sm text-zinc-600">{item.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold">Recent Transactions</h3>
            <button className="text-sm text-blue-600 font-medium hover:underline">View All</button>
          </div>
          <div className="space-y-4 overflow-x-auto">
            <div className="min-w-[300px]">
              {data.recentTransactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between p-3 hover:bg-zinc-50 rounded-xl transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-lg shrink-0 ${tx.type === 'INCOME' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                      {tx.type === 'INCOME' ? <ICONS.Income size={18} /> : <ICONS.Expense size={18} />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-900 truncate">{tx.description}</p>
                      <p className="text-xs text-zinc-500 truncate">{tx.categoryName} • {format(new Date(tx.transactionDate), 'MMM d, yyyy')}</p>
                    </div>
                  </div>
                  <p className={`font-bold shrink-0 ml-4 ${tx.type === 'INCOME' ? 'text-emerald-600' : 'text-zinc-900'}`}>
                    {tx.type === 'INCOME' ? '+' : '-'}{formatAmount(tx.convertedAmount)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Budgets */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
          <h3 className="text-lg font-bold mb-6">Budget Status</h3>
          <div className="space-y-6">
            {data.budgets.map((budget) => (
              <div key={budget.budget.id}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-zinc-700">{budget.budget.categoryName}</span>
                  <span className="text-zinc-500">{formatAmount(budget.convertedSpent)} / {formatAmount(budget.convertedBudget)}</span>
                </div>
                <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(budget.percentageUsed, 100)}%` }}
                    className={`h-full rounded-full ${budget.isOverBudget ? 'bg-rose-500' : 'bg-blue-500'}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Goals */}
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
          <h3 className="text-lg font-bold mb-6">Saving Goals</h3>
          <div className="space-y-6">
            {data.goals.map((goal) => {
              const progress = (parseFloat(goal.currentAmount) / parseFloat(goal.targetAmount)) * 100;
              return (
                <div key={goal.id} className="p-4 bg-zinc-50 rounded-xl border border-zinc-100">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-bold text-zinc-900">{goal.name}</p>
                      <p className="text-xs text-zinc-500">Target: {formatAmount(goal.convertedTarget)}</p>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-zinc-200">
                      <ICONS.Goals size={16} className="text-blue-600" />
                    </div>
                  </div>
                  <div className="h-2 bg-white rounded-full overflow-hidden mb-2 border border-zinc-200">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      className="h-full bg-emerald-500 rounded-full"
                    />
                  </div>
                  <p className="text-xs text-right font-medium text-emerald-600">{progress.toFixed(1)}% Complete</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
