// Logotipo de LUC-IA: pin de ubicación sobre un cuadrado moca
export const BrandMark: React.FC = () => (
  <div className="brand-mark" aria-hidden="true">
    <svg viewBox="0 0 48 48" fill="none">
      <path d="M24 6c-8 0-14.5 6.3-14.5 14.1C9.5 30.6 24 42 24 42s14.5-11.4 14.5-21.9C38.5 12.3 32 6 24 6z" fill="#F5EFE7" />
      <circle cx="24" cy="20" r="5.5" fill="#C29466" />
    </svg>
  </div>
);

const Brand: React.FC<{ size?: 'md' | 'lg' }> = ({ size = 'md' }) => (
  <div className={`brand ${size === 'lg' ? 'lg' : ''}`}>
    <BrandMark />
    <div>
      <div className="brand-name">LUC<span>-</span>IA</div>
      <div className="brand-sub">Campus Management</div>
    </div>
  </div>
);

export default Brand;
