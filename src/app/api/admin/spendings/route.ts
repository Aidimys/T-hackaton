import { hasAdminToken } from "@/lib/admin-token";
import { createAdminClient } from "@/lib/supabase/admin";
import { spendingInput } from "@/lib/validation";

export async function POST(request: Request) {
  if (!process.env.ADMIN_TOKEN) {
    return Response.json({ error: "Загрузка расходов не настроена." }, { status: 503 });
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

  const parsed = spendingInput.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Проверьте записи расходов.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const client = createAdminClient();
    const fundraiserIds = [
      ...new Set(
        parsed.data
          .map((spending) => spending.fundraiserId)
          .filter((id): id is number => id !== undefined && id !== null),
      ),
    ];
    if (fundraiserIds.length > 0) {
      const { data: fundraisers, error: fundraiserError } = await client
        .from("fundraisers")
        .select("id,animal_id")
        .in("id", fundraiserIds);
      if (fundraiserError) throw fundraiserError;
      const animalByFundraiser = new Map(
        (fundraisers ?? []).map((fundraiser) => [
          fundraiser.id,
          fundraiser.animal_id,
        ]),
      );
      if (
        parsed.data.some(
          (spending) =>
            spending.fundraiserId !== undefined &&
            spending.fundraiserId !== null &&
            animalByFundraiser.get(spending.fundraiserId) !== spending.animalId,
        )
      ) {
        return Response.json(
          { error: "Каждый сбор должен принадлежать указанному питомцу." },
          { status: 400 },
        );
      }
    }

    const { error } = await client.from("spendings").insert(
      parsed.data.map((spending) => ({
        animal_id: spending.animalId,
        fundraiser_id: spending.fundraiserId ?? null,
        category: spending.category,
        amount: spending.amount,
        description: spending.description || null,
        ...(spending.spentAt ? { spent_at: spending.spentAt } : {}),
      })),
    );

    if (error) {
      if (error.code === "23503") {
        return Response.json({ error: "Питомец или сбор не найден." }, { status: 400 });
      }
      throw error;
    }
    return Response.json({ inserted: parsed.data.length }, { status: 201 });
  } catch (error) {
    console.error("Unable to import spendings:", error);
    return Response.json(
      { error: "Не удалось сохранить расходы. Проверьте подключение и SQL-миграцию." },
      { status: 500 },
    );
  }
}
