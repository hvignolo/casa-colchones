import React from 'react';
import { BedDouble, BugOff, Grid3x3, Layers, MoveVertical, Palette, Ruler, ShieldCheck, Sparkles, Weight } from 'lucide-react';
import { Product } from '../../types';

type IconType = React.ComponentType<{ className?: string; strokeWidth?: number }>;

/** Resorte helicoidal (lucide no tiene uno). */
const Spring: IconType = ({ className, strokeWidth = 1.5 }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M5 3h14M5 3c0 2.5 14 2 14 4.5S5 9.5 5 12s14 2 14 4.5S5 18.5 5 21M5 21h14" />
  </svg>
);

/** "140 x 190 x 25", "080x190" -> [140, 190, 25] */
const dimensions = (medidas: string) => (medidas.match(/\d+/g) || []).map(Number);

const formatSize = (size: string) => dimensions(size).slice(0, 2).join('×');

function specRows(product: Product): { icon: IconType; label: string; value: React.ReactNode }[] {
  const f = product.ficha || {};
  const [ancho, largo, alto] = dimensions(product.medidas || '');
  const currentSize = ancho && largo ? `${ancho}×${largo}` : '';
  const isSommier = product.tipo === 'SOMMIERS';
  const rows: { icon: IconType; label: string; value: React.ReactNode }[] = [];
  const add = (icon: IconType, label: string, value: React.ReactNode) => value && rows.push({ icon, label, value });

  const isSpring = /resorte/i.test(f.tecnologia || '');
  add(
    isSpring ? Spring : Layers,
    isSpring ? 'Resorte' : 'Núcleo',
    [f.tecnologia, f.densidad && `densidad ${f.densidad} kg/m³`].filter(Boolean).join(', ')
  );
  add(ShieldCheck, 'Garantía', f.garantia);
  add(Weight, 'Soporte', f.pesoPorLado && `${f.pesoPorLado} kg por lado`);

  // La altura del sommier no se calcula: el box es de otra marca que el colchón.
  const altura = f.alturaColchon || (product.tipo === 'COLCHONES' ? alto : undefined);
  add(
    MoveVertical,
    'Altura',
    altura &&
      (f.alturaConjunto && !isSommier ? `${altura} cm colchón / ${f.alturaConjunto} cm con base de fábrica` : `${altura} cm colchón`)
  );

  add(BedDouble, 'Pillow', f.pillow);
  add(Grid3x3, 'Tejido', f.tejido);
  add(BugOff, 'Higiene', f.antiAcaros && 'Tela anti ácaros');
  add(Sparkles, 'Confort', f.viscoelastica && 'Espuma viscoelástica');

  // Colchones: todas las medidas en que se fabrica, resaltando la de este producto.
  const sizes = !isSommier && f.medidasDisponibles?.length ? f.medidasDisponibles.map(formatSize) : [];
  add(
    Ruler,
    sizes.length > 1 ? 'Medidas' : 'Medida',
    sizes.length > 1
      ? sizes.map((s, i) => (
          <React.Fragment key={s}>
            {i > 0 && <span className="text-sage-300"> | </span>}
            <span className={s === currentSize ? 'font-semibold text-ink' : undefined}>{s}</span>
          </React.Fragment>
        ))
      : currentSize || product.medidas
  );
  add(Palette, 'Colores', f.colores?.join(', '));
  return rows;
}

const ProductSpecs: React.FC<{ product: Product }> = ({ product }) => (
  <dl className="mt-7 space-y-3.5 text-base">
    {specRows(product).map(({ icon: Icon, label, value }) => (
      <div key={label} className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-sage-600" strokeWidth={1.5} />
        <div>
          <dt className="inline font-semibold text-ink">{label}: </dt>
          <dd className="inline text-ink-soft tabular">{value}</dd>
        </div>
      </div>
    ))}
  </dl>
);

export default ProductSpecs;
