import { demoImage } from "./photos";
import type { Hours, StoreKind } from "./types";

export type SeedItem = {
  name: string;
  description: string;
  priceCents: number;
  photo: string;
  addons?: [string, number][];
};

export type SeedCategory = { name: string; items: SeedItem[] };

export type SeedStore = {
  slug: string;
  repo: string;
  kind: StoreKind;
  name: string;
  tagline: string;
  city: string;
  address: string;
  whatsapp: string;
  phone: string;
  instagram: string;
  primary: string;
  accent: string;
  hours: Hours;
  hoursNote: string;
  deliveryFeeCents: number;
  minOrderCents: number;
  catalog?: SeedCategory[];
  rooms?: { name: string; description: string; priceCents: number; capacity: number; quantity: number; photo: string }[];
  services?: { name: string; description: string; duration: number; priceCents: number; photo: string }[];
  professionals?: string[];
};

const week = (open: string, close: string, extra?: Partial<Hours[string]>): Hours => {
  const hours: Hours = {};
  for (const key of ["0", "1", "2", "3", "4", "5", "6"]) hours[key] = { open, close, closed: false, ...extra };
  return hours;
};

const closedOn = (hours: Hours, days: string[]): Hours => {
  const copy = { ...hours };
  for (const day of days) copy[day] = { closed: true };
  return copy;
};

function img(repo: string, file: string) {
  return demoImage(repo, file);
}

function food(
  repo: string,
  categories: { name: string; items: [string, string, number, string, [string, number][]?][] }[],
): SeedCategory[] {
  return categories.map((category) => ({
    name: category.name,
    items: category.items.map(([name, description, priceCents, photo, addons]) => ({
      name,
      description: `${description} Item de demonstração, com preço de exemplo.`,
      priceCents,
      photo: img(repo, photo),
      addons,
    })),
  }));
}

export const DEMO_STORES: SeedStore[] = [
  {
    slug: "a-garagem",
    repo: "demo-a-garagem",
    kind: "delivery",
    name: "A Garagem Pizza e Burguer",
    tagline: "Pizza e hambúrguer na brasa",
    city: "Morro do Chapéu - BA",
    address: "Rua Tiradentes, 321",
    whatsapp: "5571991513203",
    phone: "71991513203",
    instagram: "agaragem",
    primary: "#e07a2f",
    accent: "#1c1b19",
    hours: week("18:00", "23:30"),
    hoursNote: "",
    deliveryFeeCents: 600,
    minOrderCents: 2500,
    catalog: food("demo-a-garagem", [
      { name: "Hambúrgueres", items: [
        ["Hambúrguer da Garagem", "Pão, carne, queijo e molho da casa.", 2890, "destaque-1.webp", [["Bacon", 500], ["Ovo", 300]]],
        ["Burguer da casa", "Montagem alta com queijo derretido.", 3190, "destaque-3.webp", [["Cheddar extra", 400]]],
        ["Sanduíche da casa", "Sanduíche servido no prato.", 2290, "destaque-5.webp"],
      ]},
      { name: "Pizzas", items: [
        ["Pizza da casa", "Pizza com tomate e folhas.", 4590, "destaque-2.webp", [["Borda de catupiry", 800]]],
        ["Pizza de pepperoni", "Molho, mussarela e pepperoni.", 4990, "destaque-4.webp", [["Borda de cheddar", 800]]],
      ]},
      { name: "Bebidas", items: [
        ["Refrigerante lata", "Lata 350ml gelada.", 700, "galeria-8.webp"],
        ["Suco natural", "Copo 400ml.", 900, "galeria-8.webp"],
      ]},
    ]),
  },
  {
    slug: "mister-burgers",
    repo: "demo-mister-burgers",
    kind: "delivery",
    name: "Mister Burger's Grill",
    tagline: "Hambúrguer na brasa, do jeito da casa",
    city: "Irecê - BA",
    address: "Av. Primeiro de Janeiro, 61",
    whatsapp: "5574999314702",
    phone: "74999314702",
    instagram: "mrburgersirece",
    primary: "#d4af62",
    accent: "#12100e",
    hours: week("18:00", "23:30"),
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2000,
    catalog: food("demo-mister-burgers", [
      { name: "Burgers", items: [
        ["Mister clássico", "Hambúrguer da casa, foto real do lanche.", 2790, "destaque-1.webp", [["Bacon", 500], ["Ovo", 300]]],
        ["Mister com fritas", "Lanche servido com acompanhamento.", 3290, "destaque-2.webp"],
        ["Cheeseburger grill", "Hambúrguer com queijo.", 2990, "destaque-5.webp", [["Cheddar extra", 400]]],
      ]},
      { name: "Acompanhamentos", items: [
        ["Batata da casa", "Porção para acompanhar o burger.", 1690, "destaque-2.webp"],
      ]},
      { name: "Bebidas", items: [
        ["Refrigerante lata", "Lata 350ml.", 700, "destaque-3.webp"],
      ]},
    ]),
  },
  {
    slug: "cantina-garofani",
    repo: "demo-cantina-garofani",
    kind: "delivery",
    name: "Cantina Garofani",
    tagline: "Massas artesanais, parmegianas e vinhos",
    city: "Irecê - BA",
    address: "Avenida 1º de Janeiro, 314",
    whatsapp: "557436422804",
    phone: "7436422804",
    instagram: "cantinagarofani",
    primary: "#ad4b19",
    accent: "#291812",
    hours: {
      "0": { open: "11:00", close: "15:00", open2: "18:00", close2: "23:00" },
      "1": { open: "11:00", close: "15:00", open2: "18:00", close2: "23:00" },
      "2": { closed: true },
      "3": { open: "11:00", close: "15:00", open2: "18:00", close2: "23:00" },
      "4": { open: "11:00", close: "15:00", open2: "18:00", close2: "23:00" },
      "5": { open: "11:00", close: "15:00", open2: "18:00", close2: "23:00" },
      "6": { open: "11:00", close: "15:00", open2: "18:00", close2: "23:00" },
    },
    hoursNote: "",
    deliveryFeeCents: 700,
    minOrderCents: 3000,
    catalog: food("demo-cantina-garofani", [
      { name: "Pratos", items: [
        ["Filé à parmegiana", "Com talharim.", 5490, "destaque-1.webp"],
        ["Lasanha com bacon", "Lasanha servida na cantina.", 4890, "destaque-2.webp"],
        ["Nhoque ao molho de camarões", "Nhoque da casa.", 6290, "destaque-3.webp"],
        ["Salmão grelhado", "Ao molho de ervas.", 6790, "destaque-5.webp"],
      ]},
      { name: "Massas", items: [
        ["Massas frescas", "Massa colorida preparada na cantina.", 4290, "destaque-4.webp"],
      ]},
    ]),
  },
  {
    slug: "eusepio",
    repo: "demo-eusepio",
    kind: "delivery",
    name: "Eusepio Restaurante e Pizzaria",
    tagline: "Comida brasileira e italiana",
    city: "Morro do Chapéu - BA",
    address: "Av. Antônio Balbino, 387, Centro",
    whatsapp: "",
    phone: "7436532205",
    instagram: "",
    primary: "#9c3b2e",
    accent: "#1e2a22",
    hours: closedOn({
      "0": { closed: true },
      "1": { open: "11:00", close: "15:00", open2: "19:00", close2: "23:00" },
      "2": { open: "11:00", close: "15:00", open2: "19:00", close2: "23:00" },
      "3": { open: "11:00", close: "15:00", open2: "19:00", close2: "23:00" },
      "4": { open: "11:00", close: "15:00", open2: "19:00", close2: "23:00" },
      "5": { open: "11:00", close: "15:00", open2: "19:00", close2: "23:00" },
      "6": { open: "11:00", close: "15:00", open2: "19:00", close2: "23:00" },
    }, []),
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2500,
    catalog: food("demo-eusepio", [
      { name: "Pratos", items: [
        ["Parmegiana", "Prato servido na casa.", 4590, "destaque-1.webp"],
        ["Massa da casa", "Massa fotografada no restaurante.", 3890, "destaque-2.webp"],
        ["Carne com fritas", "Prato com carne e batata frita.", 4290, "destaque-4.webp"],
        ["À parmegiana", "Outro prato à parmegiana da casa.", 4790, "destaque-5.webp"],
      ]},
      { name: "Pizzas", items: [
        ["Pizza da casa", "Pizza da casa.", 4490, "destaque-3.webp"],
      ]},
    ]),
  },
  {
    slug: "soledade-pousada",
    repo: "demo-soledade-pousada",
    kind: "reservations",
    name: "Soledade Pousada & Apart Hotel",
    tagline: "Quartos, café da manhã e reservas",
    city: "Morro do Chapéu - BA",
    address: "Praça Camilo Calazans, nº 89",
    whatsapp: "5574999321880",
    phone: "74999321880",
    instagram: "soledadepousada",
    primary: "#2f6f62",
    accent: "#1d3330",
    hours: week("08:00", "20:00"),
    hoursNote: "Check-in a partir das 13h. Check-out até 12h.",
    deliveryFeeCents: 0,
    minOrderCents: 0,
    rooms: [
      { name: "Quarto com duas camas", description: "Acomodação de exemplo, com café da manhã. Diária demonstrativa.", priceCents: 18000, capacity: 3, quantity: 4, photo: img("demo-soledade-pousada", "destaque-1.webp") },
      { name: "Quarto de casal", description: "Quarto com cama de casal. Diária demonstrativa.", priceCents: 16000, capacity: 2, quantity: 3, photo: img("demo-soledade-pousada", "destaque-2.webp") },
      { name: "Apartamento", description: "Apartamento com apoio de cozinha. Diária demonstrativa.", priceCents: 24000, capacity: 4, quantity: 2, photo: img("demo-soledade-pousada", "destaque-4.webp") },
    ],
  },
  {
    slug: "rei-do-churrasco",
    repo: "demo-rei-do-churrasco",
    kind: "delivery",
    name: "Rei do Churrasco",
    tagline: "Churrasco no almoço",
    city: "Irecê - BA",
    address: "Av. Cel. Terêncio Dourado, 323",
    whatsapp: "5574998068604",
    phone: "74998068604",
    instagram: "_reidochurrascoo",
    primary: "#e07a32",
    accent: "#1a120e",
    hours: week("11:30", "15:30"),
    hoursNote: "",
    deliveryFeeCents: 600,
    minOrderCents: 2500,
    catalog: food("demo-rei-do-churrasco", [
      { name: "Carnes", items: [
        ["Carne fatiada", "Porção da churrascaria.", 4590, "destaque-1.webp", [["Farofa extra", 400]]],
        ["Bife acebolado", "Bife com cebola.", 3890, "destaque-4.webp"],
        ["Espetinho misto", "Espetos com farofa.", 2790, "destaque-5.webp"],
      ]},
      { name: "Buffet e brasa", items: [
        ["Prato do buffet", "Montagem do buffet da casa.", 3490, "destaque-2.webp"],
        ["Carne na brasa", "Corte grelhado.", 4990, "destaque-3.webp"],
      ]},
    ]),
  },
  {
    slug: "pizzaria-almeida",
    repo: "demo-pizzaria-almeida",
    kind: "delivery",
    name: "Pizzaria e Pastelaria Almeida",
    tagline: "Pizza e pastel em Morro do Chapéu",
    city: "Morro do Chapéu - BA",
    address: "Rua Dr. Souza Dantas, 61, São Vicente",
    whatsapp: "5574999038674",
    phone: "74999038674",
    instagram: "pizzaria_pastelaria_almeida_",
    primary: "#b4332a",
    accent: "#3a221c",
    hours: {
      "0": { open: "17:00", close: "23:59" },
      "1": { open: "17:30", close: "23:00" },
      "2": { open: "17:30", close: "23:00" },
      "3": { open: "17:30", close: "23:00" },
      "4": { open: "17:30", close: "23:00" },
      "5": { open: "17:00", close: "23:59" },
      "6": { open: "17:00", close: "23:59" },
    },
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2000,
    catalog: food("demo-pizzaria-almeida", [
      { name: "Pizzas", items: [
        ["Pizza da casa", "Pizza com mais de um sabor.", 4690, "destaque-1.webp", [["Borda recheada", 800]]],
        ["Pizza Almeida", "Pizza servida na casa.", 4490, "destaque-3.webp"],
        ["Pizza especial", "Outra pizza do estabelecimento.", 4990, "destaque-5.webp"],
      ]},
      { name: "Pastéis e porções", items: [
        ["Pastel de milho e carne seca", "Pastéis da casa.", 1400, "destaque-2.webp"],
        ["Batata frita", "Porção de batata.", 1690, "destaque-4.webp"],
      ]},
    ]),
  },
  {
    slug: "varanda-bistro",
    repo: "demo-varanda-bistro",
    kind: "delivery",
    name: "Varanda Bistrô",
    tagline: "Bistrô e pizzaria com forno a lenha",
    city: "Morro do Chapéu - BA",
    address: "Rua Nova Jerusalém, 200",
    whatsapp: "5574999951818",
    phone: "74999951818",
    instagram: "",
    primary: "#d4a15a",
    accent: "#1a120c",
    hours: week("18:00", "23:30"),
    hoursNote: "",
    deliveryFeeCents: 600,
    minOrderCents: 3000,
    catalog: food("demo-varanda-bistro", [
      { name: "Pizzas", items: [
        ["Pizza de calabresa", "Pizza servida no Varanda.", 4890, "destaque-1.webp", [["Borda de catupiry", 800]]],
        ["Pizza do forno a lenha", "Pizza diante do forno da casa.", 5290, "destaque-2.webp"],
        ["Pizza de legumes", "Pizza com legumes.", 4690, "destaque-3.webp"],
      ]},
    ]),
  },
  {
    slug: "77-burgueria",
    repo: "demo-77-burgueria",
    kind: "delivery",
    name: "77 Restaurante, Burgueria e Petiscaria",
    tagline: "Burguer, pizza e petisco",
    city: "Irecê - BA",
    address: "Av. Primeiro de Janeiro, 350",
    whatsapp: "5574999157586",
    phone: "74999157586",
    instagram: "77burgueriaepizzaria",
    primary: "#e2a13a",
    accent: "#14110f",
    hours: week("18:00", "23:30"),
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2000,
    catalog: food("demo-77-burgueria", [
      { name: "Pizzas e burgers", items: [
        ["Pizza 77", "Pizza fotografada na casa.", 4590, "destaque-1.webp"],
        ["Hambúrguer 77", "Hambúrguer da casa.", 2890, "destaque-2.webp", [["Bacon", 500]]],
        ["Combo burger", "Hambúrguer com acompanhamento.", 3490, "destaque-4.webp"],
      ]},
      { name: "Petiscos", items: [
        ["Porção da casa", "Petisco para a mesa.", 2490, "destaque-5.webp"],
      ]},
    ]),
  },
  {
    slug: "itaparicao-lanches",
    repo: "demo-itaparicao-lanches",
    kind: "delivery",
    name: "Itaparicão Lanches",
    tagline: "Sucos e lanches de chapa",
    city: "Morro do Chapéu - BA",
    address: "Praça da Pirâmide, R. Araújo Pinho, Centro",
    whatsapp: "5574988160660",
    phone: "74988160660",
    instagram: "itaparicao_lanches",
    primary: "#f0c23a",
    accent: "#141a33",
    hours: week("17:00", "23:00"),
    hoursNote: "",
    deliveryFeeCents: 400,
    minOrderCents: 1500,
    catalog: food("demo-itaparicao-lanches", [
      { name: "Lanches", items: [
        ["Lanche de chapa", "Lanche preparado na chapa.", 1890, "destaque-1.webp"],
        ["Hambúrguer Itaparicão", "Hambúrguer montado na casa.", 2290, "destaque-2.webp", [["Ovo", 300]]],
        ["Hambúrguer com salada", "Com tomate e alface.", 2490, "destaque-3.webp"],
        ["Sanduíche da chapa", "Sanduíche servido na chapa.", 1690, "destaque-5.webp"],
      ]},
      { name: "Sucos", items: [
        ["Suco natural", "Copo 400ml.", 800, "destaque-4.webp"],
      ]},
    ]),
  },
  {
    slug: "sr-camarao",
    repo: "demo-sr-camarao",
    kind: "delivery",
    name: "Sr. Camarão Irecê",
    tagline: "Frutos do mar em Irecê",
    city: "Irecê - BA",
    address: "Rua Rio de Janeiro, Irecê",
    whatsapp: "5574999273446",
    phone: "74999273446",
    instagram: "srcamaraoirece",
    primary: "#c4532a",
    accent: "#0e2a2e",
    hours: {
      "0": { open: "11:00", close: "23:00" },
      "1": { closed: true },
      "2": { closed: true },
      "3": { open: "11:00", close: "15:00", open2: "18:00", close2: "23:00" },
      "4": { open: "11:00", close: "15:00", open2: "18:00", close2: "23:00" },
      "5": { open: "11:00", close: "15:00", open2: "18:00", close2: "23:00" },
      "6": { open: "11:00", close: "22:00" },
    },
    hoursNote: "",
    deliveryFeeCents: 700,
    minOrderCents: 3500,
    catalog: food("demo-sr-camarao", [
      { name: "Camarão", items: [
        ["Camarão no abacaxi", "Camarão servido dentro do abacaxi.", 7290, "destaque-1.webp"],
        ["Bobó de camarão", "Prato cremoso da casa.", 6490, "destaque-2.webp"],
        ["Massa com camarão", "Massa com camarão.", 5890, "destaque-3.webp"],
        ["Camarão no pão", "Camarão servido em pão.", 4590, "destaque-4.webp"],
        ["Travessa de camarão", "Camarões em travessa.", 7990, "destaque-5.webp"],
      ]},
    ]),
  },
  {
    slug: "bar-do-leno",
    repo: "demo-bar-do-leno",
    kind: "delivery",
    name: "Bar do Leno",
    tagline: "Peixe frito e comida de bar",
    city: "Irecê - BA",
    address: "Rua Austrália, 123, Caraíbas",
    whatsapp: "5574999982029",
    phone: "7436419757",
    instagram: "bardoleno",
    primary: "#2f6b3a",
    accent: "#1d2a1c",
    hours: week("10:00", "23:00"),
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2500,
    catalog: food("demo-bar-do-leno", [
      { name: "Peixes", items: [
        ["Peixe frito com salada", "Peixe frito com tomate e cebola.", 4290, "destaque-1.webp"],
        ["Peixe do Leno", "Prato de peixe servido no bar.", 4590, "destaque-2.webp"],
        ["Peixe inteiro", "Peixe frito inteiro.", 6890, "destaque-3.webp"],
        ["Peixe com limão", "Peixe frito inteiro com limão.", 6890, "destaque-4.webp"],
      ]},
    ]),
  },
  {
    slug: "cantina-di-pizza",
    repo: "demo-cantina-di-pizza",
    kind: "delivery",
    name: "Cantina di Pizza & Massas",
    tagline: "Pizzas e massas em Irecê",
    city: "Irecê - BA",
    address: "Rua Minas Gerais, 62, Bairro Fórum",
    whatsapp: "5574999622225",
    phone: "74999622225",
    instagram: "cantina_dipizza",
    primary: "#2f6b45",
    accent: "#3d2418",
    hours: week("18:00", "23:30"),
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2500,
    catalog: food("demo-cantina-di-pizza", [
      { name: "Pizzas", items: [
        ["Pizza da cantina", "Pizza servida na cantina.", 4490, "destaque-1.webp", [["Borda recheada", 800]]],
        ["Pizza de calabresa", "Calabresa fotografada na cantina.", 4690, "destaque-2.webp"],
        ["Pizza de presunto", "Presunto, tomate e manjericão.", 4790, "destaque-3.webp"],
      ]},
      { name: "Massas", items: [
        ["Massa gratinada", "Massa gratinada servida na cantina.", 3990, "destaque-5.webp"],
      ]},
    ]),
  },
  {
    slug: "casa-da-feijoada",
    repo: "demo-casa-da-feijoada",
    kind: "delivery",
    name: "Casa da Feijoada",
    tagline: "Feijoada e comida regional",
    city: "Irecê - BA",
    address: "Praça João XXIII, nº 7B, Centro",
    whatsapp: "5574999207769",
    phone: "74999207769",
    instagram: "casadafeijoadairece",
    primary: "#b4231f",
    accent: "#8e1e1a",
    hours: week("11:00", "15:00"),
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2500,
    catalog: food("demo-casa-da-feijoada", [
      { name: "Feijoada e pratos", items: [
        ["Feijoada completa", "Feijoada servida na casa.", 3890, "destaque-1.webp", [["Farofa extra", 300]]],
        ["Prato do dia", "Prato servido na casa.", 2990, "destaque-2.webp"],
        ["Carne com cebola", "Carne fotografada na casa.", 3490, "destaque-4.webp"],
        ["Frango assado", "Frango assado da casa.", 3290, "destaque-5.webp"],
      ]},
    ]),
  },
  {
    slug: "casarao-da-china",
    repo: "demo-casarao-da-china",
    kind: "delivery",
    name: "Casarão da China",
    tagline: "Restaurante e pizzaria",
    city: "Morro do Chapéu - BA",
    address: "",
    whatsapp: "5574999147466",
    phone: "74999147466",
    instagram: "",
    primary: "#a32020",
    accent: "#6e1d1d",
    hours: week("18:00", "23:30"),
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2500,
    catalog: food("demo-casarao-da-china", [
      { name: "Pizzas e pratos", items: [
        ["Pizza meio a meio", "Pizza com dois sabores.", 4990, "destaque-1.webp"],
        ["Camarão com legumes", "Camarão em travessa.", 6290, "destaque-2.webp"],
        ["Prato da casa", "Prato com camarão e arroz.", 5490, "destaque-3.webp"],
        ["Pizza para levar", "Pizza na caixa.", 4590, "destaque-4.webp"],
      ]},
    ]),
  },
  {
    slug: "companhia-do-dende",
    repo: "demo-companhia-do-dende",
    kind: "delivery",
    name: "Companhia do Dendê",
    tagline: "Bar e petiscaria",
    city: "Morro do Chapéu - BA",
    address: "Rua Nova Jerusalém, 116",
    whatsapp: "5574999500196",
    phone: "74999500196",
    instagram: "",
    primary: "#8a5a12",
    accent: "#c9a227",
    hours: week("16:00", "23:30"),
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2000,
    catalog: food("demo-companhia-do-dende", [
      { name: "Petiscos", items: [
        ["Camarão da casa", "Camarão com folhas e limão.", 4590, "destaque-1.webp"],
        ["Porção frita", "Porção com salada.", 2790, "destaque-2.webp"],
        ["Torta da casa", "Torta ou pizza de tomate com cebola.", 3290, "destaque-3.webp"],
        ["Caldo", "Caldo em cumbuca de barro.", 1890, "destaque-5.webp"],
      ]},
      { name: "Drinks", items: [
        ["Drink da casa", "Drink em camadas.", 1800, "destaque-4.webp"],
      ]},
    ]),
  },
  {
    slug: "peps-pizzaria",
    repo: "demo-peps-pizzaria",
    kind: "delivery",
    name: "Pep's Pizzaria e Lanchonete",
    tagline: "Pizza e lanche a partir das 19h",
    city: "Morro do Chapéu - BA",
    address: "Rua Coronel Dias Coelho",
    whatsapp: "5574998127394",
    phone: "7436532345",
    instagram: "pepspizzaria",
    primary: "#e2503b",
    accent: "#1b1210",
    hours: week("19:00", "23:30"),
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2000,
    catalog: food("demo-peps-pizzaria", [
      { name: "Pizzas e lanches", items: [
        ["Pizza Pep's", "Pizza da casa.", 4490, "destaque-1.webp", [["Borda recheada", 800]]],
        ["Hambúrguer Pep's", "Lanche preparado na casa.", 2490, "destaque-2.webp"],
        ["Sanduíche", "Sanduíche servido na Pep's.", 1890, "destaque-3.webp"],
        ["Pizza da casa", "Outra pizza do restaurante.", 4790, "destaque-4.webp"],
        ["Sobremesa", "Sobremesa da casa.", 1400, "destaque-5.webp"],
      ]},
    ]),
  },
  {
    slug: "allstar-barbearia",
    repo: "demo-allstar-barbearia",
    kind: "appointments",
    name: "Allstar Barbearia",
    tagline: "Corte e barba com horário marcado",
    city: "Morro do Chapéu - BA",
    address: "Rua Deocleciano Barreto, 843, Rodoviária",
    whatsapp: "5574988016876",
    phone: "74988016876",
    instagram: "",
    primary: "#c9a24d",
    accent: "#111111",
    hours: week("09:00", "19:00"),
    hoursNote: "",
    deliveryFeeCents: 0,
    minOrderCents: 0,
    services: [
      { name: "Corte masculino", description: "Corte de exemplo para demonstração.", duration: 40, priceCents: 3500, photo: img("demo-allstar-barbearia", "destaque-1.webp") },
      { name: "Barba", description: "Acabamento de barba. Valor de exemplo.", duration: 30, priceCents: 2500, photo: img("demo-allstar-barbearia", "destaque-2.webp") },
      { name: "Corte na tesoura", description: "Acabamento com tesoura. Valor de exemplo.", duration: 45, priceCents: 4000, photo: img("demo-allstar-barbearia", "destaque-3.webp") },
      { name: "Corte e barba", description: "Combo de exemplo.", duration: 60, priceCents: 5500, photo: img("demo-allstar-barbearia", "destaque-4.webp") },
    ],
    professionals: ["Barbeiro 1", "Barbeiro 2"],
  },
  {
    slug: "pet-love-mo",
    repo: "demo-pet-love-mo",
    kind: "appointments",
    name: "Pet Love Mo",
    tagline: "O shopping do seu animal!",
    city: "Morro do Chapéu - BA",
    address: "Avenida Joel Modesto Guimarães, 500, Centro",
    whatsapp: "5574999610981",
    phone: "74999610981",
    instagram: "petlovemo",
    primary: "#c8323c",
    accent: "#7a1f28",
    hours: {
      "0": { closed: true },
      "1": { open: "08:00", close: "18:00" },
      "2": { open: "08:00", close: "18:00" },
      "3": { open: "08:00", close: "18:00" },
      "4": { open: "08:00", close: "18:00" },
      "5": { open: "08:00", close: "18:00" },
      "6": { open: "08:00", close: "13:00" },
    },
    hoursNote: "",
    deliveryFeeCents: 0,
    minOrderCents: 0,
    services: [
      { name: "Banho", description: "Banho de exemplo para cães.", duration: 60, priceCents: 4500, photo: img("demo-pet-love-mo", "destaque-3.webp") },
      { name: "Tosa", description: "Tosa na mesa da loja. Valor de exemplo.", duration: 70, priceCents: 5500, photo: img("demo-pet-love-mo", "destaque-2.webp") },
      { name: "Banho e tosa", description: "Combo de exemplo.", duration: 90, priceCents: 8000, photo: img("demo-pet-love-mo", "destaque-1.webp") },
    ],
    professionals: ["Tosa 1", "Banho 1"],
  },
  {
    slug: "point-das-pizzas",
    repo: "demo-point-das-pizzas",
    kind: "delivery",
    name: "Point das Pizzas & Panificadora",
    tagline: "Pizzas, pães, salgados e bolos",
    city: "Utinga - BA",
    address: "Centro",
    whatsapp: "5575988451439",
    phone: "75988451439",
    instagram: "pointdaspizzasutingaba",
    primary: "#b3261e",
    accent: "#3b221a",
    hours: week("17:00", "23:00"),
    hoursNote: "",
    deliveryFeeCents: 400,
    minOrderCents: 2000,
    catalog: food("demo-point-das-pizzas", [
      { name: "Pizzas", items: [
        ["Pizza de calabresa", "Calabresa e cebola.", 4290, "destaque-1.webp"],
        ["Pizza da casa", "Presunto, ovos e pimentão.", 4490, "destaque-2.webp"],
        ["Pizza especial", "Cebola e ervilha.", 4390, "destaque-3.webp"],
        ["Pizza doce", "Chocolate e cobertura.", 3990, "destaque-4.webp"],
        ["Pizza de frango", "Frango, cobertura cremosa e azeitonas.", 4690, "destaque-5.webp"],
      ]},
    ]),
  },
  {
    slug: "meu-chapa",
    repo: "demo-meu-chapa",
    kind: "delivery",
    name: "Meu Chapa Burguer & Grill",
    tagline: "Hambúrguer ao lado da rodoviária",
    city: "Jacobina - BA",
    address: "Ao lado da rodoviária",
    whatsapp: "5574981209995",
    phone: "74981209995",
    instagram: "",
    primary: "#f08a24",
    accent: "#15110e",
    hours: week("18:00", "23:30"),
    hoursNote: "",
    deliveryFeeCents: 500,
    minOrderCents: 2000,
    catalog: food("demo-meu-chapa", [
      { name: "Burgers", items: [
        ["Hambúrguer Meu Chapa", "Hambúrguer da casa.", 2690, "destaque-1.webp", [["Bacon", 500]]],
        ["Burguer da chapa", "Preparado na chapa.", 2890, "destaque-2.webp"],
        ["Cheeseburguer", "Hambúrguer com queijo.", 2790, "destaque-3.webp"],
        ["Combo", "Hambúrguer com acompanhamento.", 3390, "destaque-5.webp"],
      ]},
      { name: "Acompanhamentos", items: [
        ["Batata frita", "Porção para o pedido.", 1490, "destaque-4.webp"],
      ]},
    ]),
  },
];
