export const BrandMark: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M8 34c6-3 7-14 15-14s8 10 18-4" stroke="#2DD4BF" strokeWidth="4.5" strokeLinecap="round" />
    <circle cx="41" cy="16" r="4.5" fill="#FBBF24" />
    <circle cx="8" cy="34" r="4" fill="#2DD4BF" />
  </svg>
);

const Brand: React.FC = () => (
  <div className="brand">
    <div className="brand-mark"><BrandMark /></div>
    <div>
      <div className="brand-name">TRAZO</div>
      <div className="brand-sub">Rastreo inteligente</div>
    </div>
  </div>
);

export default Brand;
