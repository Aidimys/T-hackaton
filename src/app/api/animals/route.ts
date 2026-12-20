import { createAdminClient } from "@/lib/supabase/admin";
import { animalInput } from "@/lib/validation";
import { hasAdminToken } from "@/lib/admin-token";

export async function POST(request: Request) {
  if (!process.env.ADMIN_TOKEN) {
    return Response.json(
      { error: "Добавление питомцев пока не настроено на сервере." },
      { status: 503 },
    );
  }
  if (!hasAdminToken(request)) {
    return Response.json({ error: "Неверный код доступа." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }

  const parsed = animalInput.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Проверьте поля формы.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const input = parsed.data;
  if (input.goalAmount > 0 && !input.fundraiserTitle?.trim()) {
    return Response.json(
      { error: "Укажите название сбора или установите цель сбора в 0." },
      { status: 400 },
    );
  }

  try {
    const client = createAdminClient();
    const { data, error } = await client.rpc("create_site_animal", {
      p_name: input.name,
      p_species: input.species,
      p_sex: input.sex,
      p_age_months:
        input.ageMonths === "" ||
        input.ageMonths === null ||
        input.ageMonths === undefined
          ? null
          : input.ageMonths,
      p_location: input.location || null,
      p_description: input.description,
      p_shelter_id:
        input.shelterId === "" ||
        input.shelterId === null ||
        input.shelterId === undefined
          ? null
          : input.shelterId,
      p_fundraiser_title: input.fundraiserTitle || null,
      p_goal_amount: input.goalAmount,
      p_photo_path: input.photoPath || null,
    });

    if (error?.code === "23503") {
      return Response.json({ error: "Выбранный приют не найден." }, { status: 400 });
    }
    if (error) throw error;
    return Response.json({ id: data }, { status: 201 });
  } catch (error) {
    console.error("Unable to create animal:", error);
    return Response.json(
      { error: "Не удалось сохранить питомца. Проверьте подключение и SQL-миграцию." },
      { status: 500 },
    );
  }
}
