// MOCK del catálogo. En la actividad este archivo lo GENERA LA IA (~500 libros).
// Esquema pensado para reutilizarlo en el back-end de la Actividad 2
// y alineado con RF-04/RF-06 de MDCS (formato y disponibilidad en cada libro).
const cover = (id) => `https://picsum.photos/seed/${id}/300/450`;

export const BOOKS = [{
        id: "BK-0001",
        isbn: "978-84-376-0494-7",
        title: "Don Quijote de la Mancha",
        author: "Miguel de Cervantes",
        category: "Clásicos",
        publisher: "Ediciones Ejemplo",
        year: 1605,
        pages: 1376,
        language: "es",
        format: "Tapa blanda", // RF-04/RF-06: formato visible en resultados y ficha
        active: true, // RF-17: el administrador puede retirar un libro (active = false)
        price: 24.9,
        stock: 12,
        rating: 4.8,
        coverUrl: cover("BK-0001"),
        synopsis: "Un hidalgo que ha leído demasiados libros de caballerías decide hacerse caballero andante.",
        reviews: [
            { id: "RV-1", user: "lectora_quito", rating: 5, comment: "Imprescindible.", date: "2026-10-02" },
            { id: "RV-2", user: "pablo.r", rating: 4, comment: "Largo pero divertido.", date: "2026-09-18" },
        ],
    },
    {
        id: "BK-0002",
        isbn: "978-9978-00-001-2",
        title: "Huasipungo",
        author: "Jorge Icaza",
        category: "Novela",
        publisher: "Ediciones Ejemplo",
        year: 1934,
        pages: 208,
        language: "es",
        format: "Tapa blanda", // RF-04/RF-06: formato visible en resultados y ficha
        active: true, // RF-17: el administrador puede retirar un libro (active = false)
        price: 15.5,
        stock: 7,
        rating: 4.5,
        coverUrl: cover("BK-0002"),
        synopsis: "Novela indigenista sobre la vida en una hacienda de la sierra ecuatoriana.",
        reviews: [
            { id: "RV-3", user: "andres_g", rating: 5, comment: "Duro y necesario.", date: "2026-08-11" },
        ],
    },
    {
        id: "BK-0003",
        isbn: "978-9978-00-002-9",
        title: "Cumandá",
        author: "Juan León Mera",
        category: "Novela",
        publisher: "Ediciones Ejemplo",
        year: 1879,
        pages: 256,
        language: "es",
        format: "Tapa blanda", // RF-04/RF-06: formato visible en resultados y ficha
        active: true, // RF-17: el administrador puede retirar un libro (active = false)
        price: 13.9,
        stock: 4,
        rating: 4.2,
        coverUrl: cover("BK-0003"),
        synopsis: "Un drama romántico ambientado en la selva amazónica del siglo XIX.",
        reviews: [],
    },
    {
        id: "BK-0004",
        isbn: "978-84-206-0001-3",
        title: "La Regenta",
        author: "Leopoldo Alas «Clarín»",
        category: "Clásicos",
        publisher: "Ediciones Ejemplo",
        year: 1884,
        pages: 960,
        language: "es",
        format: "Tapa blanda", // RF-04/RF-06: formato visible en resultados y ficha
        active: true, // RF-17: el administrador puede retirar un libro (active = false)
        price: 21.0,
        stock: 1,
        rating: 4.4,
        coverUrl: cover("BK-0004"),
        synopsis: "Retrato de la vida provinciana de Vetusta a través de Ana Ozores.",
        reviews: [
            { id: "RV-4", user: "maria.j", rating: 4, comment: "Gran retrato social.", date: "2026-07-30" },
        ],
    },
    {
        id: "BK-0005",
        isbn: "978-84-9759-0005-1",
        title: "Platero y yo",
        author: "Juan Ramón Jiménez",
        category: "Poesía",
        publisher: "Ediciones Ejemplo",
        year: 1914,
        pages: 176,
        language: "es",
        format: "Tapa blanda", // RF-04/RF-06: formato visible en resultados y ficha
        active: true, // RF-17: el administrador puede retirar un libro (active = false)
        price: 9.99,
        stock: 20,
        rating: 4.6,
        coverUrl: cover("BK-0005"),
        synopsis: "Elegía en prosa poética sobre un burrito y su dueño en Moguer.",
        reviews: [],
    },
    {
        id: "BK-0006",
        isbn: "978-958-00-0006-4",
        title: "María",
        author: "Jorge Isaacs",
        category: "Novela",
        publisher: "Ediciones Ejemplo",
        year: 1867,
        pages: 320,
        language: "es",
        format: "Tapa blanda", // RF-04/RF-06: formato visible en resultados y ficha
        active: true, // RF-17: el administrador puede retirar un libro (active = false)
        price: 12.5,
        stock: 0,
        rating: 4.1,
        coverUrl: cover("BK-0006"),
        synopsis: "Clásico del romanticismo hispanoamericano ambientado en el Valle del Cauca.",
        reviews: [],
    },
];