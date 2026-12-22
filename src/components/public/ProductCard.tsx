import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BedDouble } from 'lucide-react';
import { Product } from '../../types';
import { cashSavingPct, formatARS, typeLabel } from './storefront';

interface ProductCardProps {
  product: Product;
  onClick?: (product: Product) => void;
  variant?: 'featured' | 'catalog' | 'offer';
  className?: string;
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onClick,
  variant = 'catalog',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const saving = cashSavingPct(product);
  const showSaving = variant === 'offer' || product.oferta;

  return (
    <article className={`group h-full ${className}`}>
      <Link
        to={`/product/${product.id}`}
        onClick={() => onClick?.(product)}
        className="flex h-full flex-col rounded-[28px] bg-white p-3 shadow-soft ring-1 ring-sage-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-soft-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
      >
        {/* Imagen */}
        <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-white ring-1 ring-inset ring-sage-100">
          {product.image && !imgFailed ? (
            <img
              src={product.image}
              alt={`${typeLabel(product.tipo)} ${product.nombre}`}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-contain p-2 transition duration-700 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-sage-100 text-sage-300">
              <BedDouble className="h-14 w-14" strokeWidth={1.25} />
            </div>
          )}
          <span className="absolute left-3 top-3 rounded-md bg-white/90 px-2.5 py-1 text-sm font-medium text-ink backdrop-blur">
            {typeLabel(product.tipo)}
          </span>
          {showSaving && saving > 0 && (
            <span className="absolute right-3 top-3 rounded-md bg-honey-400 px-2.5 py-1 text-sm font-semibold text-ink">
              −{saving}% contado
            </span>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
          <p className="text-sm font-medium text-sage-600">{product.subtipo}</p>
          <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-ink line-clamp-2">
            {product.nombre}
          </h3>
          <p className="mt-1 text-base text-ink-soft tabular">
            {product.medidas}
            {product.medidas && !/cm/i.test(product.medidas) ? ' cm' : ''}
          </p>

          <div className="mt-auto flex items-end justify-between gap-3 pt-5">
            <div>
              <p className="font-display text-2xl font-semibold tracking-tight text-ink tabular">
                {formatARS(product.precioContado)}
                <span className="ml-1 text-sm font-normal tracking-normal text-ink-soft">contado</span>
              </p>
              {product.precioTarjeta > product.precioContado && (
                <p className="mt-0.5 text-base text-ink-soft tabular">
                  {formatARS(product.precioTarjeta)} con tarjeta
                </p>
              )}
            </div>
            <span
              aria-hidden
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sage-600 text-white transition duration-300 group-hover:bg-honey-400 group-hover:text-ink group-active:scale-95"
            >
              <ArrowUpRight className="h-5 w-5" strokeWidth={1.75} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
};

export default ProductCard;
