import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Utensils, ClipboardList, CheckCircle2, AlertCircle, Clock, ChevronRight, User, GraduationCap } from 'lucide-react';
import { DEPARTMENTS, YEARS, FOOD_OPTIONS, FoodChoice } from './constants';

export default function App() {
  const [view, setView] = useState<'student' | 'admin'>('student');
  const [config, setConfig] = useState<{ cutoffHour: number; isPastCutoff: boolean; dayOfWeek: number } | null>(null);

  useEffect(() => {
    fetch('/api/config')
      .then(res => res.json())
      .then(setConfig);
  }, []);

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-slate-900 font-sans">
      <nav className="bg-white border-b border-black/5 px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-500 p-2 rounded-lg">
            <Utensils className="text-white w-5 h-5" />
          </div>
          <h1 className="font-semibold text-lg tracking-tight">Hostel Food Manager</h1>
        </div>
        <div className="flex gap-2 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setView('student')}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              view === 'student' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Student
          </button>
          <button
            onClick={() => setView('admin')}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              view === 'admin' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Warden
          </button>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto p-6">
        <AnimatePresence mode="wait">
          {view === 'student' ? (
            <StudentView config={config} />
          ) : (
            <AdminView />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function StudentView({ config }: { config: any }) {
  const [formData, setFormData] = useState({
    studentName: '',
    department: '',
    year: '',
    choice: '' as FoodChoice | '',
  });
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  if (!config) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div></div>;

  const isEggDay = FOOD_OPTIONS.EGG_DAYS.includes(config.dayOfWeek);
  const isVegNonVegDay = FOOD_OPTIONS.VEG_NONVEG_DAYS.includes(config.dayOfWeek);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.department || !formData.year || !formData.choice) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    setStatus('submitting');
    try {
      const res = await fetch('/api/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus('success');
      } else {
        setErrorMsg(data.error || 'Failed to submit preference.');
        setStatus('error');
      }
    } catch (err) {
      setErrorMsg('Network error. Please try again.');
      setStatus('error');
    }
  };

  if (status === 'success') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl p-12 text-center shadow-sm border border-black/5"
      >
        <div className="bg-emerald-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="text-emerald-600 w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Preference Submitted!</h2>
        <p className="text-slate-500 mb-8">Your food choice for today has been recorded successfully.</p>
        <button
          onClick={() => {
            setFormData({ ...formData, choice: '' });
            setStatus('idle');
          }}
          className="bg-emerald-500 text-white px-8 py-3 rounded-2xl font-semibold hover:bg-emerald-600 transition-colors"
        >
          Submit Another
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-black/5">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Daily Preference</h2>
            <p className="text-slate-500">Submit your choice before {config.cutoffHour}:00 AM</p>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${config.isPastCutoff ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
            <Clock className="w-4 h-4" />
            {config.isPastCutoff ? 'Cutoff Passed' : 'Open for Submission'}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <User className="w-3 h-3" /> Name (Optional)
              </label>
              <input
                type="text"
                placeholder="Enter your name"
                className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 transition-all"
                value={formData.studentName}
                onChange={e => setFormData({ ...formData, studentName: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <GraduationCap className="w-3 h-3" /> Department *
              </label>
              <select
                required
                className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 transition-all appearance-none"
                value={formData.department}
                onChange={e => setFormData({ ...formData, department: e.target.value })}
              >
                <option value="">Select Department</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <ClipboardList className="w-3 h-3" /> Year *
              </label>
              <select
                required
                className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 transition-all appearance-none"
                value={formData.year}
                onChange={e => setFormData({ ...formData, year: e.target.value })}
              >
                <option value="">Select Year</option>
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Select Food Choice *</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {isEggDay ? (
                <>
                  <ChoiceCard
                    selected={formData.choice === 'egg'}
                    onClick={() => setFormData({ ...formData, choice: 'egg' })}
                    label="Need Egg"
                    icon="🥚"
                  />
                  <ChoiceCard
                    selected={formData.choice === 'skip_egg'}
                    onClick={() => setFormData({ ...formData, choice: 'skip_egg' })}
                    label="Skip Egg"
                    icon="🚫"
                  />
                </>
              ) : isVegNonVegDay ? (
                <>
                  <ChoiceCard
                    selected={formData.choice === 'veg'}
                    onClick={() => setFormData({ ...formData, choice: 'veg' })}
                    label="Veg"
                    icon="🥗"
                  />
                  <ChoiceCard
                    selected={formData.choice === 'non_veg'}
                    onClick={() => setFormData({ ...formData, choice: 'non_veg' })}
                    label="Non-Veg"
                    icon="🍗"
                  />
                  <ChoiceCard
                    selected={formData.choice === 'skip'}
                    onClick={() => setFormData({ ...formData, choice: 'skip' })}
                    label="Skip Meal"
                    icon="🚫"
                  />
                </>
              ) : (
                <div className="col-span-full p-6 bg-slate-50 rounded-2xl text-center text-slate-500 italic">
                  No special menu for today. Standard meal served.
                </div>
              )}
            </div>
          </div>

          {status === 'error' && (
            <div className="bg-red-50 text-red-600 p-4 rounded-2xl flex items-center gap-3">
              <AlertCircle className="w-5 h-5" />
              <p className="text-sm font-medium">{errorMsg}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={config.isPastCutoff || status === 'submitting'}
            className={`w-full py-4 rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2 ${
              config.isPastCutoff
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20'
            }`}
          >
            {status === 'submitting' ? 'Submitting...' : 'Submit Preference'}
            <ChevronRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </motion.div>
  );
}

function ChoiceCard({ selected, onClick, label, icon }: { selected: boolean; onClick: () => void; label: string; icon: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`p-6 rounded-2xl border-2 transition-all text-center group ${
        selected
          ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
          : 'border-slate-100 bg-slate-50 hover:border-emerald-200 text-slate-600'
      }`}
    >
      <div className="text-3xl mb-2 group-hover:scale-110 transition-transform">{icon}</div>
      <div className="font-bold">{label}</div>
    </button>
  );
}

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

function AdminView() {
  const [stats, setStats] = useState<{ summary: any[]; deptWise: any[]; submissions: any[]; } | null>(null);
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setIsAuthenticated(true);
      fetchStats(password);
    } else {
      setError('Invalid password');
    }
  };

  const fetchStats = (pwd: string) => {
    fetch(`/api/stats?password=${encodeURIComponent(pwd)}`)
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch stats');
        return res.json();
      })
      .then(setStats)
      .catch(err => {
        setError('Failed to load statistics. Please try again.');
        setIsAuthenticated(false);
      });
  };

  if (!isAuthenticated) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto bg-white p-8 rounded-3xl shadow-sm border border-black/5"
      >
        <h3 className="text-xl font-bold mb-6 text-center">Warden Login</h3>
        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="password"
            placeholder="Enter Warden Password"
            className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 transition-all"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button
            type="submit"
            className="w-full bg-emerald-500 text-white py-3 rounded-2xl font-bold hover:bg-emerald-600 transition-all"
          >
            Login
          </button>
        </form>
      </motion.div>
    );
  }

  if (!stats || !stats.summary || !stats.deptWise) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div></div>;

  const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#64748b', '#3b82f6'];

  const choiceLabels: Record<string, string> = {
    egg: 'Need Egg',
    skip_egg: 'Skip Egg',
    veg: 'Veg',
    non_veg: 'Non-Veg',
    skip: 'Skip Meal'
  };

  const chartData = stats?.summary.map(item => ({
    name: item.choice === "egg" ? "Need Egg"
         : item.choice === "skip_egg" ? "Skip Egg"
         : item.choice,
    value: item.count
  })) || [];



  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-black/5 md:col-span-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-6">Today's Summary</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry, index) => (
                     <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                   ))}
                 </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-black/5 flex flex-col justify-center items-center">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 text-center w-full">Total Submissions</h3>
          <div className="text-5xl font-black text-emerald-500 mb-2">
            {stats.summary.reduce((acc, curr) => acc + curr.count, 0)}
          </div>
          <p className="text-slate-400 text-sm">Students Responded</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-black/5 overflow-hidden">
        <div className="p-6 border-b border-slate-50">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Department-wise Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Department</th>
                {Object.values(choiceLabels).map(label => (
                  <th key={label} className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 text-center">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {DEPARTMENTS.map(dept => {
                const deptStats = stats.deptWise.filter(d => d.department === dept);
                if (deptStats.length === 0) return null;
                return (
                  <tr key={dept} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-700">{dept}</td>
                    {Object.keys(choiceLabels).map(choiceKey => {
                      const count = deptStats.find(s => s.choice === choiceKey)?.count || 0;
                      return (
                        <td key={choiceKey} className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center justify-center min-w-[2rem] h-8 rounded-lg font-medium ${count > 0 ? 'bg-emerald-50 text-emerald-600' : 'text-slate-300'}`}>
                            {count}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-black/5 overflow-hidden">
  <div className="p-6 border-b border-slate-50">
    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
      Today's Submissions
    </h3>
  </div>

  <div className="overflow-x-auto">
    <table className="w-full text-left border-collapse">
      <thead>
        <tr className="bg-slate-50">
          <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Name</th>
          <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Department</th>
          <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Year</th>
          <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Choice</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-50">
        {stats?.submissions?.map((item, index) => (
          <tr key={index} className="hover:bg-slate-50/50 transition-colors">
            <td className="px-6 py-4 font-medium text-slate-700">
              {item.student_name || "Anonymous"}
            </td>
            <td className="px-6 py-4 text-slate-600">
              {item.department}
            </td>
            <td className="px-6 py-4 text-slate-600">
              {item.year}
            </td>
            <td className="px-6 py-4 text-slate-600">
              {choiceLabels[item.choice] || item.choice}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
</div>
    </motion.div>
  );
}
