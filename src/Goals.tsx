import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ICONS, SavingGoal } from './types';
import { format, differenceInDays, addDays } from 'date-fns';
import { useCurrency } from './CurrencyContext';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';

const Goals: React.FC = () => {
  const { formatAmount, convertAmount, currency: baseCurrency } = useCurrency();
  const [goals, setGoals] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newGoal, setNewGoal] = useState({
    name: '',
    targetAmount: '',
    currentAmount: '0',
    currency: baseCurrency,
    deadline: format(addDays(new Date(), 365), 'yyyy-MM-dd'),
    notes: ''
  });

  useEffect(() => {
    setNewGoal(prev => ({ ...prev, currency: baseCurrency }));
  }, [baseCurrency]);

  const fetchData = async () => {
    const res = await fetch('/api/v1/goals');
    const data = await res.json();
    setGoals(data.goals.map((g: any) => ({
      ...g,
      convertedCurrent: convertAmount(parseFloat(g.currentAmount), g.currency),
      convertedTarget: convertAmount(parseFloat(g.targetAmount), g.currency)
    })));
  };

  useEffect(() => {
    fetchData();
  }, [baseCurrency]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newGoal)
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchData();
        setNewGoal({
          name: '',
          targetAmount: '',
          currentAmount: '0',
          currency: baseCurrency,
          deadline: format(addDays(new Date(), 365), 'yyyy-MM-dd'),
          notes: ''
        });
      }
    } catch (err) {
      console.error('Failed to create goal', err);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Saving Goals</h1>
          <p className="text-zinc-500">Track your progress towards your dreams.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-zinc-900 text-white px-4 py-2 rounded-xl hover:bg-zinc-800 transition-colors"
        >
          <ICONS.Plus size={20} />
          <span>New Goal</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {goals.map((goal) => {
          const progress = (parseFloat(goal.currentAmount) / parseFloat(goal.targetAmount)) * 100;
          
          const startDate = new Date(goal.startDate);
          const deadlineDate = new Date(goal.deadline);
          const today = new Date();
          
          const totalDays = Math.max(1, differenceInDays(deadlineDate, startDate));
          const daysElapsed = Math.max(0, differenceInDays(today, startDate));
          
          // Ideal progress line
          const expectedProgressRatio = Math.min(1, daysElapsed / totalDays);
          const expectedAmount = parseFloat(goal.targetAmount) * expectedProgressRatio;
          
          const isOnTrack = parseFloat(goal.currentAmount) >= expectedAmount;
          const statusText = isOnTrack ? 'On Track' : 'Behind';
          
          const weeklyTarget = parseFloat(goal.targetAmount) / (totalDays / 7);

          // Chart Data: Show a more detailed path
          const chartData = [
            { name: 'Start', target: 0, actual: 0 },
            { name: 'Today', target: expectedAmount, actual: parseFloat(goal.currentAmount) },
            { name: 'Deadline', target: parseFloat(goal.targetAmount) }
          ];

          return (
            <motion.div 
              key={goal.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm flex flex-col"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-3">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                    <ICONS.Goals size={24} />
                  </div>
                  <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase self-start mt-1 ${isOnTrack ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {statusText}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-zinc-500 uppercase tracking-widest">Deadline</p>
                  <p className="text-sm font-bold text-zinc-900">{format(deadlineDate, 'MMM d, yyyy')}</p>
                </div>
              </div>

              <div className="mb-4">
                <h3 className="text-xl font-bold text-zinc-900 mb-1">{goal.name}</h3>
                <p className="text-xs text-zinc-500 mb-2">Required: <span className="font-bold text-zinc-700">{formatAmount(convertAmount(weeklyTarget, goal.currency))}</span> / week</p>
                <p className="text-sm text-zinc-500 line-clamp-1">{goal.notes || 'No notes provided.'}</p>
              </div>

              <div className="h-32 mb-4 -mx-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorTarget" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#e4e4e7" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#e4e4e7" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={isOnTrack ? "#10b981" : "#f43f5e"} stopOpacity={0.3}/>
                        <stop offset="95%" stopColor={isOnTrack ? "#10b981" : "#f43f5e"} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" hide />
                    <YAxis hide domain={[0, 'auto']} />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-white p-2 border border-zinc-200 rounded-lg shadow-sm text-[10px]">
                              <p className="font-bold">{payload[0].payload.name}</p>
                              <p className="text-zinc-500">Target: {formatAmount(convertAmount(payload[0].value as number, goal.currency))}</p>
                              {payload[1] && payload[1].value !== undefined && (
                                <p className={isOnTrack ? "text-emerald-600 font-bold" : "text-rose-600 font-bold"}>
                                  Actual: {formatAmount(convertAmount(payload[1].value as number, goal.currency))}
                                </p>
                              )}
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <ReferenceLine y={parseFloat(goal.targetAmount)} stroke="#e4e4e7" strokeDasharray="3 3" />
                    <Area 
                      type="monotone" 
                      dataKey="target" 
                      stroke="#d4d4d8" 
                      strokeWidth={1}
                      strokeDasharray="5 5"
                      fillOpacity={1} 
                      fill="url(#colorTarget)" 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="actual" 
                      stroke={isOnTrack ? "#10b981" : "#f43f5e"} 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorActual)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="flex-1 flex flex-col justify-end">
                <div className="flex justify-between items-end mb-2">
                  <div>
                    <p className="text-xs text-zinc-500 uppercase tracking-wider">Saved</p>
                    <p className="text-2xl font-bold text-zinc-900">{formatAmount(goal.convertedCurrent)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-zinc-500 uppercase tracking-wider">Target</p>
                    <p className="text-sm font-bold text-zinc-500">{formatAmount(goal.convertedTarget)}</p>
                  </div>
                </div>
                <div className="h-3 bg-zinc-100 rounded-full overflow-hidden border border-zinc-200">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(progress, 100)}%` }}
                    className="h-full bg-emerald-500 rounded-full"
                  />
                </div>
                <div className="flex justify-between items-center mt-2">
                  <p className="text-xs font-medium text-zinc-500">{progress.toFixed(1)}% Complete</p>
                  <p className="text-xs font-bold text-emerald-600">
                    {formatAmount(goal.convertedTarget - goal.convertedCurrent)} left
                  </p>
                </div>
              </div>
            </motion.div>
          );
        })}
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
              <h2 className="text-2xl font-bold mb-6">Create New Goal</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Goal Name</label>
                  <input 
                    required
                    type="text" 
                    value={newGoal.name}
                    onChange={e => setNewGoal({...newGoal, name: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                    placeholder="e.g. Dream Vacation"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Target Amount</label>
                    <input 
                      required
                      type="number" 
                      step="0.01"
                      value={newGoal.targetAmount}
                      onChange={e => setNewGoal({...newGoal, targetAmount: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Currency</label>
                    <select 
                      value={newGoal.currency}
                      onChange={e => setNewGoal({...newGoal, currency: e.target.value})}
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
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Initial Savings</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={newGoal.currentAmount}
                      onChange={e => setNewGoal({...newGoal, currentAmount: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Deadline</label>
                    <input 
                      required
                      type="date" 
                      value={newGoal.deadline}
                      onChange={e => setNewGoal({...newGoal, deadline: e.target.value})}
                      className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">Notes</label>
                  <textarea 
                    value={newGoal.notes}
                    onChange={e => setNewGoal({...newGoal, notes: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none resize-none"
                    rows={3}
                    placeholder="Why are you saving for this?"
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

export default Goals;
