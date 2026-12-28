import type { Local } from "./tipos";

export const hornoTomasa: Local = {
  nombre: "Horno Tomasa",
  descripcion: "Pizza a la piedra, fainá y chivitos.",
  direccion: "Calle Inventada 123, Mercedes, Soriano",
  telefono: "555 0123",
  horarios: [
    { dias: "Martes a jueves y domingo", horas: "19:00 a 00:00" },
    { dias: "Viernes y sábado", horas: "19:00 a 01:00" },
    { dias: "Lunes", horas: "Cerrado" },
  ],
  colores: {
    principal: "#c9291a",
    acento: "#ffc93c",
  },
  ejemplo: true,
  categorias: [
    {
      id: "pizzas",
      nombre: "Pizzas",
      descripcion: "Masa de 48 horas, a la piedra.",
      productos: [
        {
          nombre: "Muzzarella",
          descripcion: "La clásica, con salsa de tomate, tomate fresco y albahaca.",
          precio: [
            { nombre: "Individual", precio: 340 },
            { nombre: "Mediana, 6 porciones", precio: 560 },
            { nombre: "Grande, 8 porciones", precio: 710 },
          ],
          foto: "/locales/horno-tomasa/muzzarella.svg",
        },
        {
          nombre: "Calabresa",
          descripcion: "Longaniza calabresa, muzzarella y aceitunas negras.",
          precio: [
            { nombre: "Individual", precio: 390 },
            { nombre: "Mediana, 6 porciones", precio: 610 },
            { nombre: "Grande, 8 porciones", precio: 760 },
          ],
          foto: "/locales/horno-tomasa/calabresa.svg",
        },
        {
          nombre: "Figazza con queso",
          descripcion: "Cebolla dorada, muzzarella y orégano, sin salsa.",
          precio: [
            { nombre: "Individual", precio: 360 },
            { nombre: "Mediana, 6 porciones", precio: 580 },
            { nombre: "Grande, 8 porciones", precio: 730 },
          ],
          foto: "/locales/horno-tomasa/figazza.svg",
        },
        {
          nombre: "Hongos del bosque",
          descripcion: "Champiñones salteados, ajo y tomillo.",
          precio: [
            { nombre: "Individual", precio: 430 },
            { nombre: "Mediana, 6 porciones", precio: 650 },
            { nombre: "Grande, 8 porciones", precio: 800 },
          ],
          foto: "/locales/horno-tomasa/hongos.svg",
        },
        {
          nombre: "Fainá",
          descripcion: "De harina de garbanzo, dorada y con pimienta. La porción.",
          precio: 120,
          foto: "/locales/horno-tomasa/faina.svg",
        },
        {
          nombre: "Dúo de martes",
          descripcion: "Dos pizzas medianas a elección y una limonada de litro.",
          precio: 990,
          foto: "/locales/horno-tomasa/duo.svg",
        },
      ],
    },
    {
      id: "chivitos",
      nombre: "Chivitos",
      descripcion: "Con papas fritas incluidas.",
      productos: [
        {
          nombre: "Chivito canadiense",
          descripcion: "Lomo, jamón, panceta, muzzarella, huevo, lechuga, tomate y mayonesa.",
          precio: 520,
          foto: "/locales/horno-tomasa/canadiense.svg",
        },
        {
          nombre: "Chivito vegetariano",
          descripcion: "Milanesa de berenjena, muzzarella, huevo, lechuga y tomate.",
          precio: 460,
          foto: "/locales/horno-tomasa/chivito-veggie.svg",
        },
      ],
    },
    {
      id: "empanadas",
      nombre: "Empanadas",
      descripcion: "Horneadas en el momento. Se venden por unidad.",
      productos: [
        {
          nombre: "Carne cortada a cuchillo",
          descripcion: "Carne, cebolla, huevo y comino.",
          precio: [
            { nombre: "1 unidad", precio: 90 },
            { nombre: "Media docena", precio: 520 },
            { nombre: "Docena", precio: 1000 },
          ],
          foto: "/locales/horno-tomasa/carne.svg",
        },
        {
          nombre: "Jamón y queso",
          descripcion: "Jamón cocido y muzzarella.",
          precio: [
            { nombre: "1 unidad", precio: 90 },
            { nombre: "Media docena", precio: 520 },
            { nombre: "Docena", precio: 1000 },
          ],
          foto: "/locales/horno-tomasa/jamon-queso.svg",
        },
        {
          nombre: "Humita",
          descripcion: "Choclo cremoso, salsa blanca y un toque de nuez moscada.",
          precio: [
            { nombre: "1 unidad", precio: 90 },
            { nombre: "Media docena", precio: 520 },
            { nombre: "Docena", precio: 1000 },
          ],
          foto: "/locales/horno-tomasa/humita.svg",
        },
        {
          nombre: "Verdura",
          descripcion: "Acelga, cebolla y queso rallado.",
          precio: [
            { nombre: "1 unidad", precio: 90 },
            { nombre: "Media docena", precio: 520 },
            { nombre: "Docena", precio: 1000 },
          ],
          foto: "/locales/horno-tomasa/verdura.svg",
          agotado: true,
        },
      ],
    },
    {
      id: "bebidas",
      nombre: "Bebidas",
      descripcion: "Bien frías.",
      productos: [
        {
          nombre: "Limonada con menta",
          descripcion: "Exprimida en el día. Vaso de medio litro.",
          precio: 190,
          foto: "/locales/horno-tomasa/limonada.svg",
        },
        {
          nombre: "Gaseosa cola",
          descripcion: "Lata de 354 ml.",
          precio: 130,
          foto: "/locales/horno-tomasa/cola.svg",
        },
        {
          nombre: "Agua mineral",
          descripcion: "Botella de medio litro.",
          precio: 90,
          foto: "/locales/horno-tomasa/agua.svg",
        },
      ],
    },
    {
      id: "postres",
      nombre: "Postres",
      descripcion: "Hechos en casa.",
      productos: [
        {
          nombre: "Flan casero",
          descripcion: "Con caramelo y crema.",
          precio: 190,
          foto: "/locales/horno-tomasa/flan.svg",
        },
        {
          nombre: "Chajá",
          descripcion: "Bizcochuelo, crema, merengue y durazno.",
          precio: 240,
          foto: "/locales/horno-tomasa/chaja.svg",
        },
      ],
    },
  ],
};
