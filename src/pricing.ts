import { Product } from "./types";
import { TARJETA_FACTOR } from "./constants";

/** % de ganancia sobre el precio de lista, por marca (clave en mayúsculas). */
export type Ganancias = Record<string, number>;

export const GANANCIA_POR_DEFECTO = 100;

export const claveMarca = (marca: string) => (marca || "").trim().toUpperCase();

export const gananciaDe = (ganancias: Ganancias, marca: string) =>
  ganancias[claveMarca(marca)] ?? GANANCIA_POR_DEFECTO;

/** % propio de un modelo (todas sus medidas), que manda sobre el de la marca. */
export type Excepciones = Record<string, number>;

/** El modelo es el código sin la medida: "SE-LEGADO-140" → "SE-LEGADO". */
export const modeloDe = (codigo: string) => codigo.replace(/-\d+(x\d+)?$/, "");

export const gananciaDeProducto = (
  ganancias: Ganancias,
  excepciones: Excepciones,
  p: Product
) => excepciones[modeloDe(p.codigo)] ?? gananciaDe(ganancias, p.marca);

const redondear = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const conContado = (p: Product, contado: number): Product => ({
  ...p,
  precioContado: contado,
  precioTarjeta: redondear(contado * TARJETA_FACTOR),
});

/**
 * Lleva los productos elegidos de `anterior` % a `nueva` % de ganancia. Los sommiers
 * que llevan alguno de ellos se vuelven a sumar desde sus componentes.
 */
const recalcular = (
  products: Product[],
  elegido: (p: Product) => boolean,
  anterior: number,
  nueva: number
): Product[] => {
  const factor = (100 + nueva) / (100 + anterior);
  const sueltos = products
    .filter((p) => p.tipo !== "SOMMIERS" && elegido(p))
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

/** Cambio de la ganancia de una marca: los modelos con ganancia propia no se tocan. */
export const cambiarGanancia = (
  products: Product[],
  marca: string,
  anterior: number,
  nueva: number,
  excepciones: Excepciones = {}
) =>
  recalcular(
    products,
    (p) => claveMarca(p.marca) === claveMarca(marca) && !(modeloDe(p.codigo) in excepciones),
    anterior,
    nueva
  );

/** Cambio de la ganancia de un modelo, en todas sus medidas. */
export const cambiarGananciaModelo = (
  products: Product[],
  modelo: string,
  anterior: number,
  nueva: number
) => recalcular(products, (p) => modeloDe(p.codigo) === modelo, anterior, nueva);
