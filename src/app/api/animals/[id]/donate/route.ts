import { createAdminClient } from "@/lib/supabase/admin";
import { donationInput } from "@/lib/validation";

export async function POST(
  request: Request,
  context: RouteContext<"/api/animals/[id]/donate">,
) {
  const { id: rawId } = await context.params;
  const animalId = Number(rawId);
  if (!Number.isSafeInteger(animalId) || animalId <= 0) {
    return Response.json({ error: "Питомец не найден." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }

  const parsed = donationInput.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Укажите корректную сумму пожертвования.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const client = createAdminClient();
    const { data, error } = await client.rpc("create_site_donation", {
      p_animal_id: animalId,
      p_fundraiser_id: parsed.data.fundraiserId,
      p_amount: parsed.data.amount,
      p_donor_name: parsed.data.donorName || null,
    });

    if (error) {
      if (error.code === "P0002") {
        return Response.json({ error: "Активный сбор не найден." }, { status: 404 });
      }
      throw error;
    }

    const result = Array.isArray(data) ? data[0] : data;
    if (!result || typeof result !== "object") {
      throw new Error("Donation RPC returned an invalid response.");
    }
    const donation = result as {
      accepted: boolean;
      collected: number | string;
      goal_amount: number | string;
      remaining: number | string;
    };

    if (!donation.accepted) {
      const maxAvailable = Number(donation.remaining);
      return Response.json(
        {
          error: `До цели осталось ${maxAvailable.toFixed(2)} BYN. Уменьшите сумму или выберите другое направление.`,
          maxAvailable,
        },
        { status: 400 },
      );
    }

    return Response.json(
      {
        message: "Спасибо! Пожертвование записано.",
        collected: Number(donation.collected),
        goal: Number(donation.goal_amount),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Unable to save donation:", error);
    return Response.json(
      { error: "Не удалось записать пожертвование. Попробуйте позже." },
      { status: 500 },
    );
  }
}
