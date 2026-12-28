import type { Local } from "./tipos";

export const cafeNublado: Local = {
  nombre: "Café Nublado",
  descripcion: "Café de especialidad y desayunos para días lentos.",
  direccion: "Pasaje Imaginario 45, Dolores, Soriano",
  telefono: "555 0145",
  horarios: [
    { dias: "Lunes a viernes", horas: "8:00 a 20:00" },
    { dias: "Sábado", horas: "9:00 a 20:00" },
    { dias: "Domingo", horas: "9:00 a 14:00" },
  ],
  colores: {
    principal: "#6a2350",
    acento: "#ffb39c",
  },
  ejemplo: true,
  categorias: [
    {
      id: "cafe",
      nombre: "Café",
      descripcion: "Granos tostados cada semana.",
      productos: [
        {
          nombre: "Latte",
          descripcion: "Doble shot con leche texturizada.",
          precio: 190,
          foto: "/locales/cafe-nublado/latte.svg",
        },
        {
          nombre: "Americano",
          descripcion: "Doble shot con agua caliente.",
          precio: 150,
          foto: "/locales/cafe-nublado/americano.svg",
        },
        {
          nombre: "Cold brew",
          descripcion: "Infusión en frío de 16 horas.",
          precio: 220,
          foto: "/locales/cafe-nublado/cold-brew.svg",
        },
      ],
    },
    {
      id: "desayunos",
      nombre: "Desayunos",
      descripcion: "Hasta las 12:30.",
      productos: [
        {
          nombre: "Tostada con palta",
          descripcion: "Pan de masa madre, palta y tomate.",
          precio: 340,
          foto: "/locales/cafe-nublado/palta.svg",
        },
        {
          nombre: "Tostada con frutas",
          descripcion: "Queso crema, arándanos y frutilla.",
          precio: 320,
          foto: "/locales/cafe-nublado/frutas.svg",
        },
        {
          nombre: "Merienda nublada",
          descripcion: "Un latte y dos medialunas.",
          precio: 330,
          foto: "/locales/cafe-nublado/merienda.svg",
        },
      ],
    },
    {
      id: "dulces",
      nombre: "Dulces",
      descripcion: "Del horno de la mañana.",
      productos: [
        {
          nombre: "Medialuna",
          descripcion: "De manteca, con almíbar.",
          precio: 80,
          foto: "/locales/cafe-nublado/medialuna.svg",
        },
        {
          nombre: "Torta de vainilla",
          descripcion: "Con crema y frutilla.",
          precio: 240,
          foto: "/locales/cafe-nublado/torta-vainilla.svg",
        },
      ],
    },
  ],
};
