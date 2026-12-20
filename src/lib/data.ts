import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Animal, AnimalReport, Fundraiser, Spending } from "@/lib/types";

type AnimalRow = {
  id: number;
  name: string;
  species: Animal["species"];
  sex: Animal["sex"];
  age_months: number | null;
  location: string | null;
  description: string | null;
  status: string;
  is_sterilized: boolean | null;
  created_at: string;
  cover: string | null;
  photos: string[] | null;
};

type FundraiserRow = {
  id: number;
  animal_id: number | null;
  title: string;
  goal_amount: number | string;
  currency: string;
  is_active: boolean;
  starts_at: string;
  ends_at: string | null;
};

type ProgressRow = {
  id: number;
  collected: number | string;
};

type ShelterRow = { id: number; name: string };
type SpendingRow = {
  id: number;
  animal_id: number;
  fundraiser_id: number | null;
  category: Spending["category"];
  amount: number | string;
  description: string | null;
  spent_at: string;
};

export type AnimalFilters = {
  species?: Animal["species"];
  ageMin?: number;
  ageMax?: number;
  location?: string;
  includeAll?: boolean;
};

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(`Supabase request failed: ${error.message}`);
  }
}

function storageUrl(path: string | null, client: ReturnType<typeof createAdminClient>) {
  if (!path) return null;
  return client.storage.from("animal-photos").getPublicUrl(path).data.publicUrl;
}

async function attachRelatedData(rows: AnimalRow[]): Promise<Animal[]> {
  if (rows.length === 0) return [];

  const client = createAdminClient();
  const ids = rows.map((row) => row.id);
  const [
    { data: fundraisersData, error: fundraisersError },
    { data: animalLinks, error: animalLinksError },
  ] = await Promise.all([
    client
      .from("fundraisers")
      .select("id,animal_id,title,goal_amount,currency,is_active,starts_at,ends_at")
      .in("animal_id", ids),
    client.from("animals").select("id,shelter_id").in("id", ids),
  ]);
  throwIfError(fundraisersError);
  throwIfError(animalLinksError);

  const fundraisers = (fundraisersData ?? []) as FundraiserRow[];
  const fundraiserIds = fundraisers.map((fundraiser) => fundraiser.id);
  const progressResult =
    fundraiserIds.length > 0
      ? await client
          .from("v_fundraiser_progress")
          .select("id,collected")
          .in("id", fundraiserIds)
      : { data: [], error: null };
  throwIfError(progressResult.error);
  const progressById = new Map(
    ((progressResult.data ?? []) as ProgressRow[]).map((row) => [
      row.id,
      Number(row.collected),
    ]),
  );
  const shelterIds = [
    ...new Set(
      ((animalLinks ?? []) as { id: number; shelter_id: number | null }[])
        .map((row) => row.shelter_id)
        .filter((id): id is number => id !== null),
    ),
  ];
  const sheltersResult =
    shelterIds.length > 0
      ? await client.from("shelters").select("id,name").in("id", shelterIds)
      : { data: [], error: null };
  throwIfError(sheltersResult.error);

  const shelterByAnimal = new Map(
    ((animalLinks ?? []) as { id: number; shelter_id: number | null }[]).map(
      (row) => [row.id, row.shelter_id],
    ),
  );
  const shelterNames = new Map(
    ((sheltersResult.data ?? []) as ShelterRow[]).map((row) => [
      row.id,
      row.name,
    ]),
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    species: row.species,
    sex: row.sex,
    ageMonths: row.age_months,
    location: row.location,
    description: row.description,
    status: row.status,
    isSterilized: row.is_sterilized,
    createdAt: row.created_at,
    shelter:
      shelterNames.get(shelterByAnimal.get(row.id) ?? -1) ?? null,
    cover: storageUrl(row.cover, client),
    photos: (row.photos ?? [])
      .map((path) => storageUrl(path, client))
      .filter((url): url is string => url !== null),
    fundraisers: fundraisers
      .filter((item) => item.animal_id === row.id)
      .map((item): Fundraiser => ({
        id: item.id,
        animalId: row.id,
        title: item.title,
        goal: Number(item.goal_amount),
        collected: progressById.get(item.id) ?? 0,
        currency: item.currency,
        isActive:
          item.is_active &&
          item.starts_at <= new Date().toISOString().slice(0, 10) &&
          (!item.ends_at || item.ends_at >= new Date().toISOString().slice(0, 10)),
      })),
  }));
}

export async function getAnimals(filters: AnimalFilters = {}) {
  const client = createAdminClient();
  let query = client
    .from("v_animals_catalog")
    .select(
      "id,name,species,sex,age_months,location,description,status,is_sterilized,created_at,cover,photos",
    )
    .order("created_at", { ascending: false });

  if (filters.species) query = query.eq("species", filters.species);
  if (filters.ageMin !== undefined) query = query.gte("age_months", filters.ageMin);
  if (filters.ageMax !== undefined) query = query.lte("age_months", filters.ageMax);
  if (filters.location) query = query.ilike("location", `%${filters.location}%`);
  if (!filters.includeAll) query = query.eq("status", "ищет дом");

  const { data, error } = await query;
  throwIfError(error);
  return attachRelatedData((data ?? []) as AnimalRow[]);
}

export async function getAnimal(id: number) {
  const client = createAdminClient();
  const { data, error } = await client
    .from("v_animals_catalog")
    .select(
      "id,name,species,sex,age_months,location,description,status,is_sterilized,created_at,cover,photos",
    )
    .eq("id", id)
    .maybeSingle();
  throwIfError(error);
  if (!data) return null;
  const [animal] = await attachRelatedData([data as AnimalRow]);
  return animal ?? null;
}

async function getSpendings(animalId?: number): Promise<Spending[]> {
  const client = createAdminClient();
  let query = client
    .from("spendings")
    .select("id,animal_id,fundraiser_id,category,amount,description,spent_at")
    .order("spent_at", { ascending: false });
  if (animalId !== undefined) query = query.eq("animal_id", animalId);

  const { data, error } = await query;
  throwIfError(error);
  return ((data ?? []) as SpendingRow[]).map((row) => ({
    id: row.id,
    animalId: row.animal_id,
    fundraiserId: row.fundraiser_id,
    category: row.category,
    amount: Number(row.amount),
    description: row.description,
    spentAt: row.spent_at,
  }));
}

export async function getAnimalReport(id: number): Promise<AnimalReport | null> {
  const [animal, spendings] = await Promise.all([getAnimal(id), getSpendings(id)]);
  if (!animal) return null;
  return {
    animal,
    collected: animal.fundraisers.reduce(
      (total, fundraiser) => total + fundraiser.collected,
      0,
    ),
    spentOnFeed: spendings
      .filter((spending) => spending.category === "feed")
      .reduce((total, spending) => total + spending.amount, 0),
    spentOnTreatment: spendings
      .filter((spending) => spending.category === "treatment")
      .reduce((total, spending) => total + spending.amount, 0),
    spendings,
  };
}

export async function getReports(): Promise<AnimalReport[]> {
  const [animals, spendings] = await Promise.all([
    getAnimals({ includeAll: true }),
    getSpendings(),
  ]);
  return animals.map((animal) => {
    const animalSpendings = spendings.filter(
      (spending) => spending.animalId === animal.id,
    );
    return {
      animal,
      collected: animal.fundraisers.reduce(
        (total, fundraiser) => total + fundraiser.collected,
        0,
      ),
      spentOnFeed: animalSpendings
        .filter((spending) => spending.category === "feed")
        .reduce((total, spending) => total + spending.amount, 0),
      spentOnTreatment: animalSpendings
        .filter((spending) => spending.category === "treatment")
        .reduce((total, spending) => total + spending.amount, 0),
      spendings: animalSpendings,
    };
  });
}

export async function getShelters() {
  const client = createAdminClient();
  const { data, error } = await client.from("shelters").select("id,name").order("name");
  throwIfError(error);
  return (data ?? []) as ShelterRow[];
}
