import React, { useState } from 'react';
import { CubeIcon, Bars3Icon, XMarkIcon, ChartBarIcon, CalculatorIcon, WrenchScrewdriverIcon } from '@heroicons/react/24/solid';

interface HeaderProps {
  currentView: 'dashboard' | 'productList' | 'developer';
  onNavigate: (view: 'dashboard' | 'productList' | 'developer') => void;
}

const Header: React.FC<HeaderProps> = ({ currentView, onNavigate }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleNav = (view: 'dashboard' | 'productList' | 'developer') => {
    onNavigate(view);
    setIsMenuOpen(false);
  };

  return (
    <header className="flex items-center justify-between py-4 px-4 md:px-8 border-b border-stone-800 bg-stone-950/80 backdrop-blur-md sticky top-0 z-50">
      <div className="flex items-center gap-4">
        {/* Menu Toggle */}
        <div className="relative">
          <button 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 text-stone-400 hover:text-lime-500 hover:bg-lime-900/20 rounded transition-colors"
          >
            {isMenuOpen ? <XMarkIcon className="w-6 h-6" /> : <Bars3Icon className="w-6 h-6" />}
          </button>

          {/* Dropdown Menu */}
          {isMenuOpen && (
            <div className="absolute top-full left-0 mt-2 w-56 bg-[#1c1917] border border-stone-700 rounded shadow-xl shadow-black/50 overflow-hidden z-50">
              <div className="p-1 space-y-1">
                <button 
                  onClick={() => handleNav('dashboard')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold uppercase tracking-wide transition-colors rounded ${
                    currentView === 'dashboard' 
                      ? 'bg-lime-900/30 text-lime-400 border border-lime-500/20' 
                      : 'text-stone-400 hover:bg-stone-800 hover:text-stone-200'
                  }`}
                >
                  <CalculatorIcon className="w-4 h-4" />
                  Estimator
                </button>
                <button 
                  onClick={() => handleNav('productList')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold uppercase tracking-wide transition-colors rounded ${
                    currentView === 'productList' 
                      ? 'bg-lime-900/30 text-lime-400 border border-lime-500/20' 
                      : 'text-stone-400 hover:bg-stone-800 hover:text-stone-200'
                  }`}
                >
                  <ChartBarIcon className="w-4 h-4" />
                  Product List
                </button>
                <button 
                  onClick={() => handleNav('developer')}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold uppercase tracking-wide transition-colors rounded ${
                    currentView === 'developer' 
                      ? 'bg-lime-900/30 text-lime-400 border border-lime-500/20' 
                      : 'text-stone-400 hover:bg-stone-800 hover:text-stone-200'
                  }`}
                >
                  <WrenchScrewdriverIcon className="w-4 h-4" />
                  3D Developer
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Logo */}
        <div className="flex items-center gap-3" onClick={() => handleNav('dashboard')} role="button">
          <div className="p-2 bg-lime-900/20 rounded border border-lime-600/30 hidden sm:block">
            <CubeIcon className="w-6 h-6 text-lime-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-stone-100 uppercase select-none">PriceCalculator<span className="text-lime-600">3D</span></h1>
            <p className="hidden sm:block text-[10px] text-stone-500 font-mono tracking-widest uppercase">Tactical Asset Estimator</p>
          </div>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-4 text-xs font-mono text-stone-500">
        <span>SYS.STATUS: <span className="text-lime-600 font-bold">ONLINE</span></span>
        <div className="flex gap-1">
           <span className="w-1 h-3 bg-lime-600/20"></span>
           <span className="w-1 h-3 bg-lime-600/40"></span>
           <span className="w-1 h-3 bg-lime-600/80"></span>
        </div>
      </div>
    </header>
  );
};

export default Header;