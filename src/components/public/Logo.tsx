import React from 'react';
import { Link } from 'react-router-dom';
import { BRAND_NAME } from './storefront';
import logoMark from '../../logo-mark.svg';

export const BRAND_TAGLINE = 'Sommiers & Descanso';

const Logo: React.FC<{ light?: boolean }> = ({ light }) => (
  <Link to="/" className="group flex items-center gap-3" aria-label={`${BRAND_NAME} — ${BRAND_TAGLINE}`}>
    <img
      src={logoMark}
      alt=""
      className="h-12 w-12 rounded-xl transition group-hover:rotate-[-4deg]"
    />
    <span className={`font-display leading-none ${light ? 'text-white' : 'text-ink'}`}>
      <span className="block text-[11px] font-medium tracking-[0.2em] opacity-90">LA CASA DE LOS</span>
      <span className={`mt-0.5 block text-2xl font-bold uppercase tracking-tight ${light ? 'text-honey-400' : 'text-sage-800'}`}>
        Colchones
      </span>
      <span className="mt-1 block text-[9px] font-medium uppercase tracking-[0.22em] opacity-70">
        {BRAND_TAGLINE}
      </span>
    </span>
  </Link>
);

export default Logo;
