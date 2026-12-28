import React, { Fragment, useState, useMemo, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Settings,
  User,
  LogOut,
  Calculator,
  FilePlus,
  DollarSign,
  CreditCard,
  Package,
  SlidersHorizontal,
  AlertTriangle
} from "lucide-react";

// Importamos los componentes y datos refactorizados
import { Product, StoreData } from "./types";
import { defaultProducts } from "./defaultProducts";
import { DashboardMetrics } from "./components/admin/DashboardMetrics";
import { FILTER_CHIPS } from "./components/IconComponents";
import { CHIP_GROUP_STARTS } from "./constants";
import { ChipFilter, NO_FILTER, isChipActive, matchesChips, toggleChip } from "./filters";
import { productWidth, WIDTH_OPTIONS } from "./components/public/storefront";
import {
  TARJETA_FACTOR,
  SUCCESS_MESSAGES,
  ERROR_MESSAGES,
  CONFIRMATION_MESSAGES,
  DEFAULT_STORE_DATA,
  TOAST_DURATION
} from "./constants";

import ProductDetailModal from "./ProductDetailModal";
import PaymentCalculatorModal from "./PaymentCalculatorModal";
import SettingsModal from "./SettingsModal";
import CartolaModal from "./CartolaModal";
import ConnectionIndicator from "./ConnectionIndicator";
import { useOffline } from "./useOffline";
import { productToCartolaData, getCartolaStyleByProductType } from "./cartolaIntegration";
import { StockManagementModal } from "./components/admin/StockManagementModal";
import { ProductImage } from "./ProductImage";
import { useAuth } from './contexts/AuthContext';
import { convertXmlToCsv } from './xmlToCsvConverter';
import { parseXlsPriceMap } from './xlsToCsvConverter';
import { useProducts } from './contexts/ProductContext';
import { availableStock } from "./components/admin/sales/ProductPickerDialog";
import { useStore } from './contexts/StoreContext';
import { useGanancias } from './hooks/useGanancias';
import { gananciaDeProducto } from './pricing';

// Tipos para la integración
interface CalculatorPreloadData {
  amount: number;
  cardType: string;
  installments: number;
  settlement: number;
  useMacro: boolean;
  useMiPyMe: boolean;
}

// Removed unused Armchair component

// ... imports


const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user: currentUser, logout } = useAuth();

  // Use global product state from Firestore
  const { products, loading: productsLoading, updateProductsBatch, deleteProduct } = useProducts();

  // ...

  // ...


  // const [products, setProducts] = useState<Product[]>([]); // Remove local state


  const [searchQuery, setSearchQuery] = useState("");
  const [chipFilter, setChipFilter] = useState<ChipFilter>(NO_FILTER);
  const [selectedWidths, setSelectedWidths] = useState<number[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showCartola, setShowCartola] = useState(false);
  const [showStockManagement, setShowStockManagement] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Estados para la integración
  const [calculatorPreloadData, setCalculatorPreloadData] = useState<CalculatorPreloadData | undefined>(undefined);
  const [cartolaPreloadData, setCartolaPreloadData] = useState<any>(undefined);

  // Hook para funcionalidad offline (mantener por ahora para storeData)
  const {
    isOnline,
    isLoading: offlineLoading,
    saveStoreDataOffline,
    loadStoreDataOffline,
    addOfflineAction,
    clearOldData
  } = useOffline();

  // Datos de la tienda con persistencia global (Firebase)
  const { storeData, updateStoreData } = useStore();
  const { ganancias, excepciones } = useGanancias();


  // Registrar Service Worker - Versión para producción y GitHub Pages
  useEffect(() => {
    // Habilitar Service Worker en producción
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      // Usar la ruta correcta basada en PUBLIC_URL
      const swUrl = `${process.env.PUBLIC_URL}/sw.js`;

      navigator.serviceWorker
        .register(swUrl)
        .then((registration) => {
          console.log('Service Worker registrado:', registration.scope);

          // Verificar actualizaciones cada hora
          setInterval(() => {
            registration.update();
          }, 1000 * 60 * 60);
        })
        .catch((error) => {
          console.log('Error registrando Service Worker:', error);
        });
    } else {
      console.log('Service Worker deshabilitado en desarrollo');
    }
  }, []);

  // User loading is now handled by AuthContext

  // Cargar datos cuando cambie el usuario
  useEffect(() => {
    const loadUserData = async () => {
      if (!currentUser) return;

      try {
        // Product loading is now handled by ProductContext
      } catch (error) {
        console.error('Error loading user data:', error);
      }
    };

    loadUserData();
  }, [currentUser]); // Removed product and store dependencies

  // Removed store data offline saving as it is handled by Context


  // Removed product saving effect as it's handled by Firestore

  // Limpiar datos antiguos periódicamente
  useEffect(() => {
    const cleanup = setInterval(() => {
      clearOldData();
    }, 24 * 60 * 60 * 1000); // Cada 24 horas

    return () => clearInterval(cleanup);
  }, [clearOldData]);

  // Funciones para localStorage con prefijo de usuario
  const getUserKey = (key: string) => `user_${currentUser?.username}_${key}`;

  const saveToLocalStorage = (key: string, data: any) => {
    if (!currentUser) return;
    try {
      localStorage.setItem(getUserKey(key), JSON.stringify(data));
    } catch (error) {
      console.error("Error guardando en localStorage:", error);
    }
  };

  const loadFromLocalStorage = (key: string, defaultValue: any) => {
    if (!currentUser) return defaultValue;
    try {
      const saved = localStorage.getItem(getUserKey(key));
      return saved ? JSON.parse(saved) : defaultValue;
    } catch (error) {
      console.error("Error cargando desde localStorage:", error);
      return defaultValue;
    }
  };

  // Authentication is now handled by AuthContext

  const handleLogout = async () => {
    if (window.confirm("¿Estás seguro que quieres cerrar sesión?")) {
      // Registrar acción offline si no hay conexión
      if (!isOnline && currentUser) {
        await addOfflineAction({
          type: 'USER_LOGOUT',
          user: currentUser
        }, currentUser.username);
      }

      logout();
      setSearchQuery("");
      setChipFilter(NO_FILTER);
      setSelectedWidths([]);
      setSelectedBrands([]);
      setShowSettings(false);
      setSelectedProduct(null);
      navigate("/admin/login");
      showToastMessage("Sesión cerrada exitosamente");
    }
  };

  // Función para formatear precios con punto como separador de miles y coma
  // como separador decimal, usando dos decimales.
  const formatPrice = (value: number) => {
    return value.toLocaleString('es-AR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Aplica un mapa código->precio de costo a los productos y persiste en Firestore.
  // Colchones/boxes: precioContado = costo + % de ganancia del modelo o la marca ; precioTarjeta = ×1.4.
  // Sommiers: suma de los precioContado de sus `componentes` (colchón + box[es]).
  // Solo se recalculan precios; el resto de los campos se preserva.
  const applyPriceMapAndSave = async (priceMap: Record<string, number>) => {
    if (!ganancias) throw new Error("No se pudieron leer los porcentajes de ganancia");

    // 1) Actualizar colchones, boxes y demás (no sommiers).
    const pricedProducts = products.map((p) => {
      if (p.tipo === "SOMMIERS") return p;
      const newPrice = priceMap[p.codigo];
      if (newPrice != null) {
        const contadoPublic = Math.round((newPrice * (1 + gananciaDeProducto(ganancias, excepciones, p) / 100) + Number.EPSILON) * 100) / 100;
        const newTarjeta = Math.round((contadoPublic * TARJETA_FACTOR + Number.EPSILON) * 100) / 100;
        return { ...p, precioContado: contadoPublic, precioTarjeta: newTarjeta };
      }
      return p;
    });

    // Índice por código sobre los productos YA actualizados (evita usar precios viejos).
    const byCode = new Map(pricedProducts.map((p) => [p.codigo, p]));

    // 2) Recalcular cada sommier sumando sus `componentes` (colchón + box[es]).
    //    La composición vive en el campo `componentes` de cada documento SOMxxx en
    //    Firestore. Un código repetido suma su precio varias veces (p. ej. 2 boxes en
    //    los sommiers de 160/180/200).
    const updatedProducts = pricedProducts.map((p) => {
      if (p.tipo !== "SOMMIERS") return p;
      const componentes = p.componentes;
      if (!componentes || componentes.length === 0) return p;
      const sum = componentes.reduce((acc, code) => {
        const item = byCode.get(code);
        return acc + (item ? item.precioContado : 0);
      }, 0);
      const contado = Math.round((sum + Number.EPSILON) * 100) / 100;
      const newTarjeta = Math.round((contado * TARJETA_FACTOR + Number.EPSILON) * 100) / 100;
      return { ...p, precioContado: contado, precioTarjeta: newTarjeta };
    });

    // Persistir en Firestore (la web se nutre de Firestore vía onSnapshot).
    await updateProductsBatch(updatedProducts);

    // Registrar acción offline si no hay conexión.
    if (!isOnline && currentUser) {
      await addOfflineAction({
        type: 'IMPORT_PRICES',
        priceMap,
        timestamp: Date.now()
      }, currentUser.username);
    }
  };

  // Función reutilizable para procesar contenido CSV
  const processCSVContent = async (csvContent: string) => {
    const lines = csvContent.split(/\r?\n/).filter((ln) => ln.trim());
    const priceMap: Record<string, number> = {};

    lines.forEach((line) => {
      let cols: string[] = [];
      let delimiter = ',';

      // Detect delimiter strategy:
      // If the line has semicolons, it's likely a standard AR/EU CSV export.
      if (line.includes(';')) {
        delimiter = ';';
        cols = line.split(';').map(c => c.trim().replace(/^"|"$/g, ''));
      } else {
        // Fallback to comma with regex for quoted fields
        const matches = line.match(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g);
        if (matches) {
          cols = matches.map(col => {
            let val = col.startsWith(',') ? col.slice(1) : col;
            val = val.trim();
            if (val.startsWith('"') && val.endsWith('"')) {
              val = val.slice(1, -1).replace(/""/g, '"');
            }
            return val;
          });
        }
      }

      if (cols.length === 0) return;

      const codeRaw = cols[0]?.trim();
      let priceStr = cols[3]?.trim();

      // HEURISTIC FIX for split columns (e.g. "86.590,71" split into "86.590" and "71")
      // Check if current price is missing decimals or looks incomplete, and next col is numeric
      if (delimiter === ',' && cols[4]) {
        // Relaxed check: valid if next col is 1-3 digits (e.g. 5, 50, 500)
        const nextColLooksLikeCents = /^\d{1,3}$/.test(cols[4].trim());
        // Check if current price part looks like it ends in a number (not a text field)
        const currentLooksLikePricePart = /[\d\.]+$/.test(priceStr || '');

        if (currentLooksLikePricePart && nextColLooksLikeCents) {
          priceStr = `${priceStr},${cols[4].trim()}`;
        }
      }

      if (codeRaw && priceStr) {
        let normalizedCode = codeRaw;
        if (!isNaN(Number(codeRaw))) {
          normalizedCode = parseInt(codeRaw, 10).toString();
        }

        // --- DEBUG LOG START ---
        if (normalizedCode === "500040" || normalizedCode === "500040") {
          console.log(`[CSV DEBUG] Processing Code: ${normalizedCode}`);
          console.log(`[CSV DEBUG] Raw Line: ${line}`);
          console.log(`[CSV DEBUG] Cols detected:`, cols);
          console.log(`[CSV DEBUG] Price String (Before Clean): '${priceStr}'`);
        }
        // --- DEBUG LOG END ---

        // Limpiar precio y espacios
        let cleanPrice = priceStr.replace(/[$\s]/g, '');

        // ADVANCED FORMAT DETECTION
        const firstCommaIndex = cleanPrice.indexOf(',');
        const lastDotIndex = cleanPrice.lastIndexOf('.');

        // Case A: Contains BOTH comma and dot (e.g. "1,234.56" or "1.234,56")
        if (cleanPrice.includes(',') && cleanPrice.includes('.')) {
          if (firstCommaIndex < lastDotIndex) {
            // US Format: 1,234.56 -> Remove commas
            cleanPrice = cleanPrice.replace(/,/g, '');
          } else {
            // AR/EU Format: 1.234,56 -> Remove dots, replace comma with dot
            cleanPrice = cleanPrice.replace(/\./g, '').replace(',', '.');
          }
        }
        // Case B: Contains ONLY comma (e.g. "1234,56" or "1,234")
        else if (cleanPrice.includes(',')) {
          // If strictly 3 digits after comma, it MIGHT be thousands (1,000), 
          // but in prices usually comma is decimal in AR.
          // However, based on user history, "173,18" was appearing.
          // Let's assume comma is decimal separator UNLESS we are sure it's US integer
          cleanPrice = cleanPrice.replace(',', '.');
        }
        // Case C: Contains ONLY dot (e.g. "1234.56" or "1.234")
        else if (cleanPrice.includes('.')) {
          // If looks like thousands separator (1.234), remove it.
          // If standard decimal (1234.56), leave it.
          // In AR, dot is thousands. In US, dot is decimal.
          // Since previous file had "86,590.71" (US format), likely single dot is decimal too.
          // So 1234.56 is 1234.56.
          // NO-OP.
          if (/\.\d{3}$/.test(cleanPrice) && (cleanPrice.match(/\./g) || []).length >= 1) {
            // If it has multiple dots (1.234.567) or matches thousands pattern strictly
            // and we are in a mixed environment... tricky.
            // Given the log showed "$ 86,590.71", this is strictly US format.
            // So 1234.56 is 1234.56.
            // NO-OP.
          }
        }

        const price = parseFloat(cleanPrice);

        // --- DEBUG LOG START ---
        if (normalizedCode === "500040") {
          console.log(`[CSV DEBUG] Cleaned Price String: '${cleanPrice}'`);
          console.log(`[CSV DEBUG] Parsed Price Number: ${price}`);
        }
        // --- DEBUG LOG END ---

        if (!isNaN(price)) {
          priceMap[normalizedCode] = price;
        }
      }
    });

    await applyPriceMapAndSave(priceMap);
  };

  // Importar lista de precios desde un archivo CSV
  const importPriceList = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        await processCSVContent(text);
        showToastMessage(SUCCESS_MESSAGES.PRICES_UPDATED);
      } catch (error) {
        console.error(error);
        showToastMessage(ERROR_MESSAGES.INVALID_PRICES_FILE);
      }
    };
    reader.readAsText(file);
  };

  // Importar lista de precios desde un archivo XML
  const handleImportXmlPriceList = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const xmlContent = e.target?.result as string;

        // Convertir XML a CSV
        const result = convertXmlToCsv(xmlContent);

        if (!result.success) {
          showToastMessage(result.error || ERROR_MESSAGES.INVALID_XML_FILE);
          return;
        }

        // Procesar el CSV generado usando la lógica existente
        const csvContent = result.csvContent!;
        await processCSVContent(csvContent);

        showToastMessage(
          SUCCESS_MESSAGES.XML_PRICES_UPDATED(result.productsCount!)
        );
      } catch (error) {
        console.error(error);
        showToastMessage(ERROR_MESSAGES.INVALID_XML_FILE);
      }
    };
    reader.readAsText(file);
  };

  // Importar lista de precios desde un archivo Excel (.xls/.xlsx) del proveedor.
  // Lee el Excel DIRECTO (sin convertir a CSV): toma el valor numérico real de cada
  // celda, recalcula precios y actualiza Firestore. La web se nutre de Firestore.
  const handleImportXlsPriceList = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;

        // Leer el Excel directamente a un mapa código -> precio de costo.
        const { priceMap, count } = parseXlsPriceMap(arrayBuffer);

        if (count === 0) {
          showToastMessage(
            "No se encontraron productos en el Excel. Verificá que tenga el código en la 1ª columna y el precio en la 4ª."
          );
          return;
        }

        const matched = Object.keys(priceMap).filter((c) =>
          products.some((p) => p.codigo === c)
        ).length;

        await applyPriceMapAndSave(priceMap);

        const notFound = count - matched;
        showToastMessage(
          `¡Precios actualizados! ${matched} producto(s) del catálogo` +
            (notFound > 0 ? `, ${notFound} código(s) del Excel sin coincidencia.` : ".")
        );
      } catch (error) {
        console.error(error);
        showToastMessage("Error al procesar el archivo Excel");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const filterChips = FILTER_CHIPS;

  // Chips y búsqueda, sin medida ni línea
  const baseProducts = useMemo(() => {
    let filtered = products.filter((p) => matchesChips(p, chipFilter));

    if (searchQuery.trim()) {
      filtered = filtered.filter(
        (product) =>
          product.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.codigo.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.marca.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.subtipo.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.detalles.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return filtered;
  }, [chipFilter, searchQuery, products]);

  const brands = useMemo(
    () => Array.from(new Set(products.map((p) => p.marca).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [products]
  );

  // Cada contador tiene en cuenta el otro filtro, pero no el propio
  const { widthCounts, brandCounts, filteredProducts } = useMemo(() => {
    const widthCounts = new Map<number, number>();
    const brandCounts = new Map<string, number>();
    const filteredProducts = baseProducts.filter((p) => {
      const width = productWidth(p.medidas);
      const widthOk = !selectedWidths.length || selectedWidths.includes(width as number);
      const brandOk = !selectedBrands.length || selectedBrands.includes(p.marca);
      if (brandOk && width !== null) widthCounts.set(width, (widthCounts.get(width) || 0) + 1);
      if (widthOk) brandCounts.set(p.marca, (brandCounts.get(p.marca) || 0) + 1);
      return widthOk && brandOk;
    });
    return { widthCounts, brandCounts, filteredProducts };
  }, [baseProducts, selectedWidths, selectedBrands]);

  const toggleWidth = (width: number) =>
    setSelectedWidths((prev) =>
      prev.includes(width) ? prev.filter((w) => w !== width) : [...prev, width]
    );

  const toggleBrand = (brand: string) =>
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );

  const sideFiltered = selectedWidths.length > 0 || selectedBrands.length > 0;

  const filterOption = (key: React.Key, label: string, count: number, checked: boolean, onChange: () => void) => {
    const disabled = count === 0 && !checked;
    return (
      <li key={key}>
        <label
          className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-base ${disabled
            ? "cursor-default text-gray-300"
            : "cursor-pointer text-gray-600 hover:bg-sage-100 hover:text-gray-900"
            }`}
        >
          <input type="checkbox" checked={checked} disabled={disabled} onChange={onChange} className="h-4 w-4 accent-sage-600" />
          <span className={`flex-1 ${checked ? "font-semibold text-gray-900" : ""}`}>{label}</span>
          <span className="text-sm">({count})</span>
        </label>
      </li>
    );
  };

  // Mismo contenido en la columna izquierda (escritorio) y en el panel (móvil)
  const filterPanel = (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-lg font-semibold text-gray-900">Medida (ancho)</legend>
        <ul className="mt-3 space-y-1">
          {WIDTH_OPTIONS.map((width) =>
            filterOption(width, `${width} cm`, widthCounts.get(width) || 0, selectedWidths.includes(width), () => toggleWidth(width))
          )}
        </ul>
      </fieldset>

      <fieldset>
        <legend className="text-lg font-semibold text-gray-900">Marca</legend>
        <ul className="mt-3 space-y-1">
          {brands.map((brand) =>
            filterOption(brand, brand, brandCounts.get(brand) || 0, selectedBrands.includes(brand), () => toggleBrand(brand))
          )}
        </ul>
      </fieldset>

      {sideFiltered && (
        <button
          onClick={() => {
            setSelectedWidths([]);
            setSelectedBrands([]);
          }}
          className="text-base font-medium text-sage-700 underline underline-offset-4 hover:text-sage-900"
        >
          Quitar medida y marca
        </button>
      )}
    </div>
  );

  // Un sommier con componentes tiene el stock de la pieza que menos alcanza
  const productsByCode = useMemo(() => new Map(products.map((p) => [p.codigo, p])), [products]);
  const stockOf = (product: Product) => availableStock(product, productsByCode);

  const outOfStockBadge = (label: string) => (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
      <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
      {label}
    </span>
  );

  const handleDeleteProduct = async (id: number) => {
    if (window.confirm(CONFIRMATION_MESSAGES.DELETE_PRODUCT)) {
      const productToDelete = products.find(p => p.id === id);
      if (productToDelete) {
        try {
          await deleteProduct(productToDelete.codigo);
          // Note: Offline logging kept for history, but action won't replay to Firestore without new offline handler logic
          if (!isOnline && currentUser) {
            await addOfflineAction({ type: 'DELETE_PRODUCT', productId: id }, currentUser.username);
          }
        } catch (e) {
          console.error("Failed to delete", e);
          showToastMessage("Error deleting product");
        }
      }
    }
  };

  const handleSaveProduct = async (productData: Omit<Product, 'id'>) => {
    // Generate new ID based on max (unsafe in distributed, but ok for migration)
    const newId = Math.max(...products.map((p) => p.id), 0) + 1;
    const newProduct = {
      ...productData,
      id: newId,
    };

    // Save to Firestore
    // Note: We use 'codigo' as doc ID in updateProduct
    await updateProductsBatch([newProduct]);

    // Registrar acción offline si no hay conexión
    if (!isOnline && currentUser) {
      await addOfflineAction({
        type: 'ADD_PRODUCT',
        product: newProduct
      }, currentUser.username);
    }
  };

  const handleViewProduct = (product: Product) => {
    setSelectedProduct(product);
  };

  const handleCloseProductDetail = () => {
    setSelectedProduct(null);
  };

  // Función para abrir el calculador con datos precargados
  const handleOpenCalculator = (preloadData?: CalculatorPreloadData) => {
    setCalculatorPreloadData(preloadData);
    setShowCalculator(true);
  };

  // Función para crear cartola desde producto
  const handleCreateCartolaFromProduct = (product: Product) => {
    const cartolaData = productToCartolaData(product);
    const estilo = getCartolaStyleByProductType(product.tipo);

    setCartolaPreloadData({
      data: cartolaData,
      estilo: estilo
    });

    // Cerrar el modal de detalle del producto antes de abrir la cartola
    setSelectedProduct(null);
    setShowCartola(true);
  };

  const showToastMessage = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, TOAST_DURATION);
  };

  // Aviso que dejan otras páginas al volver (p. ej. "Venta registrada" desde Venta Contado).
  useEffect(() => {
    const toast = (location.state as { toast?: string } | null)?.toast;
    if (toast) {
      showToastMessage(toast);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  // Funciones para exportar/importar datos
  const exportData = async () => {
    const data = {
      products,
      storeData,
      user: currentUser?.username,
      exportDate: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${currentUser?.username}-backup-${new Date().toISOString().split("T")[0]
      }.json`;
    a.click();
    URL.revokeObjectURL(url);

    // Registrar acción offline si no hay conexión
    if (!isOnline && currentUser) {
      await addOfflineAction({
        type: 'EXPORT_DATA',
        timestamp: Date.now()
      }, currentUser.username);
    }

    showToastMessage(SUCCESS_MESSAGES.DATA_EXPORTED);
  };

  const importData = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);

        if (data.products) {
          // Upload imported products to Firestore
          await updateProductsBatch(data.products);
        }
        if (data.storeData) {
          await updateStoreData(data.storeData);
        }

        // Registrar acción offline si no hay conexión
        if (!isOnline && currentUser) {
          await addOfflineAction({
            type: 'IMPORT_DATA',
            data: data,
            timestamp: Date.now()
          }, currentUser.username);
        }

        showToastMessage(SUCCESS_MESSAGES.DATA_IMPORTED);
      } catch (error) {
        showToastMessage(ERROR_MESSAGES.INVALID_FILE);
      }
    };
    reader.readAsText(file);
  };

  const resetData = async () => {
    if (window.confirm(CONFIRMATION_MESSAGES.RESET_DATA)) {
      const defaultStoreWithName = {
        ...DEFAULT_STORE_DATA,
        name: currentUser?.businessName || DEFAULT_STORE_DATA.name,
      };

      // Reset products to default in Firestore
      await updateProductsBatch(defaultProducts);
      await updateStoreData(defaultStoreWithName);

      // Registrar acción offline si no hay conexión
      if (!isOnline && currentUser) {
        await addOfflineAction({
          type: 'RESET_DATA',
          timestamp: Date.now()
        }, currentUser.username);
      }

      showToastMessage(SUCCESS_MESSAGES.DATA_RESET);
    }
  };

  // Componente Toast
  const Toast: React.FC = () => {
    if (!showToast) return null;

    return (
      <div className="fixed top-4 right-4 z-50 transform transition-all duration-300 ease-in-out">
        <div className="bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3">
          <svg
            className="w-5 h-5 flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          <span className="font-medium">{toastMessage}</span>
        </div>
      </div>
    );
  };

  // Authentication is now handled by routing, so we can assume user is authenticated

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-semibold text-gray-900">
                {storeData.name}
              </h1>
              <span className="text-sm text-gray-500">•</span>
              <div className="flex items-center gap-1">
                <User className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600">
                  {currentUser?.username}
                </span>
              </div>
              {/* Indicador de conexión */}
              <ConnectionIndicator className="ml-4" />
            </div>
            <div className="flex items-center gap-2">
              {/* Botón de Gestión de Stock */}
              <button
                onClick={() => setShowStockManagement(true)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                title="Gestión de Stock"
              >
                <Package className="w-6 h-6 text-gray-600" />
              </button>
              {/* Botón de calculadora para abrir el modal de cuotas */}
              <button
                onClick={() => handleOpenCalculator()}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                title="Calculadora de cuotas"
              >
                <Calculator className="w-6 h-6 text-gray-600" />
              </button>
              {/* Botón para crear cartola de precios */}
              <button
                onClick={() => setShowCartola(true)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                title="Crear cartola de precios"
              >
                <FilePlus className="w-6 h-6 text-gray-600" />
              </button>
              {/* Botón de configuración */}
              <button
                onClick={() => setShowSettings(true)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                title="Configuración"
              >
                <Settings className="w-6 h-6 text-gray-600" />
              </button>
              {/* Botón de cerrar sesión */}
              <button
                onClick={handleLogout}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                title="Logout"
              >
                <LogOut className="w-6 h-6 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area - Scrollable */}
      <div className="pt-4 pb-2">
        <div className="px-4">
          {/* Dashboard Metrics */}
          <div className="mb-6">
            <DashboardMetrics />
          </div>

          {/* Quick Actions Buttons */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <button
              onClick={() => navigate('/admin/venta/contado')}
              className="flex items-center justify-center gap-3 bg-green-600 hover:bg-green-700 text-white p-4 rounded-xl shadow-md transition-all transform hover:scale-[1.02]"
            >
              <DollarSign className="w-6 h-6" />
              <div className="text-left">
                <div className="font-bold text-lg">Venta Contado</div>
                <div className="text-green-100 text-sm">Registrar pago efe/transf</div>
              </div>
            </button>
            <button
              onClick={() => navigate('/admin/cuentas')}
              className="flex items-center justify-center gap-3 bg-sage-600 hover:bg-sage-700 text-white p-4 rounded-xl shadow-md transition-all transform hover:scale-[1.02]"
            >
              <CreditCard className="w-6 h-6" />
              <div className="text-left">
                <div className="font-bold text-lg">Venta Cta. Cte.</div>
                <div className="text-sage-100 text-sm">Administrar cuotas/créditos</div>
              </div>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              id="main-search-input"
              name="search"
              placeholder="Buscar por código, nombre, marca..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sage-500 focus:border-transparent bg-white shadow-sm"
              autoComplete="off"
            />
            {/* Indicador de modo offline en el search bar */}
            {!isOnline && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <div className="flex items-center gap-1 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded-md">
                  <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
                  <span>Offline</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="px-4 py-3 bg-white border-b border-gray-100 sticky top-[73px] z-30 shadow-sm">
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {filterChips.map((chip) => {
            const IconComponent = chip.icon;
            const isActive = isChipActive(chipFilter, chip.id);

            return (
              <Fragment key={chip.id}>
              {CHIP_GROUP_STARTS.includes(chip.id) && <span aria-hidden className="my-1.5 w-px shrink-0 bg-gray-300" />}
              <button
                onClick={() => setChipFilter((prev) => toggleChip(prev, chip.id))}
                aria-pressed={isActive}
                className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-all ${isActive
                  ? "bg-sage-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
              >
                <IconComponent className="w-4 h-4" />
                <span className="text-sm font-medium">{chip.label}</span>
              </button>
              </Fragment>
            );
          })}
        </div>

        <button
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium lg:hidden ${showFilters || sideFiltered
            ? "bg-sage-600 text-white"
            : "bg-gray-100 text-gray-700"
            }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Medida y marca
        </button>
        {showFilters && (
          <div className="mt-3 max-h-[50vh] overflow-y-auto lg:hidden">{filterPanel}</div>
        )}
      </div>

      {/* Products Table */}
      <main className="flex items-start pb-8 pt-4">
        <aside
          aria-label="Filtros"
          className="sticky top-36 ml-4 hidden max-h-[calc(100vh-10rem)] w-56 shrink-0 overflow-y-auto rounded-2xl bg-white p-4 shadow-sm lg:block"
        >
          {filterPanel}
        </aside>

        <div className="min-w-0 flex-1">
        {/* Loading indicator */}
        {
          offlineLoading && (
            <div className="flex justify-center items-center py-8">
              <div className="flex items-center gap-3 text-sage-600">
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <span>Cargando datos...</span>
              </div>
            </div>
          )
        }

        {
          filteredProducts.length === 0 && !offlineLoading ? (
            <div className="text-center py-12 px-4">
              <div className="text-gray-400 mb-4">
                <Search className="w-12 h-12 mx-auto" />
              </div>
              <p className="text-gray-500 text-lg">No se encontraron productos</p>
              <p className="text-gray-400 text-sm mt-2">
                Intenta con otros términos de búsqueda
              </p>
              {!isOnline && (
                <div className="mt-4 p-4 bg-orange-50 rounded-lg border border-orange-200">
                  <p className="text-orange-700 text-sm">
                    <strong>Modo offline:</strong> Solo se muestran productos guardados localmente
                  </p>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden xl:block">
                <div className="bg-white mx-4 rounded-2xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="text-left py-4 px-6 text-sm font-semibold text-gray-900 min-w-[200px]">
                            Producto
                          </th>
                          <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900">
                            Código
                          </th>
                          <th className="text-center py-4 px-4 text-sm font-semibold text-gray-900">
                            Stock
                          </th>
                          <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900">
                            Tipo
                          </th>
                          <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900">
                            Medidas
                          </th>
                          <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900">
                            Marca
                          </th>
                          <th className="text-right py-4 px-4 text-sm font-semibold text-gray-900">
                            Precio Contado
                          </th>
                          <th className="text-right py-4 px-4 text-sm font-semibold text-gray-900">
                            Precio Tarjeta
                          </th>
                          <th className="text-center py-4 px-4 text-sm font-semibold text-gray-900">
                            Acción
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {filteredProducts.map((product) => (
                          <tr
                            key={product.id}
                            className="hover:bg-gray-50 transition-colors"
                          >
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                                  <ProductImage
                                    src={product.image}
                                    alt={product.nombre}
                                    tipo={product.tipo}
                                    className="w-full h-full"
                                    size="small"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="font-medium text-gray-900 truncate">
                                    {product.nombre}
                                  </h3>
                                  <p className="text-sm text-gray-500 truncate">
                                    {product.subtipo}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-900 font-mono">
                              {product.codigo}
                            </td>
                            <td className="py-4 px-4 text-center text-sm text-gray-900">
                              {stockOf(product) > 0 ? (
                                stockOf(product)
                              ) : (
                                <span title="Sin stock">{outOfStockBadge(String(stockOf(product)))}</span>
                              )}
                            </td>
                            <td className="py-4 px-4">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-sage-100 text-sage-800">
                                {product.tipo}
                              </span>
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-900">
                              {product.medidas}
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-900">
                              {product.marca}
                            </td>
                            <td className="py-4 px-4 text-right text-sm font-semibold text-green-600">
                              ${formatPrice(product.precioContado)}
                            </td>
                            <td className="py-4 px-4 text-right text-sm font-semibold text-sage-600">
                              ${formatPrice(product.precioTarjeta)}
                            </td>
                            <td className="py-4 px-4 text-center">
                              <button
                                onClick={() => handleViewProduct(product)}
                                className="bg-sage-600 text-white px-3 py-1 rounded-lg text-sm font-medium hover:bg-sage-700 transition-colors"
                              >
                                Ver
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Tablet List */}
              <div className="hidden lg:block xl:hidden px-4 space-y-2">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow duration-200 cursor-pointer"
                    onClick={() => handleViewProduct(product)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                        <ProductImage
                          src={product.image}
                          alt={product.nombre}
                          tipo={product.tipo}
                          className="w-full h-full"
                          size="medium"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 text-sm leading-tight truncate">
                              {product.nombre}
                            </h3>
                            <p className="text-xs text-gray-500 truncate">
                              {product.subtipo} • {product.marca}
                            </p>
                            <p className="text-xs text-gray-500 font-mono">
                              {product.codigo}
                            </p>
                          </div>
                          <div className="text-right ml-4 flex-shrink-0">
                            <p className="text-green-600 font-bold text-sm">
                              ${formatPrice(product.precioContado)}
                            </p>
                            <p className="text-xs text-sage-600">
                              ${formatPrice(product.precioTarjeta)}
                            </p>
                          </div>
                        </div>
                        <div className="flex justify-between items-center mt-2">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-sage-100 text-sage-800">
                              {product.tipo}
                            </span>
                            {stockOf(product) <= 0 && outOfStockBadge("Sin stock")}
                            <span className="text-xs text-gray-500 truncate">
                              {product.medidas}
                            </span>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewProduct(product);
                            }}
                            className="bg-sage-600 text-white px-3 py-1 rounded-lg text-xs font-medium hover:bg-sage-700 transition-colors"
                          >
                            Ver
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mobile Cards */}
              <div className="lg:hidden px-4 space-y-3">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl shadow-sm p-4 hover:shadow-md transition-shadow duration-200 cursor-pointer"
                    onClick={() => handleViewProduct(product)}
                  >
                    <div className="flex gap-3">
                      <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                        <ProductImage
                          src={product.image}
                          alt={product.nombre}
                          tipo={product.tipo}
                          className="w-full h-full"
                          size="medium"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 text-sm leading-tight">
                              {product.nombre}
                            </h3>
                            <p className="text-xs text-gray-500 mt-1">
                              {product.subtipo}
                            </p>
                          </div>
                          <div className="text-right ml-2 flex-shrink-0">
                            <p className="text-green-600 font-bold text-sm">
                              ${formatPrice(product.precioContado)}
                            </p>
                            <p className="text-xs text-sage-600">
                              ${formatPrice(product.precioTarjeta)}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-gray-500">Código:</span>
                            <span className="ml-1 font-mono font-medium">
                              {product.codigo}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">Marca:</span>
                            <span className="ml-1 font-medium">
                              {product.marca}
                            </span>
                          </div>
                          <div className="col-span-2">
                            <span className="text-gray-500">Medidas:</span>
                            <span className="ml-1 font-medium">
                              {product.medidas}
                            </span>
                          </div>
                        </div>

                        <div className="flex justify-between items-center mt-3">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-sage-100 text-sage-800">
                              {product.tipo}
                            </span>
                            {stockOf(product) <= 0 && outOfStockBadge("Sin stock")}
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewProduct(product);
                            }}
                            className="bg-sage-600 text-white px-3 py-1 rounded-lg text-xs font-medium hover:bg-sage-700 transition-colors"
                          >
                            Ver Detalles
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )
        }
        </div>
      </main>

      {/* Toast Notification */}
      < Toast />

      {/* Settings Modal */}
      < SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        currentUser={currentUser}
        storeData={storeData}
        products={products}
        onUpdateStoreData={updateStoreData}
        onSaveProduct={handleSaveProduct}
        onDeleteProduct={handleDeleteProduct}
        onEditProduct={() => { }} // No se usa en este flujo simplificado
        onExportData={exportData}
        onImportData={importData}
        onResetData={resetData}
        onImportPriceList={importPriceList}
        onImportXmlPriceList={handleImportXmlPriceList}
        onImportXlsPriceList={handleImportXlsPriceList}
        onShowToast={showToastMessage}
        formatPrice={formatPrice}
      />

      {/* Calculator Modal */}
      < PaymentCalculatorModal
        isOpen={showCalculator}
        onClose={() => {
          setShowCalculator(false);
          setCalculatorPreloadData(undefined);
        }}
        preloadData={calculatorPreloadData}
      />

      {/* Cartola de precios Modal */}
      < CartolaModal
        open={showCartola}
        onClose={() => setShowCartola(false)}
        preloadData={cartolaPreloadData}
      />

      {/* Product Detail Modal */}
      {
        selectedProduct && (
          <ProductDetailModal
            product={selectedProduct}
            storeData={storeData}
            onClose={handleCloseProductDetail}
            onOpenCalculator={handleOpenCalculator}
            onCreateCartola={handleCreateCartolaFromProduct}
          />
        )
      }
      <StockManagementModal
        isOpen={showStockManagement}
        onClose={() => setShowStockManagement(false)}
        products={products}
        onUpdateProducts={updateProductsBatch}
      />
    </div >
  );
};

export default AdminDashboard;