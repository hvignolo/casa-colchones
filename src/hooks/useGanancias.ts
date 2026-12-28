import { useEffect, useState } from "react";
import { doc, onSnapshot, writeBatch } from "firebase/firestore";
import { db } from "../firebaseConfig";
import { Product } from "../types";
import { Ganancias, claveMarca } from "../pricing";

// Colección privada: los porcentajes no los puede leer el público.
const gananciasRef = () => doc(db, "private_config", "pricing");

/** `ganancias` es null mientras no se pudo leer: en ese caso no hay que tocar precios. */
export const useGanancias = () => {
  const [ganancias, setGanancias] = useState<Ganancias | null>(null);

  useEffect(
    () =>
      onSnapshot(
        gananciasRef(),
        (snap) => setGanancias((snap.data()?.ganancias as Ganancias) ?? {}),
        (error) => {
          console.error("Error leyendo las ganancias:", error);
          setGanancias(null);
        }
      ),
    []
  );

  /** Guarda precios y porcentaje en un mismo lote, para que no puedan quedar desparejos. */
  const guardarGanancia = async (marca: string, nueva: number, cambios: Product[]) => {
    const batch = writeBatch(db);
    cambios.forEach((p) => batch.set(doc(db, "products", p.codigo), p));
    batch.set(gananciasRef(), { ganancias: { [claveMarca(marca)]: nueva } }, { merge: true });
    await batch.commit();
  };

  return { ganancias, guardarGanancia };
};
