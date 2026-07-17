export default function Tabs({ tabs, active, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', marginBottom: 'var(--sp-5)', flexWrap: 'wrap' }}>
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          style={{
            padding: '10px 16px', border: 'none', background: 'transparent',
            borderBottom: active === t.key ? '2px solid var(--accent)' : '2px solid transparent',
            color: active === t.key ? 'var(--accent)' : 'var(--text-soft)',
            fontWeight: active === t.key ? 'var(--fw-bold)' : 'var(--fw-medium)',
            fontSize: 'var(--fs-md)', marginBottom: -1,
          }}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
