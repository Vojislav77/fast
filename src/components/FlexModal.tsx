import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface FlexModalProps {
  open: boolean;
  initialFast: number;
  initialEat: number;
  onClose: () => void;
  onApply: (fastHours: number, eatHours: number) => void;
}

export const FlexModal: React.FC<FlexModalProps> = ({
  open,
  initialFast,
  initialEat,
  onClose,
  onApply,
}) => {
  const [fast, setFast] = useState(String(initialFast));
  const [eat, setEat] = useState(String(initialEat));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setFast(String(initialFast));
      setEat(String(initialEat));
      setError('');
    }
  }, [open, initialFast, initialEat]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const f = parseInt(fast, 10);
    const ea = parseInt(eat, 10);
    if (!Number.isFinite(f) || f < 1 || f > 23) {
      setError('Fasting hours must be between 1 and 23.');
      return;
    }
    if (!Number.isFinite(ea) || ea < 1 || ea > 23) {
      setError('Eating hours must be between 1 and 23.');
      return;
    }
    if (f + ea > 24) {
      setError('Fasting + eating hours cannot exceed 24.');
      return;
    }
    onApply(f, ea);
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="flex-modal-title">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="flex-modal-title">Custom schedule (FLEX)</h2>
          <button type="button" className="icon-btn-subtle" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="field-row">
            <label htmlFor="flex-fast-input">Fasting window (hours)</label>
            <input
              id="flex-fast-input"
              type="number"
              min={1}
              max={23}
              value={fast}
              onChange={(e) => setFast(e.target.value)}
              className="fluent-input tabular-nums"
            />
          </div>

          <div className="field-row">
            <label htmlFor="flex-eat-input">Eating window (hours)</label>
            <input
              id="flex-eat-input"
              type="number"
              min={1}
              max={23}
              value={eat}
              onChange={(e) => setEat(e.target.value)}
              className="fluent-input tabular-nums"
            />
          </div>

          {error && <p className="field-error">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Apply schedule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
