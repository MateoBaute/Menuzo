export type Opcion = { nombre: string; precio: number };

export type Producto = {
  nombre: string;
  descripcion?: string;
  /** Un número, o una lista si el precio cambia según el tamaño o la cantidad. */
  precio: number | Opcion[];
  /** Ruta dentro de `public`, por ejemplo "/locales/mi-local/muzzarella.jpg". */
  foto?: string;
  agotado?: boolean;
};

export type Categoria = {
  /** Se usa en el enlace de la categoría: minúsculas, sin espacios ni tildes. */
  id: string;
  nombre: string;
  descripcion?: string;
  productos: Producto[];
};

export type Local = {
  nombre: string;
  descripcion: string;
  direccion: string;
  telefono?: string;
  horarios: { dias: string; horas: string }[];
  colores: {
    /** Fondo del encabezado. El texto encima es blanco, así que conviene oscuro. */
    principal: string;
    /** Fondo de los botones de categoría. El texto encima es oscuro, así que conviene claro. */
    acento: string;
  };
  /** Muestra el aviso de que es un local inventado. */
  ejemplo?: boolean;
  categorias: Categoria[];
};
