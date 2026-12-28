import { Product } from "./types";
import { TARJETA_FACTOR } from "./constants";

/** % de ganancia sobre el precio de lista, por marca (clave en mayúsculas). */
export type Ganancias = Record<string, number>;

export const GANANCIA_POR_DEFECTO = 100;

export const claveMarca = (marca: string) => (marca || "").trim().toUpperCase();

export const gananciaDe = (ganancias: Ganancias, marca: string) =>
  ganancias[claveMarca(marca)] ?? GANANCIA_POR_DEFECTO;

const redondear = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const conContado = (p: Product, contado: number): Product => ({
  ...p,
  precioContado: contado,
  precioTarjeta: redondear(contado * TARJETA_FACTOR),
});

/**
 * Productos que cambian al pasar una marca de `anterior` % a `nueva` % de ganancia.
 * Los sommiers que llevan un producto de la marca se vuelven a sumar desde sus componentes.
 */
export const cambiarGanancia = (
  products: Product[],
  marca: string,
  anterior: number,
  nueva: number
): Product[] => {
  const factor = (100 + nueva) / (100 + anterior);
  const sueltos = products
    .filter((p) => p.tipo !== "SOMMIERS" && claveMarca(p.marca) === claveMarca(marca))
    .map((p) => conContado(p, redondear(p.precioContado * factor)));

  const cambiados = new Set(sueltos.map((p) => p.codigo));
  const porCodigo = new Map(products.map((p) => [p.codigo, p]));
  sueltos.forEach((p) => porCodigo.set(p.codigo, p));

  const sommiers: Product[] = [];
  products.forEach((p) => {
    const componentes = p.componentes;
    if (p.tipo !== "SOMMIERS" || !componentes?.some((c) => cambiados.has(c))) return;
    // Si falta un componente no se toca: la suma quedaría más barata de lo que es.
    if (!componentes.every((c) => porCodigo.has(c))) return;
    const suma = componentes.reduce((acc, c) => acc + porCodigo.get(c)!.precioContado, 0);
    sommiers.push(conContado(p, redondear(suma)));
  });

  return [...sueltos, ...sommiers];
};
