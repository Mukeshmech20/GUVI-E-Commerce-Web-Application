import Icon from './Icon';

export default function QuantitySelector({ value, onChange, max = 10, min = 1, small, disabled, label = 'Quantity' }) {
  return (
    <div className={`qty ${small ? 'sm' : ''}`} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={disabled || value <= min} aria-label="Decrease quantity"><Icon name="minus" size={16} /></button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label="Increase quantity"><Icon name="plus" size={16} /></button>
    </div>
  );
}
