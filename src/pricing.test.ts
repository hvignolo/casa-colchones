import { cambiarGanancia, cambiarGananciaModelo } from "./pricing";
import { Product } from "./types";

const producto = (codigo: string, marca: string, contado: number, extra: Partial<Product> = {}) =>
  ({ codigo, marca, tipo: "COLCHONES", precioContado: contado, precioTarjeta: contado * 1.4, ...extra } as Product);

const productos = [
  producto("SE-1", "Super Espuma", 165600),
  producto("BOX", "Reposar", 100000),
  producto("SOM-1", "Super Espuma", 265600, { tipo: "SOMMIERS", componentes: ["SE-1", "BOX"] }),
];

test("baja de 100% a 80% solo la marca elegida y recalcula el sommier", () => {
  const cambios = cambiarGanancia(productos, "Super Espuma", 100, 80);
  expect(cambios.map((p) => [p.codigo, p.precioContado, p.precioTarjeta])).toEqual([
    ["SE-1", 149040, 208656],
    ["SOM-1", 249040, 348656],
  ]);
});

test("volver al porcentaje anterior devuelve los mismos precios", () => {
  const bajados = cambiarGanancia(productos, "Super Espuma", 100, 80);
  const actuales = productos.map((p) => bajados.find((b) => b.codigo === p.codigo) ?? p);
  const vueltos = cambiarGanancia(actuales, "Super Espuma", 80, 100);
  expect(vueltos.map((p) => p.precioContado)).toEqual([165600, 265600]);
});

test("un modelo con ganancia propia no cambia con la marca y se cambia aparte", () => {
  const conLegado = [
    ...productos,
    producto("SE-LEGADO-140", "Super Espuma", 200000),
    producto("SE-LEGADO-160x200", "Super Espuma", 300000),
  ];
  const marca = cambiarGanancia(conLegado, "Super Espuma", 100, 80, { "SE-LEGADO": 100 });
  expect(marca.map((p) => p.codigo)).toEqual(["SE-1", "SOM-1"]);
  const modelo = cambiarGananciaModelo(conLegado, "SE-LEGADO", 100, 80);
  expect(modelo.map((p) => p.precioContado)).toEqual([180000, 270000]);
});
