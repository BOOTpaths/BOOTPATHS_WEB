import React from 'react';
import TrekCard from './TrekCard';
import TrekStoriesSection from './TrekStoriesSection';
import { Compass, Plus, X } from 'lucide-react';
import { CURATED_TREKS } from '../data/curatedTreks';
import { sortTreksChronologically, trekHasBatchInMonth, getMonthName, isTestOnlyTrek } from '../utils/trekHelpers';
import { normalizeTrekRegion } from '../utils/blogHelpers';

const REGIONAL_TABS = [
  { key: null, label: 'All Regions' },
  { key: 'WESTERN GHATS', label: 'Western Ghats' },
  { key: 'HIMALAYAN TRAILS', label: 'Himalayan Trails' },
  { key: 'INTERNATIONAL TREKS', label: 'International Treks' },
];

export default function UpcomingTreks({ 
  treks = [], 
  blogs = [],
  loading = false, 
  showAllTreks = false, 
  setShowAllTreks, 
  onGetDetails, 
  onOpenTrekPreview,
  onBookNow,
  onSelectBlog,
  onShareStory,
  userRole,
  selectedMonthFilter = null,
  onResetMonthFilter,
  selectedRegionFilter = null,
  onSelectRegionFilter,
}) {
  const isAdminOrDev = userRole === 'admin' || userRole === 'developer' || (typeof window !== 'undefined' && sessionStorage.getItem('dev_bypass') === 'true');
  const CANONICAL_IDS = new Set(CURATED_TREKS.map(t => t.id));
  const availableTreks = (treks && treks.length > 0)
    ? treks.filter(t => CANONICAL_IDS.has(t.id) && !isTestOnlyTrek(t))
    : (loading ? [] : CURATED_TREKS.filter(t => !isTestOnlyTrek(t)));

  const filteredTreks = availableTreks.filter(trek => {
    const visible = isAdminOrDev ? true : !trek.isArchived;
    if (!visible) return false;
    if (selectedRegionFilter) {
      if (normalizeTrekRegion(trek) !== selectedRegionFilter) return false;
    }
    if (selectedMonthFilter !== null && selectedMonthFilter !== undefined) {
      return trekHasBatchInMonth(trek, selectedMonthFilter);
    }
    return true;
  });

  const displayTreks = sortTreksChronologically(filteredTreks);

  return (
    <section id="upcoming-treks" className="relative bg-[#EFE8D6]/10 py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="font-outfit text-xs font-bold tracking-widest uppercase text-autumn-maple">
              Live Batches
            </span>
            <h2 className="mt-3 font-outfit text-3xl font-black tracking-tight text-autumn-bark sm:text-4xl md:text-5xl">
              {selectedRegionFilter ? selectedRegionFilter : 'Upcoming experience'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedRegionFilter && (
              <div className="flex items-center gap-2 bg-[#FFF2EA] border border-[#C85A17]/30 px-3.5 py-1.5 rounded-full">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C85A17]">
                  Region: {selectedRegionFilter} ({displayTreks.length})
                </span>
                {onSelectRegionFilter && (
                  <button
                    type="button"
                    onClick={() => onSelectRegionFilter(null)}
                    className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-[#C85A17] text-white px-2.5 py-0.5 rounded-full hover:bg-[#a94910] transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" /> All
                  </button>
                )}
              </div>
            )}

            {selectedMonthFilter !== null && selectedMonthFilter !== undefined && (
              <div className="flex items-center gap-2.5 bg-[#FFF2EA] border border-[#EB5A0D]/30 px-4 py-2 rounded-full">
                <span className="text-xs font-bold uppercase tracking-wider text-[#EB5A0D]">
                  Showing: {getMonthName(selectedMonthFilter)} Batches ({displayTreks.length})
                </span>
                {onResetMonthFilter && (
                  <button
                    type="button"
                    onClick={onResetMonthFilter}
                    className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider bg-[#EB5A0D] text-white px-2.5 py-1 rounded-full hover:bg-[#D44E08] transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                    View All Months
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Regional Filter Strip */}
        {onSelectRegionFilter && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {REGIONAL_TABS.map((tab) => {
              const active = selectedRegionFilter === tab.key;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => onSelectRegionFilter(tab.key)}
                  className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                    active
                      ? 'bg-[#C85A17] text-white border-[#C85A17] shadow-sm'
                      : 'bg-white text-[#52524E] border-[#E7E2DA] hover:border-[#C85A17]/40 hover:text-[#C85A17]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
        
        <div className="mx-auto mt-6 h-1 w-full rounded-full bg-[#EFE8D6]">
          <div className="h-1 w-1/4 rounded-full bg-autumn-maple"></div>
        </div>

        {/* Grid Layout of Destination Cards */}
        {loading ? (
          <div className="mt-12 flex flex-col items-center justify-center py-16 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-autumn-bark/10 border-t-[#C1571F] mb-4"></div>
            <p className="text-xs text-autumn-bark/60 uppercase tracking-widest font-bold">Loading Trails...</p>
          </div>
        ) : displayTreks.length === 0 ? (
          <div className="mt-12 flex flex-col items-center justify-center p-8 py-16 text-center bg-[#EBE3D3]/40 rounded-3xl border border-[#3A2A1E]/10">
            <Compass className="h-16 w-16 text-[#C1571F] animate-pulse mb-4" />
            <h3 className="font-outfit text-lg font-black text-[#3A2A1E] uppercase tracking-wider">
              {selectedMonthFilter !== null && selectedMonthFilter !== undefined
                ? `No Batches Scheduled in ${getMonthName(selectedMonthFilter)}`
                : selectedRegionFilter
                ? `No Treks Found in ${selectedRegionFilter}`
                : 'No Treks Currently Available'}
            </h3>
            <p className="text-xs text-[#3A2A1E]/60 max-w-sm mt-2">
              {selectedMonthFilter !== null && selectedMonthFilter !== undefined
                ? 'Explore all upcoming expeditions across every season or check back for newly added batches.'
                : 'Check back soon for new wilderness pathways and seasonal bookings.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {selectedRegionFilter && onSelectRegionFilter && (
                <button
                  type="button"
                  onClick={() => onSelectRegionFilter(null)}
                  className="px-5 py-2.5 rounded-xl bg-[#C85A17] hover:bg-[#a94910] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-sm"
                >
                  View All Regions
                </button>
              )}
              {selectedMonthFilter !== null && selectedMonthFilter !== undefined && onResetMonthFilter && (
                <button
                  type="button"
                  onClick={onResetMonthFilter}
                  className="px-5 py-2.5 rounded-xl bg-[#EB5A0D] hover:bg-[#D44E08] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-sm"
                >
                  Reset / View All Months
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {(showAllTreks ? displayTreks : displayTreks.slice(0, 8)).map((trek) => (
              <TrekCard
                key={trek.id}
                trek={trek}
                selectedMonth={selectedMonthFilter}
                onGetDetails={onGetDetails || onOpenTrekPreview}
                onOpenTrekPreview={onOpenTrekPreview || onGetDetails}
                onBookNow={onBookNow}
              />
            ))}
          </div>
        )}

        {/* Progressive Loading Toggle */}
        {displayTreks.length > 8 && (
          <div className="mt-12 flex justify-center">
            <button 
              onClick={() => setShowAllTreks && setShowAllTreks(!showAllTreks)}
              className="group relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-lg border border-autumn-bark/10 bg-[#EFE8D6]/30 px-8 font-outfit text-sm font-bold uppercase tracking-wider text-autumn-bark backdrop-blur-sm transition-all duration-300 hover:border-autumn-maple/50 hover:bg-[#EFE8D6] hover:text-autumn-maple focus:outline-none cursor-pointer"
            >
              <span className="relative z-10 flex items-center gap-2">
                {showAllTreks ? 'Show Fewer Trails' : 'Explore More Experiences'}
                <Plus className={`h-4 w-4 transition-transform duration-300 ${showAllTreks ? 'rotate-45' : ''}`} />
              </span>
              <div className="absolute inset-0 z-0 bg-gradient-to-r from-emerald-500/0 via-emerald-500/10 to-emerald-500/0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
            </button>
          </div>
        )}

        {/* Regional Trekker Stories Strip when viewing Western Ghats, Himalayan Trails, or International Treks */}
        {selectedRegionFilter && (
          <TrekStoriesSection
            variant="region"
            region={selectedRegionFilter}
            blogs={blogs}
            onSelectBlog={onSelectBlog}
            onShareStory={onShareStory}
            className="mt-14 shadow-sm"
          />
        )}
      </div>
    </section>
  );
}
