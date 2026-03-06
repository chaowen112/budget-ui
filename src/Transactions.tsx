import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { ICONS, Transaction, Category } from './types';
import { useCurrency } from './CurrencyContext';

const Transactions: React.FC = () => {
  const { formatAmount, convertAmount, currency: baseCurrency } = useCurrency();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTx, setNewTx] = useState({
    description: '',
    amount: '',
    currency: baseCurrency,
    categoryId: '',
    newCategoryName: '',
    type: 'EXPENSE' as const,
    transactionDate: format(new Date(), 'yyyy-MM-dd')
  });

  useEffect(() => {
    setNewTx(prev => ({ ...prev, currency: baseCurrency }));
  }, [baseCurrency]);

  const CURRENCIES = ['USD', 'NTD', 'RMB', 'SGD'];

  const fetchData = async () => {
    const [txRes, catRes] = await Promise.all([
      fetch('/api/v1/transactions'),
      fetch('/api/v1/categories')
    ]);
    const txData = await txRes.json();
    const catData = await catRes.json();
    setTransactions(txData.transactions.map((tx: any) => ({
      ...tx,
      convertedAmount: convertAmount(parseFloat(tx.amount), tx.currency)
    })));
    setCategories(catData.categories);
  };

  useEffect(() => {
    fetchData();
  }, [baseCurrency]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let finalCategoryId = newTx.categoryId;

      // Handle new category creation
      if (newTx.categoryId === 'NEW') {
        const catRes = await fetch('/api/v1/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newTx.newCategoryName,
            type: newTx.type,
            icon: 'Tag'
          })
        });
        const catData = await catRes.json();
        finalCategoryId = catData.category.id;
      }

      const res = await fetch('/api/v1/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newTx,
          categoryId: finalCategoryId,
          amount: { amount: newTx.amount, currency: newTx.currency }
        })
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchData();
        setNewTx({
          description: '',
          amount: '',
          currency: baseCurrency,
          categoryId: '',
          newCategoryName: '',
          type: 'EXPENSE',
          transactionDate: format(new Date(), 'yyyy-MM-dd')
        });
      }
    } catch (err) {
      console.error('Failed to create transaction', err);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Transactions</h1>
          <p className="text-zinc-500">Manage your income and expenses.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-zinc-900 text-white px-4 py-2 rounded-xl hover:bg-zinc-800 transition-colors"
        >
          <ICONS.Plus size={20} />
          <span>Add Transaction</span>
        </button>
      </header>

      <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-bottom border-zinc-200">
                <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider text-right">Amount</th>
                <th className="px-6 py-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-zinc-50 transition-colors group">
                  <td className="px-6 py-4 text-sm text-zinc-600">
                    {format(new Date(tx.transactionDate), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-zinc-900">{tx.description}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-800">
                      {tx.categoryName}
                    </span>
                  </td>
                  <td className={`px-6 py-4 text-sm font-bold text-right ${tx.type === 'INCOME' ? 'text-emerald-600' : 'text-zinc-900'}`}>
                    {tx.type === 'INCOME' ? '+' : '-'}{formatAmount(tx.convertedAmount)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-zinc-400 hover:text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity">
                      <ICONS.MoreVertical size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Transaction Modal */}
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
              <h2 className="text-2xl font-bold mb-6">New Transaction</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Description</label>
                  <input 
                    required
                    type="text" 
                    value={newTx.description}
                    onChange={e => setNewTx({...newTx, description: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                    placeholder="e.g. Grocery Shopping"
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Currency</label>
                    <select 
                      value={newTx.currency}
                      onChange={e => setNewTx({...newTx, currency: e.target.value})}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none bg-white"
                    >
                      {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Amount</label>
                    <input 
                      required
                      type="number" 
                      step="0.01"
                      value={newTx.amount}
                      onChange={e => setNewTx({...newTx, amount: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Type</label>
                  <select 
                    value={newTx.type}
                    onChange={e => setNewTx({...newTx, type: e.target.value as any})}
                    className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none bg-white"
                  >
                    <option value="EXPENSE">Expense</option>
                    <option value="INCOME">Income</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Category</label>
                  <select 
                    required
                    value={newTx.categoryId}
                    onChange={e => setNewTx({...newTx, categoryId: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none bg-white"
                  >
                    <option value="">Select Category</option>
                    <option value="NEW">+ Create New Category</option>
                    {categories.filter(c => c.type === newTx.type).map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                {newTx.categoryId === 'NEW' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-1"
                  >
                    <label className="block text-sm font-medium text-zinc-700 mb-1">New Category Name</label>
                    <input 
                      required
                      type="text" 
                      value={newTx.newCategoryName}
                      onChange={e => setNewTx({...newTx, newCategoryName: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                      placeholder="e.g. Subscriptions"
                    />
                  </motion.div>
                )}
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Date</label>
                  <input 
                    required
                    type="date" 
                    value={newTx.transactionDate}
                    onChange={e => setNewTx({...newTx, transactionDate: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                  />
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

export default Transactions;
