import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ICONS, Asset } from './types';
import { useCurrency } from './CurrencyContext';

const ASSET_CATEGORIES = [
  { value: 'BANK', label: 'Bank Account' },
  { value: 'CASH', label: 'Cash' },
  { value: 'INVESTMENT', label: 'Investment' },
  { value: 'PROPERTY', label: 'Property' },
  { value: 'VEHICLE', label: 'Vehicle' },
  { value: 'OTHER', label: 'Other Asset' },
];

const LIABILITY_CATEGORIES = [
  { value: 'CREDIT_CARD', label: 'Credit Card' },
  { value: 'PERSONAL_LOAN', label: 'Personal Loan' },
  { value: 'MORTGAGE', label: 'Mortgage' },
  { value: 'STUDENT_LOAN', label: 'Student Loan' },
  { value: 'AUTO_LOAN', label: 'Auto Loan' },
  { value: 'OTHER', label: 'Other Liability' },
];

const Assets: React.FC = () => {
  const { formatAmount, convertAmount, currency: baseCurrency } = useCurrency();
  const [data, setData] = useState<{
    assets: any[];
    totalAssetsValue: number;
    totalLiabilitiesValue: number;
    netWorth: number;
  } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<any | null>(null);
  const [newAsset, setNewAsset] = useState({
    name: '',
    category: 'BANK',
    currency: baseCurrency,
    currentValue: '',
    isLiability: false
  });

  useEffect(() => {
    setNewAsset(prev => ({ ...prev, currency: baseCurrency }));
  }, [baseCurrency]);

  const fetchData = async () => {
    const res = await fetch('/api/v1/assets');
    const rawData = await res.json();
    
    setData({
      assets: rawData.assets.map((a: any) => ({
        ...a,
        convertedValue: convertAmount(parseFloat(a.currentValue), a.currency)
      })),
      totalAssetsValue: convertAmount(parseFloat(rawData.totalAssetsValue), rawData.baseCurrency),
      totalLiabilitiesValue: convertAmount(parseFloat(rawData.totalLiabilitiesValue), rawData.baseCurrency),
      netWorth: convertAmount(parseFloat(rawData.netWorth), rawData.baseCurrency)
    });
  };

  useEffect(() => {
    fetchData();
  }, [baseCurrency]);

  const openAddModal = (isLiability: boolean) => {
    setEditingAsset(null);
    setNewAsset({
      name: '',
      category: isLiability ? 'CREDIT_CARD' : 'BANK',
      currency: baseCurrency,
      currentValue: '',
      isLiability
    });
    setIsModalOpen(true);
  };

  const openEditModal = (asset: any) => {
    setEditingAsset(asset);
    setNewAsset({
      name: asset.name,
      category: asset.category,
      currency: asset.currency,
      currentValue: asset.currentValue,
      isLiability: asset.isLiability === 1 || asset.isLiability === true
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingAsset ? `/api/v1/assets/${editingAsset.id}` : '/api/v1/assets';
      const method = editingAsset ? 'PATCH' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAsset)
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error('Failed to save asset', err);
    }
  };

  const handleWriteOff = async (id: string) => {
    if (!confirm('Are you sure you want to write off this liability? This will remove it from your records.')) return;
    try {
      const res = await fetch(`/api/v1/assets/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error('Failed to write off liability', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this asset?')) return;
    try {
      const res = await fetch(`/api/v1/assets/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error('Failed to delete asset', err);
    }
  };

  if (!data) return <div className="p-8 text-center text-zinc-500">Loading your financial profile...</div>;

  const categories = newAsset.isLiability ? LIABILITY_CATEGORIES : ASSET_CATEGORIES;

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Assets & Liabilities</h1>
          <p className="text-zinc-500">Track what you own and what you owe.</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <button 
            onClick={() => openAddModal(false)}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-zinc-900 text-white px-4 py-2.5 rounded-xl hover:bg-zinc-800 transition-all shadow-sm active:scale-95"
          >
            <ICONS.Plus size={18} />
            <span className="font-medium">Add Asset</span>
          </button>
          <button 
            onClick={() => openAddModal(true)}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white text-zinc-900 border border-zinc-200 px-4 py-2.5 rounded-xl hover:bg-zinc-50 transition-all shadow-sm active:scale-95"
          >
            <ICONS.TrendingDown size={18} className="text-rose-500" />
            <span className="font-medium">Update Liabilities</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 shadow-sm">
          <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-2">Total Assets</p>
          <p className="text-3xl font-bold text-emerald-900">{formatAmount(data.totalAssetsValue)}</p>
        </div>
        <div className="bg-rose-50 p-6 rounded-2xl border border-rose-100 shadow-sm">
          <p className="text-xs font-bold text-rose-600 uppercase tracking-widest mb-2">Total Liabilities</p>
          <p className="text-3xl font-bold text-rose-900">{formatAmount(data.totalLiabilitiesValue)}</p>
        </div>
        <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 shadow-lg">
          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Net Worth</p>
          <p className="text-3xl font-bold text-white">{formatAmount(data.netWorth)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Assets List */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2 px-1">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
              <ICONS.TrendingUp className="text-emerald-600" size={18} />
            </div>
            Assets
          </h3>
          <div className="space-y-3">
            {data.assets.filter(a => !a.isLiability).map(asset => (
              <motion.div 
                key={asset.id}
                layoutId={asset.id}
                className="group bg-white p-4 rounded-xl border border-zinc-200 shadow-sm flex justify-between items-center hover:border-zinc-300 transition-all cursor-pointer"
                onClick={() => openEditModal(asset)}
              >
                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-zinc-50 text-zinc-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 rounded-lg transition-colors">
                    <ICONS.Banknote size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-zinc-900">{asset.name}</p>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                      {ASSET_CATEGORIES.find(c => c.value === asset.category)?.label || asset.category}
                    </p>
                  </div>
                </div>
                <div className="text-right flex items-center gap-4">
                  <p className="font-bold text-zinc-900">{formatAmount(asset.convertedValue)}</p>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDelete(asset.id); }}
                    className="opacity-0 group-hover:opacity-100 p-2 text-zinc-400 hover:text-rose-500 transition-all"
                  >
                    <ICONS.Close size={16} />
                  </button>
                </div>
              </motion.div>
            ))}
            {data.assets.filter(a => !a.isLiability).length === 0 && (
              <div className="text-center py-12 bg-zinc-50 rounded-2xl border border-dashed border-zinc-200">
                <p className="text-zinc-400 text-sm">No assets recorded yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Liabilities List */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2 px-1">
            <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center">
              <ICONS.TrendingDown className="text-rose-600" size={18} />
            </div>
            Liabilities
          </h3>
          <div className="space-y-3">
            {data.assets.filter(a => a.isLiability).map(asset => (
              <motion.div 
                key={asset.id}
                layoutId={asset.id}
                className="group bg-white p-4 rounded-xl border border-zinc-200 shadow-sm flex justify-between items-center hover:border-zinc-300 transition-all cursor-pointer"
                onClick={() => openEditModal(asset)}
              >
                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-zinc-50 text-zinc-400 group-hover:bg-rose-50 group-hover:text-rose-600 rounded-lg transition-colors">
                    <ICONS.CreditCard size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-zinc-900">{asset.name}</p>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                      {LIABILITY_CATEGORIES.find(c => c.value === asset.category)?.label || asset.category}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-bold text-rose-600">-{formatAmount(asset.convertedValue)}</p>
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleWriteOff(asset.id); }}
                      className="text-[10px] font-bold text-rose-500 hover:underline uppercase tracking-wider"
                    >
                      Write Off
                    </button>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDelete(asset.id); }}
                    className="opacity-0 group-hover:opacity-100 p-2 text-zinc-400 hover:text-rose-500 transition-all"
                  >
                    <ICONS.Close size={16} />
                  </button>
                </div>
              </motion.div>
            ))}
            {data.assets.filter(a => a.isLiability).length === 0 && (
              <div className="text-center py-12 bg-zinc-50 rounded-2xl border border-dashed border-zinc-200">
                <p className="text-zinc-400 text-sm">No liabilities recorded yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold">
                    {editingAsset ? 'Edit' : 'Add'} {newAsset.isLiability ? 'Liability' : 'Asset'}
                  </h2>
                  <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
                    <ICONS.Close size={20} />
                  </button>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Name</label>
                    <input 
                      required
                      type="text" 
                      value={newAsset.name}
                      onChange={e => setNewAsset({...newAsset, name: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                      placeholder={newAsset.isLiability ? "e.g. Credit Card Bill" : "e.g. Savings Account"}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Category</label>
                      <select 
                        value={newAsset.category}
                        onChange={e => setNewAsset({...newAsset, category: e.target.value})}
                        className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none bg-white transition-all"
                      >
                        {categories.map(cat => (
                          <option key={cat.value} value={cat.value}>{cat.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Currency</label>
                      <select 
                        value={newAsset.currency}
                        onChange={e => setNewAsset({...newAsset, currency: e.target.value})}
                        className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none bg-white transition-all"
                      >
                        <option value="USD">USD</option>
                        <option value="NTD">NTD</option>
                        <option value="RMB">RMB</option>
                        <option value="SGD">SGD</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Current Value</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold">
                        {newAsset.currency}
                      </div>
                      <input 
                        required
                        type="number" 
                        step="0.01"
                        value={newAsset.currentValue}
                        onChange={e => setNewAsset({...newAsset, currentValue: e.target.value})}
                        className="w-full pl-16 pr-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all font-bold text-lg"
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="pt-6 flex gap-3">
                    {editingAsset && (
                      <button 
                        type="button"
                        onClick={() => handleDelete(editingAsset.id)}
                        className="px-4 py-3 rounded-xl border border-rose-100 text-rose-500 font-bold hover:bg-rose-50 transition-all active:scale-95"
                      >
                        Delete
                      </button>
                    )}
                    <button 
                      type="submit"
                      className="flex-1 px-4 py-3 rounded-xl bg-zinc-900 text-white font-bold hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-200 active:scale-95"
                    >
                      {editingAsset ? 'Update' : 'Save'} {newAsset.isLiability ? 'Liability' : 'Asset'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Assets;
