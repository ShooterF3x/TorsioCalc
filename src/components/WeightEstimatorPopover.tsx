import React, { useState } from 'react';
import { PANEL_TYPES } from '../data/catalog';
import { estimateDoorWeightKg } from '../engine/physics';
import { PanelTypeId } from '../types/spring';

interface WeightEstimatorProps {
  widthMm: number;
  heightMm: number;
  onApplyWeight: (weightKg: number) => void;
  onClose: () => void;
}

export const WeightEstimatorPanel: React.FC<WeightEstimatorProps> = ({
  widthMm,
  heightMm,
  onApplyWeight,
  onClose,
}) => {
  const [panelType, setPanelType] = useState<PanelTypeId>('steel_40_insulated');
  const [hasWicketDoor, setHasWicketDoor] = useState(false);
  const [windowCount, setWindowCount] = useState(0);
  const [reinforcementStruts, setReinforcementStruts] = useState(widthMm >= 4000 ? 2 : 0);

  const estimated = estimateDoorWeightKg({
    widthMm,
    heightMm,
    panelType,
    hasWicketDoor,
    windowCount,
    reinforcementStruts,
  });

  const areaM2 = ((widthMm / 1000) * (heightMm / 1000)).toFixed(2);

  return (
    <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-md space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-900">
          Estimateur de masse ({areaM2} m²)
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-slate-500 hover:text-slate-900 transition-colors"
        >
          Fermer
        </button>
      </div>

      <div>
        <label className="block text-xs text-slate-600 mb-1">Type de tablier / panneau</label>
        <select
          value={panelType}
          onChange={(e) => setPanelType(e.target.value as PanelTypeId)}
          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-blue-600"
        >
          {PANEL_TYPES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.densityKgM2} kg/m²)
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs text-slate-600 mb-1">Hublots (nb)</label>
          <input
            type="number"
            min={0}
            max={20}
            value={windowCount}
            onChange={(e) => setWindowCount(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-blue-600"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-600 mb-1">Omégas de renfort</label>
          <input
            type="number"
            min={0}
            max={8}
            value={reinforcementStruts}
            onChange={(e) => setReinforcementStruts(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={hasWicketDoor}
          onChange={(e) => setHasWicketDoor(e.target.checked)}
          className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
        />
        <span>Portillon intégré (+18 kg)</span>
      </label>

      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
        <div className="text-xs text-slate-600">
          Masse estimée :{' '}
          <strong className="font-mono tabular-nums text-slate-900 text-sm">
            {estimated} kg
          </strong>
        </div>
        <button
          type="button"
          onClick={() => {
            onApplyWeight(estimated);
            onClose();
          }}
          className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded transition-colors whitespace-nowrap shrink-0"
        >
          Appliquer {estimated} kg
        </button>
      </div>
    </div>
  );
};
