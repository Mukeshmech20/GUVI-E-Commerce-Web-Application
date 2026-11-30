import Icon from './Icon';

export function Stars({ value = 0 }) {
  return (
    <span className="stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" fill className={value >= n - 0.25 ? '' : 'off'} />)}
    </span>
  );
}

export default function Rating({ value = 0, count = 0 }) {
  if (!count) return <span className="rating muted"><span className="small">No reviews yet</span></span>;
  return (
    <span className="rating" role="img" aria-label={`Rated ${value} out of 5 from ${count} reviews`}>
      <Stars value={value} />
      <span className="small"><strong>{value.toFixed(1)}</strong> <span className="muted">({count})</span></span>
    </span>
  );
}

export function RatingInput({ value, onChange }) {
  return (
    <div className="rating-input" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} className={value >= n ? 'on' : ''} onClick={() => onChange(n)}>
          <Icon name="star" fill />
        </button>
      ))}
    </div>
  );
}
