import React, { useState } from "react";
import { Product } from "../../types";
import { cambiarGanancia, claveMarca, gananciaDe } from "../../pricing";
import { useGanancias } from "../../hooks/useGanancias";

interface Props {
  products: Product[];
  formatPrice: (value: number) => string;
  onShowToast: (message: string) => void;
}

export const MarginSettings: React.FC<Props> = ({ products, formatPrice, onShowToast }) => {
  const { ganancias, guardarGanancia } = useGanancias();
  const [valores, setValores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  if (!ganancias) {
    return <p className="text-sm text-gray-600">Cargando los porcentajes…</p>;
  }

  // Una fila por marca (sin distinguir mayúsculas), solo las que tienen productos con precio propio.
  const marcas = new Map<string, string>();
  products.forEach((p) => {
    const clave = claveMarca(p.marca);
    if (p.tipo !== "SOMMIERS" && clave && !marcas.has(clave)) marcas.set(clave, p.marca.trim());
  });

  const aplicar = async (marca: string, actual: number, nueva: number) => {
    const cambios = cambiarGanancia(products, marca, actual, nueva);
    const ejemplo = cambios[0];
    const antes = products.find((p) => p.codigo === ejemplo?.codigo);
    const mensaje =
      `${marca}: ganancia del ${actual}% al ${nueva}%.\n` +
      `Se actualizan ${cambios.length} productos.` +
      (antes ? `\nEj.: ${antes.nombre}: $${formatPrice(antes.precioContado)} → $${formatPrice(ejemplo.precioContado)}` : "") +
      "\n\n¿Aplicar?";
    if (!window.confirm(mensaje)) return;

    setGuardando(true);
    try {
      await guardarGanancia(marca, nueva, cambios);
      setValores({});
      onShowToast(`Precios de ${marca} actualizados (${cambios.length} productos)`);
    } catch (error) {
      console.error(error);
      onShowToast("No se pudieron actualizar los precios");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600">
        Porcentaje que se suma al precio de lista. Al aplicar cambian los precios de esa marca y
        los de los sommiers que la incluyen.
      </p>
      {Array.from(marcas).map(([clave, marca]) => {
        const actual = gananciaDe(ganancias, marca);
        const texto = valores[clave] ?? String(actual);
        const nueva = Number(texto);
        const valida = texto.trim() !== "" && nueva >= 0 && nueva <= 500;
        return (
          <div key={clave} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3">
            <span className="flex-1 font-medium text-sm">{marca}</span>
            <input
              type="number"
              min="0"
              max="500"
              aria-label={`Ganancia de ${marca} en porcentaje`}
              value={texto}
              onChange={(e) => setValores({ ...valores, [clave]: e.target.value })}
              className="w-20 border rounded-lg px-2 py-1 text-right"
            />
            <span className="text-sm text-gray-600">%</span>
            <button
              onClick={() => aplicar(marca, actual, nueva)}
              disabled={!valida || nueva === actual || guardando}
              className="bg-blue-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-40"
            >
              Aplicar
            </button>
          </div>
        );
      })}
    </div>
  );
};
