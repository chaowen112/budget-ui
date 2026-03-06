import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ICONS, BudgetStatus, Category } from './types';
import { format } from 'date-fns';
import { useCurrency } from './CurrencyContext';

const Budgets: React.FC = () => {
  const { formatAmount, convertAmount, currency: baseCurrency } = useCurrency();
  const [data, setData] = useState<{
    statuses: any[];
    totalBudgeted: number;
    totalSpent: number;
  } | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newBudget, setNewBudget] = useState({
    categoryId: '',
    newCategoryName: '',
    amount: '',
    currency: baseCurrency,
    periodType: 'MONTHLY',
    startDate: format(new Date(), 'yyyy-MM-01')
  });

  useEffect(() => {
    setNewBudget(prev => ({ ...prev, currency: baseCurrency }));
  }, [baseCurrency]);

  const fetchData = async () => {
    const [statusRes, catRes] = await Promise.all([
      fetch('/api/v1/budgets/status'),
      fetch('/api/v1/categories')
    ]);
    const statusData = await statusRes.json();
    const catData = await catRes.json();
    
    setData({
      statuses: statusData.statuses.map((s: any) => ({
        ...s,
        convertedSpent: convertAmount(parseFloat(s.spent.amount), s.spent.currency),
        convertedBudget: convertAmount(parseFloat(s.budget.amount), s.budget.currency),
        convertedRemaining: convertAmount(parseFloat(s.remaining.amount), s.remaining.currency)
      })),
      totalBudgeted: convertAmount(parseFloat(statusData.totalBudgeted.amount), statusData.totalBudgeted.currency),
      totalSpent: convertAmount(parseFloat(statusData.totalSpent.amount), statusData.totalSpent.currency)
    });
    setCategories(catData.categories);
  };

  useEffect(() => {
    fetchData();
  }, [baseCurrency]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let finalCategoryId = newBudget.categoryId;

      if (newBudget.categoryId === 'NEW') {
        const catRes = await fetch('/api/v1/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newBudget.newCategoryName,
            type: 'EXPENSE',
            icon: 'PieChart'
          })
        });
        const catData = await catRes.json();
        finalCategoryId = catData.category.id;
      }

      const res = await fetch('/api/v1/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId: finalCategoryId,
          amount: { amount: newBudget.amount, currency: newBudget.currency },
          periodType: newBudget.periodType,
          startDate: newBudget.startDate
        })
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchData();
        setNewBudget({
          categoryId: '',
          newCategoryName: '',
          amount: '',
          currency: baseCurrency,
          periodType: 'MONTHLY',
          startDate: format(new Date(), 'yyyy-MM-01')
        });
      }
    } catch (err) {
      console.error('Failed to create budget', err);
    }
  };

  if (!data) return <div className="p-8">Loading...</div>;

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Budgets</h1>
          <p className="text-zinc-500">Plan your spending and stay on track.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-zinc-900 text-white px-4 py-2 rounded-xl hover:bg-zinc-800 transition-colors"
        >
          <ICONS.Plus size={20} />
          <span>Create Budget</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm flex items-center gap-6">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl">
            <ICONS.Budgets size={32} />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Total Budgeted</p>
            <p className="text-3xl font-bold text-zinc-900">{formatAmount(data.totalBudgeted)}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm flex items-center gap-6">
          <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl">
            <ICONS.Expense size={32} />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Total Spent</p>
            <p className="text-3xl font-bold text-zinc-900">{formatAmount(data.totalSpent)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {data.statuses.map((status) => (
          <motion.div 
            key={status.budget.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm flex flex-col"
          >
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-lg font-bold text-zinc-900">{status.budget.categoryName}</h3>
                <p className="text-xs text-zinc-500 uppercase tracking-widest">Monthly Budget</p>
              </div>
              <div className={`px-2 py-1 rounded text-xs font-bold uppercase ${status.isOverBudget ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                {status.isOverBudget ? 'Over' : 'On Track'}
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-center mb-6">
              <div className="flex justify-between items-end mb-2">
                <p className="text-3xl font-bold text-zinc-900">{formatAmount(status.convertedSpent)}</p>
                <p className="text-sm text-zinc-500">of {formatAmount(status.convertedBudget)}</p>
              </div>
              <div className="h-3 bg-zinc-100 rounded-full overflow-hidden border border-zinc-200">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(status.percentageUsed, 100)}%` }}
                  className={`h-full rounded-full ${status.isOverBudget ? 'bg-rose-500' : 'bg-blue-500'}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-zinc-100">
              <div>
                <p className="text-xs text-zinc-500 mb-1">Remaining</p>
                <p className={`font-bold ${status.isOverBudget ? 'text-rose-600' : 'text-zinc-900'}`}>
                  {formatAmount(status.convertedRemaining)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-zinc-500 mb-1">Used</p>
                <p className="font-bold text-zinc-900">{status.percentageUsed.toFixed(1)}%</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-zinc-200 p-8"
            >
              <h2 className="text-2xl font-bold mb-6">Create New Budget</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Category</label>
                  <select 
                    required
                    value={newBudget.categoryId}
                    onChange={e => setNewBudget({...newBudget, categoryId: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none bg-white"
                  >
                    <option value="">Select Category</option>
                    <option value="NEW">+ Create New Category</option>
                    {categories.filter(c => c.type === 'EXPENSE').map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                {newBudget.categoryId === 'NEW' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                  >
                    <label className="block text-sm font-medium text-zinc-700 mb-1">New Category Name</label>
                    <input 
                      required
                      type="text" 
                      value={newBudget.newCategoryName}
                      onChange={e => setNewBudget({...newBudget, newCategoryName: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                      placeholder="e.g. Entertainment"
                    />
                  </motion.div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Amount</label>
                    <input 
                      required
                      type="number" 
                      step="0.01"
                      value={newBudget.amount}
                      onChange={e => setNewBudget({...newBudget, amount: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Currency</label>
                    <select 
                      value={newBudget.currency}
                      onChange={e => setNewBudget({...newBudget, currency: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none bg-white"
                    >
                      <option value="USD">USD</option>
                      <option value="NTD">NTD</option>
                      <option value="RMB">RMB</option>
                      <option value="SGD">SGD</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Period</label>
                    <select 
                      value={newBudget.periodType}
                      onChange={e => setNewBudget({...newBudget, periodType: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none bg-white"
                    >
                      <option value="MONTHLY">Monthly</option>
                      <option value="WEEKLY">Weekly</option>
                      <option value="YEARLY">Yearly</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Start Date</label>
                    <input 
                      required
                      type="date" 
                      value={newBudget.startDate}
                      onChange={e => setNewBudget({...newBudget, startDate: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                    />
                  </div>
                </div>
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-4 py-2 rounded-xl border border-zinc-200 font-medium hover:bg-zinc-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-xl bg-zinc-900 text-white font-medium hover:bg-zinc-800 transition-colors"
                  >
                    Save
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Budgets;
