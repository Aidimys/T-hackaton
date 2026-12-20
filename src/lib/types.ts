export type Fundraiser = {
  id: number;
  animalId: number;
  title: string;
  goal: number;
  collected: number;
  currency: string;
  isActive: boolean;
};

export type Animal = {
  id: number;
  name: string;
  species: "собака" | "кошка" | "другое";
  sex: "м" | "ж" | "неизвестно";
  ageMonths: number | null;
  location: string | null;
  description: string | null;
  status: string;
  isSterilized: boolean | null;
  createdAt: string;
  shelter: string | null;
  cover: string | null;
  photos: string[];
  fundraisers: Fundraiser[];
};

export type Spending = {
  id: number;
  animalId: number;
  fundraiserId: number | null;
  category: "feed" | "treatment";
  amount: number;
  description: string | null;
  spentAt: string;
};

export type AnimalReport = {
  animal: Animal;
  collected: number;
  spentOnFeed: number;
  spentOnTreatment: number;
  spendings: Spending[];
};
