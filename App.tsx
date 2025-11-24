import React, { useState, useRef } from 'react';
import Header from './components/Header';
import MetricsChart from './components/MetricsChart';
import { analyzeImageFor3D, checkApiKey, requestApiKey } from './services/geminiService';
import { AppState, AnalysisResult, ObjectMetrics, HistoryItem, PipelineStatus } from './types';
import { ArrowUpTrayIcon, SparklesIcon, ExclamationTriangleIcon, CalculatorIcon, ClockIcon, PlusIcon, ArrowPathIcon, CheckCircleIcon, CurrencyEuroIcon, WrenchScrewdriverIcon, TrophyIcon, BanknotesIcon, ChartPieIcon, PencilSquareIcon, PhotoIcon, LinkIcon, ArchiveBoxIcon, CheckBadgeIcon, TagIcon, CalendarDaysIcon } from '@heroicons/react/24/outline';

// Ensure global types are recognized
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    aistudio?: AIStudio;
  }
}

// Pricing Logic Helper
const calculateQuote = (analysis: AnalysisResult) => {
  const metrics = analysis.metrics;
  const category = analysis.category;

  let minPrice = 150;
  let maxPrice = 350;

  if (category === 'Simple Accessory') {
    minPrice = 150;
    maxPrice = 190; 
  } else if (category === 'Standard Prop') {
    minPrice = 190;
    maxPrice = 280; 
  } else {
    minPrice = 280;
    maxPrice = 350;
  }

  const difficultyScore = (
    (metrics.complexity * 0.60) + 
    (metrics.geometric * 0.25) +
    (metrics.organic * 0.15)
  );

  const normalizedRaw = Math.min(Math.max(difficultyScore / 100, 0), 1);
  const curveFactor = Math.pow(normalizedRaw, 1.5);
  const estimatedPrice = Math.round(minPrice + (maxPrice - minPrice) * curveFactor);

  let level = category;
  let color = 'text-lime-400';
  let badgeColor = 'bg-lime-900/30 border-lime-500/30 text-lime-400';
  let progressBarColors = "from-lime-700 via-yellow-600 to-red-700";

  if (estimatedPrice > 220 && estimatedPrice <= 280) { 
    color = 'text-amber-400'; 
    badgeColor = 'bg-amber-900/30 border-amber-500/30 text-amber-400';
  }
  if (estimatedPrice > 280) { 
    color = 'text-red-400';
    badgeColor = 'bg-red-900/30 border-red-500/30 text-red-400';
  }

  return { 
    price: estimatedPrice, 
    level, 
    color, 
    badgeColor,
    progressBarColors,
    rawScore: difficultyScore 
  };
};

const IntroHeader = () => (
  <div className="relative overflow-hidden rounded-xl border border-stone-800 bg-[#141210] mb-12 shadow-2xl shadow-black/50">
    <div className="absolute inset-0 bg-[linear-gradient(to_right,#2a2724_1px,transparent_1px),linear-gradient(to_bottom,#2a2724_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-40 pointer-events-none" />
    <div className="absolute top-0 right-0 w-96 h-96 bg-lime-900/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/2" />
    <div className="relative z-10 flex flex-col md:flex-row items-center justify-between p-8 md:p-12 gap-8">
      <div className="space-y-6 max-w-2xl text-center md:text-left order-2 md:order-1">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-900/80 border border-stone-700 backdrop-blur-sm text-lime-500 text-[10px] font-mono tracking-widest uppercase shadow-lg">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-lime-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-lime-500"></span>
          </span>
          System Online
        </div>
        <h1 className="text-3xl md:text-5xl font-bold text-stone-100 uppercase tracking-tight leading-tight">
          3D Asset <span className="text-transparent bg-clip-text bg-gradient-to-r from-lime-400 to-yellow-600">Pricing</span> Intelligence
        </h1>
        <p className="text-stone-400 text-sm md:text-base leading-relaxed max-w-xl mx-auto md:mx-0 font-light">
          Upload a reference photo to instantly calculate production costs. 
          Our algorithm analyzes geometry, texture density, and surface topology to generate 
          precise complexity ratings and hour estimates.
        </p>
      </div>
      <div className="flex-shrink-0 relative group order-1 md:order-2">
         <div className="absolute inset-0 bg-lime-500/5 blur-2xl rounded-full group-hover:bg-lime-500/10 transition-all duration-700" />
         <div className="relative bg-[#0f0e0d] border border-stone-800 p-8 rounded-lg shadow-2xl flex flex-col items-center text-center backdrop-blur-sm ring-1 ring-white/5">
            <div className="text-[9px] font-mono text-stone-600 uppercase mb-3 tracking-[0.2em] border-b border-stone-900 pb-2 w-full">Powered By</div>
            <div className="flex flex-col leading-[0.85] select-none py-2">
              <span className="text-6xl font-black text-stone-200 tracking-tighter drop-shadow-lg">Nok.</span>
              <span className="text-6xl font-black text-stone-200 tracking-tighter drop-shadow-lg">army</span>
            </div>
            <div className="w-full h-px bg-gradient-to-r from-transparent via-lime-900 to-transparent my-3"></div>
            <span className="text-[10px] font-mono text-lime-700 uppercase tracking-[0.3em] font-bold">No Kill Army</span>
         </div>
      </div>
    </div>
  </div>
);

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<'dashboard' | 'productList' | 'developer'>('dashboard');
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [progressMsg, setProgressMsg] = useState<string>('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  // Drag and Drop State
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit/Approve Modal State
  const [editingItem, setEditingItem] = useState<HistoryItem | null>(null);
  const [editFormData, setEditFormData] = useState<{
    name: string;
    brand: string;
    producer: string;
    producerUrl: string;
    refImages: string[];
  }>({ name: '', brand: '', producer: '', producerUrl: '', refImages: [] });

  const priceData = analysis ? calculateQuote(analysis) : { price: 0, level: 'N/A', width: '0%', color: '', badgeColor: '', progressBarColors: '', rawScore: 0 };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
        setError("Invalid file type. Please upload an image.");
        return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => {
      if (evt.target?.result) {
        const base64Data = (evt.target.result as string).split(',')[1];
        setImageFile(base64Data);
        setMimeType(file.type);
        setAnalysis(null);
        setError(null);
        setState(AppState.IDLE);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleProcess = async () => {
    if (!imageFile) return;

    try {
      const hasKey = await checkApiKey();
      if (!hasKey) {
        await requestApiKey();
      }

      setState(AppState.ANALYZING);
      setProgressMsg("Analyzing geometry and estimating production hours...");
      
      const analysisData = await analyzeImageFor3D(imageFile, mimeType);
      setAnalysis(analysisData);
      
      const newItem: HistoryItem = {
        id: Date.now(),
        image: imageFile,
        analysis: analysisData,
        timestamp: Date.now(),
        status: 'pending',
        actualCost: '',
        referenceImages: []
      };
      setHistory(prev => [newItem, ...prev]);

      setState(AppState.COMPLETE);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred processing the model.");
      setState(AppState.ERROR);
    }
  };

  const handleReset = () => {
    setImageFile(null);
    setAnalysis(null);
    setState(AppState.IDLE);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setImageFile(item.image);
    setAnalysis(item.analysis);
    setState(AppState.COMPLETE);
    setCurrentView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Category Override Handler ---
  const handleCategoryOverride = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!analysis) return;
    const newCategory = e.target.value as any;
    const updatedAnalysis = { ...analysis, category: newCategory };
    setAnalysis(updatedAnalysis);
    
    // Also update history if the item exists there
    setHistory(prev => prev.map(item => {
      // Find the most recent matching item to update, simplistic approach
      if (item.image === imageFile && item.status === 'pending') {
         return { ...item, analysis: updatedAnalysis };
      }
      return item;
    }));
  };

  // --- Product List Handlers ---

  const openApproveModal = (item: HistoryItem) => {
    setEditingItem(item);
    setEditFormData({
      name: item.analysis.name,
      brand: item.brand || '',
      producer: item.producer || '',
      producerUrl: item.producerUrl || '',
      refImages: item.referenceImages || []
    });
  };

  const handleAddRefImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          const base64 = (evt.target.result as string).split(',')[1];
          setEditFormData(prev => ({
            ...prev,
            refImages: [...prev.refImages, base64]
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const saveProductSpecs = () => {
    if (!editingItem) return;
    setHistory(prev => prev.map(item => {
      if (item.id === editingItem.id) {
        return {
          ...item,
          status: 'approved', // Automatically approve on save
          analysis: { ...item.analysis, name: editFormData.name },
          brand: editFormData.brand,
          producer: editFormData.producer,
          producerUrl: editFormData.producerUrl,
          referenceImages: editFormData.refImages
        };
      }
      return item;
    }));
    setEditingItem(null);
  };

  const handleStatusChange = (id: number, newStatus: PipelineStatus) => {
    setHistory(prev => prev.map(item => 
      item.id === id ? { ...item, status: newStatus } : item
    ));
  };

  const updateActualCost = (id: number, value: string) => {
    setHistory(prev => prev.map(item => 
      item.id === id ? { ...item, actualCost: value } : item
    ));
  };

  // --- Developer View Handlers ---
  const handleFinalModelUpload = (id: number, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const fileName = e.target.files[0].name;
      setHistory(prev => prev.map(item => 
        item.id === id ? { ...item, finalModel: fileName, status: 'completed' } : item
      ));
    }
  };

  // Helper Functions for Developer View
  const getTimeline = (price: number) => price <= 250 ? "3 Days Max" : "5 Days Max";
  
  const getComplexityTag = (score: number) => {
    if (score < 35) return { label: 'LOW CPLX', color: 'text-green-400 bg-green-900/20 border-green-700/50' };
    if (score < 65) return { label: 'MED CPLX', color: 'text-yellow-400 bg-yellow-900/20 border-yellow-700/50' };
    return { label: 'HIGH CPLX', color: 'text-red-400 bg-red-900/20 border-red-700/50' };
  };

  const getTypeTag = (category: string) => {
    if (category.includes('Weapon')) return { label: 'WEAPON', color: 'text-stone-300 bg-stone-700/50 border-stone-600' };
    return { label: 'ACCESSORY', color: 'text-stone-300 bg-stone-700/50 border-stone-600' };
  };

  // Calculate Totals
  const totalEstimated = history.reduce((acc, item) => acc + calculateQuote(item.analysis).price, 0);
  const totalDeveloped = history.reduce((acc, item) => {
    if (item.status === 'completed' || item.status === 'paid') {
      return acc + (parseFloat(item.actualCost) || 0);
    }
    return acc;
  }, 0);

  // Reusable List Component
  const ProductListTable = () => (
     <div className="glass-panel rounded overflow-hidden border border-stone-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-900/80 text-[10px] font-mono text-stone-500 uppercase tracking-wider">
                <th className="p-4 font-normal">Asset</th>
                <th className="p-4 font-normal">Action</th>
                <th className="p-4 font-normal">Est. Price</th>
                <th className="p-4 font-normal">Est. Time</th>
                <th className="p-4 font-normal">Pipeline Status</th>
                <th className="p-4 font-normal">Actual Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {history.length === 0 ? (
                <tr>
                   <td colSpan={6} className="p-8 text-center text-stone-500 font-mono text-xs">NO ASSETS IN PIPELINE</td>
                </tr>
              ) : (
                history.map((item) => {
                   const quote = calculateQuote(item.analysis);
                   return (
                     <tr key={item.id} className="hover:bg-lime-900/5 transition-colors">
                       <td className="p-4">
                         <div className="flex items-center gap-3">
                           <div className="w-12 h-12 rounded bg-black border border-stone-800 overflow-hidden flex-shrink-0 cursor-pointer" onClick={() => loadHistoryItem(item)}>
                             <img src={`data:${mimeType};base64,${item.image}`} className="w-full h-full object-cover" alt="thumb" />
                           </div>
                           <div>
                             <div className="font-bold text-stone-200 text-sm uppercase cursor-pointer hover:text-lime-400" onClick={() => loadHistoryItem(item)}>{item.analysis.name}</div>
                             <div className="text-[10px] text-stone-500 font-mono">{new Date(item.timestamp).toLocaleDateString()}</div>
                           </div>
                         </div>
                       </td>
                       <td className="p-4">
                         {item.status === 'pending' ? (
                           <button 
                             onClick={() => openApproveModal(item)}
                             className="bg-lime-700 hover:bg-lime-600 text-white text-[10px] font-bold uppercase px-3 py-1.5 rounded flex items-center gap-1 tracking-wider"
                           >
                             <CheckBadgeIcon className="w-3 h-3" /> Approve
                           </button>
                         ) : (
                           <div className="text-[10px] text-stone-500 font-mono uppercase">
                             {item.status === 'approved' ? 'Ready for Dev' : item.status === 'completed' ? 'Dev Complete' : 'In Progress'}
                           </div>
                         )}
                       </td>
                       <td className="p-4 font-mono text-stone-300">
                         €{quote.price}
                       </td>
                       <td className="p-4 font-mono text-stone-400 text-xs">
                         {item.analysis.estimated_hours} Hours
                       </td>
                       <td className="p-4">
                         <select
                           value={item.status}
                           onChange={(e) => handleStatusChange(item.id, e.target.value as PipelineStatus)}
                           className={`w-full bg-stone-950 border border-stone-700 text-xs font-bold uppercase rounded px-2 py-2 focus:outline-none focus:border-lime-500 cursor-pointer ${
                             item.status === 'completed' || item.status === 'paid' ? 'text-lime-500 border-lime-900/50' : 
                             item.status === 'approved' || item.status === 'in_development' ? 'text-amber-500 border-amber-900/50' : 
                             'text-stone-500'
                           }`}
                         >
                           <option value="pending">Pending</option>
                           <option value="approved">Approved</option>
                           <option value="in_development">In Development</option>
                           <option value="completed">Completed</option>
                           <option value="paid">Paid</option>
                         </select>
                       </td>
                       <td className="p-4">
                         <div className="relative max-w-[120px]">
                           <CurrencyEuroIcon className="w-4 h-4 text-stone-500 absolute left-2 top-2.5" />
                           <input 
                             type="number" 
                             value={item.actualCost}
                             onChange={(e) => updateActualCost(item.id, e.target.value)}
                             placeholder="0.00"
                             className="w-full bg-stone-950 border border-stone-700 rounded py-2 pl-8 pr-2 text-sm text-white focus:outline-none focus:border-lime-500 font-mono"
                           />
                         </div>
                       </td>
                     </tr>
                   );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
  );

  return (
    <div className="min-h-screen text-stone-300 selection:bg-lime-500/30 pb-12 font-sans relative">
      <Header currentView={currentView} onNavigate={setCurrentView} />

      {/* APPROVAL / SPEC EDIT MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#1c1917] w-full max-w-2xl border border-lime-500/30 shadow-2xl shadow-lime-900/20 rounded-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-stone-800 bg-lime-900/10 flex items-center justify-between">
              <h3 className="text-lime-400 font-bold uppercase tracking-widest flex items-center gap-2">
                <PencilSquareIcon className="w-5 h-5" /> Mission Specs
              </h3>
              <button onClick={() => setEditingItem(null)} className="text-stone-500 hover:text-white">✕</button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6">
               <div className="grid grid-cols-2 gap-4">
                 <div className="col-span-2">
                   <label className="text-[10px] uppercase font-mono text-stone-500 block mb-1">Asset Designation (Name)</label>
                   <input 
                      type="text" 
                      value={editFormData.name} 
                      onChange={(e) => setEditFormData(prev => ({...prev, name: e.target.value}))}
                      className="w-full bg-black border border-stone-700 rounded px-3 py-2 text-stone-200 focus:border-lime-500 focus:outline-none"
                   />
                 </div>
                 <div>
                   <label className="text-[10px] uppercase font-mono text-stone-500 block mb-1">Manufacturer (Producer)</label>
                   <input 
                      type="text" 
                      value={editFormData.producer} 
                      onChange={(e) => setEditFormData(prev => ({...prev, producer: e.target.value}))}
                      className="w-full bg-black border border-stone-700 rounded px-3 py-2 text-stone-200 focus:border-lime-500 focus:outline-none"
                   />
                 </div>
                 <div>
                   <label className="text-[10px] uppercase font-mono text-stone-500 block mb-1">Brand / Model</label>
                   <input 
                      type="text" 
                      value={editFormData.brand} 
                      onChange={(e) => setEditFormData(prev => ({...prev, brand: e.target.value}))}
                      className="w-full bg-black border border-stone-700 rounded px-3 py-2 text-stone-200 focus:border-lime-500 focus:outline-none"
                   />
                 </div>
                 <div className="col-span-2">
                   <label className="text-[10px] uppercase font-mono text-stone-500 block mb-1">Reference URL</label>
                   <div className="flex gap-2">
                     <div className="bg-stone-800 px-3 py-2 border border-stone-700 rounded-l">
                        <LinkIcon className="w-4 h-4 text-stone-400" />
                     </div>
                     <input 
                        type="text" 
                        value={editFormData.producerUrl} 
                        onChange={(e) => setEditFormData(prev => ({...prev, producerUrl: e.target.value}))}
                        className="w-full bg-black border border-stone-700 rounded-r px-3 py-2 text-stone-200 focus:border-lime-500 focus:outline-none"
                        placeholder="https://..."
                     />
                   </div>
                 </div>
               </div>

               <div>
                 <label className="text-[10px] uppercase font-mono text-stone-500 block mb-2">Intel Imagery (Reference Angles)</label>
                 <div className="flex flex-wrap gap-2 mb-2">
                    {editFormData.refImages.map((img, idx) => (
                      <div key={idx} className="w-16 h-16 rounded border border-stone-600 overflow-hidden relative group">
                        <img src={`data:image/jpeg;base64,${img}`} className="w-full h-full object-cover" />
                        <button 
                          onClick={() => setEditFormData(prev => ({...prev, refImages: prev.refImages.filter((_, i) => i !== idx)}))}
                          className="absolute inset-0 bg-red-900/80 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center font-bold text-xs"
                        >✕</button>
                      </div>
                    ))}
                    <label className="w-16 h-16 rounded border border-dashed border-stone-600 hover:border-lime-500 hover:bg-lime-900/10 flex flex-col items-center justify-center cursor-pointer transition-colors">
                       <PlusIcon className="w-6 h-6 text-stone-500" />
                       <input type="file" className="hidden" accept="image/*" onChange={handleAddRefImage} />
                    </label>
                 </div>
                 <p className="text-[10px] text-stone-600 font-mono">Upload all required angles for the 3D developer (Front, Side, Top, Detail).</p>
               </div>
            </div>

            <div className="p-4 border-t border-stone-800 bg-black flex justify-end gap-3">
              <button onClick={() => setEditingItem(null)} className="px-4 py-2 text-stone-500 hover:text-stone-300 font-bold uppercase text-xs">Cancel</button>
              <button onClick={saveProductSpecs} className="px-6 py-2 bg-lime-700 hover:bg-lime-600 text-white font-bold uppercase text-xs rounded tracking-wider shadow-lg shadow-lime-900/20">
                Approve & Assign
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto p-4 md:p-8 space-y-8">
        
        {/* DASHBOARD VIEW */}
        {currentView === 'dashboard' && (
          <>
            <IntroHeader />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative">
              {state === AppState.COMPLETE && (
                <div className="absolute -top-12 right-0 flex justify-end z-20">
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-2 px-4 py-2 bg-lime-800 hover:bg-lime-700 text-white text-sm font-bold tracking-wide rounded border border-lime-600/50 shadow-lg shadow-lime-900/20 uppercase transition-all"
                  >
                    <PlusIcon className="w-5 h-5" />
                    New Quote
                  </button>
                </div>
              )}

              {/* Left Column: Input Source */}
              <div className="space-y-6">
                <div className="flex items-center gap-2 mb-2 border-b border-stone-800 pb-2">
                  <span className="text-xs font-mono text-lime-500 bg-lime-900/20 px-1">01</span>
                  <h2 className="text-sm font-bold text-stone-400 tracking-widest uppercase">Target Asset</h2>
                </div>
                
                <div 
                  className={`glass-panel rounded p-1 overflow-hidden relative group transition-all duration-300 ${isDragging ? 'border-lime-500 ring-2 ring-lime-500/20 bg-lime-900/10' : 'hover:border-lime-500/30'}`}
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  onDrop={onDrop}
                >
                  <div className={`bg-[#151413] rounded min-h-[400px] flex flex-col items-center justify-center relative border border-stone-800 overflow-hidden transition-colors ${isDragging ? 'bg-[#1a1c18]' : ''}`}>
                    {imageFile ? (
                      <img 
                        src={`data:${mimeType};base64,${imageFile}`} 
                        alt="Source" 
                        className="w-full h-full object-contain max-h-[500px]" 
                      />
                    ) : (
                      <div className="text-center p-8 space-y-4 pointer-events-none">
                        <div className={`w-20 h-20 rounded-full bg-stone-900/50 flex items-center justify-center mx-auto border border-stone-700 transition-colors ${isDragging ? 'border-lime-500 bg-lime-900/20' : 'group-hover:border-lime-500/50'}`}>
                          <ArrowUpTrayIcon className={`w-8 h-8 transition-colors ${isDragging ? 'text-lime-500' : 'text-stone-500 group-hover:text-lime-500'}`} />
                        </div>
                        <div>
                          <h3 className={`text-lg font-medium uppercase tracking-wide transition-colors ${isDragging ? 'text-lime-400' : 'text-stone-200'}`}>
                            {isDragging ? 'Drop File Here' : 'Upload Reference'}
                          </h3>
                          <p className="text-sm text-stone-500 mt-1 font-mono">Drag & Drop or Click</p>
                          <p className="text-[10px] text-stone-600 mt-1 font-mono">JPG, PNG - Max 5MB</p>
                        </div>
                        <button 
                          onClick={() => fileInputRef.current?.click()}
                          className="pointer-events-auto px-6 py-2 bg-stone-800 hover:bg-lime-900/50 hover:text-lime-400 border border-stone-700 hover:border-lime-500/50 text-stone-300 text-sm font-bold uppercase tracking-wider rounded transition-all"
                        >
                          Select File
                        </button>
                      </div>
                    )}
                    
                    {state === AppState.ANALYZING && (
                      <div className="absolute inset-0 bg-black/60 z-10 pointer-events-none">
                         <div className="w-full h-1 bg-lime-500/50 shadow-[0_0_15px_rgba(132,204,22,0.8)] animate-scan" />
                         <div className="absolute bottom-4 left-4 font-mono text-xs text-lime-500 bg-black/50 px-2">SCANNING GEOMETRY...</div>
                      </div>
                    )}

                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileSelect} 
                      className="hidden" 
                      accept="image/*"
                    />
                  </div>
                </div>

                {imageFile && state === AppState.IDLE && (
                   <div className="space-y-4">
                     <button
                       onClick={handleProcess}
                       className="w-full flex items-center justify-center gap-2 px-8 py-4 bg-lime-700 text-white font-bold rounded hover:bg-lime-600 transition-all shadow-[0_0_20px_rgba(132,204,22,0.15)] uppercase tracking-wider text-sm"
                     >
                       <CalculatorIcon className="w-5 h-5" />
                       Analyze & Calculate
                     </button>
                   </div>
                )}

                {state === AppState.ANALYZING && (
                  <div className="glass-panel p-6 rounded border border-lime-500/20 relative overflow-hidden">
                    <div className="absolute top-0 left-0 h-0.5 bg-lime-500 animate-[loading_2s_ease-in-out_infinite] w-full origin-left"></div>
                    <div className="flex items-center gap-4">
                      <div className="relative w-8 h-8 flex-shrink-0">
                        <span className="absolute w-full h-full border-2 border-lime-900 border-t-lime-500 rounded-full animate-spin"></span>
                      </div>
                      <div>
                        <h4 className="font-mono text-sm text-lime-500 font-bold uppercase tracking-wider mb-1">Processing Data</h4>
                        <p className="text-xs text-stone-500 font-mono">{progressMsg}</p>
                      </div>
                    </div>
                  </div>
                )}

                {state === AppState.ERROR && error && (
                  <div className="p-4 bg-red-900/10 border border-red-500/30 text-red-400 rounded flex items-start gap-3">
                    <ExclamationTriangleIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div className="text-sm font-mono">{error}</div>
                  </div>
                )}
              </div>

              {/* Right Column: Quote & Analysis */}
              <div className="space-y-6">
                <div className="flex items-center gap-2 mb-2 border-b border-stone-800 pb-2">
                  <span className="text-xs font-mono text-lime-500 bg-lime-900/20 px-1">02</span>
                  <h2 className="text-sm font-bold text-stone-400 tracking-widest uppercase">Estimate Data</h2>
                </div>

                {/* Pricing Card */}
                <div className={`glass-panel rounded p-6 transition-all duration-700 ${analysis ? 'opacity-100 translate-y-0 border-lime-500/30 shadow-lg shadow-black/50' : 'opacity-50 grayscale'}`}>
                  <div className="flex flex-col gap-6">
                     <div className="flex justify-between items-start">
                       <div>
                         <h3 className="text-stone-500 text-[10px] font-mono mb-1 uppercase tracking-widest">
                           {analysis ? analysis.name : "AWAITING DATA"}
                         </h3>
                         <div className="flex items-baseline gap-1">
                           {analysis ? (
                             <>
                               <span className="text-4xl font-bold text-white tracking-tight">€{priceData.price}</span>
                               <span className="text-sm text-stone-500 font-mono">EUR</span>
                             </>
                           ) : (
                             <span className="text-4xl font-bold text-stone-800 tracking-tight">€---</span>
                           )}
                         </div>
                       </div>
                       {analysis && (
                        <div className="flex flex-col items-end gap-1">
                           <div className={`px-3 py-1 rounded border text-[10px] font-bold uppercase tracking-widest ${priceData.badgeColor}`}>
                             {priceData.level}
                           </div>
                        </div>
                       )}
                     </div>
                     
                     {analysis && (
                       <div className="flex justify-end">
                         <select 
                           value={analysis.category} 
                           onChange={handleCategoryOverride}
                           className="bg-black border border-stone-800 text-[10px] text-stone-400 font-mono uppercase px-2 py-1 rounded focus:border-lime-500 outline-none hover:border-stone-600"
                         >
                           <option value="Simple Accessory">Simple Accessory</option>
                           <option value="Standard Prop">Standard Prop</option>
                           <option value="Complex Weapon">Complex Weapon</option>
                           <option value="High-Fidelity Asset">High-Fidelity Asset</option>
                         </select>
                       </div>
                     )}
                     
                     <div className="space-y-2">
                       <div className="flex justify-between text-[10px] font-mono text-stone-600 uppercase">
                         <span>Simple (150€)</span>
                         <span>Complex (350€)</span>
                       </div>
                       <div className="h-1.5 bg-stone-900 rounded-full overflow-hidden relative border border-stone-800">
                         {analysis && (
                           <div 
                              className={`absolute top-0 left-0 h-full bg-gradient-to-r ${priceData.progressBarColors} transition-all duration-1000 ease-out`}
                              style={{ width: `${Math.max((priceData.rawScore), 5)}%` }}
                           />
                         )}
                       </div>
                     </div>

                     {analysis && (
                       <div className="flex items-center gap-3 text-sm text-stone-400 bg-stone-900/50 p-4 rounded border border-stone-800/50">
                          <ClockIcon className="w-5 h-5 text-lime-600" />
                          <div className="flex flex-col">
                            <span className="text-[10px] font-mono text-stone-600 uppercase">Estimated Labor (High Efficiency)</span>
                            <span className="font-bold text-white tracking-wide">{analysis.estimated_hours} Hours</span>
                          </div>
                       </div>
                     )}
                  </div>
                </div>

                {/* Technical Breakdown */}
                <div className={`glass-panel rounded p-6 transition-all duration-500 ${analysis ? 'opacity-100 translate-y-0' : 'opacity-50 grayscale'}`}>
                  <h2 className="text-xs font-bold text-stone-500 mb-6 flex items-center gap-2 uppercase tracking-widest border-b border-stone-800 pb-2">
                    <SparklesIcon className="w-4 h-4 text-lime-600" />
                    Technical Breakdown
                  </h2>
                  
                  {analysis ? (
                    <div className="flex flex-col gap-8">
                       <div className="space-y-4">
                         <div>
                            <h4 className="text-[10px] font-mono text-stone-500 mb-1 uppercase">Asset Description</h4>
                            <p className="text-sm text-stone-300 leading-relaxed font-light">
                              {analysis.description}
                            </p>
                         </div>
                         <div>
                            <h4 className="text-[10px] font-mono text-stone-500 mb-1 uppercase">Production Workflow</h4>
                            <div className="bg-stone-900/30 p-3 rounded border-l-2 border-lime-600">
                              <p className="text-xs text-stone-400 leading-relaxed font-mono">
                                {analysis.modeling_notes}
                              </p>
                            </div>
                         </div>
                       </div>

                       <div className="bg-stone-950/50 rounded-lg p-4 border border-stone-800">
                          <h4 className="text-[10px] font-mono text-stone-500 mb-3 uppercase text-center">Object Complexity Matrix</h4>
                          <div className="h-48">
                             <MetricsChart metrics={analysis.metrics} />
                          </div>
                       </div>
                    </div>
                  ) : (
                    <div className="h-40 flex flex-col items-center justify-center text-stone-700 font-mono text-xs border border-dashed border-stone-800 rounded">
                      <span>AWAITING INPUT...</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* PRODUCT LIST (Restored to Dashboard) */}
            <div className="mt-12 space-y-4">
              <div className="flex items-center gap-2 mb-2 border-b border-stone-800 pb-4">
                 <span className="text-xs font-mono text-lime-500 bg-lime-900/20 px-1">PL</span>
                 <h2 className="text-lg font-bold text-stone-100 tracking-widest uppercase">Product Pipeline</h2>
              </div>
              <ProductListTable />
            </div>
          </>
        )}

        {/* PRODUCT LIST VIEW (Dedicated Page) */}
        {currentView === 'productList' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-2 border-b border-stone-800 pb-4">
               <span className="text-xs font-mono text-lime-500 bg-lime-900/20 px-1">PL</span>
               <h2 className="text-lg font-bold text-stone-100 tracking-widest uppercase">Product Pipeline</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="glass-panel p-6 rounded border-l-4 border-stone-600 flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-stone-500 uppercase tracking-widest mb-1">Total Pipeline Value</h3>
                    <p className="text-3xl font-bold text-stone-200">€{totalEstimated.toLocaleString()}</p>
                  </div>
                  <ChartPieIcon className="w-10 h-10 text-stone-700" />
               </div>
               <div className="glass-panel p-6 rounded border-l-4 border-lime-600 flex items-center justify-between bg-lime-900/10">
                  <div>
                    <h3 className="text-xs font-bold text-lime-500 uppercase tracking-widest mb-1">Costs Developed (Done)</h3>
                    <p className="text-3xl font-bold text-white">€{totalDeveloped.toLocaleString()}</p>
                  </div>
                  <BanknotesIcon className="w-10 h-10 text-lime-600" />
               </div>
            </div>
            
            <ProductListTable />
          </div>
        )}

        {/* 3D DEVELOPER VIEW */}
        {currentView === 'developer' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-2 border-b border-stone-800 pb-4">
               <span className="text-xs font-mono text-lime-500 bg-lime-900/20 px-1">DEV</span>
               <h2 className="text-lg font-bold text-stone-100 tracking-widest uppercase">Development Queue</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {history.filter(h => h.status === 'approved' || h.status === 'in_development' || h.status === 'completed').length === 0 && (
                <div className="col-span-full text-center py-20 text-stone-500 font-mono border border-dashed border-stone-800 rounded bg-stone-900/20">
                  NO APPROVED ASSETS READY FOR DEVELOPMENT
                </div>
              )}
              
              {history
                .filter(h => h.status === 'approved' || h.status === 'in_development' || h.status === 'completed')
                .map((item) => {
                  const estPrice = calculateQuote(item.analysis).price;
                  const finalPrice = item.actualCost ? parseFloat(item.actualCost) : estPrice;
                  const timeline = getTimeline(finalPrice);
                  const complexityTag = getComplexityTag(item.analysis.metrics.complexity);
                  const typeTag = getTypeTag(item.analysis.category);
                  
                  return (
                  <div key={item.id} className="glass-panel rounded-lg overflow-hidden flex flex-col border-t-2 border-t-lime-600">
                    <div className="relative h-48 bg-black">
                       <img src={`data:${mimeType};base64,${item.image}`} className="w-full h-full object-cover opacity-60 hover:opacity-100 transition-opacity" />
                       <div className="absolute bottom-0 left-0 w-full p-3 bg-gradient-to-t from-black via-black/80 to-transparent">
                          <h3 className="text-white font-bold uppercase text-lg leading-none mb-1">{item.analysis.name}</h3>
                          <p className="text-lime-500 font-mono text-[10px] tracking-wider">{item.brand} // {item.producer}</p>
                       </div>
                       
                       <div className="absolute top-2 right-2 flex gap-1">
                          <div className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${complexityTag.color}`}>
                            {complexityTag.label}
                          </div>
                          <div className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${typeTag.color}`}>
                            {typeTag.label}
                          </div>
                       </div>
                    </div>
                    
                    <div className="p-4 flex-1 space-y-4">
                       <div className="grid grid-cols-2 gap-2">
                          <div className="bg-stone-900/50 p-3 rounded border border-stone-800/50">
                            <span className="flex items-center gap-1 text-[10px] text-stone-500 uppercase font-mono mb-1">
                              <CurrencyEuroIcon className="w-3 h-3" /> Project Value
                            </span>
                            <span className="text-white font-bold text-xl tracking-tight">€{finalPrice}</span>
                          </div>
                          <div className="bg-stone-900/50 p-3 rounded border border-stone-800/50">
                            <span className="flex items-center gap-1 text-[10px] text-stone-500 uppercase font-mono mb-1">
                              <CalendarDaysIcon className="w-3 h-3" /> Deadline
                            </span>
                            <span className="text-lime-400 font-bold text-sm uppercase tracking-wide">{timeline}</span>
                          </div>
                       </div>

                       {item.referenceImages && item.referenceImages.length > 0 && (
                         <div>
                            <span className="text-[10px] uppercase font-mono text-stone-500 block mb-2 flex items-center gap-1">
                              <PhotoIcon className="w-3 h-3" /> Intel (Reference Angles)
                            </span>
                            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
                               {item.referenceImages.map((ref, idx) => (
                                 <img key={idx} src={`data:image/jpeg;base64,${ref}`} className="w-12 h-12 rounded border border-stone-700 object-cover flex-shrink-0 cursor-pointer hover:border-lime-500" />
                               ))}
                            </div>
                         </div>
                       )}

                       {item.producerUrl && (
                         <a href={item.producerUrl} target="_blank" rel="noreferrer" className="block w-full text-center py-2 border border-stone-700 hover:border-lime-500/50 hover:bg-lime-900/10 rounded text-[10px] text-stone-300 hover:text-white uppercase font-bold tracking-wider transition-colors">
                           <span className="flex items-center justify-center gap-2"><LinkIcon className="w-3 h-3" /> Open Producer Source</span>
                         </a>
                       )}

                       <div className="pt-4 border-t border-stone-800">
                          {item.status === 'completed' ? (
                            <div className="bg-lime-900/20 border border-lime-500/30 p-3 rounded text-center">
                               <CheckCircleIcon className="w-8 h-8 text-lime-500 mx-auto mb-1" />
                               <span className="text-xs font-bold text-lime-400 uppercase">Model Uploaded</span>
                               <p className="text-[10px] text-stone-500 font-mono truncate">{item.finalModel}</p>
                            </div>
                          ) : (
                            <div>
                               <label className="block w-full border-2 border-dashed border-stone-700 hover:border-lime-500 hover:bg-lime-900/5 rounded p-4 text-center cursor-pointer transition-all group">
                                  <ArchiveBoxIcon className="w-6 h-6 text-stone-500 group-hover:text-lime-500 mx-auto mb-2" />
                                  <span className="block text-xs font-bold text-stone-400 group-hover:text-stone-200 uppercase">Upload Final Model</span>
                                  <span className="block text-[9px] text-stone-600 mt-1">GLB, FBX, OBJ</span>
                                  <input type="file" className="hidden" onChange={(e) => handleFinalModelUpload(item.id, e)} />
                               </label>
                            </div>
                          )}
                       </div>
                    </div>
                  </div>
                  );
                })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;