import { useMemo, useState } from 'react';
import { ConvertWorkspace } from './components/ConvertWorkspace';
import { ReferenceSheet } from './components/ReferenceSheet';
import { SizingWorkspace } from './components/SizingWorkspace';
import { TechnicalReportModal } from './components/TechnicalReportModal';
import { TutorialGuide } from './components/TutorialGuide';
import { VerifyWorkspace } from './components/VerifyWorkspace';
import { DOOR_PRESETS } from './data/catalog';
import { findCandidateSprings } from './engine/physics';
import { DoorInput } from './types/spring';

type WorkspaceTab = 'sizing' | 'verify' | 'convert' | 'reference' | 'guide';

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'sizing', label: 'Dimensionnement' },
  { id: 'verify', label: 'Vérification' },
  { id: 'convert', label: 'Conversion' },
  { id: 'reference', label: 'Abaques' },
  { id: 'guide', label: 'Guide & Tuto' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('sizing');
  const [door, setDoor] = useState<DoorInput>(() => ({ ...DOOR_PRESETS[0].input }));
  const [selectedCandidateIdx, setSelectedCandidateIdx] = useState<number>(0);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);

  const candidates = useMemo(() => findCandidateSprings(door), [door]);

  const safeCandidateIdx = Math.min(selectedCandidateIdx, Math.max(0, candidates.length - 1));
  const activeAnalysis = candidates[safeCandidateIdx] ?? candidates[0];

  const handleDoorChange = (nextDoor: DoorInput) => {
    setDoor(nextDoor);
    setSelectedCandidateIdx(0);
  };

  const handleLoadScenario = (input: DoorInput, targetTab: 'sizing' | 'verify' = 'sizing') => {
    setDoor({ ...input });
    setSelectedCandidateIdx(0);
    setActiveTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 no-print">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('sizing')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            TorsioCalc
          </button>

          {/* Zone 2: 5 Single-line Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Navigation principale"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-blue-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fiche technique
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row */}
        <nav
          className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto border-t border-slate-100"
          aria-label="Navigation mobile"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Engineering Workspace */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'sizing' && (
          <SizingWorkspace
            door={door}
            onDoorChange={handleDoorChange}
            candidates={candidates}
            selectedCandidateIdx={safeCandidateIdx}
            onSelectCandidate={setSelectedCandidateIdx}
            onOpenReport={() => setShowReportModal(true)}
            onOpenGuide={() => setActiveTab('guide')}
          />
        )}

        {activeTab === 'verify' && <VerifyWorkspace door={door} />}

        {activeTab === 'convert' && <ConvertWorkspace />}

        {activeTab === 'reference' && <ReferenceSheet />}

        {activeTab === 'guide' && <TutorialGuide onLoadScenario={handleLoadScenario} />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-10 no-print">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            TorsioCalc · Calcul de ressorts hélicoïdaux de torsion pour portes sectionnelles (EN 13906-3 / EN 12604)
          </span>
          <span>
            Vérifier systématiquement la masse réelle du tablier et la conformité des parachutes avant tension.
          </span>
        </div>
      </footer>

      {showReportModal && activeAnalysis && (
        <TechnicalReportModal
          door={door}
          analysis={activeAnalysis}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}
