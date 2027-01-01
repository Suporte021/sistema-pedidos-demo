export type StoreKind = "delivery" | "reservations" | "appointments";

export type HoursDay = {
  closed?: boolean;
  open?: string;
  close?: string;
  open2?: string;
  close2?: string;
};

export type Hours = Record<string, HoursDay>;

export type StoreSettings = {
  id: number;
  slug: string;
  kind: StoreKind;
  name: string;
  tagline: string;
  logoUrl: string;
  coverUrl: string;
  primaryColor: string;
  accentColor: string;
  whatsapp: string;
  phone: string;
  address: string;
  city: string;
  instagram: string;
  deliveryFeeCents: number;
  minOrderCents: number;
  isOpen: boolean;
  hours: Hours;
  hoursNote: string;
  pixKey: string;
  slotMinutes: number;
  openNow: boolean;
  hoursLabel: string;
};

export type MenuOption = {
  id: number;
  name: string;
  priceCents: number;
  available: boolean;
};

export type MenuGroup = {
  id: number;
  name: string;
  required: boolean;
  minSelect: number;
  maxSelect: number;
  options: MenuOption[];
};

export type MenuItem = {
  id: number;
  categoryId: number;
  name: string;
  description: string;
  priceCents: number;
  photoUrl: string;
  available: boolean;
  groups: MenuGroup[];
};

export type MenuCategory = {
  id: number;
  name: string;
  items: MenuItem[];
};

export type CartOption = {
  id: number;
  name: string;
  priceCents: number;
};

export type CartLine = {
  key: string;
  itemId: number;
  name: string;
  photoUrl: string;
  quantity: number;
  unitPriceCents: number;
  options: CartOption[];
  observation: string;
};

export type OrderStatus = "recebido" | "em_preparo" | "saiu_para_entrega" | "entregue" | "cancelado";

export type PublicOrder = {
  number: number;
  token: string;
  status: OrderStatus;
  fulfillment: "delivery" | "pickup";
  customerName: string;
  paymentMethod: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  createdAt: string;
  items: {
    name: string;
    quantity: number;
    options: CartOption[];
    observation: string;
    lineTotalCents: number;
  }[];
  whatsappUrl: string;
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  recebido: "Recebido",
  em_preparo: "Em preparo",
  saiu_para_entrega: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const STATUS_FLOW: OrderStatus[] = ["recebido", "em_preparo", "saiu_para_entrega", "entregue"];

export type ReservationStatus = "pendente" | "confirmada" | "recusada" | "cancelada";
export type AppointmentStatus = "pendente" | "confirmado" | "recusado" | "cancelado" | "concluido";

export const RESERVATION_LABEL: Record<ReservationStatus, string> = {
  pendente: "Aguardando confirmação",
  confirmada: "Confirmada",
  recusada: "Recusada",
  cancelada: "Cancelada",
};

export const APPOINTMENT_LABEL: Record<AppointmentStatus, string> = {
  pendente: "Aguardando confirmação",
  confirmado: "Confirmado",
  recusado: "Recusado",
  cancelado: "Cancelado",
  concluido: "Concluído",
};

export type RoomType = {
  id: number;
  name: string;
  description: string;
  priceCents: number;
  capacity: number;
  quantity: number;
  photoUrl: string;
  available: boolean;
};

export type ServiceItem = {
  id: number;
  name: string;
  description: string;
  durationMinutes: number;
  priceCents: number;
  photoUrl: string;
  available: boolean;
};

export type Professional = {
  id: number;
  name: string;
  active: boolean;
};
