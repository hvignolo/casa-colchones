import React from 'react';
import { Link } from 'react-router-dom';
import { BedDouble } from 'lucide-react';
import { BRAND_NAME } from './storefront';

const Logo: React.FC<{ light?: boolean }> = ({ light }) => (
  <Link to="/" className="group flex items-center gap-2.5" aria-label={`${BRAND_NAME} — inicio`}>
    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-honey-400 text-ink transition group-hover:rotate-[-6deg]">
      <BedDouble className="h-6 w-6" strokeWidth={1.75} />
    </span>
    <span className={`font-display leading-none ${light ? 'text-white' : 'text-ink'}`}>
      <span className="block text-[11px] font-medium tracking-[0.18em] opacity-75">LA CASA DE LOS</span>
      <span className="block text-2xl font-semibold tracking-tight">Colchones</span>
    </span>
  </Link>
);

export default Logo;
