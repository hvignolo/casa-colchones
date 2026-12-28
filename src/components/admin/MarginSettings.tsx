import React, { useState } from "react";
import { Product } from "../../types";
import { cambiarGanancia, cambiarGananciaModelo, claveMarca, gananciaDe, modeloDe } from "../../pricing";
import { useGanancias } from "../../hooks/useGanancias";

interface Props {
  products: Product[];
  formatPrice: (value: number) => string;
  onShowToast: (message: string) => void;
}

export const MarginSettings: React.FC<Props> = ({ products, formatPrice, onShowToast }) => {
  const { ganancias, excepciones, guardarGanancia, guardarExcepcion } = useGanancias();
  const [valores, setValores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [modeloNuevo, setModeloNuevo] = useState("");
  const [porcentajeNuevo, setPorcentajeNuevo] = useState("");

  if (!ganancias) {
    return <p className="text-sm text-gray-600">Cargando los porcentajes…</p>;
  }

  // Una fila por marca (sin distinguir mayúsculas), solo las que tienen productos con precio propio.
  const marcas = new Map<string, string>();
  products.forEach((p) => {
    const clave = claveMarca(p.marca);
    if (p.tipo !== "SOMMIERS" && clave && !marcas.has(clave)) marcas.set(clave, p.marca.trim());
  });

  // Un representante por modelo, para nombrarlo y saber su marca.
  const modelos = new Map<string, { nombre: string; marca: string }>();
  products.forEach((p) => {
    if (p.tipo === "SOMMIERS" || !claveMarca(p.marca)) return;
    const nombre = p.nombre.replace(/\s+\d+(x\d+)?$/, "");
    modelos.set(modeloDe(p.codigo), { nombre: `${nombre} (${p.marca.trim()})`, marca: p.marca });
  });

  const confirmarYGuardar = async (
    titulo: string,
    cambios: Product[],
    guardar: () => Promise<void>
  ) => {
    const ejemplo = cambios[0];
    const antes = products.find((p) => p.codigo === ejemplo?.codigo);
    const mensaje =
      `${titulo}.\n` +
      `Se actualizan ${cambios.length} productos.` +
      (antes ? `\nEj.: ${antes.nombre}: $${formatPrice(antes.precioContado)} → $${formatPrice(ejemplo.precioContado)}` : "") +
      "\n\n¿Aplicar?";
    if (!window.confirm(mensaje)) return;

    setGuardando(true);
    try {
      await guardar();
      setValores({});
      setModeloNuevo("");
      setPorcentajeNuevo("");
      onShowToast(`Precios actualizados (${cambios.length} productos)`);
    } catch (error) {
      console.error(error);
      onShowToast("No se pudieron actualizar los precios");
    } finally {
      setGuardando(false);
    }
  };

  const aplicarMarca = (marca: string, actual: number, nueva: number) => {
    const cambios = cambiarGanancia(products, marca, actual, nueva, excepciones);
    return confirmarYGuardar(`${marca}: ganancia del ${actual}% al ${nueva}%`, cambios, () =>
      guardarGanancia(marca, nueva, cambios)
    );
  };

  /** `nueva` null: el modelo vuelve al porcentaje de su marca. */
  const aplicarModelo = (modelo: string, nueva: number | null) => {
    const info = modelos.get(modelo);
    if (!info) return;
    const deLaMarca = gananciaDe(ganancias, info.marca);
    const actual = excepciones[modelo] ?? deLaMarca;
    const destino = nueva ?? deLaMarca;
    const cambios = cambiarGananciaModelo(products, modelo, actual, destino);
    return confirmarYGuardar(`${info.nombre}: ganancia del ${actual}% al ${destino}%`, cambios, () =>
      guardarExcepcion(modelo, nueva, cambios)
    );
  };

  const esValido = (texto: string) =>
    texto.trim() !== "" && Number(texto) >= 0 && Number(texto) <= 500;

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
        const valida = esValido(texto);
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
              onClick={() => aplicarMarca(marca, actual, nueva)}
              disabled={!valida || nueva === actual || guardando}
              className="bg-blue-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-40"
            >
              Aplicar
            </button>
          </div>
        );
      })}

      <h4 className="font-medium text-gray-900 pt-4">Modelos con ganancia propia</h4>
      <p className="text-sm text-gray-600">
        Valen para todas las medidas del modelo y no cambian cuando cambiás la marca.
      </p>
      {Object.entries(excepciones).map(([modelo, porcentaje]) => (
        <div key={modelo} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3">
          <span className="flex-1 font-medium text-sm">
            {modelos.get(modelo)?.nombre ?? modelo}
          </span>
          <span className="text-sm text-gray-600">{porcentaje}%</span>
          <button
            onClick={() => aplicarModelo(modelo, null)}
            disabled={guardando}
            className="text-sm text-red-600 hover:underline disabled:opacity-40"
          >
            Quitar
          </button>
        </div>
      ))}
      <div className="flex items-center gap-2">
        <select
          aria-label="Modelo"
          value={modeloNuevo}
          onChange={(e) => setModeloNuevo(e.target.value)}
          className="flex-1 min-w-0 border rounded-lg px-2 py-1 text-sm"
        >
          <option value="">Elegir modelo…</option>
          {Array.from(modelos)
            .sort((a, b) => a[1].nombre.localeCompare(b[1].nombre))
            .map(([modelo, info]) => (
              <option key={modelo} value={modelo}>
                {info.nombre}
              </option>
            ))}
        </select>
        <input
          type="number"
          min="0"
          max="500"
          aria-label="Ganancia del modelo en porcentaje"
          value={porcentajeNuevo}
          onChange={(e) => setPorcentajeNuevo(e.target.value)}
          className="w-20 border rounded-lg px-2 py-1 text-right"
        />
        <span className="text-sm text-gray-600">%</span>
        <button
          onClick={() => aplicarModelo(modeloNuevo, Number(porcentajeNuevo))}
          disabled={!modeloNuevo || !esValido(porcentajeNuevo) || guardando}
          className="bg-blue-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-40"
        >
          Aplicar
        </button>
      </div>
    </div>
  );
};
