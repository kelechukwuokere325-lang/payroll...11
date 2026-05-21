import React, { useState } from 'react';
import { Search, MapPin, Building2, Landmark, Stethoscope, Coffee, X } from 'lucide-react';

export const ServiceLocator: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [query, setQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = () => {
    if (searchInput.trim()) {
      setQuery(searchInput);
      setIsSearching(true);
    }
  };

  const handleCategoryClick = (category: string) => {
    setQuery(`${category} near me`);
    setSearchInput(category);
    setIsSearching(true);
  };

  const mapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(query || 'Nigeria')}&t=&z=${query ? 14 : 6}&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="fixed inset-0 bg-white z-[60] flex flex-col font-sans">
      {/* Header */}
      <div className="h-16 border-b border-slate-200 flex items-center justify-between px-6 bg-white shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center p-1 rounded-full border-2 border-blue-600 text-blue-600">
            <MapPin size={24} className="fill-blue-600/10" />
          </div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">Service Locator</h1>
        </div>
        
        <div className="flex items-center gap-4 flex-1 max-w-xl mx-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search services..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full bg-slate-100 border-none rounded-lg pl-10 pr-4 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>
          <button 
            onClick={handleSearch}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-semibold transition"
          >
            <Search size={16} /> Search
          </button>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg ml-2">
            <X size={20} />
          </button>
        </div>
      </div>
      
      {/* Body Layout */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* Left Sidebar */}
        <div className="w-[380px] bg-white border-r border-slate-200 flex flex-col shrink-0">
          <div className="p-4 shrink-0">
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => handleCategoryClick('Banks')}
                className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-100 hover:border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-bold text-slate-600 uppercase tracking-wide transition"
              >
                <Landmark size={16} className="text-slate-400" />
                Nearby Banks
              </button>
              <button 
                onClick={() => handleCategoryClick('Tax Offices')}
                className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-100 hover:border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-bold text-slate-600 uppercase tracking-wide transition"
              >
                <Building2 size={16} className="text-slate-400" />
                Tax Offices
              </button>
              <button 
                onClick={() => handleCategoryClick('Hospitals')}
                className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-100 hover:border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-bold text-slate-600 uppercase tracking-wide transition"
              >
                <Stethoscope size={16} className="text-slate-400" />
                Hospitals
              </button>
              <button 
                onClick={() => handleCategoryClick('Restaurants')}
                className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-100 hover:border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-bold text-slate-600 uppercase tracking-wide transition"
              >
                <Coffee size={16} className="text-slate-400" />
                Restaurants
              </button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            {!isSearching ? (
               <div className="h-full flex items-center justify-center flex-col text-center mt-20">
                 <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mb-4">
                    <MapPin size={32} className="text-slate-300" />
                 </div>
                 <p className="text-slate-500 max-w-[250px] text-sm">
                   Search for a service or select a category above to see results.
                 </p>
               </div>
            ) : (
               <div className="space-y-4 mt-2">
                 <h3 className="text-sm font-semibold text-slate-800 mb-2 px-1">Interactive Map Results</h3>
                 <p className="text-xs text-slate-500 px-1 mb-4">
                   Explore the map on the right to view precise locations, directions, and reviews for '{query}'.
                 </p>
                 
                 <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl">
                   <h4 className="font-bold text-blue-900 text-sm mb-1">Tip</h4>
                   <p className="text-xs text-blue-700">
                     Click on any pin on the map to get direct route guidance, opening hours, and contact details from Google Maps.
                   </p>
                 </div>
               </div>
            )}
          </div>
        </div>
        
        {/* Map Area */}
        <div className="flex-1 bg-slate-100 relative">
          <iframe 
            width="100%" 
            height="100%" 
            frameBorder="0" 
            style={{ border: 0 }}
            src={mapUrl} 
            allowFullScreen
            title="Service Locator Map"
          ></iframe>
        </div>

      </div>
    </div>
  );
};
